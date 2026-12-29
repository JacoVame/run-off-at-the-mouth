// CHI6 · the two voices of a single note on /chi/oltre/ (author 2026-12-29: theremin on the melody, vibraphone below),
// the same recipes as scripts/tema-7-8.py, which renders the whole theme. Computed, no samples. Pure: mono samples in
// −1…1, silent at both ends; src/scripts/pentagramma.ts puts them in AudioBuffers.
type Samples = Float32Array<ArrayBuffer>;
const TAU = 2 * Math.PI;
function finish(out: Samples, rate: number, release: number): Samples {
  const n = out.length, z = Math.min(n, Math.floor(rate * release));
  let peak = 0;
  for (let i = 0; i < n; i++) { if (i >= n - z) out[i] *= ((n - 1 - i) / z) ** 2; peak = Math.max(peak, Math.abs(out[i])); }
  for (let i = 0; i < n; i++) out[i] /= peak || 1;
  return out;
}
/** Struck bar: fundamental, the fourth partial of a tuned bar, a short tenth, the motor's slow tremolo. */
export function vibrafono(hz: number, rate: number, seconds: number): Samples {
  const out = new Float32Array(Math.floor(rate * seconds));
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, w = TAU * hz * t;
    out[i] = (Math.exp(-t / 1.5) * Math.sin(w) + 0.22 * Math.exp(-t / 0.35) * Math.sin(4 * w) + 0.08 * Math.exp(-t / 0.07) * Math.sin(9.9 * w)) * (1 + 0.18 * Math.sin(TAU * 5.2 * t)) * (1 - Math.exp(-t / 0.0015));
  }
  return finish(out, rate, 0.3);
}
/** Hand near the antenna: slides up into the pitch, no hard attack, vibrato that opens as the note holds. */
export function theremin(hz: number, rate: number, seconds: number): Samples {
  const out = new Float32Array(Math.floor(rate * seconds)), partials = [1, 0.42, 0.2, 0.085, 0.04, 0.018];
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, open = Math.min(1, Math.max(0, (t - 0.1) / 0.22)), v = Math.sin(TAU * 5.6 * t);
    phase += (TAU * hz * 2 ** ((-2 * Math.exp(-t / 0.022) + 0.34 * open * v) / 12)) / rate;
    let y = 0;
    for (let k = 0; k < partials.length; k++) y += partials[k] * Math.sin((k + 1) * phase);
    out[i] = y * (1 - Math.exp(-t / 0.022)) * (1 + 0.05 * open * v);
  }
  return finish(out, rate, 0.25);
}
