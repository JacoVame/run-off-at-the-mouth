// Measures on the essays (spec docs/spec/MIS-misure-testi.md; method and results in docs/verifiche/2026-12-30-misure-testi.md).
//
// Gulpease readability index (Lucisano & Piemontese, 1988), the standard formula for Italian:
//   G = 89 + 300 * (sentences / words) - 10 * (letters / words), on a 0-100 scale (higher = easier).
// It measures SURFACE features only (word and sentence length), not how hard the ideas are.
//
// Counting rules (the same as textstat 0.7.13 for words and letters):
// - a word is a run of characters between spaces with at least one letter or digit: «l'uomo» is one word, «1859» is one,
//   «=» is none; letters are its letters and digits;
// - only prose counts: not headings, captions, tables, code blocks, displayed formulas, sources;
// - a sentence ends at a period that is not an abbreviation's or an initial's, at ! ? … when a capital follows, and always
//   at the end of its paragraph or list item.

export function gulpeaseRaw(words: number, sentences: number, letters: number): number {
  const g = 89 + (300 * sentences) / words - (10 * letters) / words;
  return Math.max(0, Math.min(100, g));
}

export type BlockKind = 'prose' | 'heading' | 'caption' | 'table' | 'code' | 'formula' | 'figure';
export interface Block {
  kind: BlockKind;
  text: string;
  /** Title of the h2 it stands under ('' before the first). */
  section: string;
  /** Under a heading of sources, image credits or further reading. */
  source: boolean;
  /** Code only: lines that are not empty. */
  lines?: number;
}

const SOURCES = /^(\d+\.\s*)?((note e )?fonti|altre letture|per chi volesse verificare|immagini|crediti|bibliografia)\b/i;
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', apos: "'" };
const entities = (s: string) => s
  .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10)))
  .replace(/&(amp|lt|gt|quot|nbsp|apos);/g, (_, n) => ENT[n]);
/** Inline HTML and Markdown away, their text stays: «10<sup>2</sup>» is one word, not two. */
const inline = (s: string) => entities(s
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\[([^\]]*)\]\((?:[^()]|\([^)]*\))*\)/g, '$1')
  .replace(/<br\s*\/?>/gi, ' ')
  .replace(/<\/?[a-z][^>]*>/gi, '')
  .replace(/\$[^$\n]+\$/g, ' ')
  .replace(/\*+|`+|~~|(?<![\p{L}\p{N}])_+|_+(?![\p{L}\p{N}])/gu, ''))
  .replace(/\s+/g, ' ').trim();
/** A line of mathematics on its own: a relation sign and no word of four letters or more. */
const isFormula = (t: string) => /[=≈≤≥<>∈→]/.test(t) && !/\p{Ll}{4}/u.test(t);

/** The essay as the reader meets it, block by block. Essays are Markdown, raw HTML or both. */
export function blocks(src: string): Block[] {
  const kept: { kind: BlockKind; text: string; lines?: number }[] = [];
  const keep = (kind: BlockKind, text: string, lines?: number) => { kept.push({ kind, text, lines }); return `\n\n\u0001${kept.length - 1}\u0001\n\n`; };
  const codeLines = (s: string) => s.split('\n').filter((l) => l.trim()).length;
  const s = src
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/^[ \t]*(```|~~~)[^\n]*\n([\s\S]*?)^[ \t]*\1[ \t]*$/gm, (_, _f, c) => keep('code', c, codeLines(c)))
    .replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (_, c) => keep('code', c, codeLines(c)))
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, () => keep('figure', ''))
    .replace(/<img\b[^>]*>|!\[[^\]]*\]\([^)]*\)/gi, () => keep('figure', ''))
    .replace(/\$\$[\s\S]*?\$\$/g, (m) => keep('formula', m))
    .replace(/<table\b[\s\S]*?<\/table>/gi, (m) => keep('table', inline(m.replace(/<\/t[dh]>/gi, ' '))))
    .replace(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/gi, (_, c) => keep('caption', inline(c)))
    .replace(/<div class="e-eq"[^>]*>([\s\S]*?)<\/div>/gi, (_, c) => keep('formula', inline(c)))
    .replace(/<div class="(?:e-legend|e-tag)"[^>]*>[\s\S]*?<\/div>/gi, ' ') // labels of a chart or of a box
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, c) => `\n\n${'#'.repeat(Number(n))} ${inline(c)}\n\n`)
    .replace(/<li\b[^>]*>/gi, '\n\n- ')
    .replace(/<\/?(p|div|aside|section|figure|blockquote|ul|ol|li|hr|details|summary|dl|dt|dd)\b[^>]*>/gi, '\n\n');

  const out: Block[] = [];
  let section = '', source = 0, buf: string[] = [];
  const push = (b: Omit<Block, 'section' | 'source'>) => out.push({ ...b, section, source: source > 0 });
  const flush = () => {
    const text = inline(buf.join('\n').replace(/\*\*\[[^\]\n]+\]\*\*/g, ' ')); // the label of a box: **[Aneddoto]**
    buf = [];
    if (/[\p{L}\p{N}]/u.test(text)) push({ kind: isFormula(text) ? 'formula' : 'prose', text });
  };
  let table: string[] = [];
  const endTable = () => { if (table.length) push({ kind: 'table', text: inline(table.filter((r) => !/^[\s|:-]+$/.test(r)).join('\n').replace(/\|/g, ' ')) }); table = []; };
  for (const raw of s.split('\n')) {
    const line = raw.replace(/^\s*(>\s?)+/, '').trim(), k = /^\u0001(\d+)\u0001$/.exec(line), h = /^(#{1,6})\s+(.*?)\s*#*$/.exec(line);
    if (/^\|.*\|$/.test(line)) { flush(); table.push(line); continue; }
    endTable();
    if (k) { flush(); push(kept[Number(k[1])]); }
    else if (h) {
      flush();
      const level = h[1].length, title = inline(h[2]);
      if (source && level <= source) source = 0;
      if (!source && SOURCES.test(title)) source = level;
      if (level <= 2) section = title;
      push({ kind: 'heading', text: title });
    } else if (!line || /^([-*_])(\s*\1){2,}$/.test(line)) flush();
    else {
      const item = /^([-*+]|\d+[.)])\s+(.*)$/.exec(line);
      if (item) { flush(); buf.push(item[2]); } else buf.push(line);
    }
  }
  flush(); endTable();
  return out;
}

