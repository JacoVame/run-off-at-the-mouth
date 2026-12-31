// Single source of truth for the themes. Used by ThemeStyles.astro (CSS) and scripts/check-contrast.mjs (WCAG).
// Keep this file free of non-erasable TypeScript syntax (no enums) so Node can import it directly.

export type ThemeId = 'neon-viola' | 'neon-corallo' | 'ambra';

export interface Theme {
  label: string;
  scheme: 'dark' | 'light';
  bg: string; // page background
  surface: string; // cards, code blocks
  fg: string; // body text
  muted: string; // secondary text
  rule: string; // hairlines
  link: string; // links, focus ring
  hi: string; // highlights
  struct: string; // structure, glow
  glow: string; // soft glow colour (transparent on light)
  // Escher tessellation faces (top, left, right)
  face1: string;
  face2: string;
  face3: string;
  /** 3D cubes (F4c): side faces in shadow, empty "watermark" slots, the floor glow under a scene, and the base the
   *  unselected home columns fade towards: a step towards `muted`, so their walls do not melt into the background,
   *  lighter on dark themes and darker on light ones (author 2026-12-07). */
  cube: { side: string; side2: string; ghost: string; floor: string; dim: string };
  /** CHI5 · the «Strati» block in theme colours (author 2026-12-27, D3): one rock per era from the bottom (cycled if
   *  there are more eras), the gaps between eras, the top surface and its speckle, and one vein colour per entry kind. */
  strata: { layers: string[]; gap: string; top: string; grass: string; kinds: Record<string, string> };
  /** LEGGI3 · the Leggi brain's lines, one colour per lobe in the order of LOBES in src/lib/brain.ts (author
   *  2026-12-28, «B2»: coloured by lobe). Drawn at 78% opacity on the background for the near borders: ≥ 3:1. */
  brain: string[];
  /** LEGGI4 · the neurons of Leggi, one colour per level: the cube tops' colours, moved where they were lost on the
   *  tinted lobes (≥ 3:1, scripts/check-contrast.mjs). */
  cell: [string, string, string];
  // Code (Shiki "css-variables" theme)
  /** RV31D · the looks of the chosen cubes in Esplora, apart from the group colours of the tops: the chosen cube, the
   *  start and the arrival of a path, the cubes between them (and the branches), the linked neighbours; and the outline
   *  of a cube that rose or fell. */
  mark: { chosen: string; start: string; end: string; path: string; near: string; up: string; down: string };
  code: {
    keyword: string;
    string: string;
    func: string;
    constant: string;
    comment: string;
    punct: string;
  };
}

export const THEMES: Record<ThemeId, Theme> = {
  // Dark, violet + yellow + turquoise
  'neon-viola': {
    label: 'Viola',
    scheme: 'dark',
    bg: '#0c0a14',
    surface: '#151227',
    fg: '#ebe8f5',
    muted: '#a39cbf',
    rule: '#2d2750',
    link: '#44dccb', // turquoise
    hi: '#f2d55c', // yellow
    struct: '#a98cff', // violet
    glow: 'rgba(169,140,255,0.32)',
    face1: '#f2d55c',
    face2: '#8a68f0',
    face3: '#2fc9b8',
    cube: { side: '#2b2350', side2: '#3a3166', ghost: '#4a4180', floor: 'rgba(169,140,255,0.20)', dim: '#413d50' /* muted 35% over bg */ },
    strata: { layers: ['#3a3166', '#5b45b0', '#a39cbf', '#2fc9b8', '#4a4180', '#8a68f0', '#f2d55c'], gap: '#1b1730', top: '#6d5bb8', grass: '#44dccb', kinds: { lavoro: '#44dccb', studio: '#ff9ec0', ricerca: '#f2d55c', corso: '#ebe8f5', progetto: '#b9a1ff', certificazione: '#ffffff', comunita: '#ff7f95' } },
    brain: ['#f2d55c', '#44dccb', '#ff9ec0', '#6fb7ff', '#ff7f95', '#2fc9b8', '#a98cff', '#ebe8f5', '#9d80f5', '#a39cbf'],
    cell: ['#f2d55c', '#b39bff', '#2fd6c4'],
    mark: { chosen: '#ff5fa2', start: '#ff9d4d', end: '#5aa9ff', path: '#f7f3ff', near: '#ffb3d1', up: '#6fe07a', down: '#ff5a5a' },
    code: { keyword: '#b9a1ff', string: '#f2d55c', func: '#44dccb', constant: '#ff9ec0', comment: '#8f88ad', punct: '#a39cbf' },
  },
  // Dark, complementary: lime + blue + coral
  'neon-corallo': {
    label: 'Corallo',
    scheme: 'dark',
    bg: '#0a1012',
    surface: '#111b1e',
    fg: '#e7efee',
    muted: '#9db1b0',
    rule: '#223a3d',
    link: '#ff7f95', // coral
    hi: '#7aa6ff', // blue
    struct: '#b7e45a', // lime
    glow: 'rgba(183,228,90,0.26)',
    face1: '#7aa6ff',
    face2: '#a6d34a',
    face3: '#f0627c',
    cube: { side: '#1b3236', side2: '#264448', ghost: '#3a5c60', floor: 'rgba(183,228,90,0.16)', dim: '#3d4849' /* muted 35% over bg */ },
    strata: { layers: ['#264448', '#f0627c', '#9db1b0', '#7aa6ff', '#3a5c60', '#a6d34a', '#d8f08a'], gap: '#0f1a1c', top: '#7a9a46', grass: '#b7e45a', kinds: { lavoro: '#ff7f95', studio: '#7aa6ff', ricerca: '#f4c95d', corso: '#e7efee', progetto: '#b7e45a', certificazione: '#ffffff', comunita: '#c9a0ff' } },
    brain: ['#7aa6ff', '#ff7f95', '#f4c95d', '#c9a0ff', '#f0627c', '#d8f08a', '#b7e45a', '#e7efee', '#a6d34a', '#9db1b0'],
    cell: ['#8fb4ff', '#a6d34a', '#ff7f95'],
    mark: { chosen: '#ffd23f', start: '#ff9a3d', end: '#c58bff', path: '#f2fbfa', near: '#ffe9a3', up: '#3ddc97', down: '#ff4a26' },
    code: { keyword: '#b7e45a', string: '#7aa6ff', func: '#ff7f95', constant: '#f4c95d', comment: '#8aa09f', punct: '#9db1b0' },
  },
  // Light, soft amber / yellow
  ambra: {
    label: 'Ambra',
    scheme: 'light',
    bg: '#fbf2d9',
    surface: '#fff8e5',
    fg: '#2b2010',
    muted: '#6e5a36',
    rule: '#e6d4a0',
    link: '#954700',
    hi: '#8c5700',
    struct: '#a67200',
    glow: 'rgba(0,0,0,0)',
    face1: '#f3d067',
    face2: '#dca33a',
    face3: '#c67a2e',
    cube: { side: '#d9b871', side2: '#c9a35a', ghost: '#cdb57a', floor: 'rgba(166,114,0,0.16)', dim: '#d8ccb0' /* muted 25% over bg: darker columns (author 2026-12-07) */ },
    strata: { layers: ['#c67a2e', '#a33f08', '#e6d4a0', '#dca33a', '#8c5700', '#f3d067', '#fff1b8'], gap: '#6e5a36', top: '#cdb57a', grass: '#8c6a1e', kinds: { lavoro: '#1b6682', studio: '#a33f08', ricerca: '#4a6610', corso: '#2b2010', progetto: '#954700', certificazione: '#5a2a80', comunita: '#6b3b2a' } },
    brain: ['#1b6682', '#a33f08', '#4a6610', '#5a2a80', '#954700', '#6b3b2a', '#8f2c56', '#2b2010', '#8c5700', '#6e5a36'],
    cell: ['#6b5200', '#963800', '#4a1a10'],
    mark: { chosen: '#8f1f5c', start: '#1b6682', end: '#5a2a80', path: '#2f3350', near: '#c2407f', up: '#17591d', down: '#a01512' },
    code: { keyword: '#a33f08', string: '#4a6610', func: '#1b6682', constant: '#8a4f00', comment: '#7d6c48', punct: '#6e5a36' },
  },
};

