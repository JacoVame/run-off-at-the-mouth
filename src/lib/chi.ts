// «Chi sono» (spec docs/spec/CHI-chi-sono.md). Like «Come è fatto», the page is NOT published automatically (CHI-6):
// it stays out of the built site, the footer and the colophon until the author approves every text and every entry's
// status (CHI-14) by setting CHI_APPROVED to true. Until then it is built only in `astro dev` and with CHI_PREVIEW=1
// (tests and author previews; never set it in a production workflow). scripts/check-dist.mjs enforces this through
// scripts/chi-dist.mjs. Plain TypeScript, no Astro imports: check-dist.mjs imports this file directly.

export const CHI_APPROVED = true; // the author approved every text and entry (CHI-14, findings 2026-12-13 and 2026-12-17)

export const CHI_BASE = '/chi/';

/** Preview-only examples of the 3D forms and of the photo slot (CHI3D-E, CHI-D15): never built in production. */
export const CHI_EXAMPLES = '/chi/esempi/';

/** Whether /chi/ is built and linked. */
export function chiVisible(dev: boolean, preview: string | undefined): boolean {
  return CHI_APPROVED || dev || preview === '1';
}

/** Whether the examples page is built: only in dev or a preview build, even after approval. */
export function chiExamplesVisible(dev: boolean, preview: string | undefined): boolean {
  return dev || preview === '1';
}
