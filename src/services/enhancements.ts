import type { Note } from 'blinko/dist/types/src/server/types';
import { UIUXService } from './uiuxService';
import { AIPostService } from './aiPostService';

function local(en: string, he: string): string {
  return document.documentElement.lang.split('-')[0] === 'he' ? he : en;
}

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
    label: local('🤖 Rerun AI Processing', '🤖 עיבוד מחדש בעזרת AI'),
    icon: 'material-symbols:auto-fix',
    onClick: async (note: Note) => {
      const s = aiPostService.getSettings();
      if (!s.enabled) {
        window.Blinko.toast.error(local('AI Processing is disabled in plugin settings.', 'עיבוד בעזרת AI כבוי בהגדרות התוסף.'));
        return;
      }
      const id = note?.id;
      const original = note?.content;
      if (!id || !Number.isSafeInteger(id) || id < 1 || !original?.trim() || note.isRecycle ||
          ('canEdit' in note && note.canEdit === false)) {
        window.Blinko.toast.error(local('Select a saved note with content and edit permission.', 'יש לבחור פתק שמור עם תוכן והרשאת עריכה.'));
        return;
      }

      window.Blinko.toast.success(local('🤖 Processing note with AI…', '🤖 הפתק בעיבוד…'));

      try {
        const aiContent = await aiPostService.runPostProcessing(note);
        if (!aiContent?.trim()) {
          window.Blinko.toast.error(local('AI returned an empty response.', 'התקבלה תשובה ריקה.'));
          return;
        }

        if (s.showPreviewBeforeApply) {
          // Show a preview dialog before committing the change
          const container = document.createElement('div');
          container.style.cssText = 'padding:16px;max-height:70vh;overflow-y:auto;font-family:system-ui,sans-serif;';

          const pre = document.createElement('pre');
          pre.style.cssText = 'white-space:pre-wrap;word-break:break-word;font-size:13px;line-height:1.6;margin:0 0 16px;padding:12px;background:#1e1e2e;color:#cdd6f4;border-radius:6px;';
          pre.dir = 'auto';
          pre.style.unicodeBidi = 'plaintext';
          pre.textContent = aiContent;

          const comparison = document.createElement('details');
          const summary = document.createElement('summary');
          summary.textContent = local('Show original', 'הצגת המקור');
          const before = pre.cloneNode(false) as HTMLElement;
          before.textContent = original;
          comparison.append(summary, before);

          const copy = document.createElement('button');
          copy.textContent = local('Copy suggestion', 'העתקת ההצעה');
          copy.style.padding = '10px';
          copy.addEventListener('click', async () => {
            try {
              await aiPostService.copyNoteContent({ content: aiContent });
              window.Blinko.toast.success(local('📋 Copied to clipboard!', '📋 הועתק ללוח'));
            } catch {
              window.Blinko.toast.error(local('Copy failed', 'ההעתקה נכשלה'));
            }
          });

          const applyBtn = document.createElement('button');
          applyBtn.textContent = local('✅ Apply to Note', '✅ החלה על הפתק');
          applyBtn.style.cssText = 'background:#28a745;color:#fff;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-size:14px;margin-inline-end:8px;';

          const cancelBtn = document.createElement('button');
          cancelBtn.textContent = local('✖ Cancel', '✖ ביטול');
          cancelBtn.style.cssText = 'background:#6c757d;color:#fff;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-size:14px;';

          applyBtn.addEventListener('click', async () => {
            if (applyBtn.disabled) return;
            applyBtn.disabled = true;
            cancelBtn.disabled = true;
            try {
              await aiPostService.updateNoteContent(id, aiContent, original);
              window.Blinko.globalRefresh?.();
              window.Blinko.toast.success(local('✅ Note updated with AI result!', '✅ הפתק עודכן'));
              window.Blinko.closeDialog?.();
            } catch (err) {
              applyBtn.disabled = false;
              cancelBtn.disabled = false;
              window.Blinko.toast.error(local('Failed to update note: ', 'עדכון הפתק נכשל: ') + (err as Error).message);
            }
          });
          cancelBtn.addEventListener('click', () => {
            window.Blinko.closeDialog?.();
          });

          const btnRow = document.createElement('div');
          btnRow.appendChild(applyBtn);
          btnRow.appendChild(cancelBtn);

          btnRow.appendChild(copy);
          container.appendChild(comparison);
          container.appendChild(pre);
          container.appendChild(btnRow);

          window.Blinko.showDialog({
            title: local('🤖 AI Processing Preview', '🤖 תצוגה מקדימה של הצעת ה־AI'),
            size: 'xl',
            content: () => container,
          });
        } else {
          await aiPostService.updateNoteContent(id, aiContent, original);
          window.Blinko.globalRefresh?.();
          window.Blinko.toast.success(local('✅ Note updated with AI result!', '✅ הפתק עודכן'));
        }
      } catch (err) {
        window.Blinko.toast.error(local('AI processing failed: ', 'העיבוד נכשל: ') + (err as Error).message);
      }
    },
  });

  // ── AI Auto-Tag menu item ──────────────────────────────────────────
  add({
    name: 'ai-auto-tag',
    label: local('🏷️ AI Auto-Tag', '🏷️ הצעת תגיות בעזרת AI'),
    icon: 'material-symbols:label',
    onClick: async (note: Note) => {
      const s = aiPostService.getSettings();
      if (!s.enableAutoTagMenu) return;
      if (!note?.content) {
        window.Blinko.toast.error(local('Note has no content to tag.', 'אין בפתק תוכן לתיוג.'));
        return;
      }
      window.Blinko.toast.success(local('🏷️ Generating tags…', '🏷️ נוצרות הצעות לתגיות…'));
      try {
        const tags = await aiPostService.runAutoTag(note);
        if (!tags.length) {
          window.Blinko.toast.error(local('No tags suggested.', 'לא נמצאו תגיות מתאימות.'));
          return;
        }
        window.Blinko.toast.success(local('Tags: ', 'תגיות: ') + tags.join(' · '));
      } catch (err) {
        window.Blinko.toast.error(local('Auto-tag failed: ', 'הצעת התגיות נכשלה: ') + (err as Error).message);
      }
    },
  });

  // ── Copy Note Content menu item ────────────────────────────────────
  add({
    name: 'copy-note-content',
    label: local('📋 Copy as Markdown', '📋 העתקה כ־Markdown'),
    icon: 'material-symbols:content-copy',
    onClick: async (note: Note) => {
      const s = aiPostService.getSettings();
      if (!s.enableCopyMenu) return;
      try {
        await aiPostService.copyNoteContent(note);
        window.Blinko.toast.success(local('📋 Copied to clipboard!', '📋 הועתק ללוח'));
      } catch (err) {
        window.Blinko.toast.error(local('Copy failed: ', 'ההעתקה נכשלה: ') + (err as Error).message);
      }
    },
  });

  // ── Export Note as Markdown menu item ─────────────────────────────
  add({
    name: 'export-note-md',
    label: local('⬇️ Export as .md', '⬇️ ייצוא לקובץ Markdown'),
    icon: 'material-symbols:download',
    onClick: (note: Note) => {
      const s = aiPostService.getSettings();
      if (!s.enableExportMenu) return;
      try {
        aiPostService.exportNoteAsMarkdown(note);
        window.Blinko.toast.success(local('⬇️ Note exported!', '⬇️ הורדת הפתק התחילה'));
      } catch {
        window.Blinko.toast.error(local('Export failed', 'הייצוא נכשל'));
      }
    },
  });
}
