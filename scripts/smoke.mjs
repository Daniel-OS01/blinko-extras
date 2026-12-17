// Run after the production build, optionally passing the RTL release/index.js path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GlobalRegistrator } from '@happy-dom/global-registrator';

GlobalRegistrator.register();
function instantiate(path) {
  let Plugin;
  const system = {
    register(_, factory) {
      factory((name, value) => { if (name === 'default') Plugin = value; }).execute();
    },
  };
  new Function('System', readFileSync(path, 'utf8'))(system);
  return new Plugin();
}

const rtl = process.argv[2];
for (const order of rtl ? [['extras'], ['extras', 'rtl'], ['rtl', 'extras']] : [['extras']]) {
  const menus = [];
  delete window.blinkoEnhancementsV1;
  window.Blinko = {
    addToolBarIcon() {}, addRightClickMenu(menu) { menus.push(menu.name); },
    toast: { success() {}, error() {} }, i18n: { addResourceBundle() {}, t: k => k },
  };
  localStorage.clear();
  const original = JSON.stringify({ toolbarIconSize: 22, compactMode: true, _settingsVersion: 2 });
  localStorage.setItem('blinko-uiux-settings', original);
  localStorage.setItem('blinko-ai-post-settings', JSON.stringify({ enableCopyMenu: false, blinkoApiToken: 'fixture' }));
  document.body.innerHTML = '<p dir="rtl">שלום</p><p dir="ltr">Hello</p>';
  const fetchBefore = window.fetch;
  const plugins = {};
  for (const key of order) {
    plugins[key] = instantiate(key === 'rtl' ? rtl : 'release/index.js');
    await plugins[key].init();
  }
  await Bun.sleep(150);
  assert.equal(menus.length, plugins.rtl ? 5 : 4);
  assert.equal(new Set(menus).size, menus.length);
  const registry = window.blinkoEnhancementsV1;
  assert.equal(registry.active, registry.clients.extras);
  const migrated = JSON.parse(localStorage.getItem('blinko-extras-ai-post-settings'));
  assert.equal(migrated.enableCopyMenu, false);
  assert.equal(migrated.blinkoApiToken, '');
  assert.equal(registry.active.ui.getSettings().toolbarIconSize, 22);
  registry.active.ui.updateSettings({ toolbarIconSize: 26 });
  assert.equal(localStorage.getItem('blinko-uiux-settings'), original);
  const panel = plugins.extras.renderSettingPanel();
  assert.ok(panel.textContent.includes('Typography'));
  panel.querySelectorAll('button')[1].click();
  await Bun.sleep(10);
  assert.ok(panel.textContent.includes('Context Menu Items'));
  if (!plugins.rtl) {
    assert.deepEqual([...document.querySelectorAll('p')].map(p => p.dir), ['rtl', 'ltr']);
    assert.equal(document.querySelector('.rtl-toggle-btn'), null);
  }
  plugins[order[0]].destroy();
  if (plugins.rtl) {
    assert.equal(registry.active, registry.clients[order[1]]);
    assert.equal(document.documentElement.style.getPropertyValue('--blinko-icon-size'),
      order[1] === 'rtl' ? '22px' : '26px');
    plugins[order[1]].destroy();
    assert.equal(JSON.parse(localStorage.getItem('blinko-rtl-settings')).enabled, true);
  }
  assert.equal(window.fetch, fetchBefore);
  assert.equal(registry.active, undefined);
  assert.equal(document.querySelector('[data-single-tap]'), null);
  console.log('Passed', order);
}
