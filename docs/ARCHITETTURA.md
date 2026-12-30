# Run off at the mouth — Architettura v0.3 (hosting a fasi, GitHub-only)

Data: 2026-11-29 · Dominio target: `www.gagliano.dev` · Natura: divulgativo, no profit, single author

> Stato: **v0.3** (vedi §0.1 per cosa è cambiato rispetto alla v0.2). Le 6 decisioni di §8 sono confermate dall'autore il 2026-11-29. Le restanti assunzioni sono marcate `[A]`.
> Le stime di costo/effort sono a priori, non misurate: leggile come ordini di grandezza conservativi.

---

## 0. Sintesi decisionale

1. **Squarespace non ospita questo progetto.** Il suo sito-builder non esegue un backend .NET custom. Squarespace serve solo come *registrar/DNS* del dominio (se il dominio è lì). L'hosting sta altrove (§6).
2. **Contenuti = file Markdown in git**, non un CMS con CRUD admin. Il DB tiene solo ciò che è davvero dinamico: commenti, reazioni, grafo delle relazioni (proiezione dei frontmatter).
3. **Front-end statico-first (Astro) + API .NET 10 minimal**, stesso origin, un solo deploy.
4. **Hosting a fasi.** F0–F2 (lettura + mappa, tutto statico): **GitHub Pages**, €0, zero server. Il VPS (~€6/mese) + Cloudflare + SQLite/Litestream entrano solo in F3, quando servono commenti e reazioni. Niente Kubernetes, niente Azure SQL.
5. **Nessun account lettore in v1.** Commenti pre-moderati + Turnstile. Admin = solo tu, con passkey.
6. **Niente stelle.** Reazioni non punitive (nessun voto basso): coerente col tuo "nessuna gogna".
7. **Firma del progetto: la mappa delle relazioni.** Due porte d'ingresso: *Leggi* (lineare, rassicurante) ed *Esplora* (grafo).
8. Resilienza proporzionata: backup continuo + restore provato; il resto (outbox, bulkhead, circuit breaker su tutto) sarebbe over-engineering per questo carico.

### 0.1 Cosa cambia nella v0.3

