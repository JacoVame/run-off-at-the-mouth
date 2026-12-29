// CHI6 · a struck-string voice for the bar on /chi/oltre/, computed (no samples to download, no licence). Pure: returns
// mono samples; src/scripts/pentagramma.ts puts them in AudioBuffers. Additive: stretched partials, a comb for the
// hammer's striking point (1/8 of the string), a fast and a slow decay, two slightly detuned strings, a short knock.
export function piano(hz: number, rate: number, seconds: number): Float32Array<ArrayBuffer> {
  const n = Math.floor(rate * seconds);
  const out = new Float32Array(n);
  const B = 0.0002 * (hz / 220) ** 1.2; // inharmonicity grows with pitch
  const life = 2.6 * (220 / hz) ** 0.5; // seconds for the fundamental to fall by 1/e
  for (let k = 1; k <= 18; k++) {
    const f = k * hz * Math.sqrt(1 + B * k * k);
    if (f > Math.min(9000, rate * 0.45)) break;
    const amp = (0.15 + Math.abs(Math.sin((Math.PI * k) / 8.3))) / k ** 1.25 * Math.exp(-f / 5200);
    const slow = life / (1 + 0.35 * (k - 1)), fast = slow * 0.22;
    for (const cents of [-0.7, 0.8]) {
      const w = (2 * Math.PI * f * 2 ** (cents / 1200)) / rate, c = 2 * Math.cos(w);
      let y1 = Math.sin(-w), y2 = Math.sin(-2 * w), e1 = 0.62 * amp, e2 = 0.38 * amp; // sine by recurrence
      const d1 = Math.exp(-1 / (rate * fast)), d2 = Math.exp(-1 / (rate * slow));
      for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; out[i] += y * (e1 + e2); e1 *= d1; e2 *= d2; }
    }
  }
  // The knock: 12 ms of low noise, from a fixed seed so every render is the same.
  let seed = 7, low = 0;
  for (let i = 0, m = Math.min(n, Math.floor(rate * 0.05)); i < m; i++) { seed = (seed * 16807) % 2147483647; low += 0.12 * (seed / 1073741824 - 1 - low); out[i] += 0.35 * low * Math.exp(-i / (rate * 0.012)); }
  const a = Math.floor(rate * 0.002), z = Math.floor(rate * 0.04);
  let peak = 0;
  for (let i = 0; i < n; i++) { if (i < a) out[i] *= i / a; if (i > n - z) out[i] *= (n - i) / z; peak = Math.max(peak, Math.abs(out[i])); }
  for (let i = 0; i < n; i++) out[i] /= peak || 1;
  return out;
}
