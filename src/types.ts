export interface UIUXSettings {
  mobileView: boolean;
  // Typography
  compactDatetime: boolean;
  datetimeFontSize: number;
  noteLineHeight: number;
  toolbarIconSize: number;

  // Navigation & Interactions
  singleTapOpenNote: boolean;
  /**
   * Open the editor when a card is clicked, instead of the read-only detail
   * overlay.
   *
   * Blinko opens `div.fixed.inset-0.z-[9999] > … > div.w-full.mx-auto.px-4`
   * (a read-only render) on a single click, and `#global-editor` on a double
   * click. Most clicks on a note are the start of an edit, so the double click
   * is the one worth having on the single click.
   */
  cardClickOpensEditor: boolean;
  backButtonClosesNote: boolean;
  tapOutsideClosesNote: boolean;
  interceptAIErrors: boolean;

  // Accessibility
  reduceMotion: boolean;
  highContrast: boolean;
  focusIndicators: boolean;

  // Touch / Mobile
  minTouchTargets: boolean;
  touchTargetSize: number;

  // Layout
  compactMode: boolean;
  cardBorderRadius: number;
  shadowIntensity: 'none' | 'subtle' | 'normal' | 'strong';
  reduceVerticalSpacing: boolean;
  noteListPadding: number;

  // Toolbar
  showToolbarLabels: boolean;
  mobileToolbarIconSize: number;

  // Internal — settings schema version for migration
  _settingsVersion?: number;
}

export const DEFAULT_UIUX_SETTINGS: UIUXSettings = {
  mobileView: false,
  compactDatetime: true,
  datetimeFontSize: 12,
  noteLineHeight: 1.5,
  toolbarIconSize: 16,
  singleTapOpenNote: true,
  cardClickOpensEditor: true,
  backButtonClosesNote: true,
  tapOutsideClosesNote: true,
  interceptAIErrors: true,
  reduceMotion: true,
  highContrast: false,
  focusIndicators: true,
  minTouchTargets: false,
  touchTargetSize: 48,
  compactMode: false,
  cardBorderRadius: 8,
  shadowIntensity: 'normal',
  reduceVerticalSpacing: false,
  noteListPadding: 12,
  showToolbarLabels: false,
  mobileToolbarIconSize: 24,
  _settingsVersion: 2,
};

// ─── AI Post Processing ───────────────────────────────────────────────────────

export const DEFAULT_AI_POST_PROMPT = `User's note to restructure:
"
{note}
"

# Instructions
Act as the Blinko Note Assistant. Analyze and enhance the user's note while strictly preserving the original language (English, Hebrew, or Mixed) and the original meaning (do not translate; do not change intent).

## **Output Structure:**
1. **# Title**: Concise and descriptive (H1).
2. **> Summary**: One-sentence executive summary (Blockquote).
3. **Body**: Refine structure (Markdown), fix grammar and typos. **Crucially**, maintain the original intent and meaning, and avoid unnecessary elaboration.
4. **### Action Items**: List actionable tasks as \`- [ ] ...\` (if none are present, write \`- [ ] None\`).
5. **Links**: Only when relevant, add links (Markdown format). Do not invent URLs—only include links provided by the user or clearly identifiable official sources.
6. **Tags**: Generate exactly 3 tags, one from each category below (output as hashtags, each on its own line).

## **Operational Instructions**
1. **Visualization**: Throughout the new note add relevant Markdown formatting and add relevant emojis to improve scanability and visual appearance (avoid overuse).
2. **Backup Original User Content:**
   A) Add the original user's content as a separate comment inside a code block.
   B) Also add the same original user's content again at the bottom of the restructured note inside a code block.
3. Preserve the original language and include relevant topic tags.`;

export interface AIPostSettings {
  /** Show "Rerun AI Processing" in the note right-click / three-dot menu */
  enabled: boolean;
  /** Show "AI Auto-Tag" shortcut in the menu */
  enableAutoTagMenu: boolean;
  /** Show "Copy Note as Markdown" in the menu */
  enableCopyMenu: boolean;
  /** Show "Export Note as .md" in the menu */
  enableExportMenu: boolean;
  /** The prompt template – supports {note} and {tags} variables */
  customPrompt: string;
  /** When true, show a preview dialog before overwriting the note */
  showPreviewBeforeApply: boolean;
  /** Blinko instance base URL for REST API v1 (no trailing slash), e.g. "https://blinko.example.com" */
  blinkoApiUrl: string;
  /** Bearer token from Blinko Settings → API Keys */
  blinkoApiToken: string;
}

export const DEFAULT_AI_POST_SETTINGS: AIPostSettings = {
  enabled: true,
  enableAutoTagMenu: true,
  enableCopyMenu: true,
  enableExportMenu: true,
  customPrompt: DEFAULT_AI_POST_PROMPT,
  showPreviewBeforeApply: true,
  blinkoApiUrl: '',
  blinkoApiToken: '',
};
