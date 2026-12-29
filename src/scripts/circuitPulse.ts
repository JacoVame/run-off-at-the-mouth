// Lights a few traces of the circuit watermark (src/components/CircuitBg.astro) at random times: energy running from
// one pad to another, with a glow (CON-12). Only while motion is on (html[data-motion], set by Base.astro from the
// reader's choice or prefers-reduced-motion) and the page is visible; nothing is stored, nothing is requested.
const svg = document.querySelector<SVGSVGElement>('svg[data-circuit]');
const pulses = svg ? [...svg.querySelectorAll<SVGGElement>('.cb-pulses > g')] : [];
const root = document.documentElement;
const MAX_LIT = 4;
const lit = new Set<SVGGElement>();

function fire(g: SVGGElement) {
  const dur = `${(0.6 + Math.random() * 0.6).toFixed(2)}s`;
  lit.add(g);
  for (const p of g.children) {
    (p as SVGPathElement).style.setProperty('--cb-dur', dur);
    p.classList.add('on');
  }
}

function tick() {
  if (root.dataset.motion === 'off') {
    // Motion switched off mid-run: the CSS stops the animation, so no animationend will come; reset here.
    for (const g of lit) for (const p of g.children) p.classList.remove('on');
    lit.clear();
  } else if (!document.hidden) {
    const idle = pulses.filter((g) => !lit.has(g));
    const n = Math.min(MAX_LIT - lit.size, 1 + Math.floor(Math.random() * 2), idle.length);
    for (let i = 0; i < n; i++) fire(idle.splice(Math.floor(Math.random() * idle.length), 1)[0]);
  }
  setTimeout(tick, 350 + Math.random() * 750);
}

if (pulses.length) {
  for (const g of pulses) {
    g.lastElementChild?.addEventListener('animationend', () => {
      for (const p of g.children) p.classList.remove('on');
      lit.delete(g);
    });
  }
  tick();
}
