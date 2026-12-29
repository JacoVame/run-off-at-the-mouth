# Run off at the mouth

Sito personale divulgativo, senza scopo di lucro — https://run-off-at-the-mouth.me

- Stack: [Astro](https://astro.build) (statico), pubblicato su Cloudflare Workers (solo file statici) con GitHub Actions, dopo i controlli. Ambiente locale: `docker compose` (vedi `docs/H1-guida.md`).
- Contenuti: Markdown in `src/content/posts/` (campi validati a build time, relazioni incluse).
- Operatività: script PowerShell in `scripts/`, workflow in `.github/workflows/`.
- Setup guidato: [`docs/F0-guida.md`](docs/F0-guida.md) (GitHub Pages, storico); da H1 hosting, domini e Docker in [`docs/H1-guida.md`](docs/H1-guida.md).
- Architettura: [`docs/ARCHITETTURA.md`](docs/ARCHITETTURA.md).

Comandi locali (opzionali, richiedono Node ≥ 22.23.4): `npm install`, `npm run dev`, `npm run build`.

## Temi

Tre temi (neon viola, neon corallo, ambra), definiti in `src/styles/tokens.ts`. Il lettore sceglie dal selettore in testata; senza scelta si segue il tema del sistema (scuro → neon viola, chiaro → ambra). Dopo ogni modifica ai colori: `node scripts/check-contrast.mjs` (soglia WCAG AA 4,5:1).
