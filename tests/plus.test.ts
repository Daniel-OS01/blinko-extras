import { expect, test } from 'bun:test';
import { AIPostService, markdownFilename } from '../src/services/aiPostService';

test('Markdown filenames keep Hebrew and omit unsafe and bidi control characters', () => {
  expect(markdownFilename({ id: 7, content: '# שלום / עולם\u202e?\nפרטי' })).toBe('blinko-note-7 - שלום עולם.md');
  expect(markdownFilename({ id: 7, content: '' })).toBe('blinko-note-7.md');
});

test('host tag relations and prompt literals stay intact', () => {
  const service = new AIPostService();
  const settings = service.getSettings();
  service.save({ customPrompt: '{note} | {tags}' });
  const prompt = service.buildPrompt({ content: 'שלום {tags}', tags: [{ tag: { name: 'עבודה' } }] });
  service.save(settings);
  expect(prompt).toContain('שלום {tags}');
  expect(prompt).toContain('עבודה');
});

for (const rest of [false, true]) {
  test((rest ? 'REST' : 'tRPC') + ' checks the saved content before AI replacement', async () => {
    const service = new AIPostService();
    const originalFetch = globalThis.fetch;
    const key = 'blinko-extras-ai-post-settings';
    const saved = globalThis.localStorage?.getItem(key);
    const calls: string[] = [];
    let current = 'edited';
    try {
      service.save({ blinkoApiUrl: rest ? 'https://blinko.test' : '', blinkoApiToken: rest ? 'fixture' : '' });
      globalThis.fetch = Object.assign(async (url: RequestInfo | URL) => {
        calls.push(String(url));
        const note = { id: 4, content: current };
        return Response.json(rest ? note : [{ result: { data: { json: note } } }]);
      }, originalFetch);
      await expect(service.updateNoteContent(4, 'new', 'שלום')).rejects.toThrow('Note changed');
      expect(calls).toHaveLength(1);
      expect(calls[0]).toContain('detail');
      current = 'שלום';
      await service.updateNoteContent(4, 'new', 'שלום');
      expect(calls).toHaveLength(3);
      expect(calls[2]).toContain('upsert');
      await expect(service.updateNoteContent(-1, 'new', 'שלום')).rejects.toThrow();
      expect(calls).toHaveLength(3);
    } finally {
      globalThis.fetch = originalFetch;
      if (saved == null) globalThis.localStorage?.removeItem(key);
      else globalThis.localStorage.setItem(key, saved);
    }
  });
}
