import { hasPlusControls } from './services/blinkoDom';
import { useState } from 'preact/hooks';
import { UIUXSettings, DEFAULT_AI_POST_PROMPT } from './types';
import { UIUXService } from './services/uiuxService';
import { AIPostService, resolveBlinkoBaseUrl } from './services/aiPostService';

export function ExtrasSettings({ uiuxService, aiPostService }: {
  uiuxService: UIUXService;
  aiPostService: AIPostService;
}) {
  const native = hasPlusControls();
  const he = document.documentElement.lang.split('-')[0] === 'he';
  const darkMode = document.documentElement.classList.contains('dark') ||
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const [activeTab, setActiveTab] = useState<'uiux' | 'aipost'>('uiux');
  const [uiuxSubTab, setUIUXSubTab] = useState<'typography' | 'navigation' | 'accessibility' | 'layout'>('typography');
  const [uiuxSettings, setUIUXSettings] = useState(() => uiuxService.getSettings());
  const [aiPostSettings, setAIPostSettings] = useState(() => aiPostService.getSettings());
  const [aiPostTestResult, setAIPostTestResult] = useState('');
  const [aiPostTesting, setAIPostTesting] = useState(false);
  const [apiConnTestResult, setApiConnTestResult] = useState('');
  const [apiConnTesting, setApiConnTesting] = useState(false);
  const [showApiToken, setShowApiToken] = useState(false);

  const saveUIUX = (partial: Partial<UIUXSettings>) => {
    uiuxService.updateSettings(partial);
    setUIUXSettings(uiuxService.getSettings());
    window.Blinko?.toast?.success(he ? 'ההגדרות עודכנו' : 'UI/UX settings updated');
  };

  return (
    <div style={{ padding: '16px', maxHeight: '75vh', overflowY: 'auto' }}>
      <h2>Blinko Extras</h2>
      <div style={{ display: 'flex', gap: '1rem', marginBlock: '1rem' }}>
        <button aria-pressed={activeTab === 'uiux'} onClick={() => setActiveTab('uiux')}>{he ? 'פריסה וניווט' : 'Layout and navigation'}</button>
        <button aria-pressed={activeTab === 'aipost'} onClick={() => setActiveTab('aipost')}>{he ? 'פעולות בפתקים ו־AI' : 'Note actions and AI'}</button>
      </div>
      {activeTab === 'uiux' && (
        <div>
          <label>
            <input type="checkbox" checked={uiuxSettings.mobileView}
              onChange={e => saveUIUX({ mobileView: e.currentTarget.checked })} />
            {he ? 'תצוגה לנייד (צמצום גלילה אופקית והוספת שוליים לפתקים)' : 'Mobile view (limit horizontal scrolling and pad notes)'}
          </label>
          {/* Sub-tab bar */}
          <div role="tablist" aria-label="UI/UX Sub-tabs" style={{ display: 'flex', gap: '4px', marginBottom: '20px', flexWrap: 'wrap' }}>
            {(
              [
                { id: 'typography',   emoji: '🔤', label: he ? 'טיפוגרפיה' : 'Typography'   },
                { id: 'navigation',   emoji: '🧭', label: he ? 'ניווט' : 'Navigation'   },
                { id: 'accessibility',emoji: '♿', label: he ? 'נגישות' : 'Accessibility' },
                { id: 'layout',       emoji: '📐', label: he ? 'פריסה' : 'Layout'       },
              ] as const
            ).map(({ id, emoji, label }) => (
              <button
                key={id}
                role="tab"
                aria-selected={uiuxSubTab === id}
                onClick={() => setUIUXSubTab(id)}
                style={{
                  padding: '7px 14px',
                  border: `1px solid ${uiuxSubTab === id ? '#28a745' : '#ccc'}`,
                  borderRadius: '20px',
                  background: uiuxSubTab === id ? '#28a745' : 'transparent',
                  color: uiuxSubTab === id ? '#fff' : (darkMode ? '#ccc' : '#555'),
                  cursor: 'pointer',
                  fontWeight: uiuxSubTab === id ? '600' : '400',
                  fontSize: '13px',
                  transition: 'all 0.15s',
                }}
              >
                <span aria-hidden="true">{emoji}</span> {label}
              </button>
            ))}
          </div>

          {/* ── TYPOGRAPHY ── */}
          {uiuxSubTab === 'typography' && (
            <div style={{ display: 'grid', gap: '20px' }}>

              {/* Compact datetime */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.compactDatetime}
                    onChange={e => saveUIUX({ compactDatetime: (e.target as HTMLInputElement).checked })}
                  />
                  <span>{he ? '📅 תאריך ושעה בתצוגה מצומצמת' : '📅 Compact Date/Time Display'}</span>
                </label>
                <p style={{ margin: '0 0 10px 28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Fixes the "2 hours ago" multi-row timestamp on mobile — forces it onto a single row.
                </p>
                {uiuxSettings.compactDatetime && (
                  <div style={{ marginInlineStart: '28px' }}>
                    <label style={{ fontSize: '13px', fontWeight: '500', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span>Font size: {uiuxSettings.datetimeFontSize}px</span>
                    </label>
                    <input
                      type="range" min="9" max="16" step="1"
                      value={uiuxSettings.datetimeFontSize}
                      onInput={e => saveUIUX({ datetimeFontSize: parseInt((e.target as HTMLInputElement).value) })}
                      style={{ width: '100%' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: darkMode ? '#888' : '#999' }}>
                      <span>9px</span><span>16px</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Line height */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ fontSize: '14px', fontWeight: '600', display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span>📏 Note Body Line Height: {uiuxSettings.noteLineHeight.toFixed(1)}</span>
                </label>
                <p style={{ margin: '0 0 10px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Adjusts line spacing in note content. Higher values improve readability for dense text.
                </p>
                <input
                  type="range" min="1.0" max="2.5" step="0.1"
                  value={uiuxSettings.noteLineHeight}
                  onInput={e => saveUIUX({ noteLineHeight: parseFloat((e.target as HTMLInputElement).value) })}
                  style={{ width: '100%' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: darkMode ? '#888' : '#999' }}>
                  <span>1.0 (tight)</span><span>2.5 (spacious)</span>
                </div>
              </div>

              {/* Toolbar icon size */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ fontSize: '14px', fontWeight: '600', display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span>🔧 Editor Toolbar Icon Size: {uiuxSettings.toolbarIconSize}px</span>
                </label>
                <p style={{ margin: '0 0 10px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Resize the B/I/S/link icons in the note editor formatting toolbar.
                </p>
                <input
                  type="range" min="12" max="28" step="2"
                  value={uiuxSettings.toolbarIconSize}
                  onInput={e => saveUIUX({ toolbarIconSize: parseInt((e.target as HTMLInputElement).value) })}
                  style={{ width: '100%' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: darkMode ? '#888' : '#999' }}>
                  <span>12px (small)</span><span>28px (large)</span>
                </div>
              </div>

              {/* Mobile bottom-bar icon size */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ fontSize: '14px', fontWeight: '600', display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span>📱 Mobile Bottom-Bar Icon Size: {uiuxSettings.mobileToolbarIconSize}px</span>
                </label>
                <p style={{ margin: '0 0 10px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Controls the ⚡ # 🔗 🏷️ ✏️ icons in the bottom action bar on mobile.
                </p>
                <input
                  type="range" min="16" max="36" step="2"
                  value={uiuxSettings.mobileToolbarIconSize}
                  onInput={e => saveUIUX({ mobileToolbarIconSize: parseInt((e.target as HTMLInputElement).value) })}
                  style={{ width: '100%' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: darkMode ? '#888' : '#999' }}>
                  <span>16px</span><span>36px</span>
                </div>
              </div>

              {/* Toolbar labels */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.showToolbarLabels}
                    onChange={e => saveUIUX({ showToolbarLabels: (e.target as HTMLInputElement).checked })}
                  />
                  <span>{he ? '🏷️ הצגת תוויות בסרגל הכלים' : '🏷️ Show Text Labels on Toolbar Icons'}</span>
                </label>
                <p style={{ margin: '6px 0 0 28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Displays a small text label beneath toolbar icon buttons (requires icons to carry a data-label attribute).
                </p>
              </div>

            </div>
          )}

          {/* ── NAVIGATION ── */}
          {uiuxSubTab === 'navigation' && (
            <div style={{ display: 'grid', gap: '20px' }}>

              {native ? <p>{he
                ? 'Blinko Plus מנהלת פתיחת פתקים וכתבות, חזרה וסגירה בלחיצה בחוץ כדי להגן על טיוטות.'
                : 'Blinko Plus handles opening notes and articles, Back and outside clicks to protect drafts.'}</p> : <>
              {/* Single-tap open */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.singleTapOpenNote}
                    onChange={e => saveUIUX({ singleTapOpenNote: (e.target as HTMLInputElement).checked })}
                  />
                  <span>☝️ Single-Tap to Open Notes</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Standardizes all note types (Blinko &amp; Blinko Article) to open with a single tap/click.
                  Resolves the inconsistency where Blinko notes required a double-tap while articles opened on single tap.
                </p>
                <div style={{ margin: '10px 0 0', marginInlineStart: '28px', padding: '8px 12px', borderRadius: '6px', background: darkMode ? '#2c3e50' : '#fff3cd', border: '1px solid #ffc107', fontSize: '12px', color: darkMode ? '#ffd' : '#856404' }}>
                  ⚠️ This attaches a JavaScript listener that monitors the DOM for note cards.
                  If a card is already interactive (e.g. Blinko Article), the handler is a no-op.
                </div>
              </div>

              {/* Click opens the editor */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.cardClickOpensEditor}
                    onChange={e => saveUIUX({ cardClickOpensEditor: (e.target as HTMLInputElement).checked })}
                  />
                  <span>✏️ Click Opens the Editor</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Opens the editor when a note is clicked, instead of the read-only view.
                  Blinko opens the read-only view on a single click and the editor on a double click,
                  so every edit used to start with two clicks. Turn this off to keep the read-only view.
                </p>
                <div style={{ margin: '10px 0 0', marginInlineStart: '28px', padding: '8px 12px', borderRadius: '6px', background: darkMode ? '#2c3e50' : '#e8f4fd', border: '1px solid #17a2b8', fontSize: '12px', color: darkMode ? '#cde' : '#0c5460' }}>
                  ℹ️ Requires <strong>Single-Tap to Open Notes</strong> above.
                </div>
              </div>

              {/* Back button closes note */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.backButtonClosesNote}
                    onChange={e => saveUIUX({ backButtonClosesNote: (e.target as HTMLInputElement).checked })}
                  />
                  <span>⬅️ Android Back Button Closes Note</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Intercepts the hardware back button / gesture navigation on Android to close the currently
                  expanded note instead of navigating to a previous section or exiting the app.
                  Uses the History API — pushes a dummy state when a note overlay is open.
                </p>
                <div style={{ margin: '10px 0 0', marginInlineStart: '28px', padding: '8px 12px', borderRadius: '6px', background: darkMode ? '#2c3e50' : '#d1ecf1', border: '1px solid #bee5eb', fontSize: '12px', color: darkMode ? '#9cf' : '#0c5460' }}>
                  ℹ️ Also applies a stronger CSS visual for the close (×) button when an overlay is open.
                </div>
              </div>

              {/* Tap outside to close note */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.tapOutsideClosesNote}
                    onChange={e => saveUIUX({ tapOutsideClosesNote: (e.target as HTMLInputElement).checked })}
                  />
                  <span>👆 Tap Outside to Close Note</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Tap a note backdrop to dismiss a preview. For active editors, busy notes or
                  confirmation dialogs, use Blinko’s own save and close controls.
                </p>
                <div style={{ margin: '10px 0 0', marginInlineStart: '28px', padding: '8px 12px', borderRadius: '6px', background: darkMode ? '#2c3e50' : '#fff3cd', border: '1px solid #ffc107', fontSize: '12px', color: darkMode ? '#ffd' : '#856404' }}>
                  ⚠️ Uses a capture-phase mousedown listener. Disable if it interferes with other
                  interactive overlays or drag-and-drop interactions.
                </div>
              </div>

              </>}
              {/* AI 401 error interceptor */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.interceptAIErrors}
                    onChange={e => saveUIUX({ interceptAIErrors: (e.target as HTMLInputElement).checked })}
                  />
                  <span>{he ? '🤖 הסבר על שגיאות הזדהות בשירותי AI' : '🤖 AI Error Guidance (401 Intercept)'}</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  {he ? 'הצגת הודעה אם Blinko דוחה בקשת AI בגלל בעיית הזדהות.'
                    : 'Show a sign-in or access token reminder when Blinko rejects an AI request with a 401 error.'}
                </p>
                <div style={{ margin: '10px 0 0', marginInlineStart: '28px', padding: '8px 12px', borderRadius: '6px', background: darkMode ? '#1a1a2e' : '#e8f4f8', border: '1px solid #17a2b8', fontSize: '12px', color: darkMode ? '#9cf' : '#0c5460' }}>
                  ℹ️ The interceptor wraps <code>window.fetch</code> — it only adds a toast notification and
                  never modifies requests or responses.
                </div>
              </div>

            </div>
          )}

          {/* ── ACCESSIBILITY ── */}
          {uiuxSubTab === 'accessibility' && (
            <div style={{ display: 'grid', gap: '20px' }}>

              {native ? <p>{he
                ? 'אפשר לשנות את מהירות האנימציות או לכבות אותן בהעדפות של Blinko Plus.'
                : 'Choose Normal, Fast or Off in Blinko Plus preferences under Animation speed.'}</p> : (
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.reduceMotion}
                    onChange={e => saveUIUX({ reduceMotion: (e.target as HTMLInputElement).checked })}
                  />
                  <span>🎭 Reduce / Disable Animations</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Sets all CSS animation and transition durations to 0.01 ms. Recommended for users with
                  vestibular disorders, motion sensitivity, or performance-constrained devices.
                  The OS-level <code>prefers-reduced-motion</code> media query is always respected regardless.
                </p>
              </div>

              )}
              {/* Min touch targets */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.minTouchTargets}
                    onChange={e => saveUIUX({ minTouchTargets: (e.target as HTMLInputElement).checked })}
                  />
                  <span>{he ? '👆 הגדלת אזורי הלחיצה' : '👆 Enforce Minimum Touch Targets'}</span>
                </label>
                <p style={{ margin: '0 0 10px 28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Applies a minimum tap area to all interactive elements. Complies with WCAG 2.5.5 and
                  Material Design's 48 dp guideline. Fixes undersized buttons on mobile.
                </p>
                {uiuxSettings.minTouchTargets && (
                  <div style={{ marginInlineStart: '28px' }}>
                    <label style={{ fontSize: '13px', fontWeight: '500', display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span>Target size: {uiuxSettings.touchTargetSize}px</span>
                    </label>
                    <input
                      type="range" min="36" max="64" step="4"
                      value={uiuxSettings.touchTargetSize}
                      onInput={e => saveUIUX({ touchTargetSize: parseInt((e.target as HTMLInputElement).value) })}
                      style={{ width: '100%' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: darkMode ? '#888' : '#999' }}>
                      <span>36px</span><span>64px</span>
                    </div>
                  </div>
                )}
              </div>

              {/* High contrast */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.highContrast}
                    onChange={e => saveUIUX({ highContrast: (e.target as HTMLInputElement).checked })}
                  />
                  <span>{he ? '🔆 ניגודיות גבוהה' : '🔆 High Contrast Mode'}</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Boosts colour contrast by 35% using CSS filter. Improves readability for low-vision users.
                </p>
              </div>

              {/* Focus indicators */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.focusIndicators}
                    onChange={e => saveUIUX({ focusIndicators: (e.target as HTMLInputElement).checked })}
                  />
                  <span>{he ? '⌨️ הדגשת המיקוד בניווט במקלדת' : '⌨️ Always-Visible Focus Rings'}</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Shows a blue outline around the focused element for keyboard navigation.
                  Important for accessibility compliance (WCAG 2.4.7).
                </p>
              </div>

            </div>
          )}

          {/* ── LAYOUT ── */}
          {uiuxSubTab === 'layout' && (
            <div style={{ display: 'grid', gap: '20px' }}>

              {/* Compact mode */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.compactMode}
                    onChange={e => saveUIUX({ compactMode: (e.target as HTMLInputElement).checked })}
                  />
                  <span>{he ? '📦 תצוגה צפופה' : '📦 Compact Layout Mode'}</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Reduces padding and spacing across cards, toolbars, and paragraphs for higher information density.
                  Ideal for power users on larger screens.
                </p>
              </div>

              {/* Card border-radius */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ fontSize: '14px', fontWeight: '600', display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span>🔲 Card Border Radius: {uiuxSettings.cardBorderRadius}px</span>
                </label>
                <p style={{ margin: '0 0 10px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Controls how rounded the note card corners appear. 0 = sharp, 16 = very rounded.
                </p>
                <input
                  type="range" min="0" max="20" step="2"
                  value={uiuxSettings.cardBorderRadius}
                  onInput={e => saveUIUX({ cardBorderRadius: parseInt((e.target as HTMLInputElement).value) })}
                  style={{ width: '100%' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: darkMode ? '#888' : '#999' }}>
                  <span>0 (sharp)</span><span>20 (rounded)</span>
                </div>
              </div>

              {/* Shadow intensity */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>
                  🌑 Card Shadow Intensity
                </label>
                <p style={{ margin: '0 0 12px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Controls the depth / elevation of note cards.
                </p>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {(['none', 'subtle', 'normal', 'strong'] as const).map(level => (
                    <button
                      key={level}
                      onClick={() => saveUIUX({ shadowIntensity: level })}
                      style={{
                        padding: '7px 16px',
                        border: `2px solid ${uiuxSettings.shadowIntensity === level ? '#007bff' : '#ccc'}`,
                        borderRadius: '6px',
                        background: uiuxSettings.shadowIntensity === level ? '#007bff' : 'transparent',
                        color: uiuxSettings.shadowIntensity === level ? '#fff' : (darkMode ? '#ccc' : '#555'),
                        cursor: 'pointer',
                        fontWeight: uiuxSettings.shadowIntensity === level ? '600' : '400',
                        textTransform: 'capitalize',
                        fontSize: '13px',
                      }}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reduce vertical spacing */}
              <div style={{ padding: '16px', border: '1px solid #ddd', borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', cursor: 'pointer', marginBottom: '6px' }}>
                  <input
                    type="checkbox"
                    checked={uiuxSettings.reduceVerticalSpacing}
                    onChange={e => saveUIUX({ reduceVerticalSpacing: (e.target as HTMLInputElement).checked })}
                  />
                  <span>{he ? '↕️ צמצום המרווח האנכי' : '↕️ Reduce Vertical Spacing'}</span>
                </label>
                <p style={{ margin: 0, marginInlineStart: '28px', fontSize: '12px', color: darkMode ? '#aaa' : '#666' }}>
                  Reduces top and bottom padding/margin on note cards, the note list, and page-level
                  containers to maximize screen real estate — especially useful on mobile.
                </p>
                {uiuxSettings.reduceVerticalSpacing && (
                  <div style={{ margin: '12px 0 0 28px' }}>
                    <label style={{ fontSize: '13px', fontWeight: '600', display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span>{he ? 'שוליים ברשימות ובכרטיסים' : 'List / Card Padding'}</span>
                      <span style={{ color: '#007bff' }}>{uiuxSettings.noteListPadding}px</span>
                    </label>
                    <input
                      type="range" min="0" max="20" step="2"
                      value={uiuxSettings.noteListPadding}
                      onInput={e => saveUIUX({ noteListPadding: parseInt((e.target as HTMLInputElement).value) })}
                      style={{ width: '100%' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: darkMode ? '#888' : '#999', marginTop: '4px' }}>
                      <span>0 (no padding)</span><span>20 (default)</span>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ── UX AUDIT ── */}

        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          AI POST PROCESSING TAB
      ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'aipost' && (
        <div style={{ display: 'grid', gap: '20px' }}>

          {/* Header */}
          <div style={{ padding: '16px', border: '2px solid #6f42c1', borderRadius: '8px', background: darkMode ? '#1a1a2e' : '#f8f0ff' }}>
            <h3 style={{ margin: '0 0 8px 0', color: '#6f42c1', fontSize: '15px' }}>🤖 AI Post Processing — Context Menu Actions</h3>
            <p style={{ margin: 0, fontSize: '12px', color: darkMode ? '#bbb' : '#555', lineHeight: '1.6' }}>
              Four new items are injected into the note right-click / three-dot menu.
              Toggle each item on/off below and customise the AI prompt template.
              The <strong>Rerun AI Processing</strong> action works even when Blinko's built-in
              "AI Post Processing" auto-trigger is disabled in Settings.
            </p>
          </div>

          {/* Menu item toggles */}
          <div style={{ padding: '16px', border: `1px solid ${darkMode ? '#444' : '#ddd'}`, borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
            <h4 style={{ margin: '0 0 14px', color: darkMode ? '#fff' : '#333', fontSize: '13px' }}>Context Menu Items</h4>
            {([
              { key: 'enabled',           emoji: '🤖', label: 'Rerun AI Processing',  desc: 'Runs your full AI prompt on an existing note and offers a preview before saving.' },
              { key: 'enableAutoTagMenu', emoji: '🏷️', label: 'AI Auto-Tag',           desc: 'Suggests tags for the note using Blinko\'s built-in ai.autoTag endpoint.' },
              { key: 'enableCopyMenu',    emoji: '📋', label: 'Copy as Markdown',       desc: 'Copies raw note content (Markdown) to the clipboard.' },
              { key: 'enableExportMenu',  emoji: '⬇️', label: 'Export as .md',          desc: 'Downloads the note as a Markdown file.' },
            ] as const).map(({ key, emoji, label, desc }) => (
              <div key={key} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '14px', paddingBottom: '14px', borderBottom: `1px solid ${darkMode ? '#444' : '#eee'}` }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: darkMode ? '#ddd' : '#222' }}><span aria-hidden="true">{emoji}</span> {label}</div>
                  <div style={{ fontSize: '11px', color: darkMode ? '#999' : '#666', marginTop: '2px' }}>{desc}</div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', flexShrink: 0 }}>
                  <input
                    type="checkbox"
                    checked={aiPostSettings[key] as boolean}
                    onChange={(e) => {
                      const val = (e.target as HTMLInputElement).checked;
                      const updated = { ...aiPostSettings, [key]: val };
                      aiPostService.save({ [key]: val });
                      setAIPostSettings(updated);
                      // keep the global instance in sync
                    }}
                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#6f42c1' }}
                  />
                  <span style={{ fontSize: '12px', color: darkMode ? '#aaa' : '#555' }}>
                    {aiPostSettings[key] ? 'Enabled' : 'Disabled'}
                  </span>
                </label>
              </div>
            ))}
          </div>

          {/* Preview toggle */}
          <div style={{ padding: '16px', border: `1px solid ${darkMode ? '#444' : '#ddd'}`, borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: '600', color: darkMode ? '#ddd' : '#222' }}><span aria-hidden="true">👁️</span> Show preview before applying</div>
                <div style={{ fontSize: '11px', color: darkMode ? '#999' : '#666', marginTop: '3px' }}>
                  When enabled, the AI result is shown in a dialog so you can review it before overwriting the note.
                  When disabled, the note is updated immediately (no undo in v1).
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', flexShrink: 0 }}>
                <input
                  type="checkbox"
                  checked={aiPostSettings.showPreviewBeforeApply}
                  onChange={(e) => {
                    const val = (e.target as HTMLInputElement).checked;
                    const updated = { ...aiPostSettings, showPreviewBeforeApply: val };
                    aiPostService.save({ showPreviewBeforeApply: val });
                    setAIPostSettings(updated);
                  }}
                  style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#6f42c1' }}
                />
                <span style={{ fontSize: '12px', color: darkMode ? '#aaa' : '#555' }}>
                  {aiPostSettings.showPreviewBeforeApply ? 'Preview on' : 'Auto-apply'}
                </span>
              </label>
            </div>
          </div>

          {/* Prompt editor */}
          <div style={{ padding: '16px', border: `1px solid ${darkMode ? '#444' : '#ddd'}`, borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
            <h4 style={{ margin: '0 0 6px', color: darkMode ? '#fff' : '#333', fontSize: '13px' }}>📝 AI Prompt Template</h4>
            <p style={{ margin: '0 0 10px', fontSize: '11px', color: darkMode ? '#999' : '#666' }}>
              Available variables: <code style={{ background: darkMode ? '#444' : '#eee', padding: '1px 5px', borderRadius: '3px' }}>{'{note}'}</code> — note content &nbsp;·&nbsp;
              <code style={{ background: darkMode ? '#444' : '#eee', padding: '1px 5px', borderRadius: '3px' }}>{'{tags}'}</code> — current tags
            </p>
            <textarea
              value={aiPostSettings.customPrompt}
              onChange={(e) => {
                const val = (e.target as HTMLTextAreaElement).value;
                setAIPostSettings(prev => ({ ...prev, customPrompt: val }));
              }}
              style={{
                width: '100%',
                height: '320px',
                padding: '10px',
                border: `1px solid ${darkMode ? '#555' : '#ccc'}`,
                borderRadius: '6px',
                resize: 'vertical',
                fontFamily: 'monospace',
                fontSize: '11px',
                lineHeight: '1.6',
                background: darkMode ? '#1e1e1e' : '#fff',
                color: darkMode ? '#e0e0e0' : '#222',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  aiPostService.save({ customPrompt: aiPostSettings.customPrompt });
                  window.Blinko?.toast?.success('✅ Prompt saved!');
                }}
                style={{ background: '#6f42c1', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
              >
                💾 Save Prompt
              </button>
              <button
                onClick={() => {
                  setAIPostSettings(prev => ({ ...prev, customPrompt: DEFAULT_AI_POST_PROMPT }));
                  aiPostService.save({ customPrompt: DEFAULT_AI_POST_PROMPT });
                  window.Blinko?.toast?.success('Prompt reset to default.');
                }}
                style={{ background: darkMode ? '#555' : '#e0e0e0', color: darkMode ? '#fff' : '#333', border: 'none', padding: '8px 16px', borderRadius: '5px', cursor: 'pointer', fontSize: '12px' }}
              >
                🔄 Reset to Default
              </button>
            </div>
          </div>

          {/* Test runner */}
          <div style={{ padding: '16px', border: `1px solid ${darkMode ? '#444' : '#ddd'}`, borderRadius: '8px', background: darkMode ? '#333' : '#fafafa' }}>
            <h4 style={{ margin: '0 0 10px', color: darkMode ? '#fff' : '#333', fontSize: '13px' }}>🧪 Test on Sample Note</h4>
            <p style={{ margin: '0 0 10px', fontSize: '11px', color: darkMode ? '#999' : '#666' }}>
              Sends the prompt with a sample note to the AI and shows the result below.
              Requires a configured AI provider in Blinko settings.
            </p>
            <button
              aria-disabled={aiPostTesting}
              title={aiPostTesting ? "Processing sample note..." : "Test AI prompt on a sample note"}
              onClick={async () => {
                if (aiPostTesting) return;
                setAIPostTesting(true);
                setAIPostTestResult('');
                try {
                  const sampleNote = { content: 'Bought groceries. Need to call mom. Fix the lamp. Meeting tomorrow 9am re: budget.', tags: [] };
                  const result = await aiPostService.runPostProcessing(sampleNote);
                  setAIPostTestResult(result || '(empty response)');
                } catch (err) {
                  setAIPostTestResult('Error: ' + (err as Error).message);
                } finally {
                  setAIPostTesting(false);
                }
              }}
              style={{ background: aiPostTesting ? '#888' : '#6f42c1', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: '5px', cursor: aiPostTesting ? 'wait' : 'pointer', fontSize: '12px', fontWeight: '600' }}
            >
              {aiPostTesting ? <><span aria-hidden="true">⏳</span> Processing…</> : <><span aria-hidden="true">🧪</span> Run Test</>}
            </button>
            {aiPostTestResult && (
              <pre style={{ marginTop: '14px', padding: '12px', background: darkMode ? '#1e1e1e' : '#f4f4f4', borderRadius: '6px', fontSize: '11px', lineHeight: '1.6', overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: darkMode ? '#ddd' : '#222', maxHeight: '300px', overflowY: 'auto' }}>
                {aiPostTestResult}
              </pre>
            )}
          </div>

          {/* API Connection */}
          <div style={{ padding: '16px', border: `1px solid ${darkMode ? '#555' : '#ccc'}`, borderRadius: '8px', background: darkMode ? '#1a1a2e' : '#f9f9ff' }}>
            <h4 style={{ margin: '0 0 6px 0', fontSize: '13px', color: darkMode ? '#c9b0ff' : '#5a2d9b' }}>🔗 API Connection (Optional)</h4>
            <p style={{ margin: '0 0 12px 0', fontSize: '11px', color: darkMode ? '#aaa' : '#555', lineHeight: '1.6' }}>
              When the plugin runs inside a signed-in Blinko tab it reuses the app's own session
              token automatically, and nothing here is needed. Configure these only as a fallback —
              if AI actions or note saves fail with a 401 while signed in, or when running the
              plugin outside a session.
              Find your token at: <strong>Blinko → Settings → API Keys</strong>.
            </p>

            {/* Blinko Instance URL */}
            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', marginBottom: '4px', color: darkMode ? '#ccc' : '#333' }}>
                Blinko Instance URL
              </label>
              <input
                type="text"
                placeholder="https://blinko.example.com"
                value={aiPostSettings.blinkoApiUrl}
                onChange={(e) => {
                  const val = (e.target as HTMLInputElement).value;
                  const updated = { ...aiPostSettings, blinkoApiUrl: val };
                  setAIPostSettings(updated);
                  aiPostService.save({ blinkoApiUrl: val });
                }}
                style={{ width: '100%', padding: '7px 10px', borderRadius: '5px', border: `1px solid ${darkMode ? '#555' : '#ccc'}`, background: darkMode ? '#222' : '#fff', color: darkMode ? '#eee' : '#222', fontSize: '12px', boxSizing: 'border-box' }}
              />
              <p style={{ margin: '4px 0 0 0', fontSize: '10px', color: darkMode ? '#999' : '#666' }}>
                Instance root only — any <code>/api</code>, <code>/v1</code>, <code>/mcp</code> or
                <code>/sse</code> suffix is ignored.
                {aiPostSettings.blinkoApiUrl && resolveBlinkoBaseUrl(aiPostSettings.blinkoApiUrl) !== aiPostSettings.blinkoApiUrl.trim().replace(/\/$/, '') && (
                  <> Will use: <strong>{resolveBlinkoBaseUrl(aiPostSettings.blinkoApiUrl) || '(unusable URL)'}</strong></>
                )}
              </p>
            </div>

            {/* Bearer Token */}
            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: '600', marginBottom: '4px', color: darkMode ? '#ccc' : '#333' }}>
                Bearer Token
              </label>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type={showApiToken ? 'text' : 'password'}
                  placeholder="Paste your API token here"
                  value={aiPostSettings.blinkoApiToken}
                  onChange={(e) => {
                    const val = (e.target as HTMLInputElement).value;
                    const updated = { ...aiPostSettings, blinkoApiToken: val };
                    setAIPostSettings(updated);
                    aiPostService.save({ blinkoApiToken: val });
                  }}
                  style={{ flex: 1, padding: '7px 10px', borderRadius: '5px', border: `1px solid ${darkMode ? '#555' : '#ccc'}`, background: darkMode ? '#222' : '#fff', color: darkMode ? '#eee' : '#222', fontSize: '12px' }}
                />
                <button
                  onClick={() => setShowApiToken(v => !v)}
                  style={{ padding: '6px 10px', borderRadius: '5px', border: `1px solid ${darkMode ? '#555' : '#ccc'}`, background: darkMode ? '#333' : '#f0f0f0', cursor: 'pointer', fontSize: '12px', whiteSpace: 'nowrap' }}
                >
                  {showApiToken ? '🙈 Hide' : '👁 Show'}
                </button>
              </div>
            </div>

            {/* Test Connection */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                aria-disabled={apiConnTesting || !aiPostSettings.blinkoApiUrl || !aiPostSettings.blinkoApiToken}
                title={
                  apiConnTesting ? "Testing connection..." :
                  (!aiPostSettings.blinkoApiUrl || !aiPostSettings.blinkoApiToken) ? "Please provide both API URL and Token to test the connection." :
                  "Test your API connection"
                }
                onClick={async () => {
                  if (apiConnTesting || !aiPostSettings.blinkoApiUrl || !aiPostSettings.blinkoApiToken) return;
                  setApiConnTesting(true);
                  setApiConnTestResult('');
                  try {
                    // Delegated to AIPostService so the probe stays in one
                    // place: note/list is POST-only, and a 2xx is not enough
                    // on its own because Blinko serves its SPA as a catch-all.
                    const svc = aiPostService;
                    svc.save({
                      blinkoApiUrl: aiPostSettings.blinkoApiUrl,
                      blinkoApiToken: aiPostSettings.blinkoApiToken,
                    });
                    const result = await svc.testConnection();
                    setApiConnTestResult(result.message);
                  } catch (err: any) {
                    setApiConnTestResult(`❌ Error: ${err?.message ?? String(err)}`);
                  } finally {
                    setApiConnTesting(false);
                  }
                }}
                style={{ background: apiConnTesting || !aiPostSettings.blinkoApiUrl || !aiPostSettings.blinkoApiToken ? '#888' : '#5a2d9b', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '5px', cursor: apiConnTesting || !aiPostSettings.blinkoApiUrl || !aiPostSettings.blinkoApiToken ? 'not-allowed' : 'pointer', fontSize: '12px', fontWeight: '600' }}
              >
                {apiConnTesting ? <><span aria-hidden="true">⏳</span> Testing…</> : <><span aria-hidden="true">🧪</span> Test Connection</>}
              </button>
              {apiConnTestResult && (
                <span style={{ fontSize: '12px', color: apiConnTestResult.startsWith('✅') ? '#22a55a' : '#c0392b' }}>
                  {apiConnTestResult}
                </span>
              )}
            </div>
          </div>

          {/* How it works */}
          <div style={{ padding: '14px 16px', border: `1px solid ${darkMode ? '#3a2a50' : '#d8c8f0'}`, borderRadius: '8px', background: darkMode ? '#1a1228' : '#faf5ff', fontSize: '11px', color: darkMode ? '#bbb' : '#555', lineHeight: '1.7' }}>
            <strong style={{ display: 'block', marginBottom: '6px', color: darkMode ? '#ddd' : '#333' }}>ℹ️ How Rerun AI Processing works</strong>
            1. Right-click any note (or tap ⋮) → <strong>🤖 Rerun AI Processing</strong><br/>
            2. The plugin fills <code>{'{note}'}</code> and <code>{'{tags}'}</code> in your prompt template<br/>
            3. The filled prompt is sent to Blinko's <code>ai.writing</code> endpoint (streaming)<br/>
            4. If "Show preview" is on → a dialog shows the result for review before saving<br/>
            5. On Apply → the note is updated via <code>note.upsert</code><br/>
            <br/>
            <strong>Works independently</strong> of Blinko's built-in "Enable AI Post Processing" toggle —
            you can trigger it on demand even when auto-processing is off.
          </div>

        </div>
      )}
    </div>
  );
}
