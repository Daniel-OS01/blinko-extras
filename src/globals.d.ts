declare const __PLUGIN_VERSION__: string;
interface Window {
  Blinko: {
    addRightClickMenu(menu: { name: string; label: string; icon: string; onClick(note: import('blinko/dist/types/src/server/types').Note): void }): void;
    toast: { success(message: string): void; error(message: string): void };
    showDialog(options: { title: string; size: string; content(): HTMLElement }): void;
    globalRefresh?(): void;
    closeDialog?(): void;
  };
}
