// Contact form sending (spec docs/spec/CON-contatti.md, CON-5). This is the ONLY place where real sending plugs in:
// write a ContactSender that delivers the message (to a service the author chooses) and export it as `sender`.
// The page (src/pages/contatti.astro) and its script (src/scripts/contact.ts) do not change.
// Before going live: the privacy notice (CON-D5) must be on the page; it is the author's text, not the agent's.
// Plain TypeScript, no DOM and no Astro imports, so tests/contact.test.ts can run it under node --test.

export interface ContactMessage {
  nome: string;
  cognome: string;
  email: string;
  note: string;
}

export type SendResult = { ok: true } | { ok: false; reason: 'not-connected' | 'invalid' | 'failed' };

export interface ContactSender {
  send(message: ContactMessage): Promise<SendResult>;
}

/** Today's sender: nothing is sent, nothing is stored, nothing leaves the browser (CON-2). */
export const notConnected: ContactSender = {
  async send() {
    return { ok: false, reason: 'not-connected' };
  },
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Trims the fields and checks them as the form does (CON-4): every field required, email well formed. */
export function normalize(input: Record<keyof ContactMessage, unknown>): ContactMessage | null {
  const m = {
    nome: String(input.nome ?? '').trim(),
    cognome: String(input.cognome ?? '').trim(),
    email: String(input.email ?? '').trim(),
    note: String(input.note ?? '').trim(),
  };
  if (!m.nome || !m.cognome || !m.note || !EMAIL.test(m.email)) return null;
  return m;
}

/** The sender the page uses. Switch this one line when sending goes live. */
export const sender: ContactSender = notConnected;
