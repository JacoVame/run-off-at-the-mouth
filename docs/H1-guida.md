# H1 — Migrazione da GitHub Pages a Cloudflare: guida passo passo

Spec: `docs/spec/H1-cloudflare-hosting.md`. Sostituisce la guida del 2026-12-12.

Data: 2026-12-29. Repo letto su `main` a `eb9dca4`. Nessuna modifica fatta al repo, al DNS o all'hosting.

Legenda: **[TU]** = passo tuo (account, dashboard, credenziali). **[IO]** = lo faccio io in una PR. **[VERIFICA]** = come capisci che il passo è riuscito. **[ROLLBACK]** = come torni indietro.

---

## Cosa c'è già (non si parte da zero)

- La fase **H1** esiste: spec `docs/spec/H1-cloudflare-hosting.md`, guida `docs/H1-guida.md`, stato `IN PAUSA` dal 2026-12-12. Decisioni che avevi già preso allora:
  - **H1-D1:** `gagliano.dev` → 301 verso `.me` per 12 mesi.
  - **H1-D3:** test veloci a ogni push, test visivi solo sulle PR pronte e prima del deploy.
  - **H1-D4:** pubblica GitHub Actions, solo dopo i controlli verdi.
  - **H1-D5:** anteprime protette da Cloudflare Access, solo i tuoi indirizzi.
  - **H1-D6:** HSTS di un anno, senza preload.
- Il codice era nella **PR #43** (bozza): `wrangler.jsonc`, `public/_headers`, `deploy.yml` riscritto, `preview.yml`, Docker locale, script di verifica. Oggi è **240 commit indietro** rispetto a `main` ed è precedente all'interruttore `OFFLINE`, quindi non va unita così. La rifaccio da `main` attuale, riprendendo i suoi file.
- Allora i domini erano quattro (`.me`, `.net`, `.info`, `gagliano.dev`). Oggi citi solo `.me`: vedi domanda D2.

### Come pubblica oggi

| Cosa | Dove |
|---|---|
| Deploy | `.github/workflows/deploy.yml`: a ogni push su `main`, `withastro/action@v6` + `actions/deploy-pages@v5`. **Non** aspetta i test. |
| Interruttore offline | se esiste il file `OFFLINE` alla radice, il deploy carica solo `offline/` (`index.html`, `404.html`). |
| Origine canonica | `astro.config.mjs` (`site: 'https://www.gagliano.dev'`): da lì derivano canonical, OG, sitemap e RSS. |
| Altri punti con `gagliano.dev` | `public/CNAME`, `public/robots.txt` (sitemap), `scripts/check-dist.mjs` (`SITE`), `src/pages/[colophon].astro:68` (testo «Su GitHub Pages…»), `README.md`, `.github/workflows/verify-domain.yml` + `scripts/Test-Dns.ps1` e `scripts/Test-Site.ps1`, `src/data/chi/voci.yaml:273` (voce «Run off at the mouth (questo sito)»), `src/content/posts/_esempio-di-articolo.md` (contenuto). |
| Link al repo | `src/lib/doc.ts` e `src/lib/markdown/rehype-repo-sources.mjs` puntano a `github.com/JacoVame/run-off-at-the-mouth/blob/main/…` per le pagine «Come è fatto». Con repo privato diventano 404 per i lettori. |
| Repo | pubblico, 0 fork, 1 stella. |

### Minuti di Actions (misurati oggi, ultimi 30 giorni)