export const wordsOf = (text: string): string[] => text.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t));

const ABBR = /(?:^|[\s(«"“'‘’])(?:ecc|[Ee]s|[Cc]fr|pagg?|pp?|voll?|[Ff]igg?|capp?|artt?|[Ss]ig|[Dd]ott|[Pp]rof|[Ii]ng|ca|sec|ed|trad|vs|op|cit|a\.C|d\.C)\.$/u;
/** Initials: a capital and its period after another initial or a capitalised word, or right before a surname in a list of names. */
const INITIAL = /(?:^|\s|\()(?:\p{Lu}\.[\s-]?)*\p{Lu}\.$/u;

/** The sentences of one paragraph. */
export function sentencesOf(text: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (const m of text.matchAll(/[.!?…]+[»"”'’)\]]*(?=\s)/gu)) {
    const end = m.index + m[0].length, next = text.slice(end).trimStart(), so = text.slice(from, end);
    if (m[0][0] !== '.' && !/^[«"“'‘’([]*[\p{Lu}\p{N}]/u.test(next)) continue; // «Cosa?» chiese: the sentence goes on
    if (/(?:^|\s)n\.$/.test(so) && /^\d/.test(next)) continue; // «n. 3», but not «log n. Il …»
    if (m[0] === '.' && (ABBR.test(so) || (INITIAL.test(so) && /^\p{Lu}(\.|\p{Ll}+)/u.test(next) && !/^(Il|Lo|La|I|Gli|Le|Un|Una|Uno|E|È|Se|Ma|Non|Per|Che|Chi|Con|Da|Di|In|A|Al|Nel|Ogni|Questo|Questa|Quando|Poi|Anche)\s/u.test(next)))) continue;
    out.push(so.trim());
    from = end;
  }
  out.push(text.slice(from).trim());
  return out.filter((t) => wordsOf(t).length > 0);
}

export interface Gulpease {
  index: number; // 0-100
  words: number;
  sentences: number;
  letters: number;
}
/** Null when the text is too short to be meaningful (< 100 words). */
function gulpeaseOf(texts: string[]): Gulpease | null {
  const w = texts.flatMap(wordsOf), words = w.length;
  if (words < 100) return null;
  const letters = w.reduce((n, t) => n + t.match(/[\p{L}\p{N}]/gu)!.length, 0);
  const sentences = texts.reduce((n, t) => n + sentencesOf(t).length, 0);
  return { index: Math.round(gulpeaseRaw(words, sentences, letters)), words, sentences, letters };
}
const prose = (bs: Block[]) => bs.filter((b) => b.kind === 'prose' && !b.source).map((b) => b.text);
export const gulpease = (src: string): Gulpease | null => gulpeaseOf(prose(blocks(src)));

// ---- Reading time. 200 words a minute: between reading aloud (182) and silent reading (285) in Italian, in Brysbaert's
// meta-analysis (2019, Journal of Memory and Language 109); prudent, because these texts are dense.
export const WORDS_PER_MINUTE = 200;
/** Seconds spent on what is not prose. Our own assumptions, not measured: declared on the page. */
export const SECONDS = { figure: 10, table: 15, formula: 10, codeLine: 3 } as const;

/** MATTR (Covington & McFall 2010): share of different words in a window of 100 that slides along the text, averaged.
 *  Unlike the plain type/token ratio it can be compared between texts of different length. Elisions are split: «l'uomo»
 *  is «l'» and «uomo». Forms, not lemmas: «vado» and «andare» are two. */
export function mattr(texts: string[], window = 100): number | null {
  const w = texts.flatMap((t) => t.toLowerCase().replace(/(\p{L})['’](?=\p{L})/gu, "$1' ").split(/[^\p{L}\p{N}']+/u).filter((x) => /\p{L}/u.test(x)));
  if (w.length < window) return null;
  const seen = new Map<string, number>();
  let sum = 0;
  w.forEach((x, i) => {
    seen.set(x, (seen.get(x) ?? 0) + 1);
    if (i >= window) { const o = w[i - window], n = seen.get(o)! - 1; if (n) seen.set(o, n); else seen.delete(o); }
    if (i >= window - 1) sum += seen.size / window;
  });
  return sum / (w.length - window + 1);
}

export interface TextMeasures {
  minutes: number;
  /** Share of the reading time spent on formulas, code, figures and tables, 0-1. */
  technical: number;
  gulpease: Gulpease | null;
  /** Sections of 100 words of prose or more, in order. */
  sections: { title: string; index: number }[];
  /** Words per sentence. */
  sentence: { mean: number; longest: number; longestText: string };
  /** MATTR over 100 words, 0-1. */
  variety: number | null;
}

export function measure(src: string): TextMeasures {
  const all = blocks(src).filter((b) => !b.source), texts = prose(all);
  const read = all.filter((b) => b.kind === 'prose' || b.kind === 'heading' || b.kind === 'caption').reduce((n, b) => n + wordsOf(b.text).length, 0);
  const extra = all.reduce((n, b) => n + (b.kind === 'code' ? b.lines! * SECONDS.codeLine : b.kind === 'figure' ? SECONDS.figure : b.kind === 'table' ? SECONDS.table : b.kind === 'formula' ? SECONDS.formula : 0), 0);
  const total = (read / WORDS_PER_MINUTE) * 60 + extra;
  const long = texts.flatMap(sentencesOf).map((t) => ({ t, n: wordsOf(t).length })).sort((a, b) => b.n - a.n);
  const titles = [...new Set(all.map((b) => b.section))];
  return {
    minutes: Math.max(1, Math.round(total / 60)),
    technical: total ? extra / total : 0,
    gulpease: gulpeaseOf(texts),
    sections: titles.map((title) => ({ title, g: gulpeaseOf(prose(all.filter((b) => b.section === title))) })).filter((x) => x.g).map((x) => ({ title: x.title, index: x.g!.index })),
    sentence: { mean: long.length ? long.reduce((n, x) => n + x.n, 0) / long.length : 0, longest: long[0]?.n ?? 0, longestText: long[0]?.t ?? '' },
    variety: mattr(texts),
  };
}