export const THEME_ORDER: ThemeId[] = ['neon-viola', 'neon-corallo', 'ambra'];
/** Default when the reader has not chosen: system dark -> neon-viola, system light -> ambra. */
export const DEFAULT_DARK: ThemeId = 'neon-viola';
export const DEFAULT_LIGHT: ThemeId = 'ambra';

function vars(t: Theme): string {
  return [
    `color-scheme:${t.scheme}`,
    `--bg:${t.bg}`,
    `--surface:${t.surface}`,
    `--fg:${t.fg}`,
    `--muted:${t.muted}`,
    `--rule:${t.rule}`,
    `--link:${t.link}`,
    `--hi:${t.hi}`,
    `--struct:${t.struct}`,
    `--glow:${t.glow}`,
    `--face1:${t.face1}`,
    `--face2:${t.face2}`,
    `--face3:${t.face3}`,
    `--cube-side:${t.cube.side}`,
    `--cube-side2:${t.cube.side2}`,
    `--cube-ghost:${t.cube.ghost}`,
    `--cube-floor:${t.cube.floor}`,
    `--cube-dim:${t.cube.dim}`,
    ...t.strata.layers.map((c, i) => `--st-l${i}:${c}`),
    `--st-gap:${t.strata.gap}`,
    `--st-top:${t.strata.top}`,
    `--st-grass:${t.strata.grass}`,
    ...Object.entries(t.strata.kinds).map(([k, c]) => `--st-k-${k}:${c}`),
    ...t.brain.map((c, i) => `--brain${i}:${c}`),
    ...t.cell.map((c, i) => `--cell${i + 1}:${c}`),
    ...Object.entries(t.mark).map(([k, c]) => `--mk-${k}:${c}`),
    // Shiki css-variables theme
    `--astro-code-foreground:${t.fg}`,
    `--astro-code-background:${t.surface}`,
    `--astro-code-token-constant:${t.code.constant}`,
    `--astro-code-token-string:${t.code.string}`,
    `--astro-code-token-comment:${t.code.comment}`,
    `--astro-code-token-keyword:${t.code.keyword}`,
    `--astro-code-token-parameter:${t.fg}`,
    `--astro-code-token-function:${t.code.func}`,
    `--astro-code-token-string-expression:${t.code.string}`,
    `--astro-code-token-punctuation:${t.code.punct}`,
    `--astro-code-token-link:${t.link}`,
  ].join(';');
}

/** CSS for all themes. No-JS fallback follows the system; [data-theme] wins when the reader chose. */
export function themeCss(): string {
  const light = THEMES[DEFAULT_LIGHT];
  const dark = THEMES[DEFAULT_DARK];
  const explicit = (Object.keys(THEMES) as ThemeId[])
    .map((id) => `:root[data-theme="${id}"]{${vars(THEMES[id])}}`)
    .join('\n');
  return [
    `:root{${vars(light)}}`,
    `@media (prefers-color-scheme: dark){:root:not([data-theme]){${vars(dark)}}}`,
    explicit,
  ].join('\n');
}
