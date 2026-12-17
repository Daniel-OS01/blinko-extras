/// <reference types="systemjs" />
import { render } from 'preact';
import plugin from '../plugin.json';
import { ExtrasSettings } from './setting';
import { UIUXService } from './services/uiuxService';
import { AIPostService } from './services/aiPostService';
import { mountEnhancements } from './services/enhancements';
import './assets/styles/Blinko-UIUX.css';

System.register([], exports => ({
  execute() {
    exports('default', class Extras {
      private ui = new UIUXService();
      private ai = new AIPostService();
      private unmount?: () => void;
      withSettingPanel = true;

      constructor() {
        Object.assign(this, plugin);
      }

      async init() {
        this.unmount ??= mountEnhancements('extras', this.ui, this.ai);
      }

      renderSettingPanel = () => {
        const container = document.createElement('div');
        render(<ExtrasSettings uiuxService={this.ui} aiPostService={this.ai} />, container);
        return container;
      };

      destroy() {
        this.unmount?.();
        this.unmount = undefined;
      }
    });
  },
}));