Vincolo nuovo: **niente ambiente locale, tutto su GitHub** (finché non c'è il notebook) e poca familiarità con server. Conseguenze:

- F0–F2 non hanno backend: GitHub Pages basta e avanza. Il VPS (e l'ops che comporta) slitta a F3.
- Cloudflare non serve più in F0: meno strumenti da imparare. Rientra con il VPS.
- Build, deploy e controlli girano in **GitHub Actions** con pulsante "Run workflow"; gli script PowerShell fanno da verifica (DNS, HTTPS) e sono eseguibili anche in locale quando sarà.
- Il repo è **pubblico** (Pages gratuito lo richiede): bozze in un repo privato separato.
- Il contenuto resta Markdown+frontmatter in git; le relazioni sono validate a build time (un link a un articolo inesistente rompe la build).

Scaffold pronto in `site/` (Astro 7, Node ≥ 22.23.4); guida operativa: `docs/F0-guida.md`.

---

## 1. Principi e vincoli (derivati dal brief)

| Principio | Conseguenza tecnica |
|---|---|
| "Senza spaventare nessuno, ma provocando coi contenuti" | UI calma, lettura lineare di default; la complessità (mappa) è opt-in |
| "Nessuna gogna per le debolezze" | Moderazione preventiva, niente voti negativi, niente thread infiniti, niente email pubbliche |
| Non-profit, divulgativo | Costo ricorrente minimo, zero tracker di terze parti, zero pubblicità |
| Contenuti tecnico-scientifici (matematica, diagrammi) | KaTeX/SVG di prima classe, tipografia seria, accessibilità |
| Autore unico | Workflow git-native; admin UI è un lusso, non un requisito |
| Non clonare i blog soliti | Identità visiva e struttura informativa proprie (§3) |

---

## 2. Architettura

```mermaid
flowchart LR
  R[Lettore] -->|HTTPS| CF[Cloudflare: DNS + CDN + WAF + Turnstile]
  CF --> CD[Caddy / reverse proxy]
  subgraph VPS EU
    CD -->|/ statico| ST[(wwwroot: build Astro)]
    CD -->|/api/*| API[.NET 10 Minimal API]
    API --> DB[(SQLite WAL)]
    DB -. replica continua .-> OBJ[(Object storage: Litestream)]
  end
  GIT[(GitHub: contenuti .md + codice)] -->|CI: build + test| ST
  GIT -->|CI: reindex relazioni| API
  A[Admin: tu] -->|passkey| API
```

### Decisioni (ADR-lite)

| # | Decisione | Alternativa scartata | Perché |
|---|---|---|---|
| D1 | Contenuti in Markdown + frontmatter, in git | CMS custom con CRUD in DB | Versioning, backup, offline, nessuna superficie di attacco per l'authoring. Il CRUD "vero" serve solo con più autori |
| D2 | Astro (islands) per il FE | Blazor | Un sito di lettura deve spedire ~0 JS. Blazor ha senso per app, non per contenuto. Hai 20 anni di TS: il costo del toolchain Node è basso |
| D3 | Same-origin: statico + `/api` dietro un solo proxy | FE su Pages + API su altro host | Niente CORS, cookie semplici, un solo deploy. Si può separare dopo (FE su Cloudflare Pages) senza riscrivere |
| D4 | SQLite WAL + Litestream | Azure SQL / Postgres gestito | Un file, restore banale, costo ~0. Carico atteso: pochissime scritture. **Non** metterlo su Azure Files/SMB: il locking di SQLite su file share di rete è inaffidabile |
| D5 | VPS singolo | Azure Container Apps scale-to-zero | ACA ha un free grant mensile (180k vCPU-s, 360k GiB-s, 2M richieste per subscription) ma serve un DB persistente separato: annulla il vantaggio |
| D6 | Cloudflare davanti (free) | Esposizione diretta | DNS, cache, WAF gestito, Turnstile anti-bot. Riduce il lavoro di hardening |
| D7 | .NET 10 Minimal API + EF Core (SQLite provider) | Node/Express | Il tuo stack di eccellenza; typed, testabile, stessa lingua di chi manutiene |

Cloudflare Workers non esegue C#: per questo il backend .NET sta su VPS e non "serverless gratuito".

> **Nota 2026-12-30 (fase F3, spec `docs/spec/F3-backend.md`):** l'autore ha scelto di portare tutto il backend su Cloudflare, in TypeScript, nello stesso Worker che serve il sito statico («Si aprila e decidiamo tutto passo passo: opzione A»). Per F3 **D4, D5 e D7 sono superate**: D1 (SQLite gestito, Time Travel) al posto di SQLite WAL + Litestream, nessun VPS, Worker TypeScript al posto di .NET 10 Minimal API. D3 (same-origin) e D6 (Cloudflare davanti, Turnstile) restano valide. Accesso admin con Cloudflare Access al posto delle passkey; copie notturne di D1 su R2; misure con Workers Logs e Analytics Engine, senza cookie e senza script di terzi. La tabella sopra resta com'era, come progetto storico. Le dieci decisioni sono F3-D1…D10 nella spec.

---

## 3. Front-end + UI/UX

### 3.1 Information architecture

- `/` — **soglia**: motto ("più potenti del continuo"), due porte: **Leggi** · **Esplora**.
- `/leggi` — feed cronologico/tematico, card pulite, tempo di lettura, livello (`Per chiunque` / `Per chi vuole scavare` / `Tecnico`).
- `/esplora` — mappa a grafo di articoli e concetti (Escher, Gödel, Dijkstra, Kant… come *nodi concetto*), con vista lista equivalente.
- `/p/{slug}` — articolo: testo, formule, figure, "Dove porta" (relazioni tipizzate), reazioni, commenti.
- `/chi` — la tua mente senza spaventare: breve, personale, con il codice di condotta dei commenti.
  - *Nota 2026-12-17 (fase CHI, spec `docs/spec/CHI-chi-sono.md`):* `/chi` ora porta anche il CV e la linea del tempo, generati da un'unica fonte di dati (`src/data/chi/`: voci, ere, testi), con la foto dell'autore e testi approvati da lui. La riga sopra resta com'era; il codice di condotta dei commenti non fa parte di questa fase.
- `/feed.xml` (RSS), `/privacy`, `/colophon` (come è costruito il sito: coerente col tema).

### 3.2 Principi UX

- **Due livelli di profondità per ogni articolo**: apertura "spiegala a un bambino" (il tuo tratto da divulgatore) e sezioni tecniche espandibili. Il lettore sceglie quanto scendere.
- **Mappa mai obbligatoria**: ogni informazione raggiungibile dalla mappa lo è anche da lista/link testuali (no-JS e screen reader).
- **Relazioni tipizzate** (`cita`, `estende`, `è analogo a`, `contraddice`, `applica`): sono il contenuto editoriale più originale del sito.
- **Interazioni lievi**: nessun popup, nessun banner cookie (non servono se non usi tracker, §5.5), nessun infinite scroll.

### 3.3 Design

- Tipografia: serif variabile per la lettura (self-hosted, no Google Fonts), mono per formule/codice. Scala modulare, misura 60–70 caratteri.
- Palette sobria, tema chiaro/scuro (`prefers-color-scheme`), contrasto WCAG 2.1 AA minimo.
- Matematica: **KaTeX renderizzato a build-time** (zero JS a runtime per le formule).
- Figure: SVG inline; animazioni "alla Escher" solo come *islands* opt-in con `prefers-reduced-motion` rispettato.
- Mappa: canvas/SVG con `d3-force` o simile, caricata solo su `/esplora` e come mini-mappa lazy nell'articolo.

### 3.4 Budget prestazionale `[A]`

- Pagina articolo: JS ≤ 50 KB gzip (esclusa mappa), LCP < 2,5 s su 4G, CLS ≈ 0.
- Ricerca client-side su indice statico (es. Pagefind) in fase 4.

### 3.5 i18n

IT di default `[A]`. Struttura slug/frontmatter predisposta per EN (`lang`, `translationOf`), attivabile dopo.

---

## 4. Back-end

Domini (un solo deployable, moduli interni):

| Modulo | Responsabilità |
|---|---|
| **Content Projection** | Al deploy legge frontmatter e popola `Node`/`Edge` (proiezione, la fonte di verità resta git) |
| **Relations** | Espone il grafo e i "correlati" per articolo |
| **Engagement** | Reazioni e commenti |
| **Moderation** | Coda commenti, decisioni, notifiche email |
| **Auth (admin)** | Passkey, sessione admin |

### 4.1 Modello dati (SQLite)

```text
Node(Slug PK, Kind{Post|Concept|Person}, Title, Lang, PublishedAt)
Edge(FromSlug, ToSlug, Type{cita|estende|analogo|contraddice|applica}, Note, PK(FromSlug,ToSlug,Type))
Comment(Id, PostSlug, ParentId NULL, DisplayName, BodyMd, Status{Pending|Approved|Rejected},
        CreatedAt, IpHash, IdemKey UNIQUE)
Reaction(PostSlug, Dimension{chiaro|utile|fa_pensare}, VoterTokenHash, CreatedAt,
         UNIQUE(PostSlug, Dimension, VoterTokenHash))
```

- Commenti: **profondità massima 1** (risposta a commento, mai oltre).
- Reazioni: tre dimensioni positive, toggle. Nessun punteggio mostrato sotto una soglia minima di voti `[A: N=5]` per evitare l'effetto "primo che passa".

### 4.2 API (`/api/v1`)

| Metodo | Path | Note |
|---|---|---|
| GET | `/graph` | nodi+archi (cacheable, ETag) |
| GET | `/posts/{slug}/related` | correlati tipizzati |
| GET | `/posts/{slug}/comments` | solo `Approved` |
| POST | `/posts/{slug}/comments` | Turnstile + rate limit + `Idempotency-Key`; crea `Pending` |
| POST | `/posts/{slug}/reactions` | toggle idempotente |
| GET/PATCH | `/admin/comments?status=` | solo admin |
| POST | `/admin/reindex` | rilancia la proiezione (chiamato anche da CI) |
| GET | `/healthz` | liveness/readiness |

### 4.3 Regole

- Corpo commento: Markdown **ristretto** (enfasi, citazione, codice inline); niente HTML grezzo; niente link nel primo commento di un nuovo autore.
- Commento sempre **pre-moderato**. Codice di condotta in una riga: *si critica l'idea, non la persona*.
- Outbound (email di notifica a te, verifica Turnstile): timeout breve + retry con backoff esponenziale e jitter (`Microsoft.Extensions.Resilience`). Fallimento ⇒ il commento resta comunque in coda admin; nessuna perdita.

---

## 5. Persistenza, resilienza, sicurezza, accessi

### 5.1 Ruoli

| Ruolo | Chi | Può |
|---|---|---|
| Anonimo | chiunque | leggere, reagire, proporre commenti (pre-moderati) |
| Admin | solo tu | moderare, reindex, vedere metriche |

Ruolo "Lettore autenticato": **rinviato**. Costa GDPR (dati personali), gestione credenziali/IdP, abuso e supporto, senza benefici per un blog divulgativo. Rivalutare solo se emerge un bisogno reale.

### 5.2 Persistenza e recupero

- SQLite in WAL su volume dedicato; **Litestream** replica continuamente su object storage.
- Contenuti e codice su GitHub = seconda copia indipendente.
- Provisioning riproducibile (cloud-init + `docker compose`), così il VPS è sostituibile.
- Obiettivi `[A, non misurati]`: RPO ≈ secondi–minuti; RTO ≈ 30–60 min con restore guidato. **Il restore va provato in F0**, non assunto.

### 5.3 Resilienza (proporzionata)

- Lettura: HTML/asset statici, cache lunga su Cloudflare. Se l'API è giù, articoli e mappa statica restano; commenti/reazioni degradano con messaggio ("temporaneamente non disponibili").
- Scrittura: idempotenza (chiave + vincoli UNIQUE), timeout e rate limit.
- Fase successiva opzionale: spostare il build statico su Cloudflare Pages per indipendenza dall'origin.
- Fuori scope (giustificato): outbox transazionale, bulkhead, multi-region. Un solo nodo, scritture rare.

### 5.4 Sicurezza

- Edge: proxy Cloudflare, regole WAF gestite, Turnstile sui POST pubblici. Origin raggiungibile solo dagli IP Cloudflare.
- Host: SSH solo con chiave, aggiornamenti automatici di sicurezza, container non-root, FS read-only salvo `/data`.
- App: CSP stretta con nonce, HSTS, cookie `HttpOnly; Secure; SameSite=Lax`, antiforgery sulle rotte admin, `RateLimiter` integrato di ASP.NET Core, validazione e sanitizzazione input, logging senza dati personali.
- Admin: **passkey/WebAuthn** (supporto in ASP.NET Core Identity su .NET 10: *da verificare con uno spike in F0*). Opzionale: Cloudflare Access davanti a `/admin`.
- Segreti: variabili d'ambiente/secret store, mai in git; Dependabot attivo.
- `.dev` è nella HSTS preload list: **HTTPS obbligatorio**, nessuna fase http.

### 5.5 Privacy (GDPR, Italia) — non è consulenza legale

- Nessun cookie di tracciamento; analytics cookieless (o nessuno).
- IP mai salvato in chiaro: hash con sale a rotazione periodica. Email non richiesta per commentare.
- Font e librerie self-hosted (nessuna chiamata a terzi dal browser, salvo Turnstile).
- Pagina privacy con retention (es. commenti rifiutati cancellati dopo 30 giorni `[A]`) e canale per cancellazione.

---

## 6. Deploy su gagliano.dev

> **v0.3:** §6.2–6.5 descrivono il deploy di **F3** (VPS + Cloudflare). Per F0–F2 il deploy è GitHub Pages: record DNS e passi in `docs/F0-guida.md` (stessi 4 record A + CNAME `www`, ma verso GitHub). Il costo ricorrente fino a F3 è €0.

### 6.1 Cos'è Squarespace qui

Squarespace ha due prodotti distinti: il **sito-builder** (ospita il *suo* sito) e **Domains** (registrar + DNS). Per questo progetto ti serve solo il secondo. **Confermato: paghi solo il dominio**, nessun piano sito da disattivare.

Dal pannello Domains di Squarespace si possono aggiungere record DNS custom di tipo A, AAAA, ALIAS e CNAME. Una fonte di terze parti afferma che gli A record non siano modificabili: contraddice la documentazione ufficiale, ma se nel tuo pannello non vedi l'opzione, usa la via B.

### 6.2 Collegare il dominio — due vie

**Via A (minima)**: in Squarespace → Domains → `gagliano.dev` → DNS → Custom Records:

1. `A` `@` → IP del VPS (e `AAAA` se hai IPv6).
2. `CNAME` `www` → `gagliano.dev`.
3. Rimuovi i record Squarespace di default che puntano al loro sito.

**Via B (consigliata)**: nameserver su Cloudflare (il dominio resta registrato su Squarespace).

1. Crea account Cloudflare → *Add site* `gagliano.dev` (piano Free) → ottieni 2 nameserver.
2. Sul dominio c'è l'inoltro email di Squarespace (MX/SPF Mailgun): in F3, prima di cambiare i NS, ricrea questi record in Cloudflare.
3. In Squarespace Domains imposta i nameserver custom con quelli di Cloudflare (l'etichetta esatta del menu può variare: verificala nel pannello).
4. In Cloudflare: `A` `@` → IP VPS (proxied), `CNAME` `www` → `@`; SSL/TLS in modalità *Full (strict)*.
5. Sul VPS: certificato origin (Cloudflare Origin CA) o Let's Encrypt via DNS-01 in Caddy.
6. Propagazione: attesa fino a ~24 h in casi sfavorevoli; verifica con `dig`.

### 6.3 Dove ospitare

| Opzione | Costo indicativo | Pro | Contro | Verdetto |
|---|---|---|---|---|
| **VPS EU + Cloudflare** | ~€6/mese ex IVA (listino EU giugno 2026: €5,49 + €0,50 IPv4) `[verifica all'ordine: i prezzi 2026 sono instabili e un piano risultava non ordinabile]` | Controllo, SQLite semplice, costo prevedibile | Sei tu l'ops (patch, backup) | **Raccomandata** |
| Cloudflare Pages (solo statico) | €0 (asset statici gratuiti e illimitati) | Zero ops per la lettura | Non esegue .NET; commenti/reazioni richiedono altro | Utile come fase 2 per il solo FE |
| Azure Container Apps + DB gestito | Free grant, ma DB a pagamento | Zero server da gestire | DB persistente = costo e complessità; SQLite su file share sconsigliato | Scartata |
| Squarespace sito-builder | piano a pagamento | Nessuna ops | Niente backend custom, niente grafo/commenti tuoi | Scartata |

Nota Cloudflare D1: dal 1 settembre 2026 il free tier blocca le query oltre i limiti giornalieri. Un altro motivo per non appoggiare la persistenza su servizi free "a quota".

### 6.4 Costo ricorrente stimato `[A]`

- VPS: ~€6/mese · Cloudflare: €0 · backup object storage: centesimi/mese (stima) · dominio: rinnovo annuale come da tuo pannello Squarespace.
- **Totale ≈ €6–8/mese ex IVA** + rinnovo dominio.

### 6.5 CI/CD

GitHub Actions: build Astro → test API → immagine container → deploy SSH/Compose sul VPS → `POST /admin/reindex`. Rollback = tag precedente dell'immagine.

### 6.6 Pubblicazione programmata (F1c, 2026-12-02)

> **Sospesa dall'autore il 2026-12-07**: il deploy giornaliero è commentato in `.github/workflows/deploy.yml`. Quanto segue descrive il meccanismo, pronto a ripartire.

Spec: `docs/spec/F1c-scheduled-publication.md`.

- **Regola.** Un articolo è visibile se ha `draft: false` e la data di `publishedAt` cade **oggi o prima**. Le date si confrontano come giorni di calendario di `Europe/Rome`, non come istanti in UTC. Il confronto sta in `src/lib/schedule.ts` (funzioni pure, testate in `tests/schedule.test.ts`).
- **Un solo punto di accesso.** Pagine, feed, sitemap, `/leggi/` e `/esplora/` passano tutti da `getPublishedPosts()` (`src/lib/posts.ts`). Prima del suo giorno un articolo programmato non compare da nessuna parte e la sua URL risponde con la 404 del sito.
- **Legami verso un articolo programmato.** Restano nascosti finché il target non esce (decisione dell'autore), con una riga `[pubblicazione]` nel log del build. Un legame verso una bozza o verso un articolo inesistente fa fallire il build.
- **Sviluppo locale.** Con `astro dev` gli articoli programmati si vedono come le bozze.
- **Anteprima.** `PUBLISH_AS_OF=AAAA-MM-GG npx astro build` costruisce il sito come apparirà quel giorno. La variabile si legge in un solo punto e non va mai impostata nei workflow; un valore non valido fa fallire il build.
- **Build programmato.** `deploy.yml` ha un trigger `schedule` con cron `10 6 * * *` e `timezone: 'Europe/Rome'`: ogni giorno alle 06:10 ora di Roma, d'inverno e d'estate (decisione dell'autore del 2026-12-07; prima era 05:10 UTC). Ricostruisce e pubblica ogni giorno.
- **Ripiego.** Se un'esecuzione programmata non parte o arriva tardi: Actions → *Deploy to GitHub Pages* → *Run workflow* (`workflow_dispatch`).
- **Limiti di GitHub sui workflow programmati** (F1c-9). Fonte: [Events that trigger workflows, sezione `schedule`](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), letta dalla sessione il 2026-12-07 (HTTP 200). Citazioni testuali:
  - Ritardi e perdite: «The `schedule` event can be delayed during periods of high loads of GitHub Actions workflow runs. High load times include the start of every hour. If the load is sufficiently high enough, some queued jobs may be dropped. To decrease the chance of delay, schedule your workflow to run at a different time of the hour.» Il nostro cron parte al minuto 10, non all'inizio dell'ora; il 2026-12-03 è comunque partito con 14 minuti di ritardo. Se un'esecuzione viene persa, l'articolo del giorno esce solo col deploy successivo: serve il ripiego qui sopra.
  - Ramo: «This event will only trigger a workflow run if the workflow file exists on the default branch. Scheduled workflows will only run on the default branch.» e «Scheduled workflows run on the latest commit on the default branch.» Per noi è `main`: un articolo programmato esce solo se è già su `main`.
  - Inattività: «In a public repository, scheduled workflows are automatically disabled when no repository activity has occurred in 60 days.» Il repository è pubblico: dopo 60 giorni senza attività la pubblicazione giornaliera si ferma da sola. Lo stesso passo dice come riattivarla: «For a deactivated scheduled workflow, if a user with write permissions to the repository makes a commit that changes the cron schedule on the workflow, the workflow will be reactivated», oppure dalla pagina di GitHub *Disabling and enabling a workflow*.
  - Fuso orario: «By default, scheduled workflows run in UTC. You can optionally specify a timezone using an IANA timezone string for timezone-aware scheduling.» Applicato il 2026-12-07 su decisione dell'autore: `timezone: 'Europe/Rome'`, sempre alle 06:10 di Roma.
  - Intervallo minimo: «The shortest interval you can run scheduled workflows is once every 5 minutes.» Non ci riguarda (un'esecuzione al giorno).

---

## 7. Roadmap a fasi (con Definition of Done)

Stime a priori, singolo sviluppatore, ±50% `[A]`.

| Fase | Contenuto | Effort | DoD |
|---|---|---|---|
| **F0 Fondamenta** | Repo GitHub, Astro, Pages, DNS Squarespace, workflow di verifica | 0,5–1 gg (+ attesa DNS/cert) | `https://www.gagliano.dev` risponde in HTTPS; apex→www; deploy automatico da push; workflow *Verify domain* verde |
| **F1 Lettura** | Pipeline MD→statico, KaTeX, tema, 3 articoli reali, feed RSS | 4–6 gg | Lighthouse a11y ≥ 95; budget JS rispettato; 3 articoli pubblicati |
| **F2 Relazioni** | Proiezione grafo, `/esplora`, "Dove porta", vista lista equivalente | 3–5 gg | Ogni nodo raggiungibile anche senza JS; grafo < soglia di performance su mobile medio |
| **F3 Interazione** | **VPS + Cloudflare + SQLite/Litestream (restore provato)**, spike passkey, reazioni, commenti, moderazione, Turnstile, privacy | 7–11 gg | Test su idempotenza e rate limit; coda admin funzionante; pagina privacy pubblicata |
| **F4 Rifinitura** | Ricerca, OG images, EN opzionale, colophon | 3–4 gg | Checklist pre-lancio chiusa |

---

## 8. Decisioni e rischi

**Decisioni confermate (2026-11-29):**
1. Solo dominio su Squarespace, nessun piano sito.
2. Email: nessun servizio di posta, ma **è attivo l'inoltro email di Squarespace** (MX/SPF Mailgun): da preservare. Da tenere presente in F3 per l'SPF delle notifiche.
3. Solo italiano al lancio (struttura pronta per EN).
4. Commenti dopo F2: prima si pubblica e si legge (F3 della roadmap).
5. Authoring solo via git/Markdown; admin editor rinviato.
6. Tetto di spesa ≤ €10/mese (stima attuale €6–8 ex IVA: margine ridotto, vedi rischio prezzi VPS).

**Rischi:**
- *Ops a carico tuo* (patch, backup): mitigato da IaC, aggiornamenti automatici e restore provato.
- *Prezzi VPS volatili nel 2026*: verificare all'ordine; l'architettura è portabile su qualunque VPS Linux.
- *Spam/abuso commenti*: Turnstile + pre-moderazione; il costo reale è il tuo tempo di moderazione.
- *Scope creep della mappa*: si rilascia prima la lettura (F1); la mappa non blocca il lancio.

---

## 9. Fonti

- Squarespace — record DNS custom: https://support.squarespace.com/hc/articles/360002101888
- Hetzner — prezzi 2026: https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/
- Azure Container Apps — free grant: https://learn.microsoft.com/en-us/azure/container-apps/billing
- Cloudflare Workers — pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare D1 — enforcement free tier: https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/
