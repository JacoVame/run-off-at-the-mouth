# H1 — Guida passo-passo: Cloudflare, domini, Docker locale

Spec: `docs/spec/H1-cloudflare-hosting.md`. Questa guida elenca i passi **che fai tu**, perché richiedono le tue credenziali: io non vedo e non conservo mai le password e i token di Cloudflare, Squarespace e GitHub.

I nomi dei menu di Cloudflare e Squarespace vengono da estratti delle loro pagine ufficiali: da questa sessione non ho potuto leggerle direttamente. Se un'etichetta è diversa da quella che trovi qui, segui il senso del passo e dimmelo, così correggo la guida.

L'ordine conta. Fino al passo 8 il sito attuale su `www.gagliano.dev` resta com'è.

---

## Passo 0 — Cosa mi serve prima (decisione H1-D2)

Per **ognuno** dei quattro domini (`run-off-at-the-mouth.me`, `.net`, `.info`, `gagliano.dev`), l'elenco dei record DNS che devono sopravvivere al cambio di nameserver: posta, record TXT di verifica, altri servizi.

Formato, un file CSV con queste colonne (puoi mandarmelo in chat, non va nel repository):

```
name,type,value
gagliano.dev,MX,10 mxa.mailgun.org
```

Su `gagliano.dev` c'è già l'**inoltro email di Squarespace**, con i record MX/SPF di Mailgun (`docs/F0-guida.md`, passo 6). Quando i nameserver passano a Cloudflare, i record di Squarespace smettono di valere. Non ho verificato se l'inoltro di Squarespace continua a funzionare copiando i record su Cloudflare. **Prima di spostare `gagliano.dev` (passo 8) va deciso cosa fare della posta.**

## Passo 1 — Account e zone su Cloudflare

1. Crea un account Cloudflare (piano **Free**).
2. Aggiungi i domini `run-off-at-the-mouth.me`, `run-off-at-the-mouth.net` e `run-off-at-the-mouth.info`, uno per uno, sul piano Free.
3. Cloudflare ti mostra i record DNS che trova. Confrontali con l'elenco del passo 0 e completa quelli che mancano.
4. Cloudflare ti assegna **due nameserver** (del tipo `nome.ns.cloudflare.com`). Annotali per ogni dominio.

## Passo 2 — Nameserver su Squarespace

Per ognuno dei tre domini: Squarespace → **Domains** → dominio → **DNS** → **Domain Nameservers** → nameserver personalizzati → inserisci i due nameserver di Cloudflare.

La propagazione può richiedere **fino a 48 ore** (fonte: Squarespace). Quando Cloudflare segna il dominio come attivo, avvia su GitHub il workflow **Verify domain**: il primo controllo (nameserver) deve essere verde.

## Passo 3 — Token per la pubblicazione

1. In Cloudflare crea un **API token** con il solo permesso di modificare i Workers (*Workers Scripts: Edit*), limitato al tuo account. Se esiste un modello già pronto per i Workers, va bene anche quello.
2. Annota l'**Account ID** (è nella pagina dell'account).
3. Su GitHub: repository → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Crea:
   - `CLOUDFLARE_API_TOKEN`: il token;
   - `CLOUDFLARE_ACCOUNT_ID`: l'ID dell'account.

   Il token non va scritto in chat né in nessun file.

Da questo momento ogni PR riceve un'anteprima (workflow **Preview**).

## Passo 4 — Proteggi le anteprime (H1-D5)

Il Worker esiste dopo il primo upload, cioè dopo il passo 3 e una PR aperta.

1. Cloudflare → **Workers & Pages** → `run-off-at-the-mouth` → **Settings** → **Domains & Routes**.
2. Attiva **Cloudflare Access** **solo per gli URL di anteprima** (e per `workers.dev`), **non** per tutto il traffico del Worker. Se la scelta coprisse tutto il traffico, anche `run-off-at-the-mouth.me` richiederebbe il login e il sito non sarebbe più pubblico.
3. Imposta come regola d'accesso solo i tuoi indirizzi email, con accesso tramite codice monouso via email.
4. **Controllo:** in una finestra anonima `https://run-off-at-the-mouth.me/` deve aprirsi senza login.

