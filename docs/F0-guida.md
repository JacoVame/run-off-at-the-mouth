# F0 — Guida passo-passo (solo GitHub + Squarespace, niente locale)

Obiettivo: `https://www.gagliano.dev` mostra la soglia del sito, con HTTPS, e ogni modifica al repo la ripubblica da sola.
Costo: €0 (oltre al dominio). Tempo: ~1 ora di lavoro + attesa DNS/certificato (da minuti ad alcune ore).

Ti servono solo: un account GitHub (con 2FA attiva) e l'accesso a Squarespace Domains.

---

## Passo 1 — Crea il repository (GitHub, nel browser)

1. github.com → **New repository**.
2. Name: `run-off-at-the-mouth` · Visibility: **Public** · **non** aggiungere README/.gitignore/licenza.
3. **Create repository**.

> Perché Public: GitHub Pages sul piano gratuito funziona solo con repo pubblici. Conseguenza: **tutto ciò che committi è pubblico, bozze comprese**. Le bozze segrete non vanno qui (vedi "Bozze private" in fondo).

## Passo 2 — Carica lo scaffold

Dimmi `proprietario/nome-repo` in chat: lo carico io. In alternativa, nel repo vuoto: **uploading an existing file** e trascini i file (richiede i file sul dispositivo: è un'eccezione temporanea).

Dopo il caricamento parte da sola la prima azione "Deploy to GitHub Pages". **Fallirà** finché non fai il passo 3: è normale.

## Passo 3 — Attiva Pages con GitHub Actions

Repo → **Settings** → **Pages** → *Build and deployment* → **Source: GitHub Actions**.
Poi: **Actions** → "Deploy to GitHub Pages" → **Run workflow**. Attendi il segno verde.

## Passo 4 — Imposta il dominio nel repo (PRIMA del DNS)

Settings → Pages → **Custom domain** → scrivi `www.gagliano.dev` → **Save**.
(Fai questo prima di toccare il DNS: riduce il rischio che qualcun altro "rivendichi" il tuo dominio.)

## Passo 5 — Raccomandato: verifica la proprietà del dominio

Account GitHub (la tua foto in alto a destra) → **Settings** → **Pages** → **Add a domain** → `gagliano.dev`.
GitHub ti dà un record **TXT** (nome tipo `_github-pages-challenge-TUOUTENTE`). Lo aggiungi nel passo 6 insieme agli altri record, poi clicchi **Verify**.

## Passo 6 — DNS su Squarespace

Squarespace → **Domains** → `gagliano.dev` → **DNS** → **DNS Settings** → *Custom Records* → **Add record**.

Prima: se vedi record preesistenti per `@` o `www` che puntano a Squarespace (parcheggio/sito), **eliminali**: farebbero conflitto. (Sul dominio c'è l'inoltro email di Squarespace, con i record MX/SPF di Mailgun, e il record `_domainconnect`: **lasciali**, non confliggono con GitHub Pages. Non premere "Aggiungi valori preimpostati": aggiungerebbe record del sito Squarespace che confliggono.)

Aggiungi:

| Tipo | Host | Valore |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `TUOUTENTE.github.io` |
| TXT *(se hai fatto il passo 5)* | quello indicato da GitHub | quello indicato da GitHub |

Se Squarespace non ti lascia creare i record A sull'apex, scrivimelo: c'è un'alternativa (Cloudflare per il DNS).

## Passo 7 — Verifica con il pulsante

Repo → **Actions** → **Verify domain** → **Run workflow** (domain: `gagliano.dev`).
Legge i DNS e prova HTTPS. Se fallisce con errori DNS: aspetta e rilancia (la propagazione può richiedere ore).
Questo controllo gira anche da solo ogni lunedì: se il sito si rompe, GitHub ti manda una mail.

## Passo 8 — Attiva HTTPS obbligatorio

Quando il DNS è giusto, in Settings → Pages compare **Enforce HTTPS**: spuntalo. Se è grigio, il certificato è ancora in emissione (può servire un'ora o più): riprova dopo.

> `.dev` accetta **solo HTTPS**: finché il certificato non c'è, il browser rifiuta di aprire il sito. È normale, non è un errore tuo.

## Fatto quando (Definition of Done F0)

- [ ] `https://www.gagliano.dev` mostra la soglia (Leggi / Esplora)
- [ ] `https://gagliano.dev` rimanda a `www`
- [ ] Workflow **Verify domain** tutto verde
- [ ] Una modifica al repo si ripubblica da sola (prova: cambia una frase nella home dal browser, **commit**, guarda Actions)

---

## Come modifichi il sito senza installare nulla

- Nel repo premi il tasto `.` (punto): si apre l'editor web (github.dev). Modifichi, poi *Source Control → Commit & Push*.
- Nuovi articoli: copia `src/content/posts/_esempio-di-articolo.md` con un nome nuovo, `draft: false`, commit. Se sbagli un campo, la build fallisce con un messaggio che dice quale.

## Problemi comuni

| Sintomo | Causa probabile | Cosa fare |
|---|---|---|
| Actions rosso al primo deploy | Pages non ancora su "GitHub Actions" | Passo 3, poi *Run workflow* |
| Verify: "A mancanti/in più" | Record vecchi di Squarespace rimasti | Elimina quelli che non sono i 4 GitHub |
| Verify: errore TLS/certificato | Certificato in emissione | Attendi, rilancia |
| Il sito si apre ma senza stile | `base` impostato in `astro.config.mjs` | Non deve esserci (dominio custom) |
| "Enforce HTTPS" grigio | DNS non ancora corretto o cert in corso | Rilancia Verify, attendi |
| Il dominio sparisce dalle Pages dopo un deploy | CNAME mancante | Il file `public/CNAME` deve restare |

## Bozze private

Con repo pubblico, ogni versione di ogni bozza è leggibile da tutti. Soluzione: un **secondo repo privato** (`run-off-bozze`) dove scrivi; quando un articolo è pronto lo copi nel repo pubblico. Gratis, ma è un passaggio manuale: lo automatizzeremo in F1 se serve.

## Controlli da riga di comando (per quando avrai il notebook)

> **Nota del 2026-12-12 (fase H1):** il sito passa a Cloudflare e gli script hanno parametri nuovi. Questi comandi valgono solo per la configurazione su GitHub Pages; quelli aggiornati sono in [`docs/H1-guida.md`](H1-guida.md):
> `pwsh ./scripts/Test-Dns.ps1 -Zones run-off-at-the-mouth.me,run-off-at-the-mouth.net,run-off-at-the-mouth.info` e
> `pwsh ./scripts/Test-Site.ps1 -Canonical run-off-at-the-mouth.me -Redirects run-off-at-the-mouth.net,run-off-at-the-mouth.info,www.run-off-at-the-mouth.me`.

```powershell
pwsh ./scripts/Test-Dns.ps1  -Domain gagliano.dev -GitHubUser TUOUTENTE
pwsh ./scripts/Test-Site.ps1 -Domain gagliano.dev
```
