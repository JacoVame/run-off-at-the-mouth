// Spec EX2a, M8: how close two essays are by the words they use. TF-IDF weights (Salton and Buckley, 1988) and cosine.
// Pure; runs at build time. It only suggests: relations are written by the author.
import { blocks } from '../readability.ts';

/** The words of the prose, lower case, without elisions («dell'ascensore» = «ascensore»). Whole forms: no lemmas. */
export function terms(src: string): string[] {
  const prose = blocks(src).filter((b) => b.kind === 'prose' && !b.source).map((b) => b.text).join(' ').toLowerCase();
  return (prose.match(/[\p{L}\p{N}]+(?:[’'][\p{L}\p{N}]+)*/gu) ?? []).map((w) => w.split(/[’']/).pop()!).filter((w) => /\p{L}{3}/u.test(w));
}

/** Cosine of the TF-IDF vectors for each pair of texts, 0..1. tf = 1 + ln(count), idf = ln(texts / texts with the word):
 *  a word used in every text weighs nothing, so no list of stop words is needed. */
export function closeness(texts: string[][]): { i: number; j: number; sim: number; shared: string[] }[] {
  const count = texts.map((t) => { const m = new Map<string, number>(); for (const w of t) m.set(w, (m.get(w) ?? 0) + 1); return m; });
  const df = new Map<string, number>();
  for (const m of count) for (const w of m.keys()) df.set(w, (df.get(w) ?? 0) + 1);
  const vec = count.map((m) => {
    const v = new Map([...m].map(([w, c]) => [w, (1 + Math.log(c)) * Math.log(texts.length / df.get(w)!)] as [string, number]).filter(([, x]) => x > 0));
    const len = Math.hypot(...v.values()) || 1;
    return new Map([...v].map(([w, x]) => [w, x / len]));
  });
  return vec.flatMap((a, i) => vec.slice(i + 1).map((b, k) => {
    const parts = [...a].filter(([w]) => b.has(w)).map(([w, x]) => [w, x * b.get(w)!] as [string, number]).sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1));
    return { i, j: i + 1 + k, sim: parts.reduce((s, p) => s + p[1], 0), shared: parts.slice(0, 3).map((p) => p[0]) };
  }));
}
