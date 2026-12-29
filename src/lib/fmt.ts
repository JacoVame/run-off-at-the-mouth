// Number formatting shared by the SVG engines (kept free of DOM and bundler-only imports so node tests can load it).

/** One decimal, as `(Math.round(v * 10) / 10).toString()` (same output, tested) but through integers only: a frame
 *  formats thousands of coordinates and decimal number-to-string was the top script cost of a flight (CHI3D-9). */
export const f1 = (v: number) => {
  const r = Math.round(v * 10), a = r < 0 ? -r : r, i = Math.floor(a / 10), d = a - i * 10;
  return (r < 0 ? '-' : '') + i + (d ? '.' + d : '');
};

const TABLE: string[] = [], HALF = 1024;
for (let n = -HALF; n <= HALF; n++) TABLE.push(f1(n / 10));
/** A whole number of tenths as text: `tenths(-12)` = "-1.2". Steps along a path are short, so nearly all come from a
 *  table. Paths written as steps between rounded points («l», LEGGI4) are half as long to build and to parse, and the
 *  rounding never adds up. */
export const tenths = (n: number) => (n >= -HALF && n <= HALF ? TABLE[n + HALF] : f1(n / 10));
