import type { Note } from 'blinko/dist/types/src/server/types';
import { UIUXService } from './uiuxService';
import { AIPostService } from './aiPostService';

type Owner = 'rtl' | 'extras';
type Menu = {
  name: string;
  label: string;
  icon: string;
  onClick: (note: Note) => void | Promise<void>;
};
interface Client {
  ui: UIUXService;
  actions: Map<string, Menu['onClick']>;
}
interface Registry {
  clients: Partial<Record<Owner, Client>>;
  registered: Set<string>;
  active?: Client;
}

declare global {
  interface Window {
    blinkoEnhancementsV1?: Registry;
  }
}

// Blinko exposes menu registration without an unsubscribe handle. Keep one
// dispatcher per action and switch its target when either bundle unloads.
export function mountEnhancements(owner: Owner, ui: UIUXService, ai: AIPostService) {
  const registry: Registry = window.blinkoEnhancementsV1 ??= {
    clients: {}, registered: new Set<string>(),
  };
  const client: Client = { ui, actions: new Map() };
  function reconcile() {
    const next = registry.clients.extras ?? registry.clients.rtl;
    if (next === registry.active) return;
    registry.active?.ui.setActive(false);
    registry.active = next;
    next?.ui.setActive(true);
    window.dispatchEvent(new Event('blinko-enhancements-owner'));
  }

  registerMenus(ai, menu => {
    client.actions.set(menu.name, menu.onClick);
    if (registry.registered.has(menu.name)) return;
    window.Blinko.addRightClickMenu({
      ...menu,
      onClick: (note: Note) => registry.active?.actions.get(menu.name)?.(note),
    });
    registry.registered.add(menu.name);
  });
  registry.clients[owner] = client;
  reconcile();
  return () => {
    if (registry.clients[owner] === client) delete registry.clients[owner];
    reconcile();
  };
}

function registerMenus(aiPostService: AIPostService, add: (menu: Menu) => void) {
  // ── AI Post Processing menu item ────────────────────────────────────
  add({
    name: 'ai-rerun-processing',
    label: '🤖 Rerun AI Processing',
    icon: 'material-symbols:auto-fix',
    onClick: async (note: Note) => {
      const s = aiPostService.getSettings();
      if (!s.enabled) {
        window.Blinko.toast.error('AI Processing is disabled in plugin settings.');
        return;
      }
      if (!note?.id) {
        window.Blinko.toast.error('Note ID not available.');
        return;
      }

      window.Blinko.toast.success('🤖 Processing note with AI…');

      try {
        const aiContent = await aiPostService.runPostProcessing(note);
        if (!aiContent) {
          window.Blinko.toast.error('AI returned an empty response.');
          return;
        }

        if (s.showPreviewBeforeApply) {
          // Show a preview dialog before committing the change
          const container = document.createElement('div');
          container.style.cssText = 'padding:16px;max-height:70vh;overflow-y:auto;font-family:system-ui,sans-serif;';

          const pre = document.createElement('pre');
          pre.style.cssText = 'white-space:pre-wrap;word-break:break-word;font-size:13px;line-height:1.6;margin:0 0 16px;padding:12px;background:#1e1e2e;color:#cdd6f4;border-radius:6px;';
          pre.textContent = aiContent;

          const applyBtn = document.createElement('button');
          applyBtn.textContent = '✅ Apply to Note';
          applyBtn.style.cssText = 'background:#28a745;color:#fff;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-size:14px;margin-inline-end:8px;';

          const cancelBtn = document.createElement('button');
          cancelBtn.textContent = '✖ Cancel';
          cancelBtn.style.cssText = 'background:#6c757d;color:#fff;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-size:14px;';

          applyBtn.addEventListener('click', async () => {
            try {
              await aiPostService.updateNoteContent(note.id!, aiContent);
              window.Blinko.toast.success('✅ Note updated with AI result!');
              window.Blinko.closeDialog?.();
            } catch (err) {
              window.Blinko.toast.error('Failed to update note: ' + (err as Error).message);
            }
          });
          cancelBtn.addEventListener('click', () => {
            window.Blinko.closeDialog?.();
          });

          const btnRow = document.createElement('div');
          btnRow.appendChild(applyBtn);
          btnRow.appendChild(cancelBtn);

          container.appendChild(pre);
          container.appendChild(btnRow);

          window.Blinko.showDialog({
            title: '🤖 AI Processing Preview',
            size: 'xl',
            content: () => container,
          });
        } else {
          await aiPostService.updateNoteContent(note.id!, aiContent);
          window.Blinko.toast.success('✅ Note updated with AI result!');
        }
      } catch (err) {
        window.Blinko.toast.error('AI processing failed: ' + (err as Error).message);
      }
    },
  });

  // ── AI Auto-Tag menu item ──────────────────────────────────────────
  add({
    name: 'ai-auto-tag',
    label: '🏷️ AI Auto-Tag',
    icon: 'material-symbols:label',
    onClick: async (note: Note) => {
      const s = aiPostService.getSettings();
      if (!s.enableAutoTagMenu) return;
      if (!note?.content) {
        window.Blinko.toast.error('Note has no content to tag.');
        return;
      }
      window.Blinko.toast.success('🏷️ Generating tags…');
      try {
        const tags = await aiPostService.runAutoTag(note);
        if (!tags.length) {
          window.Blinko.toast.error('No tags suggested.');
          return;
        }
        window.Blinko.toast.success('Tags: ' + tags.join(' · '));
      } catch (err) {
        window.Blinko.toast.error('Auto-tag failed: ' + (err as Error).message);
      }
    },
  });

  // ── Copy Note Content menu item ────────────────────────────────────
  add({
    name: 'copy-note-content',
    label: '📋 Copy as Markdown',
    icon: 'material-symbols:content-copy',
    onClick: async (note: Note) => {
      const s = aiPostService.getSettings();
      if (!s.enableCopyMenu) return;
      try {
        await aiPostService.copyNoteContent(note);
        window.Blinko.toast.success('📋 Copied to clipboard!');
      } catch (err) {
        window.Blinko.toast.error('Copy failed: ' + (err as Error).message);
      }
    },
  });

  // ── Export Note as Markdown menu item ─────────────────────────────
  add({
    name: 'export-note-md',
    label: '⬇️ Export as .md',
    icon: 'material-symbols:download',
    onClick: (note: Note) => {
      const s = aiPostService.getSettings();
      if (!s.enableExportMenu) return;
      aiPostService.exportNoteAsMarkdown(note);
      window.Blinko.toast.success('⬇️ Note exported!');
    },
  });
}
