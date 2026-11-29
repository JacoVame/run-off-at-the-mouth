// Gulpease readability index (Lucisano & Piemontese, GULP, 1988), the standard formula for Italian:
//   G = 89 + 300 * (sentences / words) - 10 * (letters / words), on a 0-100 scale (higher = easier).
// It measures SURFACE features only (word and sentence length), not how hard the ideas are.

export function gulpeaseRaw(words: number, sentences: number, letters: number): number {
  const g = 89 + (300 * sentences) / words - (10 * letters) / words;
  return Math.max(0, Math.min(100, g));
}

/** Strips Markdown, code and formulas so that only prose is counted. */
export function proseOnly(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ') // fenced code
    .replace(/\$\$[\s\S]*?\$\$/g, ' ') // display math
    .replace(/\$[^$\n]+\$/g, ' ') // inline math
    .replace(/`[^`\n]*`/g, ' ') // inline code
    .replace(/<[^>]+>/g, ' ') // html
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links -> text
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '') // headings, quotes, list markers
    .replace(/[*_~|]/g, ' ');
}

export interface Gulpease {
  index: number; // 0-100
  words: number;
  sentences: number;
  letters: number;
}

/** Returns null when the text is too short to be meaningful (< 100 words). */
export function gulpease(markdown: string): Gulpease | null {
  const text = proseOnly(markdown);
  const tokens = text.split(/\s+/).filter((t) => /\p{L}/u.test(t));
  const words = tokens.length;
  if (words < 100) return null;
  const letters = tokens.reduce((s, t) => s + (t.match(/\p{L}/gu)?.length ?? 0), 0);
  const sentences = Math.max(
    1,
    text.split(/[.!?…]+(?:\s|$)/).filter((s) => /\p{L}/u.test(s)).length,
  );
  return { index: Math.round(gulpeaseRaw(words, sentences, letters)), words, sentences, letters };
}
