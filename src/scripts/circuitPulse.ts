// Lights a few traces of the circuit watermark (src/components/CircuitBg.astro) at random times: energy running from
// one pad to another (CON-12). Only while motion is on (html[data-motion], set by Base.astro from the reader's choice or
// prefers-reduced-motion) and the page is visible; nothing is stored, nothing is requested.
const svg = document.querySelector<SVGSVGElement>('svg[data-circuit]');
const pulses = svg ? [...svg.querySelectorAll<SVGPathElement>('.cb-pulses path')] : [];
const root = document.documentElement;
const MAX_LIT = 3;

function tick() {
  if (root.dataset.motion !== 'off' && !document.hidden) {
    const idle = pulses.filter((p) => !p.classList.contains('on'));
    const lit = pulses.length - idle.length;
    const n = Math.min(MAX_LIT - lit, 1 + Math.floor(Math.random() * 2), idle.length);
    for (let i = 0; i < n; i++) {
      const p = idle.splice(Math.floor(Math.random() * idle.length), 1)[0];
      p.style.setProperty('--cb-dur', `${(1.4 + Math.random() * 1.4).toFixed(2)}s`);
      p.classList.add('on');
    }
  }
  setTimeout(tick, 700 + Math.random() * 1300);
}

if (pulses.length) {
  for (const p of pulses) p.addEventListener('animationend', () => p.classList.remove('on'));
  tick();
}