Zero Trust Free arriva fino a 50 utenti; all'attivazione Cloudflare chiede un metodo di pagamento, ma il piano Free non costa nulla (fonte: pagina dei piani Cloudflare).

**Verifica (H1-8):** aprendo l'anteprima in una finestra anonima deve comparire la pagina di login di Cloudflare, non il sito.

## Passo 5 — Primo deploy e dominio principale

1. Dimmi «merge H1»: unisco la PR su `main`. Il workflow **Deploy to Cloudflare** esegue tutti i controlli e solo dopo pubblica.
2. Cloudflare → **Workers & Pages** → `run-off-at-the-mouth` → **Settings** → **Domains & Routes** → aggiungi **Custom domain** `run-off-at-the-mouth.me`.
3. SSL/TLS: attiva **Always Use HTTPS** sulla zona `.me`.

## Passo 6 — Redirect di `.net`, `.info` e `www` (H1-4)

Per ogni host da reindirizzare (`run-off-at-the-mouth.net`, `www.run-off-at-the-mouth.net`, `run-off-at-the-mouth.info`, `www.run-off-at-the-mouth.info`, `www.run-off-at-the-mouth.me`):

1. **DNS:** serve un record **proxato** (nuvola arancione), altrimenti le regole non scattano (fonte: Cloudflare Rules). Per un host che esiste solo per reindirizzare, il record non deve puntare a nessun server reale: lo scegliamo insieme quando sei a questo passo, perché non ho verificato in sessione quale valore indica oggi Cloudflare.
2. **Rules** → **Redirect Rules** → **Single Redirect**, una per zona (il piano Free ne ha 10 per zona):
   - Quando: nome host uguale a quelli della zona.
   - Destinazione dinamica: `concat("https://run-off-at-the-mouth.me", http.request.uri.path)`.
   - Codice di stato: **301**.
   - **Conserva la query string**: attivo.

**Verifica:** workflow **Verify domain** tutto verde. Il controllo vuole **un solo** 301, sia in HTTP sia in HTTPS. Se in HTTP i salti sono due, dimmelo: è un criterio della spec e va risolto, non ignorato.

## Passo 7 — Ti mando l'esito

Verifico i criteri H1-1…H1-9 sul sito vero e li registro nella spec con le prove.

## Passo 8 — `gagliano.dev` (H1-D1: redirect per 12 mesi)

Solo dopo il passo 7, e dopo aver deciso cosa fare della posta (passo 0):

1. Aggiungi la zona `gagliano.dev` su Cloudflare e **copia esattamente** i record attuali: quelli di GitHub Pages e quelli della posta. I record di GitHub Pages vanno in modalità **solo DNS** (nuvola grigia): così il sito continua a funzionare come oggi.
2. Cambia i nameserver su Squarespace, come al passo 2.
3. **Prova del ritorno indietro (H1-14):** prima di toccare altro, rimettiamo insieme i nameserver di Squarespace e controlliamo che il sito risponda. Poi di nuovo quelli di Cloudflare.
4. Porta i record di `gagliano.dev` e `www.gagliano.dev` da **solo DNS** a **proxato** (nuvola arancione). Senza il proxy le regole di Cloudflare non vengono eseguite e il dominio continuerebbe a servire GitHub Pages invece di dare il 301.
5. Redirect come al passo 6, su `gagliano.dev` e `www.gagliano.dev` → `.me`, per 12 mesi. Aggiungo i due host ai default di **Verify domain** e registro nella spec la data di fine.

## Passo 9 — Spegnere GitHub Pages e rendere privato il repository

Solo su tua richiesta, in quest'ordine: disattivo GitHub Pages, ricontrollo il sito, poi rendo privato il repository (H1-16) e ricontrollo che la CI giri.

Attenzione: le pagine «Come è fatto» (fase DOC, non ancora pubblicate) linkano i file del repository su GitHub. Con il repository privato, quei link darebbero errore ai lettori. Va deciso nella fase DOC.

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
