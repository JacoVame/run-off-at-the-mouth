// Open Graph preview images (spec F4, F4-O1…O4; design: variant A approved by the author on 2026-12-07).
// Size from LinkedIn's help page «Make your website shareable on LinkedIn» (fetched 2026-12-07): minimum
// 1200 × 627 px, recommended ratio 1.91:1, max 5 MB; PNG accepted.
// Text is turned into vector paths with fontkitten from the site's own font files (no system fonts, so the output
// does not depend on the machine), then the SVG is rasterised by sharp. Same input → same bytes.
import { readFileSync } from 'node:fs';
import { create, type Font } from 'fontkitten';
import sharp from 'sharp';
import { THEMES } from '../../styles/tokens.ts';

import { OG_HEIGHT, OG_WIDTH } from './size.ts';
export { OG_HEIGHT, OG_WIDTH };

const T = THEMES['neon-viola']; // the favicon palette, as in the approved mock-up
// Static instances of the site's fonts (same families as the variable ones the pages use): fontkitten 1.0.3 cannot
// instance a variable WOFF2 (getVariation re-reads the compressed stream), so the weights come as separate files.
const FONT_DIR = 'node_modules/@fontsource';
const fonts = new Map<string, Font>();
function font(file: string): Font {
  let f = fonts.get(file);
  if (!f) { f = create(readFileSync(`${FONT_DIR}/${file}`)) as Font; fonts.set(file, f); }
  return f;
}
const DISPLAY = (w: 400 | 600) => font(`fraunces/files/fraunces-latin-${w}-normal.woff2`);
const MONO = (w: 400 | 500) => font(`jetbrains-mono/files/jetbrains-mono-latin-${w}-normal.woff2`);

/** Width of `text` in px at `size`, with extra letter spacing in px per glyph. */
function measure(f: Font, text: string, size: number, tracking = 0): number {
  return f.glyphsForString(text).reduce((w, g) => w + (g.advanceWidth * size) / f.unitsPerEm + tracking, 0);
}

/** SVG path data for `text` with its baseline-left at (x, y). Fails on a character the font does not have. */
function textPath(f: Font, text: string, size: number, x: number, y: number, tracking = 0): string {
  const missing = [...text].filter((c) => !f.hasGlyphForCodePoint(c.codePointAt(0)!));
  if (missing.length) throw new Error(`[og] caratteri senza glifo nel font: ${missing.join('')}`);
  const s = size / f.unitsPerEm;
  let d = '';
  let pen = x;
  for (const g of f.glyphsForString(text)) {
    const p = g.path.toSVG();
    if (p) d += `<path transform="translate(${r(pen)} ${r(y)}) scale(${r(s)} ${r(-s)})" d="${p}"/>`;
    pen += g.advanceWidth * s + tracking;
  }
  return d;
}
const r = (n: number) => Math.round(n * 1000) / 1000;

/** Greedy word wrap into lines no wider than `max`. */
function wrap(f: Font, text: string, size: number, max: number, tracking: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(f, next, size, tracking) > max) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

const cube = (x: number, y: number, w: number) => {
  const k = w / 64; // favicon geometry, viewBox 0 0 64 64
  const pt = (a: number[]) => a.map((v, i) => r(i % 2 ? y + v * k : x + v * k)).join(' ');
  return `<polygon points="${pt([32, 9, 53, 21, 32, 33, 11, 21])}" fill="${T.face1}"/>` +
    `<polygon points="${pt([11, 21, 32, 33, 32, 55, 11, 43])}" fill="${T.face2}"/>` +
    `<polygon points="${pt([53, 21, 32, 33, 32, 55, 53, 43])}" fill="${T.face3}"/>`;
};
const hexagon = (x: number, y: number, w: number) => {
  const k = w / 64;
  return [32, 9, 53, 21, 53, 43, 32, 55, 11, 43, 11, 21].map((v, i) => r(i % 2 ? y + v * k : x + v * k)).join(' ');
};

export interface OgInput {
  /** The small line above the title: an optional highlighted lead (series or «Saggio») and the rest. */
  lead?: string;
  meta: string;
  title: string;
}

/** The SVG of one preview image (exported for tests). */
export function ogSvg({ lead, meta, title }: OgInput): string {
  const X = 72;
  const TEXT_W = 720;
  // Meta line: JetBrains Mono 26 px, tracking 0.02em; the lead in the highlight colour.
  const mono = MONO(400);
  const monoLead = MONO(500);
  const mSize = 26;
  const mTrack = 0.02 * mSize;
  const mBase = 64 + 26; // top 64 + about one line
  let meta1 = '';
  let mx = X;
  if (lead) {
    meta1 += `<g fill="${T.hi}">${textPath(monoLead, lead, mSize, mx, mBase, mTrack)}</g>`;
    mx += measure(monoLead, lead, mSize, mTrack);
  }
  const rest = lead ? ` · ${meta}` : meta;
  if (measure(mono, rest, mSize, mTrack) + mx - X > TEXT_W) throw new Error(`[og] riga sopra il titolo troppo lunga: ${lead ?? ''}${rest}`);
  meta1 += `<g fill="${T.muted}">${textPath(mono, rest, mSize, mx, mBase, mTrack)}</g>`;

  // Title: Fraunces 600, 68 px, line height 1.08, tracking -0.015em; at most 4 lines, shrinking to 52 px if needed.
  const disp = DISPLAY(600);
  let size = 68;
  let lines = wrap(disp, title, size, TEXT_W, -0.015 * size);
  while (lines.length > 3 && size > 52) { size -= 4; lines = wrap(disp, title, size, TEXT_W, -0.015 * size); }
  if (lines.length > 4) throw new Error(`[og] titolo troppo lungo per l'immagine: ${title}`);
  // Balance the lines (as `text-wrap: balance` in the mock-up): the narrowest width that keeps the same line count.
  for (let lo = TEXT_W / 2, hi = TEXT_W; hi - lo > 1;) {
    const mid = (lo + hi) / 2;
    const l = wrap(disp, title, size, mid, -0.015 * size);
    if (l.length === lines.length) { hi = mid; lines = l; } else lo = mid;
  }
  const lh = size * 1.08;
  const first = mBase + 28 + size * 0.95;
  const titleSvg = lines.map((l, i) => textPath(disp, l, size, X, first + i * lh, -0.015 * size)).join('');

  // Footer: small cube and the site name (Fraunces 400, 30 px) on the bottom line.
  const foot = DISPLAY(400);
  const fBase = OG_HEIGHT - 64 - 10;
  const footer = cube(X, fBase - 33, 44) + `<g fill="${T.fg}">${textPath(foot, 'Run off at the mouth', 30, X + 44 + 18, fBase)}</g>`;

  // Large cube on the right, with a soft glow (as `drop-shadow(0 0 40px glow)` in the mock-up).
  const big = cube(820, 90, 420);
  const glow = `<filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20"/></filter>` +
    `<polygon points="${hexagon(820, 90, 420)}" fill="${T.struct}" fill-opacity="0.45" filter="url(#g)"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}">` +
    `<rect width="100%" height="100%" fill="${T.bg}"/>${glow}${big}${meta1}<g fill="${T.fg}">${titleSvg}</g>${footer}</svg>`;
}

/** The PNG bytes of one preview image. */
export async function ogPng(input: OgInput): Promise<Buffer> {
  return sharp(Buffer.from(ogSvg(input))).png({ compressionLevel: 9, palette: false }).toBuffer();
}
