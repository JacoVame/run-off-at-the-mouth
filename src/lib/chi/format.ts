// Italian date labels for «Chi sono» (spec CHI-9: every date in <time datetime>). Pure, no Astro imports.
const MONTHS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];

/** «2008-05» → «mag 2008», «2003» → «2003», «oggi» → «oggi»; «2026-10-21» → «21 ott 2026». */
export function whenLabel(s: string): string {
  if (s === 'oggi') return 'oggi';
  const [y, m, d] = s.split('-');
  if (d) return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
}