- `Test`: 447 esecuzioni. Su un campione di 27 esecuzioni recenti, il job `test` fattura 1 min e il job `visual` circa 12 min: **≈ 12,5 min fatturabili per esecuzione → ≈ 5.600 min/mese**.
- Altro: `Update visual references` ≈ 500 min di durata (quasi tutte saltate), Copilot review ≈ 200 min, deploy ≈ 50 min.
- Totale stimato: **circa 6.000 min/mese**. Oggi non costa nulla perché il repo è pubblico.
- Quota del piano Free sui repo privati: le fonti GitHub non concordano. Le pagine di billing dicono 2.000 min/mese, la pagina dei piani dice «$12 di calcolo incluso» ([Billing and usage](https://docs.github.com/en/actions/concepts/billing-and-usage), [GitHub's plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)). In entrambi i casi siamo **circa 3 volte sopra**. Il valore vero lo vedi tu in *Settings → Billing and licensing*.

---

## Risposta diretta: il repo privato

Spostare l'hosting su Cloudflare **non richiede** il repo privato: Workers serve il sito qualunque sia la visibilità del repo. Renderlo privato costa tre cose:

1. **CI a pagamento**, circa 3 volte la quota, a meno di ridurre i test visivi (H1-D3) o usare un runner self-hosted.
2. **Le pagine «Come è fatto» si rompono**, perché linkano i sorgenti su GitHub.
3. **L'esposizione passata resta.** Cloni, cache, archivi e copie fatte da altri non spariscono. Oggi i fork sono 0, ma un fork pubblico resterebbe pubblico, staccato in una rete nuova. Stelle e watcher vengono cancellati ([Setting repository visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)).

Il mio consiglio: migra prima l'hosting e lascia il repo privato come ultimo passo, separato. Lo fai solo dopo una settimana di minuti misurati con il nuovo piano dei test e una decisione sui link di «Come è fatto».

## Scelte tecniche

**Workers con asset statici, non Pages.** Cloudflare dice di usare Workers per i progetti nuovi: Pages resta supportato, ma le novità arrivano su Workers. Per un sito statico non serve nessuno script, basta `assets.directory` ([Workers best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/), [Migrate from Pages](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)). Hai già scelto così il 2026-12-12. Ci sono due vincoli:
- Un Worker serve un dominio personalizzato **solo se i nameserver sono di Cloudflare**, quindi i nameserver vanno spostati da Squarespace. Squarespace resta il registrar.
- Il redirect per la barra finale (`/leggi` → `/leggi/`) è un **307**, non il 301 di oggi ([HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)). I link interni hanno già la barra, quindi riguarda solo gli URL scritti a mano. Allora era stato accettato.

**Deploy da GitHub Actions, non Workers Builds.** Workers Builds costruisce e pubblica a ogni push e fa anche le anteprime per branch ([GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/)). Però non aspetta la tua suite, quindi pubblicherebbe `main` anche con i test rossi. Con Actions il deploy dipende dai controlli (H1-D4) e gli aggiungi circa 2 minuti per merge, trascurabili rispetto ai 12 dei test visivi. L'unico vantaggio di Workers Builds è che non consuma minuti GitHub, e conta solo con il repo privato.

**Modulo contatti.** Questa scelta lo aiuta: lo stesso Worker potrà avere più avanti un endpoint (per esempio `/api/contatti`) per l'invio vero, cosa che GitHub Pages non permette. Non fa parte di questa migrazione.

---

## Risposte dell'autore (2026-12-29)

- **D1:** `gagliano.dev` → redirect 301 verso `.me` (12 mesi, come H1-D1).
- **D2:** `.net` e `.info` ci sono ancora: redirect 301 verso `.me`, come `www.`.
- **D3:** `https://run-off-at-the-mouth.me` è l'unico indirizzo. I testi del colophon e di «Chi sono» te li propongo nella PR, per approvazione.
- **D4:** nessuna posta su `gagliano.dev`: i record MX/SPF di Mailgun non si copiano.
- **D5:** da verificare tu: *github.com/settings/billing* (o avatar → *Settings* → *Billing and licensing*). La pagina di riepilogo mostra il piano (*Free* o *Pro*); *Usage* mostra i minuti Actions inclusi e consumati. Da qui non lo posso leggere: la sessione vede solo il repository.
- **D6:** da confermare. Che il sito sia stato online in HTTPS dimostra che Pages aveva un certificato, non che il dominio sia *verificato* contro il takeover (sono due cose diverse). Controllo: avatar → *Settings* → *Pages* (del profilo, non del repo) → *Verified domains*: `gagliano.dev` deve comparire come *Verified*. Se c'è, il TXT `_github-pages-challenge-JacoVame` va copiato su Cloudflare e lasciato lì; se non c'è, si verifica prima del passo 9.

---

## Sequenza sicura

L'ordine è pensato perché ogni passo sia reversibile fino al successivo, e perché `gagliano.dev` non resti mai puntato a GitHub Pages con Pages spento.

### Passo 0 — Inventario DNS [TU]

1. Squarespace → *Domains* → ogni dominio (`run-off-at-the-mouth.me`, `.net`, `.info`, `gagliano.dev`) → *DNS*. Fai uno screenshot o un CSV `name,type,value,ttl` di **tutti** i record: MX, TXT (SPF, `_github-pages-challenge-…`, altre verifiche), CNAME, `_domainconnect`.
2. Mandami l'elenco in chat (non va nel repo). È la decisione aperta **H1-D2**: senza questo elenco non si toccano i nameserver.

**[VERIFICA]** Io interrogo ogni record via DoH e salvo i valori di partenza. Dopo ogni cambio di nameserver li confronto (H1-11).

### Passo 1 — DNSSEC su `.me`, `.net`, `.info` [TU]

Squarespace disattiva DNSSEC da solo quando passi a nameserver personalizzati, e lo chiede in conferma durante il cambio ([DNSSEC for Squarespace domains](https://support.squarespace.com/hc/en-us/articles/31094668921229-DNSSEC-for-Squarespace-domains)). Il rischio è che il record DS resti al registro mentre i nameserver sono già cambiati: i resolver che validano DNSSEC risponderebbero SERVFAIL. Su `.me`, `.net` e `.info`, senza sito vivo, il danno è nullo; vale lo stesso per `gagliano.dev`, che oggi serve solo il segnaposto e non ha posta.

- Squarespace → dominio → *DNS* → *DNSSEC* → spegni *DNS Security Extensions*. Squarespace indica 24–48 ore perché la modifica arrivi al registro.

**[VERIFICA]** `dig +short DS run-off-at-the-mouth.me` → vuoto.

### Passo 2 — Account e zona `.me` su Cloudflare [TU]

1. Account Cloudflare, piano **Free**. Aggiungi le zone `run-off-at-the-mouth.me`, `run-off-at-the-mouth.net`, `run-off-at-the-mouth.info`, una per volta.
2. Confronta i record importati con l'inventario del passo 0 e aggiungi quelli che mancano.
3. Annota i due nameserver `*.ns.cloudflare.com` di ogni zona (di solito sono gli stessi per tutto l'account, ma controlla zona per zona).

### Passo 3 — Nameserver di `.me`, `.net`, `.info` su Squarespace [TU]

Squarespace → dominio → *DNS* → *Domain Nameservers* → personalizzati → i due di Cloudflare. Propagazione fino a 48 h ([Nameservers](https://support.squarespace.com/hc/en-us/articles/4404183898125-Review-change-or-reset-your-domain-s-nameservers)).

**[VERIFICA]** `dig +short NS run-off-at-the-mouth.me` restituisce i nameserver Cloudflare, la zona risulta *Active* nella dashboard, i record dell'inventario sono identici.
**[ROLLBACK]** Squarespace → *Use Squarespace nameservers*. Squarespace poi propone di riattivare DNSSEC.

Dopo: puoi riattivare DNSSEC su Cloudflare (*DNS → Settings*) e inserire su Squarespace il record DS che Cloudflare ti mostra. È facoltativo, e meglio farlo a migrazione finita.

### Passo 4 — PR «H1» rifatta su `main` [IO]

La apro come bozza, senza merge finché non me lo dici. Contenuto:
- `wrangler.jsonc`: solo asset da `dist/`, `not_found_handling: 404-page`, `workers_dev: false` (nessun doppione pubblico), anteprime attive.
- `public/_headers`: HSTS `max-age=31536000`, nosniff, Referrer-Policy, cache lunga su `/_astro/*`.
- `deploy.yml`: prima i controlli di `test.yml`, poi `wrangler deploy`. **Mantiene l'interruttore `OFFLINE`**: se il file esiste pubblica `offline/`.
- `preview.yml`: anteprima per ogni PR.
- `test.yml`: trigger secondo H1-D3, che taglia i minuti.
- Il dominio: `site` → `https://run-off-at-the-mouth.me`, `public/CNAME` rimosso, aggiornati `robots.txt`, `check-dist.mjs` (fallisce se in `dist/` compare ancora `gagliano.dev`), `README.md`, gli script di verifica e `verify-domain.yml`.
- I testi del colophon e di «Chi sono» solo dopo la tua approvazione (D3).
- Il Docker locale di #43, se lo vuoi ancora.
- Riferimenti visivi rigenerati sulla CI.

**[VERIFICA]** I controlli della regola 6 di CLAUDE.md sono verdi sulla PR e `wrangler deploy --dry-run` legge `dist/` senza errori.

### Passo 5 — Token e segreti [TU]

1. Cloudflare → *My Profile → API Tokens* → token con il solo permesso **Workers Scripts: Edit**, limitato al tuo account. Annota l'**Account ID**.
2. GitHub → repo → *Settings → Secrets and variables → Actions*: crea `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`. Il token non va né in chat né in nessun file.

### Passo 6 — Primo deploy su `.me`, ancora offline [TU + IO]

1. Mi dici «merge H1» [TU]. Unisco [IO]. `deploy.yml` fa i controlli e pubblica. Con `OFFLINE` presente va online **il segnaposto**, come vuole la regola in vigore.
2. Cloudflare → *Workers & Pages* → `run-off-at-the-mouth` → *Settings → Domains & Routes* [TU]:
   - aggiungi il *Custom domain* `run-off-at-the-mouth.me`;
   - premi *Enable Cloudflare Access* su *Preview URLs* e lascia solo le tue email ([Cloudflare Access per Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)). Zero Trust Free chiede un metodo di pagamento, ma non addebita nulla. Il dato viene dalla spec del 2026-12-12 e non l'ho ricontrollato oggi.
3. `www.run-off-at-the-mouth.me`, `run-off-at-the-mouth.net`, `www.run-off-at-the-mouth.net`, `run-off-at-the-mouth.info`, `www.run-off-at-the-mouth.info` [TU]:
   - un record A **proxato** (nuvola arancione) verso `192.0.2.1`, l'indirizzo segnaposto che Cloudflare indica per gli host che servono solo a reindirizzare;
   - *Rules → Redirect Rules*, una regola per zona (host della zona) → 301 verso `concat("https://run-off-at-the-mouth.me", http.request.uri.path)`, conservando la query ([Redirect one domain to another](https://developers.cloudflare.com/fundamentals/manage-domains/redirect-domain/)).

Intanto `gagliano.dev` continua a servire da GitHub Pages l'ultimo artefatto pubblicato, cioè il segnaposto offline: non cambia nulla per chi lo visita.

**[VERIFICA, la faccio io]**
- `curl -sI https://run-off-at-the-mouth.me/` → 200 con `cf-ray`.
- `/non-esiste` → 404.
- `www.` → un solo 301 con percorso e query conservati.
- L'anteprima di una PR aperta in incognito mostra il login di Access.
- `*.workers.dev` non risponde.
- Workflow *Verify domain* con il dominio `.me`.

Per controllare il sito vero senza toglierlo offline uso l'anteprima protetta: le pagine della sitemap danno 200 e lo stesso `<title>` (H1-2).
**[ROLLBACK]** Il sito non è ancora online da nessuna parte. Basta revertire la PR: `deploy.yml` torna su Pages.

### Passo 7 — `gagliano.dev` su Cloudflare, senza cambiare nulla di visibile [TU]

1. DNSSEC su `gagliano.dev`: spegnilo e aspetta che il DS sparisca, come al passo 1.
2. Zona `gagliano.dev` su Cloudflare. Copia **esattamente** i record dell'inventario:
   - i 4 record A di GitHub (`185.199.108–111.153`) e il CNAME `www` → `jacovame.github.io` in modalità **solo DNS** (nuvola grigia);
   - il TXT `_github-pages-challenge-…` (D6: tienilo per sempre);
   - **non** i record MX/SPF di Mailgun (D4: niente posta).
   - Facoltativo, consigliato su domini senza posta: `TXT @ "v=spf1 -all"` e `TXT _dmarc "v=DMARC1; p=reject"`, così nessuno spedisce a nome di `gagliano.dev`. Vale anche per `.me`, `.net`, `.info` se non usi posta lì. Decidi tu.
3. Nameserver su Squarespace, come al passo 3.
4. **Prova del ritorno indietro (H1-14):** rimetti i nameserver di Squarespace, controlliamo che il sito risponda, poi rimetti quelli di Cloudflare.
**[VERIFICA]** I record dell'inventario (tranne MX/SPF) sono identici via DoH; `www.gagliano.dev` serve ancora da GitHub Pages.
**[ROLLBACK]** I nameserver di Squarespace: i record lì non sono stati toccati.

### Passo 8 — Redirect di `gagliano.dev` [TU]

1. Sostituisci i 4 record A e il CNAME `www` di GitHub con record A **proxati** verso `192.0.2.1`.
2. Redirect Rule 301 verso `.me` con percorso e query, per 12 mesi (H1-D1). Registro io la data di fine nella spec.

**[VERIFICA]** `curl -sI https://www.gagliano.dev/leggi/?q=x` → un solo 301 verso `https://run-off-at-the-mouth.me/leggi/?q=x`. Lo stesso dall'apex e in HTTP.
**[ROLLBACK]** Rimetti i record di GitHub in grigio: Pages è ancora attivo.

### Passo 9 — Scollegare `gagliano.dev` da GitHub [TU]

GitHub avverte: se Pages viene spento mentre il DNS punta ancora a GitHub e il dominio non è verificato, chiunque può pubblicare su quel dominio. Quindi **prima** si toglie il DNS (passo 8, già fatto), **poi** si spegne Pages ([Managing a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), [Verifying your custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages)).
1. Verifica che a `gagliano.dev` non resti nessun record verso `*.github.io` o `185.199.*`. Niente record jolly `*`.
2. Repo → *Settings → Pages* → rimuovi il *Custom domain*, poi *Unpublish site*. Se vuoi, cancella l'environment `github-pages`.
3. Il dominio deve essere **verificato** nel profilo (D6): lascialo verificato e tieni il TXT nella zona Cloudflare per tutto il tempo in cui il dominio resta tuo. Prima di questo passo controlla che risulti ancora *Verified* in *Settings → Pages* del profilo, dopo il cambio di nameserver.

**[VERIFICA]** `curl -sI https://jacovame.github.io/run-off-at-the-mouth/` → 404. `gagliano.dev` continua a dare 301.
**[ROLLBACK]** Ripubblichi Pages da *Settings → Pages* e rimetti i record del passo 7.

### Passo 10 — Repo privato (solo su tua parola) [TU, io preparo]

Prerequisiti:
- una settimana di minuti misurati con il nuovo piano dei test, sotto la tua quota (H1-13);
- una decisione su «Come è fatto»: link a una copia pubblica dei sorgenti, sorgenti pubblicati sul sito, oppure niente link.

Poi: *Settings → General → Danger zone → Change visibility → Private*. Ricordati che nulla di quanto è già uscito torna privato.

**[VERIFICA]** `gh api repos/JacoVame/run-off-at-the-mouth --jq .private` → `true`. Il sito `.me` e il redirect di `gagliano.dev` sono invariati e la CI è verde su una PR di prova (H1-16).
**[ROLLBACK]** Si può tornare pubblico, ma stelle e watcher non tornano.

### Passo 11 — Online (separato, su tua parola)

Rimuovo il file `OFFLINE` in una PR. Il merge pubblica il sito vero su `.me`. Lo faccio solo quando mi dici che il dominio Cloudflare è a posto.

---

## Ambiente locale con Docker (H1-C)

Ti servono **Docker Desktop** (su Windows con backend WSL2) e il repository clonato. Dalla cartella del progetto:

| Comando | Cosa fa | Indirizzo |
|---|---|---|
| `docker compose up dev` | sviluppo: ricarica a ogni salvataggio | http://localhost:4321 |
| `docker compose up preview` | il sito costruito, servito come in produzione (stesso motore di Cloudflare: barra finale, 404, header) | http://localhost:8787 |
| `docker compose run --rm test` | tutti i controlli e i test visivi, con la stessa immagine della CI | — |
| `docker compose run --rm test refs` | rigenera i riferimenti visivi in locale (stessa immagine della CI) | — |

- La prima volta scarica l'immagine Playwright (alcuni GB) e installa le dipendenze in un volume Docker. Dopo, le reinstalla solo quando cambia `package-lock.json`.
- **WebStorm / Rider:** finestra *Services* → Docker → apri `compose.yaml` e avvia i servizi da lì, oppure usa il terminale integrato.
- **VS Code, Cursor, Antigravity:** terminale integrato; con l'estensione Docker puoi avviare i servizi dal file `compose.yaml`.
- Su Windows lascia il repository con i fine riga di Git: `.gitattributes` forza LF sugli script `.sh`, che girano dentro Linux.

---

## Fonti consultate oggi

- Cloudflare: [Workers best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/) · [Migrate from Pages](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/) · [HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/) · [Limits](https://developers.cloudflare.com/workers/platform/limits/) · [Workers Builds GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/) · [Access per Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) · [Redirect one domain to another](https://developers.cloudflare.com/fundamentals/manage-domains/redirect-domain/) · [Email Routing postmaster](https://developers.cloudflare.com/email-routing/postmaster/)
- Squarespace: [Nameservers](https://support.squarespace.com/hc/en-us/articles/4404183898125-Review-change-or-reset-your-domain-s-nameservers) · [DNSSEC](https://support.squarespace.com/hc/en-us/articles/31094668921229-DNSSEC-for-Squarespace-domains) · [Email forwarding](https://support.squarespace.com/hc/en-us/articles/19000909092237-Set-up-email-forwarding-with-a-Squarespace-domain)
- GitHub: [GitHub's plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) · [Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) · [Managing a custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) · [Verifying your custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages) · [Repository visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)

Limite: le pagine di Cloudflare e Squarespace le ho lette tramite estratti di ricerca, perché la rete di questa sessione blocca i loro siti. Se un'etichetta della dashboard è diversa da quella scritta qui, dimmelo e correggo la guida.
