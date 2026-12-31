// WCAG contrast check for every theme. Exit code 1 if any text pair is below AA (4.5:1).
// Run: node scripts/check-contrast.mjs   (Node >= 22.18 can import the .ts tokens directly)
import { THEMES } from '../src/styles/tokens.ts';

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// CSS color-mix(in srgb, a p%, b): per-channel interpolation of the encoded sRGB values.
const mix = (a, p, b) => {
  const ch = (h, k) => (parseInt(h.slice(1), 16) >> k) & 255;
  const v = [16, 8, 0].map((k) => Math.round(ch(a, k) * p + ch(b, k) * (1 - p)));
  return '#' + v.map((x) => x.toString(16).padStart(2, '0')).join('');
};

let failed = 0;
const row = (theme, label, fg, bg, min) => {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failed++;
  console.log(`${ok ? 'OK    ' : 'ERRORE'} ${theme.padEnd(13)} ${label.padEnd(26)} ${r.toFixed(2).padStart(5)}:1 (min ${min})`);
};

// Two colours that must not be taken for one another: distance in OKLab (Ottosson, 2020). Only the failures are printed.
const oklab = (hex) => {
  const n = parseInt(hex.slice(1), 16), [r, g, b] = [16, 8, 0].map((k) => { const v = ((n >> k) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const apart = (theme, label, a, b, min = 0.08) => {
  const p = oklab(a), q = oklab(b), d = Math.hypot(...p.map((x, i) => x - q[i]));
  if (d < min) { failed++; console.log(`ERRORE ${theme.padEnd(13)} ${label.padEnd(26)} distanza ${d.toFixed(3)} (min ${min})`); }
};

for (const [id, t] of Object.entries(THEMES)) {
  row(id, 'testo su sfondo', t.fg, t.bg, 4.5);
  row(id, 'testo secondario su sfondo', t.muted, t.bg, 4.5);
  row(id, 'link su sfondo', t.link, t.bg, 4.5);
  row(id, 'link su superficie', t.link, t.surface, 4.5);
  row(id, 'evidenziazione su sfondo', t.hi, t.bg, 4.5);
  row(id, 'testo su superficie', t.fg, t.surface, 4.5);
  for (const [k, v] of Object.entries(t.code)) row(id, `codice: ${k}`, v, t.surface, 4.5);
  row(id, 'struttura (non testo)', t.struct, t.bg, 3);
  // Imported essay charts and boxes (F1b) sit on the surface colour.
  row(id, 'secondario su superficie', t.muted, t.surface, 4.5);
  row(id, 'evidenziazione su superfic.', t.hi, t.surface, 4.5);
  row(id, 'struttura su superficie', t.struct, t.surface, 3);
  // CON-7, /contatti/: field and button borders (struct) against the page and the field, focus ring (hi) on the page.
  row(id, 'CON bordo campo su sfondo', t.struct, t.bg, 3);
  row(id, 'CON bordo campo su superf.', t.struct, t.surface, 3);
  row(id, 'CON anello fuoco campo', t.hi, t.bg, 3);
  // CON-11, the glass card keeps 82% of the surface: text over the page background and, worst case, over a lit pulse
  // (taken as solid hi under the glass, before the blur dilutes it).
  for (const [k, under] of [['sfondo', t.bg], ['impulso', t.hi]]) {
    const glass = mix(t.surface, 0.82, under);
    row(id, `CON vetro/${k}: testo`, t.fg, glass, 4.5);
    row(id, `CON vetro/${k}: secondario`, t.muted, glass, 4.5);
    row(id, `CON vetro/${k}: link`, t.link, glass, 4.5);
  }
  // F4d-10, colophon layers: labels on the background, panel text on the surface, slab edges (struct) and the empty
  // slot's edge, the link and the panel's border (all hi) against the background.
  row(id, 'F4d etichetta strato', t.fg, t.bg, 4.5);
  row(id, 'F4d etichetta scelta', t.hi, t.bg, 4.5);
  row(id, 'F4d testo pannello', t.fg, t.surface, 4.5);
  row(id, 'F4d bordo strato', t.struct, t.bg, 3);
  row(id, 'F4d bordo posto e pannello', t.hi, t.bg, 3);
  // CHI-10, /chi/: era headings, dates and «in parallelo» lines are fg/muted/link on the background (rows above).
  // The era marker is the site's cube glyph: its faces are decorative (under 3:1 in Ambra); its outline is struct.
  row(id, 'CHI contorno marcatore era', t.struct, t.bg, 3);
  // CHI3D-10, the lens wheel: lens outlines (struct), the notch and the chosen lens's border (hi) on the background;
  // the lens glyph (muted) on the background; the chosen glyph (fg) on its tint, color-mix(hi 16%, bg).
  row(id, 'CHI3D contorno lente', t.struct, t.bg, 3);
  row(id, 'CHI3D tacca e lente scelta', t.hi, t.bg, 3);
  // CHI4-3: the ring around the chosen entry and the tether to its card (hi) on the background.
  row(id, 'CHI4 anello voce scelta', t.hi, t.bg, 3);
  // CHI5: the «Strati» block's top edge (struct) and an era's label (fg, examples page) on the background; a chosen
  // vein is outlined in hi.
  row(id, 'CHI5 bordo blocco', t.struct, t.bg, 3);
  row(id, 'CHI5 etichetta era', t.fg, t.bg, 4.5);
  row(id, 'CHI5 filone scelto', t.hi, t.bg, 3);
  row(id, 'CHI3D simbolo lente', t.muted, t.bg, 3);
  // LEGGI4: lobe outlines on the background; neurons on the background and on every tinted lobe (30%, .l3d-lobe).
  t.brain.forEach((c, i) => row(id, `LEGGI4 contorno lobo ${i}`, c, t.bg, 3));
  t.cell.forEach((c, k) => {
    row(id, `LEGGI4 neurone ${k + 1}`, c, t.bg, 3);
    for (const i of [0, 1, 2, 3, 5, 6, 7]) row(id, `LEGGI4 neurone ${k + 1} su lobo ${i}`, c, mix(t.brain[i], 0.3, t.bg), 3);
  });
  // RV31D-3: the looks of the chosen cubes on the background, the outlines of the moved ones also on the cubes' sides
  // (a cube that rose has its outline drawn over them), and all of them apart from each other and from the tops.
  for (const [k, c] of Object.entries(t.mark)) row(id, `RV31D ${k} su sfondo`, c, t.bg, 3);
  for (const k of ['up', 'down']) for (const side of ['side', 'side2']) row(id, `RV31D ${k} su ${side}`, t.mark[k], t.cube[side], 3);
  const looks = Object.entries(t.mark), tops = Object.entries({ face1: t.face1, face2: t.face2, face3: t.face3, link: t.link, hi: t.hi, struct: t.struct });
  looks.forEach(([k, c], i) => { for (const [j, o] of [...looks.slice(i + 1), ...tops]) apart(id, `RV31D ${k} / ${j}`, c, o); });
  row(id, 'CHI3D simbolo lente scelta', t.fg, mix(t.hi, 0.16, t.bg), 3);
}
console.log(failed ? `\n${failed} coppie sotto soglia.` : '\nTutte le coppie rispettano la soglia.');
process.exit(failed ? 1 : 0);
