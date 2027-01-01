# Run off at the mouth — Roadmap e stato

Documento vivo, per umani (italiano). Le specifiche per gli agenti stanno in `docs/spec/` (inglese).
Fonte dell'architettura: `docs/ARCHITETTURA.md` (v0.3). Metodo: una fase = un obiettivo in una frase, criteri di accettazione binari, gate di *Definition of Done*, una sessione agente per fase.

**Convenzioni**
- Stato: `DONE` (tutti i criteri verificati, con evidenza) · `IN CORSO` · `NOT-DONE` (criterio non soddisfatto o non verificato: resta scritto, non si cancella) · `NON INIZIATA`.
- Ogni criterio ha una **evidenza** (comando, misura, link). Senza evidenza non è `DONE`.
- Stime a priori, ±50%, singolo sviluppatore: sono ordini di grandezza, non impegni. **Nessuna data di consegna è promessa**: le date sotto sono quelle dei fatti accaduti, non previsioni.
- Il registro dei *reperti* (§4) è append-only: si aggiunge, non si riscrive.

---

## 1. Milestone

| Milestone | Significato | Fasi | Stato |
|---|---|---|---|
| **M1 · Online** | Il sito risponde in HTTPS su `www.gagliano.dev` | F0 | **DONE** (2026-12-01) |
| **M2 · Si legge** | 3 articoli veri, pubblicabili e leggibili bene | F1 | **DONE** (2026-12-07) |
| **M3 · Si esplora** | La mappa ha materia da misurare | F2 | IN CORSO (codice fatto, contenuto no) |
| **M4 · Si dialoga** | Reazioni e commenti pre-moderati | F3 | NON INIZIATA |
| **M5 · Lancio** | Ricerca, OG image, checklist pre-lancio | F4 | IN CORSO: F4 `DONE` (2026-12-07); la checklist pre-lancio non è ancora definita |

Percorso critico: **M1 → articoli veri → M3 → M4**. La mappa (F2) è già costruita ma non significa nulla finché non ci sono ≥ 6 articoli collegati: il collo di bottiglia non è più il codice, sono i contenuti.

---

## 2. Fasi

### F0 · Fondamenta — `DONE`
**Obiettivo:** `https://www.gagliano.dev` serve il sito in HTTPS, con deploy automatico.
Stima: 0,5–1 gg + attesa DNS/certificato.

| # | Criterio (binario) | Stato | Evidenza |
|---|---|---|---|
| F0-1 | Repo `jacovame/run-off-at-the-mouth` con deploy da push su `main` | DONE | workflow `deploy.yml` presente; push 73a9f9e su main |
| F0-2 | Record DNS (4 A apex, CNAME `www`, TXT verifica) | DONE | screenshot Squarespace dell'autore, 2026-11-29 |
| F0-3 | Ultimo deploy verde | DONE | *Deploy to GitHub Pages* run #11 `success` su `06cfa01` (main), 2026-11-29 22:21 UTC: [actions/runs/46317246735](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/46317246735); letto via API GitHub dall'agente |
| F0-4 | Certificato emesso ed *Enforce HTTPS* attivo | DONE | *Verify domain* run #6 su `117bae0`, 2026-12-01: `https://www` 200, `http://www` 301 → `https://www`, apex 301 → `https://www`, 404 reale ([run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/46632179686)); *Enforce HTTPS* attivato dall'autore |
| F0-5 | Workflow *Verify domain* verde | DONE | run #6, `success`, 11/11 controlli (DNS A, CNAME, AAAA, CAA; HTTPS, redirect, 404) ([run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/46632179686)) |

**Gate:** superato il 2026-12-01 ([Verify domain #6](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/46632179686)). Il workflow resta attivo ogni lunedì come controllo di salute.

### F1 · Lettura — `DONE` (2026-12-07)
**Obiettivo:** un articolo si scrive in Markdown e si pubblica leggibile, con formule e codice, in tre temi.
Stima: 4–6 gg (di cui buona parte già fatta).

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| F1-1 | Pipeline MD → statico con KaTeX a build time e Shiki | DONE | `prova-formule.md` costruito e verificato in Chrome |
| F1-2 | Tre temi, contrasto WCAG AA | DONE | `scripts/check-contrast.mjs` verde (CI `test.yml`) |
| F1-3 | Feed RSS e sitemap | DONE | `feed.xml`, `sitemap-index.xml` generati dal build |
| F1-4 | Lighthouse accessibilità ≥ 95 | DONE | 100/100 su `/`, `/esplora/`, `/leggi/` (2026-11-29) e sulle pagine dei 3 saggi reali (Lighthouse 12.8.2, in locale, 2026-12-01). Su una pagina con formule KaTeX, misurato il 2026-12-07 sulla bozza `prova-formule` (2 formule, una in linea e una a blocchi): 100/100 su mobile e desktop, dopo la correzione del pulsante «Copia» (vedi reperti) |
| F1-5 | Budget JS ≤ 50 KB gzip sulla pagina articolo | DONE | 0 byte di JS esterno; JS inline 763 B (411 B gzip) sulle pagine dei saggi, 2026-12-01 |
| F1-6 | 3 articoli reali pubblicati | DONE | 3 su 3 (2026-12-02): Il terzo mondo, Il vuoto, Riemann (v2 del 2 dicembre, data 25 novembre per decisione dell'autore). `check-dist`: «3 essay(s) identical to bundle» |

**Gate:** F1-4 esteso alla pagina articolo, F1-5 misurato, F1-6 soddisfatto.

**F1b · Import dei tre saggi — `DONE`.** Spec: `docs/spec/F1b-essay-import.md`. 12 criteri su 12 PASS. Parolacce originali di Il vuoto ripristinate nelle due citazioni, come deciso dall'autore. Riemann pubblicato il 2026-12-02 (v2), con data 25 novembre.

**F1c · Pubblicazione programmata — `DONE` (11/11).** Spec: `docs/spec/F1c-scheduled-publication.md`. Un articolo con `draft: false` e una data futura resta invisibile finché a Roma non arriva quel giorno; ogni giorno alle 05:10 UTC un deploy programmato lo pubblica. **Sospesa dall'autore il 2026-12-07** («la pubblicazione non deve essere automatica: devo rifletterci»): il deploy giornaliero è commentato in `deploy.yml`; gli articoli arrivati alla loro data escono al prossimo deploy, avviato a mano o da una modifica di `main`. I criteri restano DONE: descrivono un meccanismo che ha funzionato ed è pronto a ripartire.

| # | Criterio | Stato |
|---|---|---|
| F1c-1…7, 10, 11 | Regola, test, assenza e comparsa dell'articolo, legami nascosti, un solo accesso, workflow | DONE (evidenze nella spec) |
| F1c-8 | Un'esecuzione programmata pubblica davvero il sito | DONE: [Deploy #23](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47042306733), evento `schedule`, verde il 2026-12-03 |
| F1c-9 | Limiti dei cron di GitHub documentati con fonte | DONE: citazioni testuali da [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), letta il 2026-12-07, in `docs/ARCHITETTURA.md` §6.6, con il ripiego manuale (*Run workflow*) |

**F1d · Importazione dei sei articoli rivisti — `DONE` (2026-12-08, PR #39, merge 14639e0).** Spec: `docs/spec/F1d-import-six-drafts.md`, approvata e modificata dall'autore il 2026-12-08: tre articoli escono subito, due già pubblicati ricevono il testo nuovo, uno aspetta l'immagine.

| # | Criterio | Stato |
|---|---|---|
| F1d-1, 3, 4, 5, 6 | Build, nessuno sbordamento a 390 px, figure leggibili nei 3 temi, gate, formule KaTeX | DONE (evidenze nella spec) |
| F1d-2 | Immagini presenti, `relates` e `concepts` vuoti | DONE come modificato dall'autore (non più «tutti in bozza») |
| F1d-7 | «Il bottone dell'ascensore» online con la sua immagine | DONE: immagine dell'autore, data 7 dicembre, verifiche nella spec |
| F1d-8 | Test visivi verdi in CI | DONE: su 86a1054 `test` e `visual` verdi (run 48116710447); riferimenti rigenerati in CI (d4dc520); F4c-48 reso indipendente dai contenuti (reperto F1d-F9) |

Date di pubblicazione: «P = NP» 1 dicembre, «Legami che non possono esistere» 2 dicembre, «Un giro completo» 3 dicembre (omaggio al figlio dell'autore), «Il bottone dell'ascensore» 7 dicembre. «Lo stesso fiume» e «Il test che deve poter fallire» mantengono la data e mostrano «aggiornato l'8 dicembre».

Decisioni aperte rimaste dal bundle, da non risolvere senza l'autore:
- «P = NP»: il blocco A di `docs/verifiche/p-uguale-np.md` va ricontrollato il giorno di pubblicazione; la citazione di Aaronson è a memoria; il testo dice «Scrivo il 4 dicembre» ma la data è il 1° (reperto F1d-F6): **l'autore conferma il 1° dicembre** (2026-12-08).
- «Legami che non possono esistere»: i quattro esempi C# non sono mai stati compilati.
- «Lo stesso fiume», «Il bottone dell'ascensore», «Il test che deve poter fallire»: gli esempi C# non sono stati eseguiti.
- «Un giro completo»: condizioni della filigrana Lumina e didascalie delle immagini generate con AI.

**F1e · Due saggi (Syndrome, Migliore di chi?) — `DONE`** (2026-12-28, PR #55, merge a11bc9c). Spec: `docs/spec/F1e-import-two-essays.md`. Fonti: `docs/verifiche/2026-12-26-revisione-fonti.md`. Punteggi: `docs/verifiche/2026-12-26-stop-slop.md`.

| # | Criterio | Stato |
|---|---|---|
| F1e-1, 2, 3, 4 | Build, immagini, 3 temi a 1280 e 390 px, controlli | DONE (evidenze nella spec) |
| F1e-5 | Test visivi verdi in CI | DONE: su 3a50825 `test` e `visual` verdi (run 52245674745); riferimenti rigenerati in CI (8fa02c8) |
| F1e-6 | I link al repository `hunter-and-prey` e alle sue pagine rispondono | DONE: repository pubblico e tre pagine a 200, cacce avviate nel browser (reperto F1e-F15) |

**F1f · Importazione di «La carta senza margine» — `DONE` (2026-12-31)** (spec approvata dall'autore il 2026-12-30). Spec: `docs/spec/F1f-import-la-carta-senza-margine.md`. Revisione e fonti: `docs/verifiche/2026-12-30-la-carta-senza-margine.md`. L'articolo ha `draft: false` e data 31 dicembre 2026; il sito resta offline.

| # | Criterio | Stato |
|---|---|---|
| F1f-1, 2, 3, 4 | Build e bozza nascosta, immagini, 3 temi a 1280 e 390 px, controlli | DONE (evidenze nella spec) |
| F1f-5 | Nessun nuovo errore nei test visivi | DONE: CI verde su b61a178 con l'articolo visibile (400 prove visive, 16 di velocità); riferimenti rifatti in CI (5ef8684) |

**F4c · Revamp UI/UX, direzione C «Tassellazione viva» — `DONE` (2026-12-07, tutte le righe con evidenza CI).** Spec: `docs/spec/F4c-ui-revamp.md`, 24 criteri approvati dall'autore il 2026-12-06. Sotto-fasi:
- F4c-a, fondamenta: font, comando Movimento, comando Audio, token 3D, screenshot di riferimento in CI;
- F4c-b, home;
- F4c-c, lettura a pagine;
- F4c-d, Esplora;
- F4c-e, audio.

Tutto il 3D va riprogettato all'inizio di F4c-b: i mockup sul canvas sono solo uno schizzo.

F4c-b, home (tavola C3 approvata: vista isometrica = logo, griglia 7×7) — 6/6 criteri, PR #16:

| # | Criterio | Stato |
|---|---|---|
| F4c-1 | Cubi 3D nei 3 temi; clic e tastiera selezionano e muovono la vista | DONE: Playwright `home.spec.ts`, clic e tastiera su ogni cubo nei 3 temi, una vista diversa per articolo; [CI verde su 281854e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47662135045) |
| F4c-2 | La scheda non cambia aspetto; il cambio dura ≤ 2 s | DONE: cambio in 1,0 s (≤ 2 s), stili della scheda identici prima e dopo; [CI verde su 281854e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47662135045) |
| F4c-3 | Footer «…più potenti del continuo…» a destra su ogni pagina | DONE: `check-dist` verifica il motto su tutte le 9 pagine; screenshot di riferimento rigenerati dalla CI (4c33177); [CI verde su 281854e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47662135045) |
| F4c-4 | «Tutti i cubi» a pagine da 6, frecce, lista completa per gli screen reader, tutto visibile senza JS | DONE: 5 articoli veri (una pagina, axe senza violazioni) e 8 di prova (6 + 2, frecce, lista completa per le tecnologie assistive, tutto visibile senza JS); [CI verde su 281854e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47662135045) |
| F4c-20 | Ordine titolo → scena → scheda; scena accanto da 56rem | DONE: riquadri a 390, 820 e 1280 px, nessuno sbordamento; [CI verde su 281854e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47662135045) |
| F4c-21 | Cubi in filigrana = 49 − articoli, inerti e nascosti alle tecnologie assistive | DONE: 44 cubi in filigrana con 5 articoli, 41 con 8, inerti e `aria-hidden`; [CI verde su 281854e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47662135045) |

F4c-c, lettura a pagine (tavola C3-Lettura approvata: continuità, indice a comparsa sotto i 980 px, swipe a meno di 24 px dal bordo ignorati) — 7/7 criteri, PR #17:

| # | Criterio | Stato |
|---|---|---|
| F4c-5 | Sfondo a esagoni che sfuma nel `--bg`; testo ≥ 4,5:1 in ogni punto campionato | DONE: minimo 4,70:1 (ambra), 6,22 (corallo), 6,72 (viola) su 315 punti a 1280 px e 117 a 390 px, sotto testo, titolo e indice laterale; [CI verde su 224939c](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47673577943) |
| F4c-6 | Niente barra di scorrimento; un gesto = una pagina; verticale = sezione, orizzontale = pagina; tastiera | DONE: 20 eventi di rotella = 1 pagina, swipe (quelli dal bordo ignorati) e tasti; [CI verde su 224939c](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47673577943) |
| F4c-7 | Testo continuo solo senza JS e a 200% / 320 px; con movimento ridotto le pagine restano e il cambio è istantaneo | DONE: continuo senza JS, a 320 px e a zoom 200%; con movimento ridotto pagine e cambio istantaneo; [CI verde su 224939c](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47673577943) |
| F4c-8 | Nessuna figura, tabella o codice spezzato fra due pagine | DONE: Riemann, Il vuoto, Lo stesso fiume a 1280 e 390 px, ogni figura in una pagina; [CI verde su 224939c](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47673577943) |
| F4c-9 | Cubo del titolo che ruota su 3 assi con il bordo che vibra; si ferma con Movimento e con movimento ridotto | DONE: 3 animazioni attive, 0 con Movimento spento e con movimento ridotto; [CI verde su 224939c](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47673577943) |
| F4c-22 | Intestazione su una riga da 320 a 1600 px; sotto 47,5rem le opzioni in un menu | DONE: altezza 76 px costante da 320 a 1600 px; menu con mouse e tastiera sotto 47,5rem; [CI verde su 224939c](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47673577943) |
| F4c-23 | Pagina girata in 1,0–1,3 s, con accelerazione e ombreggiatura, senza salti | DONE: 1,15 s, non lineare, ombreggiatura su entrambe le pagine, angoli 41°, 62°, 98° al 25/50/75%; [CI verde su 224939c](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47673577943) |

Modifiche chieste dall'autore il 2026-12-06 durante la revisione di Esplora (seguito di F4c-c, PR a parte):

| # | Criterio | Stato |
|---|---|---|
| F4c-25 | Esagoni su tutta la pagina, dall'80% in alto al 20% in basso dell'intensità attuale, mai a zero; testo ≥ 4,5:1 | DONE: esagoni su tutta la finestra, maschera 0,8 → 0,2; contrasto minimo 5,20:1 (ambra), 7,16 (viola), 7,56 (corallo) a 1280 e 390 px; [CI verde su 65c633b](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47684506869) |
| F4c-26 | La pagina si curva come in un Kindle; trascinando, la piega segue il dito o il mouse; oltre metà gira, altrimenti torna; rotella e tasti: animazione intera in 1,0–1,3 s | DONE: 1,15 s non lineare, retro della pagina con ombreggiatura, avanzamento monotono su 10 fotogrammi; trascinamento con mouse e dito: sotto metà torna, oltre gira; [CI verde su 65c633b](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47684506869) |

F4c-d, Esplora (tavola C3-Esplora rivista dall'autore il 2026-12-06) — 10/10 criteri, PR #18:

| # | Criterio | Stato |
|---|---|---|
| F4c-14 | I nodi di Esplora sono cubi 3D sulla griglia, nelle posizioni del layout; le relazioni corrono lungo i legami; la vista ruota | DONE: tanti cubi quanti nodi (5) nei 3 temi, legami disegnati lungo la rete, rotazione dai pulsanti (F4c-28); [CI verde su 0140e03](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47694974696) |
| F4c-15 | Clic o Invio su un cubo: la vista ci va; le altezze dei vicini seguono l'attivazione a diffusione; il cammino più breve fra due cubi si accende in ordine | DONE: camera centrata sul cubo scelto (scarto < 8% della larghezza), altezze nello stesso ordine dell'attivazione di `spreadActivation`, cammino acceso passo per passo uguale a `dijkstra` (Il test che può fallire → Lo stesso fiume → Il vuoto → Riemann, 3 passi); [CI verde su 0140e03](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47694974696) |
| F4c-16 | Sotto i 6 nodi nessuna misura codificata; da 6 in su altezza = PageRank, colore della cima = gruppo, ponte animato | DONE: con i 5 articoli veri altezze uguali, un solo colore, nessun ponte; con le 8 pagine di prova altezze nell'ordine del PageRank, colore uguale per gruppo, ponte sul nodo di intermediazione massima con animazione `x-jit`; [CI verde su 0140e03](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47694974696) |
| F4c-17 | Esplora non scorre; i pannelli si girano come in lettura | DONE: `scrollHeight` = altezza della finestra, nessuno scorrimento orizzontale, il pannello gira con `rotateY`, con Movimento spento la rotazione finisce subito; [CI verde su 0140e03](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47694974696) |
| F4c-18 | Lista equivalente nel DOM; le frecce spostano il fuoco sui vicini | DONE: un elemento di lista per nodo, le frecce spostano il fuoco fra cubi, Invio seleziona, axe senza violazioni; [CI verde su 0140e03](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47694974696) |
| F4c-24 | I cursori di persistenza e passi cambiano le altezze dei cubi di conseguenza | DONE: con persistenza 0,9 / passi 5 e 0,2 / 1 le altezze cambiano e restano nell'ordine di `spreadActivation`; [CI verde su 0140e03](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47694974696) |
| F4c-27 | Pavimento a rete curva 9×9 in rilievo, senza bordi, che sfuma; ogni cubo poggia su un quadrante e sale verso l'alto; legami curvi lungo la rete, accesi se scritti dall'autore, tenui se dai tag | DONE: 5 cubi su 5 nodi nei 3 temi, base = quadrante della rete (test unitario), rete che sfuma a < 0,05 ai bordi, legami curvi, accesi e con alone se scritti da te, tenui dai tag; [CI verde su 65c633b](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47684506869) |
| F4c-28 | Rotazione solo con i pulsanti; zoom con pulsanti e, da desktop, con la rotella | DONE: ±90° solo dai pulsanti (il trascinamento non ruota), zoom ×1,25 dai pulsanti e con la rotella, limitato fra 0,55 e 2,8; [CI verde su 65c633b](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47684506869) |
| F4c-29 | Pannello dei cursori spostabile con mouse, dito e tastiera, sempre dentro la scena | DONE: pannello spostato col mouse e con le frecce (16 px), resta dentro la scena; i cursori funzionano dopo lo spostamento; [CI verde su 65c633b](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47684506869) |
| F4c-30 | Sotto i 980 px la pagina è leggibile e navigabile: pannelli a richiesta sopra la mappa, senza scorrimento e senza sbordare | DONE: a 390 e 820 px niente scorrimento né sbordamento; «Pannelli» e il tocco su un cubo aprono il foglio, Esc lo chiude; [CI verde su 65c633b](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47684506869) |

F4c-e, audio — 5/5 criteri, PR #20 (solo cablaggio: la musica arriva in una fase successiva; scelte dell'autore del 2026-12-06: traccia di prova solo nei test, «riprendi» con un tocco dopo il cambio di pagina, comando su tutte le pagine, il browser ricorda Muto e posizione):

| # | Criterio | Stato |
|---|---|---|
| F4c-10 | Comando audio (play/pausa, muto) nell'intestazione; nulla suona prima di un tocco; la scelta resta | DONE: 0 chiamate a `play()` prima del tocco su 5 tipi di pagina; play, pausa e muto funzionano; muto ricordato dopo un ricaricamento; [CI verde su 24a4d4e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47697751223) |
| F4c-19 | Movimento ferma tutte le animazioni continue; audio muto finché non si preme play; entrambe le scelte restano | DONE: animazioni continue fermate su ogni tipo di pagina (articolo 13 → 0, home dopo la selezione 1 → 0, ponte di Esplora > 0 → 0), scelta ricordata dopo un ricaricamento; audio come F4c-10; [CI verde su 24a4d4e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47697751223) |
| F4c-31 | Dopo un cambio di pagina il pulsante dice «Audio: riprendi»; un tocco riparte dal punto salvato, non da zero; nulla suona prima del tocco | DONE: posizione salvata a 2,5 s, ripartito da 2,8 s, 0 `play()` al caricamento della pagina nuova; [CI verde su 24a4d4e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47697751223) |
| F4c-32 | Con una traccia il comando è su tutte le pagine; senza traccia nessuna pagina pubblicata lo contiene | DONE: comando presente su home, articolo, Esplora, Leggi, 404; `check-dist` regola 7 verde senza traccia (rossa con la traccia di prova, provato in locale); [CI verde su 24a4d4e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47697751223) |
| F4c-33 | Con il comando audio l'intestazione resta su una riga da 320 a 1600 px, senza sbordare; sotto 47,5rem i pulsanti sono in «Opzioni» e funzionano | DONE: altezza 76–77 px su home e articolo, ogni 80 px da 320 a 1600, nessuno sbordamento; a 390 px i pulsanti funzionano da «Opzioni»; [CI verde su 24a4d4e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47697751223) |

Criteri trasversali di F4c (valgono per tutte le sotto-fasi):

| # | Criterio | Stato |
|---|---|---|
| F4c-11 | Lighthouse accessibilità ≥ 95 e controllo del contrasto verde su home, lettura ed Esplora | DONE: Lighthouse 12.8.2 accessibilità 100 su home, Riemann, Lo stesso fiume, Esplora e Leggi, mobile e desktop (misura in sessione del 2026-12-07, tema predefinito); `check-contrast` verde nei 3 temi; [CI verde su b546078](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47713300927) |
| F4c-12 | Budget di JS per pagina rispettati (D6) | DONE: `check-dist` regola 8 misura ogni pagina (gzip, script in linea più moduli e loro import): home 2,43 KB su 25, articoli 9,29–9,68 su 35, Esplora 8,01 su 40, altre 1,15 su 40; con un budget finto di 5 KB la regola fallisce; [CI verde su f74be3c](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47748507392) |
| F4c-13 | Regressione visiva: screenshot di riferimento per pagina × tema × larghezza in CI | DONE: 36 riferimenti (6 pagine × 3 temi × 390/1280 px), generati solo dalla CI, job `visual`; [CI verde su b546078](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47713300927) |

Proposte approvate dall'autore il 2026-12-07 (stessa PR delle righe qui sopra):

| # | Criterio | Stato |
|---|---|---|
| F4c-34 | Swipe rapido: gira la pagina anche sotto metà; uno swipe rapido all'indietro annulla anche oltre metà; trascinando e fermandosi vale la regola di metà pagina | **DONE**: test locale verde 3 volte su 3 (25% in 120 ms gira, 25% in 900 ms torna, oltre metà e poi indietro veloce torna), [CI verde su 7be93ba, run 47752757367](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47752757367) |
| F4c-35 | Le tabelle con la cella d'angolo vuota hanno intestazioni di riga; aspetto invariato; axe senza errori sulle intestazioni | **DONE**: test unitario e test axe verdi; screenshot della tabella identici a `main` nei 3 temi a 1280 e 390 px; Lighthouse 100 senza verifiche fallite; [CI verde su 7be93ba, run 47752757367](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47752757367) |
| F4c-36 | Pinch zoom sulla mappa di Esplora verso il punto fra le dita, entro 0,55–2,8; non seleziona cubi, non ruota, il browser non ingrandisce la pagina | **DONE**: test locale verde (dita al doppio → zoom ×2, limiti rispettati), [CI verde su 7be93ba, run 47752757367](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47752757367) |
| F4c-37 | La posizione del pannello delle leve resta fra una visita e l'altra e resta dentro la scena anche con un'altra finestra | **DONE**: test locale verde (stessa posizione dopo il ricaricamento, stessa proporzione a 1600 px), [CI verde su 7be93ba, run 47752757367](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47752757367) |

Decisioni dell'autore del 2026-12-07 dalla revisione 3D:

| # | Criterio | Stato |
|---|---|---|
| F4c-38 | Home con un cubo selezionato: nei temi scuri le pareti delle colonne non selezionate si distinguono dallo sfondo (contrasto ≥ 1,5:1; prima 1,12–1,25); ambra invariato | **DONE**: test locale verde (neon viola 1,61, neon corallo 1,72; ambra 1,26 invariato); fallisce con i colori vecchi (1,12); [CI verde su ee51d0f, run 47757319903](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47757319903) |
| F4c-39 | Esplora su schermi stretti: il pannello copre al massimo la metà inferiore della mappa (minimo 12rem) e il cubo scelto resta nella parte scoperta | **DONE**: test locale verde a 390×844 (mappa scoperta 272 px, prima 129), 360×640 (134 px, prima 51; il pannello resta al minimo di 12rem), 768×1024 (411 px); [CI verde su ee51d0f, run 47757319903](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47757319903) |
| F4c-40 | Esplora su desktop: la legenda sparisce mentre c'è un cubo o un cammino scelto e torna con la vista d'insieme; resta leggibile da tastiera e lettori di schermo | **DONE**: test locale verde; [CI verde su ee51d0f, run 47757319903](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47757319903) |
| F4c-41 | Su un telefono emulato (profilo Pixel 7, processore rallentato 6 volte) ogni scena 3D resta ad almeno 45 fotogrammi al secondo: home (volo della camera, deriva), Esplora (volo sul cubo, riposo), cubo del titolo | **DONE**: [CI verde su 1afa821, run 47768370433](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47768370433), in CI 59,5 · 59,0 · 55,5 · 60,0 · 60,0. Era verde sulla run 47766788796 ma è fallito sulla run successiva (47767278904, Esplora 41,2) con lo stesso codice: il margine non reggeva. Correzione in questa PR (Esplora 55,5–57,5 in locale, prima 44,6–50,6). Storico: test locale verde (59,0 · 60,0 · 49,6 · 60,0 · 60,0); in CI 59,0 · 60,0 · 47,1 · 60,0 · 60,0, [CI verde su 4bbd651, run 47766788796](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47766788796) |
| F4c-42 | Home con un cubo selezionato, tema ambra: le pareti delle colonne non selezionate si scuriscono fino a ≥ 1,5:1 sullo sfondo (prima 1,26), più tenui della colonna selezionata | **DONE**: test locale verde (1,55; colonna selezionata 1,70–2,12); in CI 1,55, [CI verde su 4bbd651, run 47766788796](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47766788796) |
| F4c-43 | Usare uno slider (mouse, dito, tastiera) non apre la scheda di lettura, non gira pagine e non sceglie cubi | **DONE**: [CI verde su b6ad7fb, run 47782692135](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47782692135), in CI desktop e Pixel 7 con scheda, pulsanti e animazioni invariati dopo l'uso degli slider |
| F4c-44 | Gli slider agiscono sempre: legami (spessore, luce) e, con un cubo scelto o sotto i 6 nodi, altezze dei cubi seguono la propagazione; senza selezione parte dall'articolo più recente, segnato nella scena | **DONE**: [CI verde su b6ad7fb, run 47782692135](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47782692135) |
| F4c-45 | Chiuso, il pannello degli slider è un cerchio (44–56 px) con icona e nome accessibile; si apre con clic, tocco e Invio; la posizione resta ricordata | **DONE**: [CI verde su b6ad7fb, run 47782692135](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47782692135) (54×54 px, axe pulito) |
| F4c-46 | I pannelli di Esplora si girano con la piega degli articoli (stesso modulo, 1,0–1,3 s, segue il dito); con Movimento spento nessuna animazione | **DONE**: [CI verde su b6ad7fb, run 47782692135](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47782692135), in CI 1150 ms con la curva del lettore, trascinamento al 25% torna indietro e al 75% gira, codice della piega solo in `src/scripts/curl.ts` |
| F4c-47 | Pavimento, luce, camera e cubi in un unico modulo usato da Esplora (e dalla home); Esplora resta uguale | **DONE**: [CI verde su c983181, run 47785313423](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47785313423): schermate di Esplora uguali ai riferimenti nei 3 temi e nelle 2 larghezze, test unitari del modulo verdi, volo 55,0 fotogrammi al secondo. Il disegno è identico byte per byte in 6 stati. L'uso dalla home si verifica con F4c-51 |
| F4c-48 | Gesti: un dito sposta, due dita ruotano e inclinano, pizzico = zoom; tasto centrale del mouse ruota e inclina; niente rollio; inclinazione limitata; trascinare non sceglie cubi | **DONE**: [CI verde su 233dccd, run 47791758177](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47791758177). Verificato con mouse e touch (mouse: sinistro sposta di −120/−40 px esatti, centrale ruota −35° e inclina +10°, inclinazione bloccata a 75°/25°; touch: un dito sposta, torsione di 30° → −30° di rotazione, due dita giù di 40 px → +10° di inclinazione, nessun rollio, nessun cubo scelto) |
| F4c-49 | Ogni gesto ha un'alternativa senza trascinamento (pulsanti e tastiera) | **DONE**: [CI verde su 30780d3, run 47792905438](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47792905438). Un cerchio «Comandi della vista» in basso a destra della mappa apre 9 pulsanti da 44 px (sposta di 60 px nelle 4 direzioni, ruota di 15°, inclina di 5° entro 25–75°, chiudi); sulla mappa Maiuscole+frecce spostano, Q/E ruotano, R/F inclinano, +/− fanno zoom; un tocco o Invio sulla maniglia porta il pannello degli slider all'angolo successivo (in senso orario, a 8 px dai bordi) |
| F4c-50 | F4c-41 regge e un trascinamento continuo di 2 s su telefono emulato resta ≥ 45 fotogrammi al secondo | **DONE**: [CI verde su 942631a, run 47793981980](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47793981980), 128 test passati. Sul runner, a CPU ×6 (Pixel 7 emulato): spostamento con un dito 60,0 fps (60 movimenti), torsione con due dita 60,0 fps (59 movimenti, rotazione da 45° a −131,8°); F4c-41 regge (58,0–60,0 fps) |
| F4c-51 | La home usa lo stesso motore: stesso pavimento, luce e ambiente di Esplora, cubi della stessa forma, niente legami, filigrana come cubi fantasma, stessi gesti | **DONE**: [CI verde su 24878d2, run 47818269560](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47818269560), 145 test passati: motore condiviso, pavimento in rilievo, cubi fantasma = 49 − articoli, gesti a due dita, Ctrl+rotella, comandi della vista, ordine di Tab stabile; F4c-1/2/4/20/21/38/42 riverificati; volo 58,0 e deriva 60,0 fotogrammi al secondo a CPU ×6 (soglia 45). La prima CI su 5ef3dfb era scesa a 35,2: causa e correzione nei reperti |
| F4c-52 | `/leggi/` ha lo sfondo a esagoni nei 3 temi, testo ≥ 4,5:1 | **DONE**: [CI verde su b74d672, run 47783431874](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47783431874), contrasto peggiore sul pixel di sfondo più sfavorevole: neon viola 6,61, neon corallo 7,53, ambra 5,45 (uguale al locale); con lo sfondo a piena opacità il test fallisce (1,77 e 3,42) |
| F4c-53 | Quattro tavole (scaffale, carosello, quaderno, sfera reticolata) mostrate all'autore, che ne sceglie una | **DONE**: scelta dell'autore il 2026-12-07, tavola D (sfera reticolata), con le precisazioni riportate nei reperti |
| F4c-54 | Il disegno scelto: niente scroll a 1280×800 e 390×844 se il contenuto ci sta; ogni articolo raggiungibile senza JS e da tastiera; axe pulito | **DONE**: [CI verde su 24878d2, run 47818269560](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47818269560), 145 test passati. 54a sfera reticolata del motore con vetro smerigliato, esagoni presenti, contrasto minimo con la scheda aperta 5,76:1 nei 3 temi e nelle 2 larghezze; 54b un cubo per articolo, posizioni fisse, faccia alta = livello; 54c sfera traslucida sul cubo scelto, nessun tratteggio, zoom invariato, cubo portato al centro della parte libera, scheda al 38% della larghezza su desktop e al 48% dell'altezza su telefono, mai da scorrere; 54d niente scroll a 1280×800 e 390×844, Tab dal più recente, axe pulito, elenco senza JS; 54e con Movimento off nessuna animazione, 59,5 fotogrammi al secondo durante lo spostamento |
| F4c-55 | Esplora: l'ordine di Tab dei cubi è fisso (articoli dal più recente, poi concetti) qualunque cosa faccia la camera; le frecce fra vicini restano; l'anello di focus si vede sul cubo disegnato | **DONE**: [CI verde su 928b283, run 47819976472](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47819976472), 146 test passati: dopo una rotazione di 180° l'ordine di disegno si inverte e l'ordine di Tab resta identico (articoli dal più recente); cubi disegnati `aria-hidden`, senza `tabindex` né ruolo; anello di focus visibile anche sul cubo di partenza; test di tastiera F4c-18/49 verdi |

### F2 · Relazioni — `IN CORSO` (anticipata)
**Obiettivo:** `/esplora` mostra come gli articoli si richiamano, con misure dichiarate.
Stima: 3–5 gg. Spec: `docs/spec/F2-relazioni.md`.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| F2-1 | Grafo, PageRank, intermediazione, Louvain, layout deterministico | DONE | `src/lib/graph/build.ts`; build ripetuto identico |
| F2-2 | Algoritmi client (Dijkstra, attivazione a diffusione) corretti | DONE | `npm test`: 9/9; Dijkstra = oracolo graphology su 50 grafi |
| F2-3 | Ogni nodo raggiungibile senza JS | DONE | tabella e relazioni renderizzate lato server; verificato con JS disattivato (stato vuoto) |
| F2-4 | Ordine di lettura (Kahn), ciclo ⇒ build rotta | DONE | test `topoOrder` |
| F2-5 | Pannello "Come è calcolato" con parametri e limiti | DONE | sezione in `esplora/index.astro` |
| F2-6 | Verificata con ≥ 6 nodi *reali* collegati (articoli e concetti) | **NOT-DONE** | provata solo con dati dimostrativi (7 articoli; poi 3 articoli + 4 concetti), rimossi |
| F2-7 | Prestazioni su mobile medio con N reale | **NOT-DONE** | non misurate; con N piccolo il problema non si pone |

**Scostamento dal piano, rientrato:** i *nodi concetto* previsti in architettura §3.1 sono stati aggiunti in F2b (sotto). Meccanismo pronto, contenuto da te.

**F2b · Nodi concetto — `IMPLEMENTATA`, in attesa dei concetti reali.** Spec: `docs/spec/F2b-concept-nodes.md`; 6 criteri su 6 PASS (l'ultimo in modo vuoto: nessun concetto reale presente). Collezione `src/content/concepts/`, campo `concepts:` negli articoli, pagine `/c/<slug>/`, rombi sulla mappa, integrità verificata a build time.

### FA · Musica — `DONE` (2026-12-08)
**Obiettivo:** il comando audio suona, solo al tocco del lettore, tre album interi in Creative Commons scelti dall'autore, serviti dal sito, in loop e con i crediti. Viene prima di F3 (decisione dell'autore del 2026-12-07). Spec: `docs/spec/FA-audio.md`, criteri approvati il 2026-12-07.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| FA-1 | Playlist = le 15 tracce approvate, nell'ordine approvato, con licenza, pagina FMA e sha256 | DONE | verificato in CI (`npm test`, `check-dist`); [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-2 | OGG Vorbis 44,1 kHz stereo 128 kbps, senza immagini; totale ≤ 55 MB | DONE | verde in locale: 53,8 MB; [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-3 | Ogni traccia nei crediti del colophon; il comando audio porta ai crediti | DONE | verificato in CI (`check-dist`, Playwright); [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-4 | Una traccia finita fa partire la successiva; dopo l'ultima, la prima | DONE | verificato in CI (fixture); [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-5 | Nulla suona né si scarica prima del tocco; dopo, solo la traccia corrente | DONE | verificato in CI (fixture e sito costruito); [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-6 | Dopo un cambio di pagina «riprendi» riparte dalla stessa traccia e dallo stesso punto | DONE | verde in locale: salvato 2,5 s, ripartito da 2,51 s; [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-7 | Volume in riproduzione: tracce più forti abbassate a −16 LUFS, le altre a volume pieno; file intatti | DONE | verde in locale; in Chromium la prima traccia suona a volume 0,733; [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-8 | F4c-10, 19, 31, 33 restano verdi con il comando visibile in produzione | DONE | verificato in CI dopo lo spostamento del menu «Opzioni» a 60 rem; [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-9 | Budget JS di F4c rispettati | DONE | `check-dist`: massimo 15,4 KB gzip; [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-10 | Nessuna richiesta audio a terzi | DONE | `check-dist`; [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |
| FA-11 | Lighthouse accessibilità ≥ 95 e axe senza errori con il comando visibile, 3 temi | DONE | in locale: Lighthouse 12.8.2 accessibilità 100 su home, «Lo stesso fiume», Esplora e colophon, mobile e desktop (tema predefinito); axe senza errori sull’intestazione (1280 px e menu a 390 px) e sul colophon nei 3 temi, anche in CI; [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250) |

### F4d · Colophon 3D — `DONE`
**Obiettivo:** dal 47,5rem in su il colophon si legge senza scorrere, come uno spaccato isometrico del sito a strati, uno per sezione; le sezioni lunghe si sfogliano a pagine come in lettura. Sotto quella larghezza, senza JS e con zoom al 200% resta la pagina che scorre. Spec: `docs/spec/F4d-colophon-3d.md`. Scelte dell'autore del 2026-12-08: alternativa A con D, soglia 47,5rem, vista 3D predefinita con «Leggi come testo», musica in un pannello a pagine. Il 2026-12-08 l'autore ha approvato ordine degli strati, testi del comando e criteri, e lo schizzo con una modifica (F4d-15).

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| F4d-1 | Da 47,5rem con JS la vista 3D è predefinita; niente scorrimento né sbordamento | DONE | test `F4d-1`, 3 temi da 760 a 1600 px, pannello chiuso e aperto; [CI verde su aea1074](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-2 | Sette strati, uno per sezione, nell'ordine approvato, con il titolo della sezione; tutti della stessa misura | DONE | 7 strati = 7 sezioni, etichette nell'ordine S1, lastre uguali; [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-3 | Clic, Invio, Spazio e frecce scelgono uno strato: esce dalla pila e il pannello mostra la sezione, in ≤ 1,2 s | DONE | mouse, Invio, Spazio, frecce; animazione più lunga ≤ 1200 ms (circa 830 ms); [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-4 | Le sezioni lunghe vanno a pagine con la piega della lettura, senza spezzare paragrafi o voci; Musica è un pannello a pagine | DONE | tutti gli strati a 1280×800 e 820×1180: niente tagliato, testo uguale alla sezione; Musica 3 pagine; piega della lettura; [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-5 | «Leggi come testo» passa alla pagina che scorre e ritorno; la scelta resta dopo un ricaricamento | DONE | scelta mantenuta dopo il ricaricamento; con la memoria del browser bloccata la vista 3D funziona; [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-6 | Sotto 47,5rem, senza JS e a 200% / 320 px la pagina è quella di oggi, testo invariato | DONE | 390, 320, 200% e senza JS: pagina che scorre; riferimenti a 390 px invariati sul runner; [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-7 | Con Movimento spento o movimento ridotto nessuna animazione continua; cambi istantanei | DONE | nessuna animazione con Movimento spento o movimento ridotto; [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-8 | Il link ai crediti (`#musica`) apre la vista 3D sullo strato Musica | DONE | `/colophon/#musica` apre lo strato Musica; [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-9 | Sezioni nel DOM come contenuto equivalente, ordine del fuoco corretto, axe senza violazioni nei 3 temi, Lighthouse ≥ 95 | DONE | axe senza violazioni nei 3 temi, ordine del fuoco corretto, Lighthouse 12.8.2 accessibilità 100 (desktop, mobile, pannello aperto; in locale); [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-10 | Contrasto: testo ed etichette ≥ 4,5:1, bordi degli strati ≥ 3:1, nei 3 temi | DONE | `check-contrast` verde con le coppie nuove (minimo: bordo strato Ambra 3,74:1) |
| F4d-11 | JS del colophon ≤ 40 KB gzip, nessuna richiesta a terzi, nessuna dipendenza nuova | DONE | 9,14 KB gzip su 40, nessuna dipendenza nuova, nessuna richiesta a terzi; [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-12 | Versioni dal lockfile (F4-C1) e crediti musicali (FA-3) restano verdi | DONE | F4-C1 e FA-3 verdi; `npm test` 74/74; [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |
| F4d-13 | Riferimenti visivi della vista 3D, 3 temi × 1280 px, generati sul runner | DONE | riferimenti generati sul runner (e3093cb, 4179ac9); `visual` verde su 803ac55 e aea1074 |
| F4d-14 | L'autore approva il risultato nei 3 temi, con reperto datato | DONE | approvazione dell'autore del 2026-12-08: «Ok, procedi con le modifiche e dopo fai la PR su mail.» |
| F4d-15 | Senza selezione la scena 3D occupa tutto lo spazio; alla selezione lo strato si muove e diventa il pannello di lettura, il suo posto resta vuoto e debolmente evidenziato, un legame luminoso unisce il bordo del pannello al centro del posto vuoto | DONE | test `F4d-15`; linea spezzata dal centro del posto vuoto dopo la tua revisione; [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48034233984) |

### F4e · Correzioni dell'autore del 2026-12-08 — `DONE` (2026-12-08)
**Obiettivo:** applicare l'elenco di correzioni dell'autore del 2026-12-08 (home, Leggi, Esplora, colophon, intestazione, audio, movimento, date, legami e tag). Spec: `docs/spec/F4e-author-fixes-1208.md`, approvata il 2026-12-08 («Approvata»). Scelte dell'autore: «Il bottone dell'ascensore» con data 8 dic 2026; lettura a «flusso continuo»; legami e tag come «proposta da approvare»; temi con «solo i nomi mostrati».

Scelte dell'autore successive (2026-12-08): «Approvo i legami e tags.»; per le pagine basse «rimpiccioliscile, ma prevedi un button lente +/- per lo zoom a pagina intera, modale, copia non permessa»; sul copia, in conflitto con F4a-7, «Mantieni F4a-7» (nessun blocco: la modale non offre download né link al file originale e mostra la licenza).

Decisioni precedenti superate (2026-12-08): il pulsante «muto» di FA (tolto: restano play/pausa, precedente, successivo come simboli); il pannello di movimento fisso (ora si trascina, chiuso o aperto, in tutte le scene 3D).

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| F4e-1 | Date: P = NP 1 dic, Un giro completo 3 dic, Legami 7 dic, Il bottone 8 dic 2026 | DONE | date nel frontmatter e nelle pagine costruite, test `F4e-1`; [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-2 | Home: titolo su una riga a 1280 px e oltre | DONE | titolo su una riga a 1280 px e oltre, test `F4e-2`; [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-3 | Lettura: flusso continuo, nessuna pagina sotto il 50% tranne l'ultima; l'indice porta alla pagina giusta | DONE | con eccezione dichiarata dall'autore il 2026-12-08 («Eccezione dichiarata»): restano 2 pagine sotto il 50%, prima di blocchi senza immagini («Legami» p. 14, «Riemann» p. 23; reperto F4e-F7). Le pagine basse sono passate da 14 a 2; il test `F4e-3` fallisce se ne compare un'altra; [CI verde su 00fb624](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48153017523) |
| F4e-4 | Lettura: menu delle sezioni in sincronia con la pagina | DONE | menu in sincronia avanti, indietro, indice e tastiera su 3 articoli, test `F4e-4` (reperto F4e-F2); [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-5 | Leggi: al clic su un cubo cambiano rotazione e inclinazione, la sfera resta al centro e visibile | DONE | sfera intera e centrata nell'area libera, rotazione e inclinazione cambiate, test F4e-5 in `leggi.spec.ts` (reperto F4e-F6); [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-6 | Leggi ed Esplora: il pannello di movimento si trascina, chiuso e aperto | DONE | pannello trascinato chiuso e aperto su home, Leggi ed Esplora, posizione mantenuta al ricaricamento, test `F4e-6` (reperto F4e-F5); [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-7 | Esplora: il pannello dei cursori si trascina, chiuso e aperto | DONE | cursori trascinati da chiusi e da aperti, test `F4e-7`; [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-8 | Leggi, vista Elenco: sezioni a tutta larghezza | DONE | sezioni a tutta larghezza del contenitore, test `F4e-8/10`; [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-9 | Esplora: legenda a sinistra come elenco | DONE | legenda come elenco a sinistra, test `F4e-9`; [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-10 | Colophon «leggi come testo» a tutta larghezza | DONE | testo a tutta larghezza, test `F4e-8/10`; [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-11 | Temi: Viola, Corallo, Ambra | DONE | etichette Viola, Corallo, Ambra; scelte salvate ancora valide, test `F4e-11`; [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-12 | Audio: niente muto; play/pausa, precedente, successivo come simboli | DONE | niente muto; simboli con nome accessibile; salto prima del play senza download, test `F4e-12`; [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-13 | Movimento: simbolo con interruttore sì/no | DONE | `role=switch`, `aria-checked`, nome «Movimento», test in `controls.spec.ts`; [CI verde su a528cf4](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48140668014) |
| F4e-14 | Proposta di legami e tag per tutti gli articoli, ognuno con la frase che lo giustifica | DONE | `docs/proposte/F4e-legami-tag.md`; approvata dall'autore il 2026-12-08 («Approvo i legami e tags.») |
| F4e-15 | Dopo l'approvazione: legami e tag applicati, misure della mappa rifatte | DONE | applicati 2 legami e 8 tag; misure prima/dopo nel reperto F4e-F8; [CI verde su 971f8d9](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48151906086) |
| F4e-16 | Controlli verdi in CI, 3 temi, 1280 e 390 px, niente sbordamenti | DONE | npm test, contrasto, build, check-dist e test:visual verdi; riferimenti rigenerati sul runner (82fbf7f, 3368272); [CI verde su 00fb624](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48153017523) |
| F4e-17 | Ogni figura con immagini ha la lente che apre lo zoom a pagina intera | DONE | test `F4e-17/18`: lente su ogni figura con immagini (provato su 3 articoli, 1280 e 390 px); [CI verde su 971f8d9](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48151906086) |
| F4e-18 | Zoom − / + (100–400%), spostamento, chiusura con Esc, pulsante o sfondo, il fuoco torna alla lente; niente download né link al file, licenza visibile; nessun blocco del copia (F4a-7) | DONE | test `F4e-17/18`: 100→200%, Esc, fuoco restituito, solo il link alla licenza; `check-dist`: nessun blocco del copia; [CI verde su 971f8d9](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48151906086) |

### F4f · Correzioni dell'autore del 2026-12-11 — `DONE` (2026-12-11)
**Obiettivo:** applicare l'elenco di correzioni dell'autore del 2026-12-11 (tasto destro, scene che mostrano prima l'elenco, pannelli di Esplora, musica al cambio pagina e brano in ascolto, sfera di Leggi a tutta larghezza con scheda trascinabile e linea al cubo, padding della home, animazione del colophon, titolo e ricerca di Leggi). Spec: `docs/spec/F4f-author-fixes-1211.md`, approvata il 2026-12-11 («Approvata»).

Scelte dell'autore (2026-12-11): tasto destro bloccato «Solo scene 3D» (e nella modale zoom; sul testo resta F4a-7); pannelli di Esplora «Tutti chiusi all'avvio»; musica «Riprova + primo tocco»; linea morbida cubo→scheda; scena della sfera a tutta larghezza; titolo e artista piccoli nell'intestazione (sotto i 40rem dentro «Opzioni»).

Decisioni precedenti superate (2026-12-11): FA-D5 (b), il nome del brano accanto al comando, non scelto il 2026-12-07; i cursori di Esplora aperti all'avvio su schermo largo.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| F4f-1 | Tasto destro bloccato solo su scene 3D e modale zoom; il testo resta copiabile (F4a-7) | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-2 | Leggi ed Esplora mostrano la scena dal primo disegno, mai prima l'elenco | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-3 | Pannelli di Esplora tutti chiusi all'avvio, a 390 e 1280 px | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-4 | Musica attiva: riprende da sola sulla pagina nuova, o al primo tocco se il browser lo impedisce; nulla parte se era in pausa | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-5 | Sfera: linea morbida dal cubo scelto alla scheda; scheda trascinabile; la linea la segue | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-6 | Sfera a tutta larghezza; scheda e comandi dentro la scena; nessuno sbordamento 320–1600 px | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-7 | Intestazione: titolo e artista del brano, piccoli; sempre una riga 320–1600 px | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-8 | Home: `main` senza padding | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-9 | Colophon: passaggio sezione→piano con una curva continua, senza scatti | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-10 | Leggi: titolo e ricerca uguali in sfera ed elenco | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-11 | Controlli verdi sulla CI; 3 temi, 390 e 1280 px; axe senza violazioni | DONE | test `F4f` in `tests/visual/f4f*.spec.ts`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |

### H1 · Hosting su Cloudflare, nuovi domini, Docker locale — `IN PAUSA` (2026-12-12)
**Obiettivo:** servire il sito da Cloudflare Workers (solo asset statici) su `https://run-off-at-the-mouth.me`, con `.net`, `.info` e `www.` mandati lì da un solo 301; pubblicare solo a controlli verdi; anteprima protetta da login per ogni PR; ambiente Docker locale che si comporta come la produzione; infine repository privato. Nessuna interruzione e nessun URL pubblicato perso. Spec: `docs/spec/H1-cloudflare-hosting.md`, aperta il 2026-12-12.

Scelta dell'autore (2026-12-12): «Cloudflare Workers con asset statici». Dominio principale: `run-off-at-the-mouth.me` (senza `www`). Ambiente locale in Docker, configurato dall'agente.

**In pausa dal 2026-12-12 per decisione dell'autore** («mettiamo in coda per adesso la migrazione del dominio perché non ho modo adesso di configurare nulla»).
- Il codice è pronto nella PR #43, aperta come bozza e non unita: unirla sposterebbe la pubblicazione su Cloudflare prima che esista l'account.
- Il sito resta su GitHub Pages, invariato.
- Per riprendere: passi 0–4 di `docs/H1-guida.md`, poi «merge H1».

Spec approvata il 2026-12-12 («Approvata con le tue raccomandazioni, redirect gagliano.dev per 12 mesi»). Decisioni:
- **H1-D1:** 301 da `gagliano.dev` verso `.me` per 12 mesi.
- **H1-D3:** test veloci a ogni push; test visivi sulle PR pronte e prima del deploy, nell'immagine Docker di Playwright.
- **H1-D4:** pubblica GitHub Actions, solo dopo i controlli.
- **H1-D5:** anteprime visibili solo agli indirizzi dell'autore, configurati in Cloudflare.
- **H1-D6:** HSTS di un anno, senza preload.
- **Ancora aperta, H1-D2:** l'elenco dei record DNS da conservare.

Decisioni aperte al momento dell'apertura (dettagli nella spec):
- **H1-D1:** cosa fare di `gagliano.dev`.
- **H1-D2:** record DNS da conservare. È un elenco che deve dare l'autore.
- **H1-D3:** minuti di CI con repo privato.
- **H1-D4:** chi pubblica.
- **H1-D5:** chi vede le anteprime.
- **H1-D6:** HSTS.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| H1-1 | `.me` servito da Cloudflare Workers | NOT-DONE | |
| H1-2 | Ogni URL della sitemap attuale risponde su `.me` con lo stesso contenuto | NOT-DONE | |
| H1-3 | Barra finale e pagina 404 come oggi | NOT-DONE | |
| H1-4 | `.net`, `.info`, `www.` → `.me` con un solo 301, percorso e query conservati | NOT-DONE | |
| H1-5 | HTTPS ovunque, certificati validi, HSTS come deciso | NOT-DONE | |
| H1-6 | Origine canonica cambiata ovunque venga generata | NOT-DONE | |
| H1-7 | Si pubblica solo dopo i controlli verdi | NOT-DONE | |
| H1-8 | Anteprima per ogni PR, non pubblica | NOT-DONE | |
| H1-9 | L'URL `workers.dev` non è un doppione pubblico | NOT-DONE | |
| H1-10 | `gagliano.dev` gestito come deciso in H1-D1 | NOT-DONE | |
| H1-11 | Nessun record dell'elenco H1-D2 perso | NOT-DONE | |
| H1-12 | Docker locale funzionante e fedele alla produzione (Linux e Windows) | NOT-DONE | |
| H1-13 | Piano dei minuti di CI attivo e misurato | NOT-DONE | |
| H1-14 | Ritorno indietro provato prima di spostare `gagliano.dev` | NOT-DONE | |
| H1-15 | Nessun segreto nel repository | NOT-DONE | |
| H1-16 | Repository privato, sito ancora pubblico, nient'altro rotto | NOT-DONE | |
| H1-17 | Controlli verdi; 3 temi × 390/1280 su `.me` uguali ai riferimenti; nessuno sbordamento | NOT-DONE | |

### CHI · Chi sono — `IN CORSO` (2026-12-12)
**Obiettivo:** pubblicare `/chi/`, la pagina «Chi sono».
- Contenuto: una breve apertura personale, una timeline dal 2000 a oggi e le sezioni del CV, ricavate dagli stessi dati.
- Struttura: la pagina è pensata perché si possa aggiungere una vista 3D della timeline senza toccare né i dati né la pagina 2D.
- Spec: `docs/spec/CHI-chi-sono.md`, aperta il 2026-12-12.
- Fasi successive: CHI3D-S (ricerca sulla forma 3D) e CHI3D (la vista 3D).

Avvio dell'autore (2026-12-12): «prossima sezione del sito, leggi la spec e iniziamo la fase, dove ti mancano dati chiedi, per i modelli 3D crea degli esempi su cui valutare la resa e l'impatto UI/UX. Prevedi anche uno spazio per la foto profilo che ti darò, non sono sicuro se 3D o meno».
- Esempi 3D (CHI3D-E): anticipati in questa fase, solo in anteprima.
- Foto profilo: decisione CHI-D15.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| CHI-1 | Collezione `timeline` con schema; un dato non valido fa fallire la build | DONE | 2026-12-17: `npx astro build` verde con i dati reali; 4 prove negative sui dati veri fanno fallire la build (data `1995-13`, fine prima dell'inizio, ruolo fuori dalla voce, corso fuori dal percorso), ognuna col suo messaggio; regole in `tests/chi.test.ts` («CHI-1 rules») |
| CHI-2 | Ogni voce ha fonte e stato; nessuna voce «da verificare» in produzione | DONE | 2026-12-17: tutte le 20 voci hanno `source` e `status: confermato`; regola `check-dist` (`scripts/chi-dist.mjs`) con test negativo in `tests/chi-dist.test.ts` («CHI-2»); `npm test` 95/95 |
| CHI-3 | Test del modello: ordine, date parziali, corsie distinte, ere, sovrapposizioni senza nota | DONE | 2026-12-17: `npm test` 95/95, test «CHI-3» in `tests/chi.test.ts` (ordine, `t` monotono in [0, 1], corsie distinte, una sola era per segmento, sovrapposizioni senza nota) e `parseWhen` per le date parziali |
| CHI-4 | Le sezioni del CV sono viste degli stessi dati | DONE | 2026-12-17: test su `views()` in `tests/chi.test.ts` e sulla pagina generata in `tests/visual/chi.spec.ts` («CHI-4»: Esperienza 10, Formazione 4, Ricerca 4 = voci confermate, dalla più recente) |
| CHI-5 | `TimelineShape` presente, con la forma di prova `linear` | DONE | 2026-12-17: `npm test`, test «CHI-5» in `tests/chi.test.ts` (forma `linear`: punti finiti in ordine cronologico) |
| CHI-6 | Senza approvazione `/chi/` non viene costruita né linkata | DONE | 2026-12-17: test `tests/chi-dist.test.ts` («CHI-6»: pagina costruita o linkata senza approvazione → errore); fino a 80d71f2 la build di produzione dava «chi not published», con `CHI_PREVIEW=1` «chi built (preview)»; ora `CHI_APPROVED = true` (dopo CHI-14) e «chi built (approved)», gli esempi 3D restano solo in anteprima |
| CHI-7 | Nessun JavaScript nuovo su `/chi/`, nessuna richiesta a terzi, nessuna dipendenza | DONE | 2026-12-17: `check-dist` OK (nessuno script oltre quelli del layout, nessuna risorsa di terzi; test negativo «CHI-7» in `tests/chi-dist.test.ts`); `git diff origin/main -- package.json`: cambia solo lo script `test`, nessuna dipendenza |
| CHI-8 | Senza JS, a 320 px e al 200% si legge tutto; nessuno sbordamento 320–1600 px, 3 temi | DONE | 2026-12-17: `tests/visual/chi.spec.ts` («CHI-8»): senza JS a 320 px tutte le sezioni visibili; 640 px CSS (200%) senza sbordamento; 320/390/768/1024/1280/1600 px × 3 temi, sbordamento 0; locale 7/7 e CI verde su ddadb3d ([run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/50110298005)) |
| CHI-9 | axe senza violazioni, date in `<time>`, Lighthouse accessibilità ≥ 95 | DONE | 2026-12-17: `tests/visual/chi.spec.ts` («CHI-9»): axe 0 violazioni nei 3 temi; tutte le date in `<time datetime>`; «in parallelo con» nel testo; Lighthouse 12.8.2 accessibilità 100 mobile e 100 desktop (anteprima locale, Chromium 1243) |
| CHI-10 | Contrasto ≥ 4,5:1 per il testo e ≥ 3:1 per bande e marcatori, 3 temi | DONE | 2026-12-17: `node scripts/check-contrast.mjs`: testo ≥ 4,5:1 nei 3 temi; marcatore d'era: le facce del cubo in Ambra erano 1,34:1 e 2,01:1, ora il contorno `--struct` lo identifica (7,37 / 13,01 / 3,74:1, riga «CHI contorno marcatore era») |
| CHI-11 | Nessun indirizzo email, telefono o indirizzo postale | DONE | 2026-12-17: `check-dist` OK; test negativi «CHI-11» in `tests/chi-dist.test.ts` (email, mailto, tel, telefono, indirizzo postale) |
| CHI-12 | Solo organizzazioni presenti nei dati e progetti pubblici con link | DONE | 2026-12-17: nomi di terzi tolti su decisione dell'autore (Enel Distribuzione, TiLab); `grep` su `dist/chi/index.html` = 0; testi approvati (CHI-14) |
| CHI-13 | Riferimenti visivi, 3 temi × 390 e 1280 px, generati sul runner | DONE | 2026-12-17: 6 riferimenti `chi-*` generati sul runner (d0941f1, run 50108826132); job `visual` verde su ddadb3d, 254 passati ([run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/50110298005)) |
| CHI-14 | L'autore approva ogni testo e lo stato di ogni voce | DONE | 2026-12-17, spec CHI, Findings: voci «le voci sono tutte confermate» (2026-12-13), testi «tutti approvati» (2026-12-17); `testi.ts` senza blocchi `bozza` |
| CHI-15 | ROADMAP con la fase; nota datata in ARCHITETTURA §3.1 | DONE | 2026-12-17: fase CHI in questo file; nota datata sotto la riga `/chi` in `docs/ARCHITETTURA.md` §3.1, riga originale invariata (commit 9ca1c09) |
| CHI-16 | Percorso Claude Academy: un segmento nella timeline, un corso per riga raggruppato per area | DONE | 2026-12-17: un segmento «Percorso formativo su Claude Academy» nella timeline; 17 corsi, uno per riga in 4 aree con data e link di verifica, = 11 (report 2026-11-04) + 8 (badge) − 2 tolti dall'autore; test `views()` e `tests/visual/chi.spec.ts` («CHI-16») |

### CHI3D · La timeline in 3D, «tre lenti» — `IN CORSO` (2026-12-18)
**Obiettivo:** su `/chi/`, dagli schermi larghi, la stessa timeline vista con tre lenti 3D (Orbite, Strati, Cammino) scelte da una ghiera, con il testo sempre a un clic. Spec: `docs/spec/CHI3D-timeline-3d.md`, approvata dall'autore il 2026-12-18 («approvo la spec CHI3D, procedi»). PR #49, che sostituisce la #45.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| CHI3D-S1…S4 | Ricerca sulla forma: ≥ 4 forme, schizzi, tabella di confronto, fonti WebGL | NOT-DONE (superato) | L'autore ha scelto vedendo i tre esempi di CHI3D-E; la ricerca non è stata fatta e non si rifà |
| CHI3D-S5 | Scelta dell'autore citata e datata; spec approvata prima di entrare in `/chi/` | DONE | 2026-12-18: «approvo la spec CHI3D, procedi» (spec CHI3D, Findings) |
| CHI3D-1 | Le tre lenti disegnano le stesse voci della timeline testuale | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-1 verde, 27 voci per lente |
| CHI3D-2 | Ghiera: gruppo radio fuori dalla scena, frecce, Home/End, testi da `LENTI`, bersagli ≥ 44 px | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-2 verde; axe verde |
| CHI3D-3 | Una sfocatura diversa per lente, ≤ 650 ms; niente con Movimento spento | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-3 verde |
| CHI3D-4 | Da 47,5 rem × 32 em con JS la vista 3D è quella iniziale; un comando passa al testo e la scelta resta | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-4/5 verde |
| CHI3D-5 | Sotto soglia, senza JS, al 200% e a 320 px: la pagina CHI col testo invariato | DONE | 2026-12-18: `chi3d.spec.ts` e `chi.spec.ts` verdi |
| CHI3D-6 | Ogni voce si sceglie con mouse, Invio, Spazio e frecce, in ordine cronologico | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-6 verde |
| CHI3D-7 | Alternativa al trascinamento: pulsanti visibili per ruotare e zoomare | DONE | 2026-12-18: `chi3d.spec.ts` CHI3D-7 verde |
| CHI3D-8 | JS di `/chi/` ≤ 40 KB gzip, nessuna richiesta a terzi, niente WebGL | DONE | 2026-12-18: `check-dist` OK, massimo 17,48 KB gzip |
| CHI3D-9 | ≥ 45 fps per ciascuna lente | DONE | 2026-12-18 sul runner (commit 41fb4af e 2f5b74e, tre misure): Orbite 52,1–58,5, Strati 54,5–59,0, Cammino 46,1–56,0 fps a CPU ×6 (run 50274627059, 50274633750, 50275826464). Margine di Cammino sottile: minimo 46,1 |
| CHI3D-10 | axe, Lighthouse accessibilità ≥ 95, contrasto (ghiera compresa) | DONE | 2026-12-18: axe verde nei 3 temi; Lighthouse 12.8.2 accessibilità 100 a 1280×900; righe CHI3D di `check-contrast.mjs` ≥ 3:1 (minimo 3,74:1, contorno lente in Ambra) |
| CHI3D-11 | `/chi/esempi/` mai costruita in produzione | DONE | 2026-12-18: `check-dist` di produzione OK |
| CHI3D-12 | Riferimenti visivi 3 lenti × 3 temi × 1280 px, generati sul runner | DONE | 2026-12-18: generati dal runner (commit b6c389f); run 50275826464 su 2f5b74e verde, `visual` 272 test passati |
| CHI3D-13 | L'autore approva il risultato nei 3 temi | DONE | 2026-12-18: «approvo CHI3D-13», dopo schermate e video del disegno in movimento nei 3 temi |

### CHI4 · «Chi sono», la scena come apertura — `DONE` (2026-12-27; 14/14 criteri, PR #51)
**Obiettivo:** dagli schermi larghi `/chi/` si apre sulla timeline 3D, a tutto schermo e senza bordi, con foto, nome e inizio del racconto sopra la scena e ogni voce in un pannello legato alla scena, come in «Leggi»; il resto della pagina usa tutta la larghezza, i paragrafi lunghi sono giustificati, la foto è tagliata alle spalle, il nome diventa «Luca Gagliano». Spec: `docs/spec/CHI4-chi-layout.md`. Scelte dell'autore del 2026-12-26: variante A, pannelli per tutte le voci, elenchi di testo sotto soglia e senza JS, giustificazione solo per i paragrafi lunghi. Spec approvata dall'autore il 2026-12-26 («Approvo, frase dopo il racconto»). PR #51.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| CHI4-1 | La scena si vede senza scorrere, alta almeno il 70% dello schermo | DONE | 2026-12-26: `chi4.spec.ts` CHI4-1 verde (Test run 52014367207 su 0e90a91); in locale 1280×823 e 1440×823, 91,4% dell'altezza, sotto l'intestazione |
| CHI4-2 | Nessun bordo: la scena sfuma verso i lati della pagina | DONE | 2026-12-26: `chi4.spec.ts` CHI4-2 verde (Test run 52014367207 su 0e90a91); colonne ai bordi uguali allo sfondo, differenza massima 0 nei 3 temi |
| CHI4-3 | Il fuoco resta visibile sulla voce scelta, contrasto ≥ 3:1 | DONE | 2026-12-26: `chi4.spec.ts` CHI4-3 verde; riga «CHI4 anello voce scelta» di `check-contrast.mjs`: minimo 5,41:1 (Ambra) |
| CHI4-4 | Ogni voce apre un pannello con i suoi soli dati, legato alla scena; Esc e × lo chiudono | DONE | 2026-12-26: `chi4.spec.ts` CHI4-4 verde, tutte le voci del modello confrontate con `voci.yaml` (Test run 52014367207 su 0e90a91) |
| CHI4-5 | Nella vista 3D gli elenchi di testo sono nascosti; tornano con «Leggi come testo», sotto soglia e senza JS | DONE | 2026-12-26: `chi4.spec.ts` CHI4-5 e `chi3d.spec.ts` CHI3D-4/5 verdi (Test run 52014367207 su 0e90a91) |
| CHI4-6 | Testata, ghiera, pannello e comandi non si sovrappongono (1280, 1440, 1600 px) | DONE | 2026-12-26: `chi4.spec.ts` CHI4-6 verde (Test run 52014367207 su 0e90a91) |
| CHI4-7 | Sotto il primo schermo: resto del racconto, frase delle lenti, sezioni in colonne su 64 rem | DONE | 2026-12-26: `chi4.spec.ts` CHI4-7 verde; in locale a 1440: racconto 630 px, griglia 1107 px in 3 colonne |
| CHI4-8 | Foto tagliata 3:4 dall'alto, testo accanto e poi sotto | DONE | 2026-12-26: `chi4.spec.ts` CHI4-8 verde a 320, 768 e 1280 px (Test run 52014367207 su 0e90a91) |
| CHI4-9 | Paragrafi lunghi giustificati con sillabazione; elenchi e titoli a sinistra | DONE | 2026-12-26: `chi4.spec.ts` CHI4-9 verde (Test run 52014367207 su 0e90a91) |
| CHI4-10 | Il titolo è «Luca Gagliano» | DONE | 2026-12-26: `chi4.spec.ts` CHI4-10 verde; «Luca Gagliano» in `dist/chi/index.html` |
| CHI4-11 | I criteri CHI3D restano veri, compresi ≥ 45 fps per lente sul runner con la scena più grande | DONE | 2026-12-27: misura scelta dall'autore (mediana di 5 prove a CPU ×6, test di fluidità da soli dopo gli altri); su sua scelta niente sfocatura al cambio di lente su /chi/ (CHI3D-3 cambiato). Run 52018303841 su af952d9, due esecuzioni: Orbite 58,5 e 57,0, Strati 58,5 e 58,0, Cammino 56,0 e 53,6 fps. Prima della modifica Cammino era sceso a 43,0 (run 52015574115). CHI3D-2 cambiato dalla spec (ghiera sopra la scena) |
| CHI4-12 | Nessuno sbordamento 320–1600 px, axe, Lighthouse ≥ 95 | DONE | 2026-12-26: `chi.spec.ts` CHI-8/CHI-9 verdi nei 3 temi (Test run 52014367207 su 0e90a91); Lighthouse 12.8.2 accessibilità 100 a 1280×900 (desktop, build locale) |
| CHI4-13 | Riferimenti visivi rigenerati sul runner | DONE | 2026-12-26: commit 9707f47 generato dal runner; Test run 52014367207 su 0e90a91 verde, 271 + 11 test passati |
| CHI4-14 | L'autore approva il risultato nei 3 temi | DONE | 2026-12-27: l'autore, sugli screenshot nei 3 temi: «Temi approvati, procedi» |

### CHI7 · «Chi sono», la revisione dell'autore del 28 dicembre (punti 1–7) — `DONE` (2026-12-29; 11/11 criteri, PR #64)
**Obiettivo:** nella vista 3D di `/chi/` una testata breve con il racconto in un pannello (foto o tre puntini), il blocco delle lenti in basso a destra con la ghiera sopra il testo giustificato, «Leggi come testo» e «Voci in ordine di tempo» in un menu a parte, il blocco di «Strati» sfumato solo per pochi pixel, la firma su una riga e, dopo la scelta dell'autore, una nuova lente al posto della spirale di Orbite. Spec: `docs/spec/CHI7-chi-review.md`. Scelta dell'autore del 2026-12-28: la frase delle lenti nel blocco in basso a destra (B). Prova delle alternative alla spirale: artifact «Orbite: tre alternative alla spirale».

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| CHI7-1 | Racconto fino alle stelle, il resto in un pannello centrato davanti a tutto, da puntini e foto; altrove racconto intero | DONE | verificato in CI ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)), approvato dall'autore il 2026-12-29 |
| CHI7-2 | I due comandi in un menu a parte accanto a quello del movimento | DONE | verificato in CI ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)), approvato dall'autore il 2026-12-29 |
| CHI7-3 | «Strati» sfumato solo per pochi pixel lungo il contorno | DONE | verificato in CI ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)), approvato dall'autore il 2026-12-29 |
| CHI7-4 | Blocco lenti in basso a destra, ghiera sopra il testo giustificato (cambiato dall'autore il 2026-12-28) | DONE | verificato in CI ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)), approvato dall'autore il 2026-12-29 |
| CHI7-5 | «I testi sono firmati Jacob Vame» su una riga | DONE | verificato in CI ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)), approvato dall'autore il 2026-12-29 |
| CHI7-6 | I criteri CHI3D, CHI4 e CHI5 restano veri, ≥ 45 fps per lente | DONE | mediane Orbite 57,5, Strati 58,5, Cammino 56,0 fps ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)) |
| CHI7-7 | Nessuno sbordamento, axe, riferimenti rigenerati sul runner | DONE | 336 prove visive passate, riferimenti del runner ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)) |
| CHI7-8 | La lente scelta dall'autore sostituisce la spirale | DONE | verificato in CI ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)), approvato dall'autore il 2026-12-29 |
| CHI7-9 | L'autore approva il risultato nei 3 temi | DONE | 2026-12-29: l'autore, sulle immagini nei 3 temi: «Approvo, unisci a main» |
| CHI7-10 | Mentre si muove la scena i testi sfumano, e tornano quando si ferma (autore, 2026-12-29) | DONE | verificato in CI ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)), approvato dall'autore il 2026-12-29 |
| CHI7-11 | Ogni testo fisso si minimizza con la sua freccia, la ghiera resta visibile, la scelta è ricordata (autore, 2026-12-29) | DONE | verificato in CI ([run 52470818262](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470818262)), approvato dall'autore il 2026-12-29 |

### DOC · Come è fatto — `NON INIZIATA`
**Obiettivo:** una sezione pubblica del sito che spiega come funziona e perché, organizzata per domande, dalla mappa delle parti al flusso di pubblicazione degli articoli. Non ripete il colophon né il README. Viene prima di F3 (decisione dell'autore del 2026-12-08). Spec: `docs/spec/DOC-how-its-done.md`, decisioni e criteri approvati il 2026-12-08.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| DOC-1 | Indice `/come-e-fatto/` e 7 pagine, una per domanda, nell'ordine dello schema | NOT-DONE | |
| DOC-2 | Niente esce da solo: pagine e link fuori dalla produzione finché l'autore non approva i testi | NOT-DONE | |
| DOC-3 | Ogni paragrafo e voce di elenco cita una fonte (file + nome, spec, reperto o run della CI) | NOT-DONE | |
| DOC-4 | Ogni fonte file + nome esiste; il controllo fallisce su un esempio rotto | NOT-DONE | |
| DOC-5 | Nessuna versione copiata dal colophon; rimando al colophon | NOT-DONE | |
| DOC-6 | Testo in italiano; identificatori, percorsi e comandi in `<code>`, invariati | NOT-DONE | |
| DOC-7 | 2–3 diagrammi SVG accessibili, con i colori dei temi e contrasto sufficiente nei 3 temi | NOT-DONE | |
| DOC-8 | Link nel footer accanto a «Colophon» e dal colophon; intestazione invariata | NOT-DONE | |
| DOC-9 | axe senza violazioni su 8 pagine nei 3 temi; nessuno sbordamento 320–1600 px; Lighthouse accessibilità ≥ 95 | NOT-DONE | |
| DOC-10 | Riferimenti visivi per indice e una pagina, 3 temi × 390 e 1280 px, generati sul runner | NOT-DONE | |
| DOC-11 | Nessun JavaScript nuovo, nessuna richiesta a terzi | NOT-DONE | |
| DOC-12 | `docs/ARCHITETTURA.md` si apre con una nota datata che la dichiara progetto storico | NOT-DONE | |
| DOC-13 | L'autore ha rivisto e approvato i testi di ogni pagina | NOT-DONE | |
| DOC-14 | La pagina 3 riporta parola per parola la dichiarazione dell'autore sull'uso dell'AI; verificato con fonti se agli articoli si applicano obblighi di trasparenza; nessuna menzione di LinkedIn, nomi di sessioni o branch, GSD | NOT-DONE | |

### CHI5 · «Strati» come blocco geologico — `DONE` (2026-12-28)
**Obiettivo:** la lente «Strati» di `/chi/` diventa un blocco geologico tagliato sui lati, con uno strato di roccia testurizzato per era e un corpo intrusivo per voce, dagli stessi dati di oggi e almeno altrettanto fluida. Richiesta dell'autore del 2026-12-26, con un'immagine di riferimento usata solo come modello di stile (non ricalcata). Spec: `docs/spec/CHI5-strati-blocco.md`. Prova interattiva sui dati veri: artifact «Strati: prova del blocco geologico». Parte dopo CHI4, sulla sua scena. D1 decisa dall'autore il 2026-12-26: ondulazione comune leggera. Il 2026-12-27 l'autore ha deciso D2 (bordi sfumati) e D3 (colori del tema) e ha chiesto all'agente di proporre la frase della lente (D6). Decisioni aperte D2–D6 nella spec (blocco chiuso al posto degli strati senza bordi del 13 dicembre, colori, corpi delle voci, proiezione ortogonale, frase della lente).

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| CHI5-1 | Stesso modello: uno strato per era, un corpo per voce confermata, stesso ordine della timeline di testo | DONE | Test CHI3D-1, CHI5-1/4 verdi, run 52181305178 (ce4948a) |
| CHI5-2 | Spessore dello strato proporzionale alla durata dell'era; altezza del corpo proporzionale alla durata della voce | DONE | Test unitario: rapporto uguale entro l'1% nell'angolo di riferimento, run 52181305178 (ce4948a) |
| CHI5-3 | Gli anni fra un'era e l'altra sono bande «lacuna», mai riempite da un'era vicina | DONE | Test unitario su dati di prova con una lacuna (nei dati veri non ce ne sono più), run 52181305178 (ce4948a) |
| CHI5-4 | Solo le voci ancora in corso affiorano in superficie | DONE | Test CHI5-1/4: affiorano solo le voci con fine «oggi», run 52181305178 (ce4948a) |
| CHI5-5 | Ogni corpo e ogni strato si sceglie con mouse e tastiera e apre il pannello di CHI4 | DONE | Test CHI3D-6 e CHI5-5; le voci aprono la scheda, strati e cicatrici mostrano l'etichetta, run 52181305178 (ce4948a) |
| CHI5-6 | ≥ 45 fps sul runner (CPU ×6) | DONE | Mediana 59,0 fps, run 52181305178 (ce4948a) |
| CHI5-7 | Contorno del blocco ≥ 3:1 e etichette ≥ 4,5:1 nei 3 temi | DONE | `check-contrast`: contorno ≥ 3,74:1, etichette ≥ 14,28:1 |
| CHI5-8 | axe senza violazioni nei 3 temi; Movimento spento invariato | DONE | Test CHI-9 e CHI3D-3 verdi, run 52181305178 (ce4948a) |
| CHI5-9 | JS di `/chi/` ≤ 40 KB gzip, nessuna richiesta a terzi | DONE | `check-dist`: massimo 22,82 KB gzip, nessuna richiesta a terzi |
| CHI5-10 | Riferimenti visivi di Strati rigenerati sul runner | DONE | Riferimenti 446373f; 274 test visivi passati, run 52181305178 (ce4948a) |
| CHI5-11 | L'autore approva il risultato nei 3 temi | DONE | Approvato dall'autore il 2026-12-28 («Sì, approvo e unisci») |

### CLW · Colophon, piani ondulati — `DONE` (2026-12-29; 9/9 criteri, PR #61 e seguito PR #66)
**Obiettivo:** i sette piani della vista 3D del Colophon diventano mesh ondulate, ognuna con una forma diversa, impilate come adesso; al clic la mesh si appiattisce e diventa il pannello con il testo, come adesso, e chiudendo torna a ondularsi. Richiesta dell'autore nella revisione del 2026-12-28. Spec: `docs/spec/CLW-colophon-onde.md`. Scelte dell'autore: onde più calme (3%), appiattimento mentre la lastra parte, lastre più sottili (2026-12-29).

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| CLW-1 | Sette mesh ondulate, tutte diverse, nei 3 temi | DONE | [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-2 | Alla scelta la mesh si appiattisce mentre si muove; chiudendo torna a ondularsi | DONE | [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-3 | Movimento spento e movimento ridotto: cambio istantaneo, niente animazioni | DONE | [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-4 | Senza scelta la scena è ferma | DONE | [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-5 | F4d-1…15 e F4f-9 restano verdi | DONE | [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-6 | Controlli verdi sulla CI, riferimenti rigenerati sul runner | DONE | [CI a74024e, run 52453372431](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52453372431) |
| CLW-7 | L'autore approva l'aspetto nei 3 temi | DONE | Approvato dall'autore il 2026-12-29 («Approvo, unisci») |
| CLW-8 | Tutte le mesh hanno la stessa altezza d'onda, misurata sui vertici disegnati | DONE | [CI d274760, run 52457817520](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52457817520); approvato dall'autore il 2026-12-29 («Approvo») |
| CLW-9 | Il piano che sale parte dal profilo ondulato della mesh, non da un piano piatto | DONE | [CI d274760, run 52457817520](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52457817520); approvato dall'autore il 2026-12-29 («Approvo») |

### CON · Contatti — `DONE` (2026-12-29; 13/13 criteri, PR #58)
**Obiettivo:** togliere la sezione «Contatti» da `/chi/` e creare `/contatti/`, nello stile del sito, con un modulo (nome, cognome, email, note) che per ora non invia nulla ma ha un solo punto in cui collegare l'invio reale. Spec: `docs/spec/CON-contatti.md`. Richiesta dell'autore del 2026-12-28 (revisione del sito, «Chi sono», punto 9). Decisioni CON-D1…D5 approvate dall'autore il 2026-12-28 («ok»): il link GitHub passa su `/contatti/`, due campi Nome e Cognome, i testi proposti, link da `/chi/` e dal piè di pagina; l'informativa privacy la scrive l'autore quando si collegherà l'invio.

Richieste successive dell'autore (2026-12-28): scheda «sospesa» in vetro smerigliato sopra una filigrana di circuiti digitali, con impulsi luminosi casuali da un contatto all'altro (solo con il movimento attivo), poi impulsi più veloci e circuito più fitto. Approvazione finale il 2026-12-29 («Vai col merge»). Criteri ed evidenze in `docs/spec/CON-contatti.md` (CON-1…13, tutti PASS). Fuori da questa fase: servizio di invio, anti-spam, informativa privacy (da scrivere a cura dell'autore prima di collegare l'invio).

### EX · Esplora più semplice — `DONE` (2026-12-28; 8/8 criteri)
**Obiettivo:** Esplora perde i comandi doppi e il pulsante «Pannelli», apre e nasconde i pannelli dalla scena, permette di allargarli e distribuisce i cubi su una griglia 13×13. Fonte: la revisione dell'autore del 2026-12-28, punti 1, 3, 4, 5 di Esplora (il punto 2, lo scorrimento dei pannelli, è nella parte condivisa). Spec: `docs/spec/EX-esplora-simpler.md`, approvata dall'autore il 2026-12-28 («Approvata così») con le scelte D1–D8 elencate lì.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| EX-1 | Niente «Pannelli»: un cubo apre i pannelli, un clic sulla scena vuota li nasconde, un trascinamento no; Esc e × chiudono e riportano il fuoco al cubo | DONE | test `EX-1`; [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-2 | Niente rotazione né zoom nella barra; zoom − e + nel pannello di spostamento | DONE | test `EX-2`; [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-3 | «Largo» allarga i pannelli aperti (432 → 609 px a 1280 e 1600 px), senza scorrimento né sbordamento; assente sotto i 980 px | DONE | test `EX-3`: 432 → 609 px; [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-4 | Cubi su una griglia 13×13, distribuiti su tutta la griglia, nessun cubo finto | DONE | test `EX-4`: 11 cubi, caselle 0–12; [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-5 | Il pavimento 9×9 delle altre scene non cambia | DONE | test unitari; [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-6 | F4c-41/50 reggono su Esplora (≥ 45 fps, telefono emulato, CPU ×6) | DONE | volo 57,5 fps, riposo 60,0, un dito 60,0, torsione 59,5; [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-7 | Controlli verdi in CI, riferimenti di Esplora rigenerati sul runner | DONE | 284 + 11 test passati; riferimenti di Esplora rigenerati sul runner (9395d0b); [CI a5c990b, run 52370614987](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52370614987) |
| EX-8 | Schermate nei 3 temi a 1280 e 390 px, nessuno sbordamento | DONE | schermate nel thread; nessuno sbordamento da 320 a 1600 px |

### LEGGI2 · Tutte le sezioni di ogni saggio raggiungibili — `DONE` (2026-12-28; 8/8 criteri, PR #63)
**Obiettivo:** nel lettore a pagine ogni sezione di ogni saggio si raggiunge, in ordine, con ↑/↓ e con l'indice, e l'indice porta sempre alla pagina che contiene il titolo della sezione, su desktop, tablet e telefono. Richiesta dell'autore del 2026-12-28 (revisione del sito, «Pagina Leggi», punto 3). Spec: `docs/spec/LEGGI2-essay-sections.md`. Testi dei saggi invariati.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| LEGGI2-1 | ↓ e ↑ visitano tutte le sezioni in ordine, 11 saggi × 6 dimensioni | DONE | Test `leggi2.spec.ts` verde, [CI 52366179491](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366179491) |
| LEGGI2-2 | Il titolo della sezione corrente è nella pagina mostrata; ogni titolo del sorgente è nell'indice | DONE | [CI 52366179491](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366179491) |
| LEGGI2-3 | Ogni voce dell'indice rende corrente la sua sezione, anche su una pagina condivisa | DONE | [CI 52366179491](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366179491) |
| LEGGI2-4 | F4e-4, F4e-3, F4c-6…9 restano verdi | DONE | [CI 52366179491](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366179491); riferimenti visivi invariati |
| LEGGI2-5 | L'indice arriva alla pagina del titolo: 11 saggi × 9 larghezze | DONE | 0 errori (su main: 49 combinazioni con errori) |
| LEGGI2-6 | Screenshot nei 3 temi, desktop e telefono, nessuno sbordamento | DONE | `leggi2-*.png` nei file del progetto |
| LEGGI2-7 | La paginazione si ricalcola quando cambia la larghezza del pannello | DONE | `ResizeObserver` sul riquadro; passo letto a ogni impaginazione |
| LEGGI2-8 | L'autore approva | DONE | Approvato dall'autore il 2026-12-28 («Approvo») |

### LEGGI3 · La sfera di Leggi diventa un cervello — `DONE` (2026-12-29)
**Obiettivo:** su `/leggi/` la sfera reticolata diventa un vero cervello umano in wireframe, diviso nelle sue regioni anatomiche, con dentro un cubo per articolo distribuito a caso in modo uniforme; pannelli, rotazione e scena 3D restano come sono. Richiesta dell'autore del 2026-12-28 (revisione del sito, «Pagina Leggi», punti 1 e 2). Spec: `docs/spec/LEGGI3-brain.md`. Modello: BodyParts3D (DBCLS), CC BY 4.0, letto sul sito ufficiale. Prova: `/mnt/project-files/cervello/`. Scelte dell'autore del 2026-12-28 sulle tavole: «B2, C2, D va bene» (linee colorate per lobo, rete media, disegno leggero durante il movimento). Decisioni dell'autore del 2026-12-28 su D2–D7: nomi delle regioni al passaggio del mouse sì, vetro della sfera tolto, testi e attribuzione approvati, nessuna legenda, nomi italiani approvati. Atlante: BodyParts3D («Approvo, con BodyParts3D», 2026-12-28).

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| LEGGI3-1 | La mesh si rigenera identica dallo zip ufficiale; ogni regione ha un nome di BodyParts3D | DONE | due esecuzioni dello script identiche (`cmp`), test sui nomi, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-2 | Attribuzione CC BY 4.0 su Leggi e nel colophon | DONE | `check-dist` regola 14 in CI, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-3 | Un cubo per articolo, intero dentro il cervello, posizioni fisse | DONE | script (centro e 8 vertici dentro) + test, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-4 | Distribuzione uniforme (rapporto di Clark-Evans ≥ 1 con 60 cubi di prova) | DONE | Clark-Evans 1,60, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-5 | Linee per lobo nei 3 temi, bordi vicini ≥ 3:1 | DONE | `check-contrast`, minimo 3,51, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-6 | Pannelli, rotazione e scena invariati: i test di Leggi restano verdi | DONE | CI verde, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-7 | Disegno leggero in movimento, completo da fermo | DONE | `leggi3.spec.ts` in CI, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-8 | ≥ 45 fps a CPU ×6 sul runner, mediana di 5 | DONE | runner: 57,5 fps selezione, 58,5 trascinamento, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-9 | Budget JS invariato, mesh ≤ 100 KB gzip, nessuna richiesta esterna | DONE | JS 22,88 KB, cervello 61,0 KB gzip, solo stessa origine, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-10 | axe pulito; Movimento spento senza animazioni | DONE | axe nei 3 temi, Movimento spento e reduced motion, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-11 | Screenshot 3 temi a 1280 e 390 px, riferimenti rigenerati in CI | DONE | 6 screenshot in `/mnt/project-files/cervello/sito/`, riferimenti rigenerati sul runner, [CI](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-12 | L'autore approva | DONE | «Approvo, fai il merge», scheda di decisione del 2026-12-29 |

### LEGGI4 · Il cervello di Leggi: forma esterna con i lobi, neuroni al posto dei cubi — `DONE` (2026-12-29; 10/10 criteri, PR #67 e #68)
**Obiettivo:** su `/leggi/` chiunque riconosce un cervello umano al primo sguardo (forma esterna, lobi colorati, solchi, vista di profilo), gli articoli sono neuroni e la scena regge anche con 300 articoli. Scelta dell'autore del 2026-12-29 sulle tavole: «Scelgo la 3 ma correggi i colori. Valuta la diffusione e la densità dei neuroni nel caso (probabile al 70%) in cui aumentino (immagina 300 saggi/articoli).» Spec: `docs/spec/LEGGI4-brain-lobes-neurons.md`. Limite noto: l'atlante non ha il giro temporale superiore, lì il confine del lobo temporale è approssimato.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| LEGGI4-1 | Modello rigenerato identico dallo script; forma esterna chiusa, un lobo dell'atlante per faccia | DONE | due esecuzioni identiche (`cmp`), `tests/brain.test.ts` |
| LEGGI4-2 | Di profilo si vedono sei parti (frontale, parietale, temporale, occipitale, cervelletto, tronco), tinte e contornate, con i solchi | DONE | sei parti visibili, un solo contorno, 83 tratti di solco, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-3 | Lobi vicini con colori ben distinti; neuroni leggibili su ogni lobo nei 3 temi (≥ 3:1) | DONE | distanza minima 0,119 viola, 0,105 corallo, 0,111 ambra (soglia 0,1); contrasti ≥ 3:1, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-4 | Un neurone per articolo, posti fissi dentro il cervello, distribuzione uniforme con 11, 60 e 300 articoli | DONE | Clark-Evans 1,73, 1,64, 1,46; 600 posti dentro la forma, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-5 | Pannelli, rotazione, ricerca e tastiera come prima; forma intera da 320 a 1600 px | DONE | test di Leggi verdi, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-6 | Con 300 articoli: tutti disegnati, nessun overflow, 20 tocchi su 20 aprono l'articolo giusto | DONE | 20 su 20 a 1280 e a 390 px, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-7 | ≥ 45 fps a CPU ×6 sul runner, con gli articoli di oggi e con 300 | DONE | PR #68, il minimo di tre giri: oggi 54,5 selezione e 58,5 trascinamento; con 300 articoli 50,5 e 53,5 ([1](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52480613010/attempts/1), [2](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52480613010/attempts/2), [3](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52483098277)). Prima main era fallito a 42,6 ([run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52472356111)): tutte le misure nella spec |
| LEGGI4-8 | JS ≤ 40 KB e modello ≤ 100 KB gzip | DONE | JS 24,11 KB, modello 87,3 KB gzip, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-9 | Screenshot nei 3 temi, riferimenti rigenerati in CI | DONE | `/mnt/project-files/cervello/leggi4/`, riferimenti rigenerati sul runner, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-10 | L'autore approva | DONE | «Ok a tutto», 2026-12-29 |

### RV28A · Gesti condivisi, manopola del volume, legenda della Home — `DONE` (2026-12-28; 14/14 criteri, PR #59, unita a main il 2026-12-29)
**Obiettivo:** con la sola rotella si legge un testo intero, pagina dopo pagina e sezione dopo sezione, su ogni pannello a pagine; ogni movimento di camera delle scene 3D è fluido, traslazione compresa; la selezione del testo sparisce dove l'autore decide (oggi la vieta F4a-7); nell'header c'è una manopola del volume; la legenda della Home è esplicita e il pulsante «Vista d'insieme» non sposta nulla. Parte della revisione dell'autore del 2026-12-28 (divisa in otto fasi parallele). Spec: `docs/spec/RV28A-shared-gestures-home.md`, 14 criteri. Decisioni dell'autore del 2026-12-28: D1 «Selezione A» (niente selezione solo su scene 3D e pannelli; F4a-7 superata solo lì), D2 legenda A («Ok il resto»).

### CHI6 · La seconda pagina «Chi sono» — `DONE` (2026-12-29)
**Obiettivo:** «Competenze», «Certificazioni e corsi», «Progetti», «Lingue» e «Fuori dal lavoro» lasciano `/chi/` per una seconda pagina, collegata da `/chi/`, con una visualizzazione che non è né una forma classica da CV né una scena già presente nel sito, fatta solo con i dati che il sito ha già e leggibile per intero come testo. Revisione dell'autore del 2026-12-28, punto 8 di «Chi sono». Spec: `docs/spec/CHI6-seconda-pagina.md`. Prova interattiva dei tre concetti sui dati veri: artifact «Seconda pagina «Chi sono»: tre prove». Il 2026-12-28 l'autore ha scelto il concetto A, «Pentagramma», e ha approvato la spec con le proposte D2–D5: pagina `/chi/oltre/`, «Oltre il percorso». Il testo che spiega come leggere la battuta è dell'agente, approvato dall'autore il 2026-12-29. Il suono segue la manopola del volume del sito (RV28A). Il 2026-12-29 l'autore ha chiesto una melodia vera: il rigo unico è diventato una partitura, un rigo per sezione, con pause per gli anni vuoti, durate, accenti e altezze per gruppo di competenze e area dei corsi. Lo stesso giorno l'autore ha chiesto di fondere i righi: ora è una sola battuta di 7/8 per pianoforte a due mani, 90–120 bpm, con la sezione che si accende al passaggio su una nota e i testi larghi quanto la partitura. Da quella battuta è nato un tema di quattro battute (tema, progressione, inversione, retrogrado) con theremin, vibrafono, batteria spezzata e synth, approvato dall'autore il 2026-12-29: lo suona il pulsante «Suona».

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| CHI6-1 | Le cinque sezioni non sono più su `/chi/`, che collega la nuova pagina | DONE | «CHI6-1» in CI, [run 52496785588](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52496785588) |
| CHI6-2 | La nuova pagina mostra tutte le voci delle cinque sezioni e nient'altro | DONE | Test unitario e Playwright «CHI6-2» (51 note = 51 voci), [run 52496785588](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52496785588) |
| CHI6-3 | Il contenuto si legge come testo senza JS e con gli screen reader | DONE | «CHI6-3» (senza JS a 320 px, axe nei 3 temi), [run 52496785588](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52496785588) |
| CHI6-4 | Ogni nota si raggiunge con mouse e tastiera e nomina la sua voce | DONE | I due test «CHI6-4», [run 52496785588](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52496785588) |
| CHI6-5 | Una battuta di 7/8 per pianoforte a due mani, 90–120 bpm (richiesta dell'autore del 2026-12-29): ogni voce è una nota, le voci datate in ordine di tempo; altezze e durate sono musica, non dati | DONE | Test unitari «CHI6-5» e quello che lega il tema alla battuta, [run 52496785588](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52496785588) |
| CHI6-6 | Tre temi, contrasto, nessuno sbordamento a 320, 390 e 1280 px | DONE | I due test «CHI6-6», `check-contrast`, sei immagini `chi-oltre`, [run 52496785588](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52496785588) |
| CHI6-7 | Movimento ridotto rispettato; nessun suono senza un gesto del lettore | DONE | I tre test «CHI6-7», [run 52496785588](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52496785588) |
| CHI6-8 | Build, `check-dist` e test visivi verdi in CI | DONE | Job `test` e `visual` verdi, [run 52496785588](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52496785588) |
| CHI6-9 | L'autore approva il risultato | DONE | L'autore, 2026-12-29: «Ok, adesso ci siamo, il resto la comporrò dopo.» e «Testo ok, unisci» |

### CHI8 · Orbite leggibile e cliccabile, con due soli — `DONE` (spec approvata dall'autore il 2026-12-30)
**Obiettivo:** nella lente Orbite ogni voce si distingue, si raggiunge e si apre; la scheda si sposta; etichette e fili restano al loro posto; i soli sono due, la programmazione col VIC-20 e il 1995. Spec: `docs/spec/CHI8-orbite-due-soli.md`, 10 criteri, tutti `NOT-DONE`. Causa dei clic falliti e dei fili sfalsati trovata e misurata il 2026-12-30: cambiando lente la scena viene misurata durante l'animazione d'ingresso.
- 2026-12-30: implementazione completa. Prove nella spec: CHI8-1…6 e CHI8-8 superati. Restano `NOT-DONE` CHI8-7 (testi dei soli e frase della lente, proposti dall'agente e da approvare), CHI8-9 (attesa della CI) e CHI8-10 (approvazione dell'autore nei 3 temi).
- 2026-12-30: l'autore approva frasi e titoli (CHI8-7 superato) e chiede piani più inclinati e niente numeri sulle orbite. Fatto: le orbite vicine distano 24–56° (prima circa 6°). Restano `NOT-DONE` CHI8-9 e CHI8-10.
- 2026-12-30: su richiesta dell'autore gli eventi si muovono lungo le orbite (più lontani dai soli, più lenti, terza legge di Keplero), i due soli sono diversi per dimensione e colore, e le schede mostrano sempre tutto il testo, senza scroll, e si possono allargare (CHI8-11, 12, 13 superati). Restano `NOT-DONE` CHI8-9 e CHI8-10.
- 2026-12-30: l'autore approva la vista (CHI8-10 superato): «Approvo la vista, unisci la #73 quando la CI è verde». Resta `NOT-DONE` CHI8-9, in attesa della CI.
- 2026-12-30: CI verde (383 e 15 prove; Orbite 57,5, Strati 56,5, Cammino 52,6 fps), CHI8-9 superato, PR #73 unita in `main` (7b3a3fa). Il sito resta offline.

### MIS · Revisione delle misure sui testi — `DONE` (spec approvata dall'autore il 2026-12-30)
**Obiettivo:** ogni numero mostrato su un testo (parole, minuti, Gulpease) è corretto sui nostri saggi e dichiara che cosa misura; se ne aggiungono altri solo se dicono qualcosa al lettore. Spec: `docs/spec/MIS-misure-testi.md`, 6 criteri, tutti `NOT-DONE`.
- 2026-12-30: calcolo rifatto e verificato contro un conteggio a mano su 4 passaggi (scarto 0%, prima fino al 20%); quattro misure nuove nel pannello «Testi» di Esplora. Metodo e tabella prima/dopo in `docs/verifiche/2026-12-30-misure-testi.md`. Superati MIS-1, 2, 3, 4 e 6; resta `NOT-DONE` MIS-5 (approvazione delle righe di spiegazione).
- 2026-12-30: MIS-5 superato. L'autore: «Approvo le cinque righe, unisci la #74 quando la CI è verde». PR #74.

### EX2 · Esplora, misure parametriche — `IN CORSO` (spec approvata dall'autore il 2026-12-30)
**Obiettivo:** il lettore sceglie che cosa misura la mappa, cambia le ipotesi e vede che cosa regge. EX2a gira nel browser e non dipende dal backend; EX2b usa i dati del backend, dopo F3a e F3b. Spec: `docs/spec/EX2-esplora-misure.md`, 8 criteri per EX2a, tutti `NOT-DONE`. Meglio dopo MIS.
- 2026-12-30: prima parte di EX2a nel pannello «Prova» di Esplora: altezza e colore dei cubi a scelta, distanze dei legami modificabili, «Visto da qui», «Togli un articolo», «Quanto è solido?». Superati EX2-1…6 per queste cinque misure. Restano `NOT-DONE` EX2-7 (testi da approvare), EX2-8 (attesa della CI), le misure M4, M7 e M8 e tutta EX2b.
- 2026-12-30: testi e pulsante approvati dall'autore («Approvo»), CI verde, PR #75 unita: EX2-7 ed EX2-8 superati per la prima parte. Restano `NOT-DONE` M4, M7, M8 e tutta EX2b.
- 2026-12-30: seconda parte di EX2a costruita (M4 gruppi più o meno fini, M7 «Nel tempo», M8 parole in comune), provata in locale. Restano aperti l'approvazione dei tre testi, la CI e tutta EX2b.
- 2026-12-30: testi della seconda parte approvati dall'autore («Si approvo i testi»), CI verde, PR #77 unita: EX2a è completa. EX2b resta `NOT-DONE`: aspetta F3.

### RV31 · Review dell'autore del 31 dicembre — `IN CORSO` (sei spec approvate dall'autore il 2026-12-31, con le scelte proposte)
Una PR per fase, ognuna in una sessione sua. Prima A; poi B e D in parallelo; C dopo B e D, perché tocca i pannelli di entrambe; E dopo D; F per ultima, perché cambia il motore condiviso. I calcoli di E e F (file nuovi, con i loro test) partono subito.

Decisioni dell'autore: appena si muove una leva di Esplora le altezze seguono la propagazione anche senza un cubo scelto, e «Vista d'insieme» riporta il PageRank (sostituisce la decisione del 2026-12-07); «analogo» e «contraddice» valgono in un senso solo; i testi di «Chi sono» tengono la freccia che li minimizza.

In coda, su richiesta dell'autore, fino alla fine della sua review: l'aggiornamento dell'anteprima e la PR che nasconde i concetti senza articoli pubblicati.

2026-12-31: l'autore ha finito la review. Anteprima aggiornata a `main` 2540341; la PR sui concetti è aperta (criterio F2b-7).

#### RV31A · Correzioni a Home, Leggi e «Chi sono» — `DONE` (2026-12-31)
Spec: `docs/spec/RV31A-fixes-home-leggi-chi.md`. PR #79, CI verde su c58b882 (run 52931187701): 403 test nel browser, 16 di fluidità, 146 unitari.

Trovato e corretto durante la revisione (RV31A-F1): la scena della Home teneva la scala vecchia quando la pagina cambiava misura, in circa un caricamento su cinque. Il difetto era già su `main`.

| # | Criterio | Stato |
|---|---|---|
| RV31A-1 | Il cubo scelto in Home mostra il titolo, intero dentro la scena, a 390, 700 e 1280 px | DONE · `rv31.spec.ts`, ogni articolo alle tre larghezze |
| RV31A-2 | Il tooltip apre lo stesso articolo della card | DONE · `rv31.spec.ts`, stesso test |
| RV31A-3 | Dopo una ricerca in Leggi, svuotare il campo riporta tutti i neuroni, anche nell'anteprima | DONE · `rv31.spec.ts`, con gli indirizzi del sito e con quelli dell'anteprima |
| RV31A-4 | «Chi sono» ha come titolo «Jacob Vame» e nessuna pagina contiene l'altro nome | DONE · `rv31.spec.ts` per il titolo, `check-dist.mjs` per ogni pagina; il cognome resta solo nell'indirizzo del sito |
| RV31A-5 | In Orbite nessuna scia supera 1,5 px e nessuna orbita vuota 0,6 px | DONE · `rv31.spec.ts`, 3 temi |
| RV31A-6 | `scripts/build-preview.mjs` produce un'anteprima che funziona da una sottocartella | DONE · `tests/preview.test.ts` |

#### RV31B · Scene 3D sugli schermi piccoli e colophon — `DONE` (2026-12-31)
Spec: `docs/spec/RV31B-small-screens-colophon.md`. PR #81, CI verde su 2b172df (run 52936666407): 411 test nel browser, 16 di fluidità. Testi del colophon approvati dall'autore il 2026-12-31. Aggiunta alla scelta D2, confermata dall'autore: i testi di «Chi sono» partono ridotti anche nelle finestre basse.

| # | Criterio | Stato |
|---|---|---|
| RV31B-1 | Colophon e «Chi sono» si aprono in 3D su telefono e foldable, senza sbordare | DONE · `rv31.spec.ts`, 360, 390, 700 e 840 px |
| RV31B-2 | Sul telefono uno strato del colophon si apre, si sfoglia e si richiude | DONE · `rv31.spec.ts`, 360, 390 e 700 px |
| RV31B-3 | Sul telefono ogni lente di «Chi sono» si vede, una voce apre la scheda intera e la pagina scorre fino in fondo | DONE · `rv31.spec.ts`, ogni voce delle tre lenti, 360 e 390 px |
| RV31B-4 | «Leggi come testo» è disponibile e ricordato a ogni larghezza | DONE · `rv31.spec.ts`, da 320 a 1280 px |
| RV31B-5 | Ogni affermazione del colophon corrisponde al codice | DONE · revisione affermazione per affermazione nella spec, testi approvati dall'autore |
| RV31B-6 | Nessuna violazione axe sulle due pagine a 390 px, 3 temi | DONE · `rv31.spec.ts`, 3 temi |

#### RV31C · Pannelli che si spostano, si chiudono e si massimizzano — `DONE` (2026-12-31)
Spec: `docs/spec/RV31C-panels.md`. PR #84, CI verde su 031acb5 (run 52968497252): 474 test nel browser, 18 di fluidità. Limiti: il pannello del colophon si sposta in una sola direzione, e sul telefono il racconto di circa 27 px (RV31C-F2). Esplora è a 39,01 dei 40 KB di JavaScript consentiti (RV31C-F8).

| # | Criterio | Stato |
|---|---|---|
| RV31C-1 | Ogni pannello ha i tre comandi, almeno 44 × 44 px, con nomi in italiano, 3 temi | DONE · `rv31c.spec.ts`, cinque pannelli, da 360 a 1280 px |
| RV31C-2 | Ogni pannello si sposta trascinando, con una pressione e da tastiera, senza uscire dalla scena | DONE · `rv31c.spec.ts`, da 360 a 1280 px; il posto è ricordato |
| RV31C-3 | Massimizzato copre almeno il 90% dello spazio sotto l'intestazione e non taglia il testo | DONE · `rv31c.spec.ts`, da 360 a 1280 px |
| RV31C-4 | Esc ripristina, poi chiude; il focus torna dov'era | DONE · `rv31c.spec.ts`, 390 e 1280 px |
| RV31C-5 | Nessuna violazione axe con i pannelli aperti e massimizzati | DONE · `rv31c.spec.ts`, 390 e 1280 px, 3 temi |

#### RV31D · Esplora: cambiamenti visibili e cammini — `DONE` (2026-12-31)
Spec: `docs/spec/RV31D-esplora-paths.md`

| # | Criterio | Stato |
|---|---|---|
| RV31D-1 | Ogni leva, da un estremo all'altro, cambia di almeno 15 px l'altezza di almeno 3 cubi, senza un cubo scelto | DONE · CI 52932196005: terzo cubo 31,3 px (Persistenza) e 15,6 px (Passi) |
| RV31D-2 | Dopo un cambio, i cubi mossi, e solo quelli, mostrano sagoma e segno | DONE · CI 52932196005 |
| RV31D-3 | Scelto, partenza, arrivo, cammino e vicini hanno cinque aspetti diversi nei 3 temi | DONE · CI 52932196005, 3 temi |
| RV31D-4 | Da ogni partenza si vede il cammino verso ogni cubo raggiungibile, uno per volta | DONE · CI 52932196005 e `tests/paths.test.ts` |
| RV31D-5 | L'albero ha un ramo in meno dei cubi e segue i cammini minimi | DONE · `tests/paths.test.ts` |
| RV31D-6 | I tre «più lungo» sono giusti su grafi fatti a mano e contro la forza bruta | DONE · `tests/paths.test.ts`, 300 grafi casuali |
| RV31D-7 | Il volo resta ad almeno 45 fps a CPU ×6 con l'albero acceso | DONE · CI 52935381156, due giri: 56,0 e 49,0 fps con l'albero, 54,0 e 53,1 con le sagome; un giro su runner lento è sceso a 41,3 (reperto RV31D-F7) |
| RV31D-8 | Tutto anche come testo e da tastiera; nessuna violazione axe | DONE · CI 52932196005, 390 e 1280 px, 3 temi |

#### RV31E · Esplora: chiusura, cicli, matrice e spettro — `DONE` (2026-12-31)
Spec: `docs/spec/RV31E-esplora-matrix.md`

| # | Criterio | Stato |
|---|---|---|
| RV31E-1 | A·v = λ·v entro 1e-8 su matrici casuali e grafi con spettro noto | DONE · `tests/spectral.test.ts` |
| RV31E-2 | U·Σ·Vᵀ ridà la matrice entro 1e-8, valori singolari decrescenti | DONE · `tests/spectral.test.ts` |
| RV31E-3 | Chiusura e cicli uguali al calcolo diretto | DONE · `tests/spectral.test.ts`, contro forza bruta e visita |
| RV31E-4 | Una riga e una colonna per cubo; scegliere una cella accende il legame sulla mappa | DONE · CI 52947017884, `rv31e.spec.ts` |
| RV31E-5 | Ogni frase con un numero nasce dal calcolo e cambia con «Prova» | DONE · CI 52947017884, tre mappe diverse ricalcolate nel test |
| RV31E-6 | Esplora resta entro 40 KB gzip di JavaScript | DONE · 34,40 KB, `check-dist.mjs` |
| RV31E-7 | Da tastiera e come testo; nessuna violazione axe, 3 temi, 390 e 1280 px | DONE · CI 52947017884, 3 temi, 390 e 1280 px |

#### RV31F · Esplora: gravità — `DONE` (2026-12-31)
Spec: `docs/spec/RV31F-esplora-gravity.md`

| # | Criterio | Stato |
|---|---|---|
| RV31F-1 | Potenziale e forze controllati a mano su due e tre corpi; forze uguali e opposte | DONE · `tests/gravity.test.ts` |
| RV31F-2 | Il pavimento scende sotto ogni cubo acceso, nell'ordine delle masse, e resta fermo al bordo | DONE · CI 52955213441, `tests/gravity.test.ts` e `rv31f.spec.ts` |
| RV31F-3 | Spegnere un cubo o cambiare la massa cambia il pavimento entro 1 s, mai i posti | DONE · CI 52955213441, fermo dopo 732 ms al massimo |
| RV31F-4 | Le conche si leggono separate nei 3 temi | DONE · 16 su 16 con la regola della spec, 14 contando solo la parte visibile; 3 temi, 390 e 1280 px |
| RV31F-5 | Il volo resta ad almeno 45 fps a CPU ×6 con la gravità accesa | DONE · CI 52955213441, mediana di 5: 50,0 e 51,0 fps |
| RV31F-6 | Da tastiera e come testo; nessuna violazione axe | DONE · CI 52955213441, 3 temi, 390 e 1280 px |

### F3 · Interazione — `NON INIZIATA`
**Obiettivo:** reazioni e commenti pre-moderati funzionano, con restore del DB provato.
Stima: 7–11 gg. Prerequisiti: M1, ≥ 6 articoli. Contenuto: VPS + Cloudflare + SQLite/Litestream, spike passkey, Turnstile, privacy.
**Gate (da architettura §7):** test su idempotenza e rate limit; coda admin funzionante; pagina privacy pubblicata; **restore provato**.

*Nota 2026-12-30:* F3 riprogettata con l'autore, una decisione alla volta. Tutto su Cloudflare in TypeScript (Worker del sito, D1, R2, Analytics Engine, Turnstile, Access, Email Service), al posto di VPS + .NET + SQLite/Litestream. Tre sotto-fasi, una PR ciascuna: **F3a** base, copie, misure e contatti; **F3b** reazioni; **F3c** commenti e moderazione. Il gate sopra resta. Spec: `docs/spec/F3-backend.md`, approvata dall'autore il 2026-12-30 («Approvo la PR 71»). Dipende dalla PR #69 (H1) e dal dominio `.me` attivo.

### F4 · Rifinitura — `DONE`
**Obiettivo:** checklist pre-lancio chiusa. Stima: 3–4 gg. Ricerca, OG image, colophon, EN opzionale.

**F4 · Ricerca, immagini di anteprima, colophon — `DONE` (12/12, 2026-12-07).** Spec: `docs/spec/F4-rifinitura.md`, 12 criteri approvati il 2026-12-07 con tutte le scelte raccomandate: si cercano titolo, descrizione, tag, serie e livello (non il testo intero), con un indice fatto in casa e nessuna dipendenza, in cima a `/leggi/`; un'immagine di anteprima per articolo più una per il resto del sito, con il disegno approvato prima su una bozza; generatore e dimensioni scelti su fonti lette in sessione; del colophon scrivo solo la parte tecnica, quella personale è dell'autore; l'inglese resta fuori.

| # | Criterio | Stato |
|---|---|---|
| F4-S1…S5 | Ricerca in cima a `/leggi/`: filtra elenco e sfera mentre scrivi (titolo, descrizione, argomenti, serie, livello), dice quando non trova nulla, senza JS resta l'elenco intero, accessibile da tastiera, contrasto ≥ 4,5:1, indice con i soli campi scelti e i soli articoli pubblicati, budget JS | **DONE**: [CI verde su 3bee0c4, run 47838775662](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47838775662), 155 test passati: ricerca per ogni tipo di campo sui 5 articoli veri e sugli 8 di prova, messaggio senza risultati, ripristino; senza JS l'elenco intero; nei 3 temi e nelle 2 larghezze tastiera, axe pulito, nessuno scroll, contrasto ≥ 4,5:1; indice controllato da `check-dist` (solo i campi scelti, solo gli articoli pubblicati); budget JS rispettato |
| F4-O1…O4 | Immagini di anteprima per LinkedIn: PNG 1200 × 627 (fonti lette il 2026-12-07, nella spec), senza `twitter:card` (decisione dell'autore), variante A approvata | **DONE**: [CI verde su 2e3b150, run 47865101422](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47865101422): tag su ogni pagina, file e dimensioni, contrasto del titolo 16,27:1 misurato sui pixel, stessi byte in due costruzioni e fra macchine diverse, un riferimento visivo per immagine. Online dal [deploy 47867082870](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47867082870) |
| F4-C1…C2 | Colophon, solo tecnico (decisione dell'autore del 2026-12-07; il testo personale andrà in `/chi`), approvato dall'autore il 2026-12-07 | **DONE**: [CI verde su 8030251, run 47877011011](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47877011011) (`check-dist`: pagina presente, link nel footer di ogni pagina, versioni uguali al lockfile; 3 temi × 320–1600 px, axe pulito); Lighthouse accessibilità 100. Online dal [deploy 47877800020](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47877800020): `/colophon/` 200, 11 versioni, link nel footer |
| F4-G | Tutto in CI | **DONE**: tutti i controlli di F4 girano in CI ([run 47877011011](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47877011011), `test` e `visual` verdi) |

**F4a · Protezione dei contenuti — `DONE`** (anticipata, approvata 2026-11-29; licenza scelta 2026-11-30). Spec: `docs/spec/F4a-content-protection.md`.
Niente blocchi del copia-incolla lato client (rompono l'accessibilità e si aggirano): licenza dichiarata, canonical, data visibile, `robots.txt` contro i crawler di addestramento AI, feed solo riassunto. Tutto controllato dopo il build da `scripts/check-dist.mjs`, anche in CI.

| # | Criterio | Stato | Evidenza |
|---|---|---|---|
| F4a-1 | Licenza nel piè di pagina di ogni pagina | DONE | CC BY-NC-ND 4.0 in footer e `<head>`; `check-dist.mjs`; screenshot nei 3 temi, desktop e mobile, senza overflow (2026-11-30) |
| F4a-2 | Licenza nel feed RSS | DONE | `<copyright>` nel canale; `check-dist.mjs` |
| F4a-3 | Canonical assoluto e corretto su ogni pagina | DONE | `check-dist.mjs`; test negativo rilevato |
| F4a-4 | Data di pubblicazione leggibile dalle macchine sull'articolo | DONE | verificata pubblicando temporaneamente la bozza |
| F4a-5 | `robots.txt` blocca 6 crawler di addestramento, non i motori di ricerca | DONE | `check-dist.mjs`; fonti nella spec |
| F4a-6 | Feed senza testo integrale | DONE | 0 `content:encoded` con 1 articolo |
| F4a-7 | Nessun blocco del copia lato client | DONE | `check-dist.mjs`; test negativo rilevato |
| F4a-8 | Controllo eseguito in CI | DONE | Test run #7 su `2e16d23`, passo `check-dist.mjs` success: [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/46319244386) |

---

## 3. Decisioni aperte (dell'autore)

| # | Decisione | Blocca | Raccomandazione dell'agente |
|---|---|---|---|
| D-A | Nodi concetto (Escher, Gödel, Dijkstra…) sì/no, e quali relazioni | F2-6 | **CHIUSA 2026-11-29: sì**, forma minima, implementata (`docs/spec/F2b-concept-nodes.md`). Resta da fornire l'elenco dei concetti e delle loro relazioni, scritti da te |
| D-B | Distanze per tipo di relazione (`estende` 1 … `cita` 3) | pagina Esplora | Tenere i default, rivedere dopo 6 articoli |
| D-C | Primi 3 articoli: titoli e relazioni | F1-6, F2-6 | È il vero percorso critico |
| D-D | Adottare GSD (`get-shit-done-cc`) come strumento | processo | **CHIUSA 2026-11-29**: adottato, pinnato 1.42.3, installazione per-ambiente (`docs/GSD.md`) |
| D-E | Licenza dei contenuti ed eventuale blocco anche dei crawler di ricerca AI | — | **CHIUSA 2026-11-30**: CC BY-NC-ND 4.0. Crawler di ricerca AI non bloccati (default, rivedibile). Attribuzione: «Jacob Vame» (scelto dall'autore 2026-12-01), nel piè di pagina, in `<meta name="author">` e nel feed |

---

## 4. Registro dei reperti (append-only)

- **2026-11-29** — Squarespace: la fonte di terze parti sugli A record non editabili era sbagliata; la documentazione ufficiale e lo screenshot dell'autore la smentiscono.
- **2026-11-29** — Il repo era vuoto al primo controllo: lo scaffold non era stato pushato (errore di ordine dell'agente). Corretto con il push.
- **2026-11-29** — Astro 7: `remarkPlugins` non supportati dal motore Markdown predefinito (Sätteri); adottato il processore Unified ufficiale `@astrojs/markdown-remark`.
- **2026-11-29** — Contrasto ambra: `hi` 3,28:1 e `struct` 2,25:1 sotto soglia; scuriti a `#8c5700` e `#a67200`.
- **2026-11-29** — Esplora: bug trovati solo guardando gli screenshot (fill SVG con `var()` inefficace; `--s1..3` non globali; regola scoped con ancestor `.js` mai applicata). Corretti prima del push.
- **2026-11-29** — Email: l'inoltro Squarespace (MX/SPF Mailgun) è attivo; la prima risposta "nessuna email" era errata. Da preservare in F3.
- **2026-11-29** — GSD: l'installer scrive percorsi assoluti dell'ambiente nei comandi e un percorso assoluto di `node` negli hook; committare `.claude/` sarebbe rotto altrove. Soluzione: `.claude/` in `.gitignore`, installazione generata da script pinnato. Il primo tentativo di patch degli hook con `sed` falliva in silenzio (virgolette escapate nel JSON): sostituito da uno script che fa il parse del JSON, collaudato.
- **2026-11-29** — Lo script `Install-Gsd.ps1` non è stato eseguito (pwsh non disponibile nell'ambiente di scrittura): collaudato solo `install-gsd.sh`.
- **2026-11-29** — F2b: il loader `glob` di Astro non ignora i file che iniziano con `_` (il modello di concetto veniva pubblicato come `/c/_esempio-di-concetto/`); l'avevo dato per scontato nel riepilogo precedente. Esclusione esplicita nel pattern. Per gli articoli il modello era nascosto solo da `draft: true`.
- **2026-11-29** — F2b: etichette SVG lunghe tagliate dal bordo della mappa; corretto con ancoraggio verso l'interno e titoli abbreviati.
- **2026-11-29** — F4a: canonical, data visibile e feed solo riassunto c'erano già; il lavoro si è ridotto a `robots.txt`, licenza e un controllo che li impone.
- **2026-11-29** — F4a: le pagine ufficiali dei fornitori (OpenAI, Anthropic, Google, Common Crawl, Apple, Meta) non sono raggiungibili dal proxy della sessione; i nomi dei crawler vengono dai risultati di ricerca sui domini ufficiali. Da rileggere direttamente appena possibile.
- **2026-11-29** — Il proxy della sessione non permette di cancellare branch remoti: `ccr-f8d4a9f1-h09g9z` va cancellato dall'autore su GitHub dopo il merge.
- **2026-11-30** — F4a: licenza CC BY-NC-ND 4.0 senza nome dell'autore, perché nel repo non ce n'è uno dichiarato e l'agente non lo deduce; l'attribuzione oggi rimanda al sito.
- **2026-12-01** — F1b: i bundle avevano le parolacce già sostituite (CHANGELOG di Il vuoto, punto 4), mentre la spec parlava di parole con asterischi; l'autore vuole le parole originali. L'agente non le ricostruisce: serve il testo originale.
- **2026-12-01** — F1b: le etichette delle illustrazioni di Il vuoto erano sotto AA già nel sorgente (3,45–4,48:1); corrette solo via CSS con un colore della stessa tavolozza (≥ 4,96:1).
- **2026-12-01** — F1b: firma «Vame» nel colophon del Terzo mondo: è il primo nome d'autore presente nei contenuti; l'attribuzione della licenza resta comunque una tua decisione.
- **2026-12-01** — F1b: spettrogramma del Terzo mondo convertito in WebP lossless su decisione dell'autore: 1,06 MB → 376 KB, pixel identici (verificato con differenza d'immagine nulla).
- **2026-12-01** — F0: certificato bloccato; sbloccato dall'autore rimuovendo e reinserendo il dominio personalizzato (procedura della documentazione GitHub). Dopo: HTTPS su `www` 200, apex 301 → `www`.
- **2026-12-01** — F0: `Test-Site.ps1` segnalava sull'apex «Operation is not valid due to the current state of the object», l'unico controllo che riceve un 3xx. Sostituito `Invoke-WebRequest -MaximumRedirection 0` con `HttpClient`: l'apex ora risulta 301. Non è dimostrato che la causa fosse solo lo script, perché nel frattempo il certificato può essersi completato.
- **2026-12-01** — F0: `Test-Dns.ps1` ora controlla anche AAAA (nessuno) e CAA (apex senza vincoli; `www` eredita via CNAME il CAA di `github.io`, che include `letsencrypt.org`). Resta un solo errore: `http://www` risponde 200 senza redirect, quindi *Enforce HTTPS* non è ancora attivo.
- **2026-12-01** — F0 chiusa: *Enforce HTTPS* attivato dall'autore; *Verify domain* #6 verde 11/11 ([run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/46632179686)). M1 raggiunta.
- **2026-12-01** — Review pagina per pagina (3 temi, 1280/820/390/320 px). Tre bug su `/esplora/` corretti:
  1. **Select fuori dal pannello.** Uscivano di 115 px; da mobile la pagina era larga 483 px su 390. La causa era la colonna implicita `auto` del `fieldset` in griglia, che si allarga al titolo più lungo. Dopo la correzione lo sbordamento è 0 in tutti i temi e a tutte le larghezze.
  2. **«densità 0 ·2 componenti».** Lo spazio veniva perso a capo nel JSX; la riga ora è costruita come un'unica stringa.
  3. **Etichette della mappa illeggibili da mobile.** Erano di circa 5 px a schermo e ora sono di circa 11–12 px a 390 px (font in unità del viewBox: 22, che diventano 38 sotto i 40rem).

  Le osservazioni editoriali emerse dalla stessa review (testo da modello generico, impaginazione) restano in attesa delle decisioni dell'autore.

- **2026-12-02** — Riemann v2 importato con lo stesso convertitore F1b e pubblicato con data 25 novembre (decisione dell'autore). Il testo è identico al bundle (`check-dist`); 0 overflow nei 3 temi a 1280 e 390 px. I 5 PNG del bundle non sono usati dall'HTML (che ha i suoi 10 SVG) e non sono stati importati.
- **2026-12-02** — Bug dei minuti di lettura: `readingMinutes` contava come parole il markup dei saggi importati, compresi gli SVG inline. Riemann risultava di 173 minuti invece di circa 25; Il vuoto passa da 11 a 9 minuti, Il terzo mondo da 16 a 15. Ora si contano solo le parole visibili (`visibleText`); il codice resta conteggiato. Gulpease esclude anche SVG, style e script, e i valori dei due saggi già online non cambiano (63 e 58).
- **2026-12-02** — Calendario di novembre (opzione B scelta dall'autore): un pezzo ogni 5 giorni, alternando saggio e articolo. Il terzo mondo passa dal 13 al **5**, Il vuoto dal 22 al **15**, Riemann resta il **25**. I nuovi: *Lo stesso fiume, due volte* il **20**, *Il test che deve poter fallire* il **30**; l'idempotenza (il **10**) aspetta il bundle per il blog.
- **2026-12-02** — Importati i due articoli Markdown con `scripts/import-article.py`. Il corpo è identico al bundle tranne due cambiamenti meccanici, verificati con `diff`: tolta la riga `# Titolo`, e l'immagine trasformata in `<img>` con dimensioni intrinseche. Tag riscritti nel formato dei saggi, per decisione dell'autore.
- **2026-12-02** — Due difetti di resa trovati sugli articoli nuovi e corretti per tutto il sito:
  1. Le URL lunghe nelle fonti facevano sbordare la pagina da mobile, fino a 297 px. Ora `.prose a` va a capo, come già facevano i saggi.
  2. Le legature del font mono trasformavano `>=` in `≥` e `=>` in `⇒` dentro il codice, proprio nell'articolo sul confine `>`/`>=`. Ora le legature sono disattivate in `code`, `pre`, `kbd` e `samp`.
- **2026-12-02** — F1c: `publishedAt` non decideva la visibilità; ora sì, con un deploy giornaliero. La documentazione di GitHub sui cron non è raggiungibile da qui (F1c-9 resta NOT-DONE).

- **2026-12-03** — F1c-8: la prima esecuzione programmata è verde ([Deploy #23](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47042306733)). Il cron era impostato per le 05:10 UTC, ma l'esecuzione è partita alle 05:24, con 14 minuti di ritardo (un solo caso osservato). F1c-9 resta NOT-DONE.

- **2026-12-06** — F4c-a, regressione visiva. Gli screenshot di riferimento generati nel container dell'agente non coincidono con quelli del runner di GitHub: il rendering dei font è diverso, e al primo giro 25 confronti su 36 avevano il 4–5% di pixel diversi. Da ora i riferimenti li genera solo la CI, con il workflow *Update visual references*: si lancia a mano, oppure con un push sul ramo il cui messaggio contiene `[visual-refs]`. La prima rigenerazione è il commit `db64ef9`.
- **2026-12-06** — F4c-b, home. La scena è una griglia di 7×7 posti (49) vista dall'angolo isometrico esatto: da ferma è il logo. Cliccando un cubo la camera si abbassa e ruota, e le facce passano ai dati. Il JavaScript della home pesa 2,43 KB gzip, contro un budget di 25. Al 50° articolo la build si ferma di proposito: come far crescere la griglia lo decide l'autore.
- **2026-12-06** — F4c-b, differenze dalla tavola C3: le schede di «Tutti i cubi» portano all'articolo e non selezionano il cubo (un link che non naviga è un cattivo schema); i cubi disegnano 3 facce e non 6, perché dagli angoli usati se ne vedono solo 3.
- **2026-12-06** — F4c-c, lettura a pagine. Niente anime.js: la pagina che si gira è una View Transition con keyframe CSS, il cubo è CSS, il resto è WAAPI. Zero dipendenze, 5,4 KB gzip di JavaScript per la lettura contro un budget di 35. Se servirà, anime.js resta disponibile per Esplora.
- **2026-12-06** — F4c-c, figure più alte di una pagina: i grafici si riducono fino al 60% e, se non basta, la figura scorre al suo interno. Sul telefono, in Riemann, succede alla figura a quattro pannelli e alla cronologia. Sul telefono l'intestazione dell'articolo è compatta (data · livello · minuti); la data di aggiornamento resta nel testo continuo.
- **2026-12-06** — F4c-c, contrasto: con l'opacità degli esagoni a 0,2 l'etichetta di rubrica in ambra scendeva a 4,47:1; ora è a 0,15 e il minimo misurato è 4,70:1.
- **2026-12-06** — F4c-c, intestazione: sul runner della CI il nome del sito andava su tre righe a una larghezza stretta e l'intestazione passava da 76 a 84 px; in locale no, perché i font sono resi diversamente. Sotto i 26rem il nome ora è più piccolo e anche su tre righe resta nei 40 px della riga.
- **2026-12-06** — Revisione di Esplora (tavola C3-Esplora). Decisioni dell'autore: rete curva 9×9 in rilievo che sfuma ai bordi, cubi che salgono da un quadrante; legami curvi, accesi se scritti dall'autore e tenui se vengono dai tag; clic sul cubo, cammino e pannelli approvati; rotazione solo con i pulsanti, più zoom con pulsanti e rotella; pannello dei cursori spostabile; sotto i 980 px la pagina deve diventare leggibile (dal telefono, sotto la mappa, non si leggeva nulla). Criteri nuovi F4c-27…30.
- **2026-12-06** — Lettura, modifiche chieste nella stessa revisione. Esagoni: con opacità assoluta all'80% il contrasto del testo scende a 1,93:1 (viola), 2,49 (corallo), 3,52 (ambra), misurato a 1280 px; l'autore ha scelto la lettura relativa, dall'80% al 20% dell'intensità attuale. Pagina: effetto Kindle che segue il dito. Criteri F4c-25 e F4c-26.
- **2026-12-06** — Lettura: la pagina ora si piega come in un Kindle. Una copia della pagina viene tagliata lungo una piega curva; il retro e le ombre sono disegnati in SVG. Col mouse si trascina dal quinto esterno della pagina, così altrove resta la selezione del testo; col dito ovunque. Gli esagoni coprono tutta la finestra. JavaScript della lettura: 8,56 KB gzip in tutto, contro 35.
- **2026-12-06** — Esplora 3D. Tutto è disegnato in un unico SVG con una piccola proiezione, senza WebGL né dipendenze: 7,1 KB gzip di JavaScript, contro 40. Il rilievo del pavimento è decorativo e la pagina lo dice. Senza JavaScript, o sotto 20em × 26em, resta la pagina di prima. Per provare le misure da 6 nodi in su, gli 8 articoli di prova dei test hanno una catena di relazioni inventate; non toccano il sito.
- **2026-12-06** — F4c-25…30 DONE: CI verde su 65c633b (test e visual, con i riferimenti rigenerati in d57ee7b). Anche F4c-14…18 e F4c-24 hanno i loro test verdi nella stessa run; restano da segnare nella tabella generale quando chiuderemo F4c-d.
- **2026-12-06** — F4c-d chiusa, 10/10: F4c-14…18 e F4c-24 segnati DONE con la CI verde su `main` dopo il merge della PR #18 (0140e03, run 47694974696, 84 test visivi passati). F4c-16 è provato in due modi: sotto i 6 nodi con i 5 articoli veri, da 6 in su con le 8 pagine di prova, perché il sito oggi non ha 6 articoli collegati.
- **2026-12-06** — F4c-e, audio, iniziata. Scelte dell'autore: solo cablaggio (in produzione nessuna traccia e nessun pulsante; i test usano una traccia di silenzio generata dal test stesso, mai pubblicata), «riprendi» con un tocco dopo il cambio di pagina, comando su tutte le pagine, il browser ricorda Muto e posizione. Criteri nuovi F4c-31…33. Il cablaggio pesa 0,97 KB gzip e oggi non è in nessuna pagina; `check-dist` blocca una build che contenga il comando o la traccia di prova.
- **2026-12-06** — F4c-e, 5/5 DONE: CI verde su 24a4d4e (test e visual, 93 test visivi passati). Sul runner la posizione salvata era 2,5 s e la ripresa a 2,8 s; in locale 2,4 e 2,8. Con F4c-e chiusa restano senza riga in tabella F4c-11, F4c-12 e F4c-13.
- **2026-12-07** — F4c-11…13 aggiunti in tabella. Lighthouse dà 100 di accessibilità ovunque, ma su «Lo stesso fiume» segnala una verifica non superata che non pesa sul punteggio (`td-has-header`): nella tabella di confronto C#/Python la cella d'angolo è un'intestazione vuota e la prima colonna è fatta di celle normali, non di intestazioni di riga. Il testo dell'articolo non c'entra: si correggerebbe nella trasformazione da Markdown a HTML, facendo diventare intestazioni di riga le celle della prima colonna quando la cella d'angolo è vuota. Lighthouse non è in CI: la misura è in sessione, nel tema predefinito; il contrasto dei 3 temi lo verifica `check-contrast` a ogni CI. Il budget di JS ora è un controllo di `check-dist` (regola 8) e blocca la build se viene superato.
- **2026-12-07** — Revisione delle proposte. Approvate: pinch zoom su Esplora, pannello delle leve ricordato, swipe rapido per girare, intestazioni di riga nelle tabelle (F4c-34…37). Confermate: col mouse la pagina si trascina dal quinto esterno; su schermi stretti il pannello delle leve parte chiuso; la catena di relazioni inventate nelle pagine di prova va bene perché serve solo ai test. L'articolo sull'idempotenza è fuori da questa fase. «Verifica degli elementi 3D»: da chiarire, per ora nulla di fatto.
- **2026-12-07** — Swipe rapido: la soglia (1,2 larghezze di pagina al secondo, misurate negli ultimi 100 ms) è una scelta, non una misura; si può ritoccare. I test esistenti «sotto metà torna» ora si fermano 160 ms prima di lasciare, come un dito che si ferma: con eventi sintetici distanti pochi millisecondi ogni trascinamento sarebbe sembrato uno swipe rapido.
- **2026-12-07** — Verifica degli elementi 3D, prima parte (revisione visiva). Trovati e corretti due difetti. (1) I cubi di Esplora mostravano le due pareti posteriori al posto di quelle anteriori e sembravano scatole aperte viste da dentro: era un segno invertito, presente da F4c-d. Il test di F4c-27 non controllava l'orientamento delle facce; ora un test unitario lo verifica con un criterio indipendente e fallisce con il segno vecchio. F4c-27 resta DONE per ciò che misurava, ma l'aspetto dei cubi era sbagliato fino a oggi. (2) Su desktop il cubo del titolo, ruotando, usciva fino a 21 px dalla colonna che lo contiene e veniva tagliato; ora ha spazio, e un test misura la sporgenza lungo tutto il ciclo: 0 px.
- **2026-12-07** — Gli screenshot di riferimento non si erano aggiornati dopo la correzione dei cubi: la differenza era sotto la tolleranza del 2% dei pixel, quindi il test passava con l'immagine vecchia e il bot aggiorna solo i riferimenti che falliscono. Ora il bot li rigenera tutti. Resta da decidere se stringere la tolleranza: al 2% un difetto di questa misura non si vede.
- **2026-12-07** — Decisioni sulla revisione 3D: in home si schiariscono le colonne non selezionate nei temi scuri (ambra resta com'è: lì il difetto segnalato era l'opposto, colonne molto chiare); su telefono il pannello di Esplora scende a metà della mappa; su desktop la legenda si nasconde durante una selezione; la tolleranza del 2% sugli screenshot resta. A 360×640 la mappa scoperta passa da 51 a 134 px, ma il pannello delle leve chiuso ne copre ancora gran parte. Fotogrammi al secondo su un telefono emulato (Pixel 7, processore rallentato 4 e 6 volte, Chromium senza GPU nel contenitore della sessione): 58–60 in tutte le scene a ×4; a ×6 il volo della camera su Esplora scende a 47,8 (fotogramma peggiore 50 ms), il resto resta a 59–60. La misura conta i fotogrammi del thread principale: le animazioni CSS della home girano anche sul compositore e lì non sono contate per intero. La soglia per un controllo automatico è da decidere.
- **2026-12-07** — Decisioni: in ambra le colonne non selezionate si scuriscono (F4c-42); il controllo dei fotogrammi va in CI con soglia 45 (F4c-41). L'autore ha scritto «45%»: l'ho letto come 45 fotogrammi al secondo con il processore rallentato 6 volte, la proposta a cui rispondeva. Il margine è stretto sul volo della camera di Esplora (49,6 in locale): se la CI fallisce lì, è da capire se è il codice o la macchina, prima di toccare la soglia.
- **2026-12-07** — Sulla macchina della CI il volo della camera di Esplora fa 47,1 fotogrammi al secondo (in locale 49,6), con il fotogramma peggiore a 67 ms: è a 2 punti dalla soglia di 45. Se in futuro il test fallisce lì, prima si guarda se è cambiato il disegno di Esplora; un solo fallimento isolato non basta per abbassare la soglia.
- **2026-12-07** — Il controllo dei fotogrammi è fallito sul commit successivo, che toccava solo la documentazione: il volo della camera di Esplora è sceso a 41,2. Non era la macchina: in locale, cinque prove con il codice di allora davano 44,6–50,6, una sotto soglia. Esplora ridisegnava a ogni fotogramma 456 tracciati SVG e rileggeva le dimensioni della scena, costringendo il browser a ricalcolare l'impaginazione. Ora i pezzi del pavimento con la stessa opacità (arrotondata a 0,02, differenza invisibile) stanno in un solo tracciato: 64 tracciati invece di 456. Le dimensioni si rileggono solo quando cambiano. Risultato in locale: 55,5–57,5 in cinque prove. La soglia resta 45.
- **2026-12-07** — Dopo il merge della PR #27 l'autore ha chiesto una seconda revisione: su Esplora spostare e ruotare la scena con dito e mouse, slider che agiscano davvero (oggi aprono il pannello di lettura e non cambiano nulla senza un cubo scelto), pannello degli slider chiuso come cerchio, pannelli che si girano come le pagine degli articoli; la home sullo stesso motore 3D di Esplora; Leggi in 3D con lo sfondo a esagoni. Risposte: niente rollio; gli slider agiscono su cubi e legami partendo, senza selezione, dal cubo più centrale; la home tiene la filigrana e i gesti; per Leggi quattro tavole da confrontare (scaffale, carosello, quaderno, sfera reticolata proposta dall'autore). Criteri F4c-43…54 proposti nella spec, da approvare. Cambiano due decisioni precedenti: F4c-28 (rotazione solo coi pulsanti) e F4c-36 (il pinch non ruota). F4c resta aperta.
- **2026-12-07** — L'autore ha approvato i criteri F4c-43…54. Senza un cubo scelto gli slider partono dall'articolo più recente.
- **2026-12-07** — Una prova sui dati finti ha mostrato un conflitto: con 6 o più nodi, se a riposo le altezze seguissero la propagazione, l'altezza per PageRank (F4c-16) sparirebbe. Decisione dell'autore: a riposo, con 6 o più nodi, le altezze restano per PageRank e gli slider agiscono su legami e luce; con un cubo scelto, o sotto i 6 nodi, le altezze seguono la propagazione. Il cubo di partenza ha il bordo tratteggiato e la legenda dice «Parte da: … (il più recente)».
- **2026-12-07** — CI sul primo blocco (e862835): 113 test verdi, uno rosso. Il test della rotella puntava a un punto della scena che ora, sul server di CI, cade sotto il pannello degli slider (più alto per la riga «Parte da»), e lì la rotella è ignorata apposta. Spostato il punto sul pavimento libero, con un controllo che nulla lo copra. I riferimenti visivi non sono stati rigenerati: si rifanno col prossimo push.
- **2026-12-07** — F4c-46: la piega delle pagine ora vive in un solo modulo, usato dal lettore e dai pannelli di Esplora. Su Esplora i pannelli si girano come le pagine (1,15 s), si possono prendere col dito o col mouse dal bordo; gli slider aggiornano il pannello senza girarlo.
- **2026-12-07** — F4c-41 di nuovo rosso in CI (volo della camera su Esplora 41,7 fotogrammi al secondo; sullo stesso codice un altro job ha dato 50,6). Misurato: il blocco L non ha peggiorato nulla, è il server di CI che oscilla più del margine. Invece di toccare la soglia ho alleggerito il disegno del pavimento: ogni vertice si proietta una volta per fotogramma invece di fino a sei. Con il processore rallentato 14 volte il volo passa da 30–37 a 39–42; il disegno è identico byte per byte. In CI su b6ad7fb il volo dà 54,5 e 58,5 (run 47782692135 e 47782682643): F4c-41 regge.
- **2026-12-06** — Esplora, due reperti dalla CI. Il pannello dei cursori, in basso a sinistra, copriva il cubo di Riemann: ora parte in alto a sinistra, dove il pavimento è vuoto. Dopo il caricamento i font cambiano l'altezza della barra comandi e la scena si ridisegna, così un clic mirato a un cubo poteva finire altrove; i test ora aspettano una scena ferma (84 su 84 con 6 ripetizioni sotto carico).

- **2026-12-07** — F4c-47: il motore 3D (pavimento, luce, camera, cubi) è ora un modulo a sé, `src/scripts/engine3d.ts`; Esplora lo usa e aggiunge solo legami, stato e gesti. Verifica: il disegno di Esplora è identico byte per byte a prima, in sei situazioni (riposo, cubo scelto, rotazione; desktop e telefono). Sarà lo stesso modulo della home (F4c-51).
- **2026-12-07** — Fonte WCAG recuperata in sessione, dopo che l'autore ha approvato un ambiente dedicato con accesso a www.w3.org. WCAG 2.2 (Raccomandazione W3C del 12 dicembre 2024), criteri 2.5.7 *Dragging Movements* (AA) e 2.5.1 *Pointer Gestures* (A): ogni trascinamento e ogni gesto a più dita deve avere un'alternativa con un solo tocco o clic, e la tastiera da sola non basta. Conseguenza: F4c-49 userà pulsanti. Trovata una lacuna già in produzione: il pannello degli slider si sposta solo trascinando o con le frecce; la proposta è coprirla in F4c-49.
- **2026-12-07** — Leggi: l'autore ha scelto la tavola D, la sfera reticolata. Le sue parole: «con un effetto glass isomorfico sulla sfera, debole, senza appesantire il resto; alla selezione del cubo, al posto del tratteggio, una debole sfera traslucida che lo contiene con la scena che porta in evidenza la selezione (solo pan, niente zoom).» I criteri di F4c-54 sono stati precisati nella spec (54a…54e) e aspettano l'approvazione.
- **2026-12-07** — L'autore ha approvato i criteri F4c-54a…e e la lettura di «glass isomorfico» come vetro smerigliato (trasparenza, esagoni dietro appena sfocati, riflesso morbido, bordo chiaro, tutto tenue). Se la sfocatura fa scendere i fotogrammi sotto soglia sul telefono emulato, si toglie e resta il resto.
- **2026-12-07** — F1-4 su una pagina con formule KaTeX. Lighthouse 12.8.2 in locale, sulla bozza `prova-formule` resa visibile solo in una copia di lavoro (nel repository resta bozza): 95 su mobile e 96 su desktop, con una verifica fallita. Non erano le formule: era il pulsante «Copia» dei blocchi di codice, che con `opacity: 0.85` portava il testo `--muted` a 4,39:1 nel tema ambra (soglia 4,5). Gli altri due temi erano sopra soglia. Corretto togliendo l'opacità; dopo: 100/100 su mobile e desktop, nessuna verifica fallita. axe (WCAG 2 A e AA) sull'intera pagina, nei 3 temi a 390 e 1280 px: 0 errori; restano «da verificare» 9 glifi KaTeX di una sola lettera (apici e pedici), che axe giudica troppo corti per decidere; prendono il colore del testo, già coperto da `check-contrast`.
- **2026-12-07** — Il difetto del pulsante «Copia» c'era anche sugli articoli pubblicati con codice («Lo stesso fiume», «Il test che deve poter fallire»), ma Lighthouse dava 100: il lettore a pagine tiene il codice fuori dalla prima pagina, e Lighthouse e axe non controllano ciò che non è visibile. Per questo il nuovo test `tests/visual/copy-code.spec.ts` calcola il rapporto dagli stili, nei 3 temi, senza dipendere dalla pagina mostrata; senza la correzione fallisce (ambra 4,41). Nessun test permanente sulle formule: nessun articolo pubblicato le usa, e aggiungere una bozza alle fixture cambierebbe la home di prova e i suoi screenshot.
- **2026-12-07** — F1 chiusa (6/6) per decisione dell'autore; M2 `DONE`. M5 portata a «in corso»: F4 è `DONE`, ma la checklist pre-lancio prevista da M5 non è mai stata scritta. F2 resta in attesa dei nuovi articoli. Decisione dell'autore: prima di F3 va chiusa una fase audio, non ancora discussa (oggi c'è solo il cablaggio di F4c-e, senza traccia); F3 può aspettare.
- **2026-12-07** — Dopo il merge della PR #33 su `main` (29a4190) non sono partiti né Test né Deploy: è girata solo la revisione di Copilot. Causa non trovata. Con il via dell'autore il deploy è stato avviato a mano ([run 47906898928](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47906898928), verde); sul sito pubblicato il pulsante «Copia» non ha più l'opacità. Da osservare al prossimo merge.
- **2026-12-07** — Fase audio (FA). L'autore voleva musica nello stile di 65daysofstatic, *Wild Light*, possibilmente in streaming da YouTube. Scartato: le regole delle API di YouTube vietano di separare l'audio dal video e chiedono un player visibile di almeno 200×200 px (fonti trovate con una ricerca; il testo esatto non è stato letto perché developers.google.com non era raggiungibile). Scelta dell'autore: musica Creative Commons servita dal sito. Dopo l'ascolto: Remote, *Sub Rosa*; Björn & Gorden, *Electrr*; Dream Youth, *Thus restoring it*. Licenze lette traccia per traccia su Free Music Archive; testo delle licenze letto su creativecommons.org (la conversione di formato è permessa anche dalle 3.0). Scelte dell'autore: album uno dopo l'altro, remix tenuto, volume uniformato in riproduzione a −16 LUFS (solo abbassando), file nel repository, crediti nel colophon, «riprendi» sulla stessa traccia. Criteri FA-1…11 approvati.
- **2026-12-07** — FA, intestazione: l'icona dei crediti allargava i comandi di circa 40 px e fra 780 e 820 px il nome del sito andava su due righe. Decisione dell'autore: il menu «Opzioni» compare sotto 53 rem invece che sotto 47,5 rem. Misurato ogni 20 px da 320 a 1600 px su home e articolo: altezza 76–77 px, nessuno sbordamento. Il testo di F4c-22 e F4c-33 nella spec F4c è aggiornato, con la data del cambio.
- **2026-12-08** — FA, intestazione: con 53 rem, sul runner della CI il nome del sito andava ancora su due righe a 880 px (altezza 98 px; job 147034505983). In locale non succedeva, perché i font sono resi diversamente; misurando, il nome (226 px) non ha spazio sufficiente fino a circa 940 px. Decisione dell'autore: il menu «Opzioni» compare sotto 60 rem. Spec F4c e FA aggiornate con la data.
- **2026-12-08** — F1d: importati i sei articoli del bundle. Pubblicati «P = NP», «Legami che non possono esistere» e «Un giro completo», con date tra l'ultimo articolo uscito (30 novembre) e oggi; «Un giro completo» ha il 3 dicembre per scelta dell'autore. Testo aggiornato su «Lo stesso fiume» e «Il test che deve poter fallire». Le immagini del bundle non avevano dimensioni né `<figure>`: ora le hanno. I tag sono stati riscritti nella forma leggibile del sito. Due cose per l'autore: «Un giro completo», il più recente, non è legato a nessun altro articolo, e questo fa fallire F4c-44; «P = NP» dice di essere stato scritto il 4 dicembre ma è datato 1° dicembre.
- **2026-12-08** — F1d chiusa. Con «Il bottone dell'ascensore» online (7 dicembre, immagine dell'autore) F4c-44 torna a passare. In CI è emerso un altro test dipendente dai contenuti: F4c-48 cliccava il primo cubo della pagina, che dopo lo spostamento della camera finiva coperto; ora clicca il primo cubo visibile, la verifica è la stessa. Riferimenti visivi rigenerati in CI, CI verde, merge su `main` su richiesta dell'autore, deploy riuscito (run 48120212876). Sito verificato: le pagine dei sei articoli rispondono 200 con le date giuste, nessuna immagine rotta, nessuno sbordamento a 390 px, la home mostra 9 cubi pubblicati. Restano all'autore le decisioni aperte del bundle elencate in F1d.
- **2026-12-12** — H1, prima del codice.
  - **Ordine obbligato:** GitHub Free non prevede Pages da repository privato ([piani GitHub](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)). Rendere privato il repo prima della migrazione spegnerebbe il sito, quindi il repo diventa privato per ultimo.
  - **Minuti di CI:** misurati circa 2.656 minuti di GitHub Actions negli ultimi 30 giorni, quasi tutti del workflow Test. Oggi non costano perché il repo è pubblico. La quota gratuita per i repo privati non è verificata (le fonti si contraddicono): decisione H1-D3.
  - **Deploy senza attesa:** il deploy attuale non aspetta i test.
  - **Fonti:** le pagine di Cloudflare e Squarespace non erano raggiungibili da questa sessione; i loro dati vengono da estratti di ricerca e vanno riletti in implementazione.
- **2026-12-18** — CHI3D-9, fluidità. Alla prima misura le lenti su `/chi/` andavano a 18–30 fps a CPU ×6. Il costo stava nel ridisegno di centinaia di tracciati SVG a ogni fotogramma e nella conversione dei numeri in testo. Correzioni senza cambiare l'immagine da ferma (9 schermate prima/dopo identiche al pixel): conversione dei numeri più veloce con lo stesso risultato (test su 200 000 valori), punti calcolati una volta per fotogramma, testo delle etichette riscritto solo se cambia. In più, solo mentre la camera si muove: Orbite con una spirale più grezza e senza pareti, Strati con la griglia a metà risoluzione, Cammino con una linea del pavimento su due; l'ultimo fotogramma e la vista ferma sono quelli completi. È un compromesso visivo durante il movimento: va mostrato all'autore con CHI3D-13. Una prova che dava 60 fps era sbagliata (nascondeva anche la scena) ed è scartata.
- **2026-12-18** — CHI3D-9, sul runner le misure oscillavano fra 33 e 57 fps con lo stesso codice. Scelta dell'autore: «procedi con il disegno semplificato in movimento, mandami le schermate». Mentre la camera si muove ogni lente mostra uno schizzo a linee: Orbite i bordi della spirale e l'inizio di ogni era, Strati il contorno di ogni strato, Cammino il bordo del terreno e il sentiero, i cubi solo con la faccia superiore. Da ferma l'immagine è identica a prima (18 schermate confrontate). In locale tutti i casi di fluidità passano; decide il runner.
- **2026-12-18** — PR #49 e #45 unite su `main` su richiesta dell'autore («unisci entrambe su main, così faccio prove live»); `/chi/` pubblicata con le tre lenti. Poi, sempre su sua richiesta, il sito è messo offline per revisionare alcuni testi («puoi mettere offline il sito in modo che possa revisionare alcuni testi?»): finché esiste il file `OFFLINE` nella radice del repository, la pubblicazione su GitHub Pages carica solo una pagina «Il sito è in revisione» (anche come 404 per ogni altro indirizzo). Per tornare online: cancellare `OFFLINE` su `main`.

- **2026-12-26** — CHI4, spec approvata dall'autore («Approvo, frase dopo il racconto») e implementata sulla PR #51. Due conseguenze da sapere: la ghiera delle lenti ora sta sopra la scena, in basso a sinistra (CHI3D-2 diceva «fuori dalla scena»: il test ora verifica che non copra testata, comandi e scheda); per evitare che la pagina si apra come colonna e poi salti nella scena, un piccolo script in linea sceglie la disposizione prima del primo disegno, e il controllo CHI-7 lo ammette (uno solo). Fluidità in locale a CPU ×6: prima 55–58 fps, con la scena grande 40–47, poi 47,6–51,1 mettendo la sfumatura dei bordi su un proprio livello; decide la misura sul runner.
- **2026-12-30** — F3, decisioni dell'autore (una scheda per volta): si fa tutta la vecchia F3 (avevo raccomandato di partire dal solo modulo contatti); admin dietro Cloudflare Access; messaggi di contatto salvati in D1 e inoltrati per email; per commentare bastano nome e testo, tutto pre-moderato; le tre reazioni originali con soglia 5; «archivio» vuol dire copie notturne del database su R2 con restore provato; la ricerca resta l'indice statico; misure di salute del backend e visite anonime senza cookie né IP, tenute 3 mesi; conservazione: contatti 12 mesi, commenti rifiutati 30 giorni, hash IP 24 ore, copie 30 giorni; tre sotto-fasi. Prezzi e limiti letti in sessione su developers.cloudflare.com e www.cloudflare.com: il carico atteso sta nel piano gratuito (stima, da misurare con F3a-14).
---

## 5. Strumento di processo: GSD (adottato 2026-11-29)

GSD (*Get Shit Done*, `get-shit-done-cc`) è un framework di spec-driven development e *context engineering* con ciclo discuss → plan → execute → verify. Si installa con `npx get-shit-done-cc@latest` e scrive i suoi comandi in `./.claude/` (locale) o `~/.claude/` (globale).

Adottato come ciclo di esecuzione. Installazione, verifiche fatte, limiti dell'audit e ripartizione delle fonti di verità (`.planning/` per lo stato, questo documento per milestone, decisioni e reperti): vedi `docs/GSD.md`. La struttura di questa roadmap resta valida anche senza GSD.
- **2026-12-07** — Decisione dell'autore per la home sul motore 3D (F4c-51): la home è una pagina che scorre, quindi sul telefono un dito scorre la pagina e due dita spostano, ruotano, inclinano e fanno zoom; col mouse il tasto sinistro sposta e il centrale ruota e inclina, la rotella scorre la pagina e Ctrl+rotella fa zoom; pulsanti e tasti come su Esplora (F4c-49). Esplora resta com'è: lì un dito sposta la mappa e la rotella fa zoom.
- **2026-12-07** — F4c-51, reperto sull'accessibilità: il motore disegna i cubi dal più lontano al più vicino riordinandoli nell'SVG, quindi l'ordine di Tab dei cubi cambia quando la camera ruota. Sulla home è corretto: il focus resta sui pulsanti generati dal server, in ordine fisso dal più recente, e il cubo disegnato mostra il focus. Su Esplora il difetto c'è già oggi (WCAG 2.4.3, ordine del focus). Propongo la stessa correzione nella chiusura di F4c; la decisione è dell'autore.
- **2026-12-07** — F4c-51, reperto sui fotogrammi: nella prima CI la home sul motore ha retto la soglia nel job delle schermate (52,1 al secondo) ma non in quello dei riferimenti (35,2), sulla stessa commit. Profilo a CPU ×6: il thread principale era occupato al 94% durante il volo, contro il 56% di Esplora. La causa: i 44 cubi fantasma erano disegnati come cubi veri, cinque elementi ciascuno riordinati a ogni fotogramma, cioè 220 dei 274 elementi della scena (Esplora ne ha 64). Ora i fantasmi sono due soli elementi sotto i cubi, con lo stesso aspetto (verificato nei 3 temi, a riposo e con un articolo scelto): 56 elementi, volo da 51–52 a 57–58,5 fotogrammi al secondo in locale, ritardo al 95° percentile da 33 a 16,8 ms. Tolte anche due spese minori: il controllo del movimento ridotto era interrogato una volta per cubo a ogni fotogramma.
- **2026-12-07** — F4c-54, reperto sul telefono: in Ambra a 390 px la scheda dell'articolo superava il 55% dell'altezza e tagliava data e «Leggi» (contrasto misurato 3,35:1 sul bordo tagliato). Sul telefono il riassunto si ferma a tre righe; il test ora verifica che la scheda non debba mai scorrere.
- **2026-12-07** — CI verde su 24878d2 ([run 47818269560](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47818269560), 145 passati), sopra i riferimenti rigenerati dal runner (6d62c23): F4c-51 e F4c-54 DONE. Fotogrammi sul runner a CPU ×6: home volo 58,0 e deriva 60,0, Leggi 59,5, Esplora 58,5.
- **2026-12-07** — Decisione dell'autore per la chiusura di F4c: l'ordine del focus di Esplora si corregge come su home e Leggi (nuovo criterio F4c-55). Reperto durante il lavoro: su Esplora il cubo di partenza (il più recente, col bordo tratteggiato) è anche il primo nell'ordine di Tab, e il suo tratteggio copriva l'anello di focus; ora l'anello ha la precedenza su tutte e tre le scene.
- **2026-12-07** — CI verde su 928b283 ([run 47819976472](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47819976472), 146 passati): F4c-55 DONE. Tutte le righe di F4c sono DONE.
- **2026-12-07** — F1c-9 chiuso: la documentazione di GitHub sui workflow programmati ora si legge dalla sessione (host aggiunto all'ambiente con l'approvazione dell'autore). Due cose da decidere: il repository è pubblico, quindi dopo 60 giorni senza attività GitHub spegne da solo il deploy giornaliero; e il cron può avere un fuso orario, così l'ora di pubblicazione resterebbe uguale tutto l'anno invece di passare dalle 06:10 alle 07:10 con l'ora legale. Non ho cambiato nulla.
- **2026-12-07** — Decisione dell'autore: la pubblicazione programmata segue l'ora di Roma. Il cron ora parte alle 06:10 di Roma tutto l'anno (`timezone: 'Europe/Rome'`); prima erano le 06:10 d'inverno e le 07:10 d'estate. La prova sarà la prossima esecuzione programmata. Resta aperta la questione dei 60 giorni di inattività.
- **2026-12-07** — L'autore ha approvato la spec di F4 con tutte le scelte raccomandate («come raccomandi») e ha chiesto il merge: PR #28 unita in `main` (2a2cd52). Da qui il deploy programmato gira alle 06:10 di Roma.
- **2026-12-07** — F4, ricerca: in cima a `/leggi/` c'è un campo che filtra mentre scrivi, senza dipendenze. Cerca in titolo, descrizione, argomenti, serie e livello, mai nel testo. I cubi esclusi sbiadiscono ed escono dall'ordine di Tab. Un controllo dopo il build verifica che l'indice contenga solo quei campi e solo gli articoli pubblicati: l'ho provato aggiungendo di proposito un campo e una bozza, e il controllo li ha segnalati.
- **2026-12-07** — CI verde su 3bee0c4 ([run 47838775662](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47838775662), 155 passati): F4-S DONE. Riferimenti visivi aggiornati dal runner (33052af).
- **2026-12-07** — Decisioni dell'autore: immagine di anteprima variante A (testo a sinistra, cubo a destra, Neon viola); la pubblicazione non dev'essere automatica, né per il colophon né per gli articoli programmati. Il deploy giornaliero delle 06:10 è sospeso (resta il pulsante manuale; anche una modifica di `main` ripubblica il sito, e con esso gli articoli arrivati alla loro data). Il colophon è pronto ma resta in bozza: si vede solo in `astro dev` e nelle anteprime con `COLOPHON_PREVIEW=1`; `check-dist` fallisce se la pagina, o un link a essa, finisce nel sito senza la tua approvazione. La domanda sui 60 giorni di inattività del cron non serve più finché la pubblicazione programmata è sospesa.
- **2026-12-07** — CI verde su 935c29e: PR #29 unita in `main` (aa094c3) su tua richiesta. Da qui il deploy delle 06:10 è sospeso anche in produzione, e il colophon resta in bozza. F4-C2 DONE.
- **2026-12-07** — F4, immagini di anteprima (variante A): generate durante la costruzione, senza browser. Le lettere dei font del sito diventano tracciati (fontkitten) e sharp le converte in PNG, così il risultato non dipende dai font della macchina. Nuove dipendenze, versioni fissate: `@fontsource/fraunces` e `@fontsource/jetbrains-mono` 5.3.0 (pesi statici degli stessi caratteri: fontkitten 1.0.3 non sa istanziare i font variabili WOFF2; la 5.3.1 era uscita da un giorno, quindi ho scelto la versione precedente), `fontkitten` 1.0.3 e `sharp` 0.35.6, già presenti come dipendenze di Astro. Il colophon elenca anche questi due strumenti.
- **2026-12-07** — CI verde su 2e3b150: PR #30 unita in `main` (7d9d7c4) su tua richiesta; F4-O DONE. Sito pubblicato controllato dalla sessione (host `www.gagliano.dev` aggiunto all'ambiente con la tua approvazione): le 8 pagine servono la propria immagine (200, `image/png`, 1200 × 627, identica byte per byte alla build) e `/colophon/` risponde 404. L'anteprima vera di LinkedIn non è verificabile da qui (il Post Inspector chiede l'accesso): ti ho mandato una simulazione dichiarata come tale; la prova definitiva è il Post Inspector col tuo account, che non pubblica nulla.
- **2026-12-07** — Decisioni dell'autore: colophon approvato («Colophon Ok»); il titolo condiviso su LinkedIn resta completo («Titolo · Run off at the mouth»); nessuna pubblicazione per ora, né su LinkedIn né in `main` senza il tuo via libera. `COLOPHON_APPROVED = true` sul ramo; il test sul sito costruito ora verifica che `/colophon/` esista e che il footer ci porti.
- **2026-12-07** — CI verde su 8030251: PR #31 unita in `main` (fcf631f) su tua richiesta. Il colophon è online: `/colophon/` risponde 200 con le 11 versioni, e il link è nel footer. F4-C e F4-G DONE: **F4 completa (12/12)**. Su LinkedIn non è stato pubblicato nulla.
- **2026-12-08** — FA chiusa. Con il menu «Opzioni» sotto 60 rem, sul runner l'intestazione è alta 76 px a ogni larghezza da 320 a 1600 px; dopo la pressione di «Audio: play» il sito costruito scarica solo `/audio/remote-sub-rosa-01.ogg`; 68 test unitari, `check-dist` e 185 test Playwright verdi, con i riferimenti visivi rigenerati sul runner (commit 860d429). Lighthouse resta una misura locale (accessibilità 100 su 4 pagine, mobile e desktop). [CI verde su ad97a73](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991177250).
- **2026-12-08** — PR #34 unita in `main` (eeaeb87) su tua richiesta, con CI verde su 780b5b9 ([run 47991753979](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47991753979)). Il deploy è partito da solo con il merge ([run 47992294923](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/47992294923), riuscito). Verificato in produzione: home e `/colophon/` rispondono 200; `/audio/remote-sub-rosa-01.ogg` è servito come `audio/ogg`, 5 353 244 byte come il file nel repository; il colophon elenca 15 tracce; nell'intestazione c'è il link ai crediti. La musica è online.
- **2026-12-08** — Nuova fase DOC («come è fatto») prima di F3, su richiesta dell'autore. Decisioni prese una per volta: pubblico anche il lettore curioso; sezione del sito; italiano con gli identificatori del codice invariati; indice più una pagina per domanda; tutte e 7 le domande proposte; pochi SVG fatti a mano; fonti file + nome verificate da `check-dist`; `docs/ARCHITETTURA.md` resta come progetto storico; accesso dal footer e dal colophon. Criteri DOC-1…DOC-13 approvati.
- **2026-12-08** — DOC-D5 rivista dall'autore dopo un esame di rischi e benefici. Il repository è già pubblico, quindi la sezione non rivela nulla di nuovo: lo rende trovabile e gli dà la voce dell'autore. Pagina 3: una dichiarazione sull'uso dell'AI scritta dall'autore con parole sue (in attesa) e il flusso di pubblicazione in una frase; tolti la regola su LinkedIn, i nomi di sessioni e branch, GSD. Pagina 6: regole descritte come fatti, con i rimandi ai reperti, compresi quelli che registrano errori. Aggiunto il criterio DOC-14.
- **2026-12-08** — Riemann, controllo delle fonti. Lette 12 delle 13 fonti citate (arxiv.org escluso); reperto voce per voce in `docs/spec/F1b-essay-import.md`. Applicate al saggio, su tua decisione, le correzioni 1, 2 e 4 (250.000 pagine, theta lift e formalizzazione, Masullo) e aggiunto il regolamento Clay alle fonti. Restano senza fonte verificata Tao/Numberphile, la frase sul premio attribuita alla BBC, il Polymath e «nessun errore dal 25 novembre»: gli host non sono raggiungibili da questa sessione. Il numero «722» resta com'è (segue Quanta).
- **2026-12-08** — Riemann: `updatedAt` portato all'8 dicembre e frase sul premio riscritta citando il comunicato Clay del 4 dicembre (aggiunto alle fonti), al posto dell'attribuzione alla BBC non verificata. Restano senza fonte Tao/Numberphile e il Polymath.
- **2026-12-08** — PR #36 unita in `main` (284b7b4) su tua richiesta, con CI verde su 3232524. Riemann, dopo l'aggiornamento dei domini permessi: verificati il post di Vakil (frase su Vakil ripristinata, con fonte), la proposta Polymath sul blog di Tao e la pagina Numberphile del video di Tao del 15 ottobre, tutti aggiunti alle fonti. Le parole esatte di Tao nel video restano non verificate (YouTube blocca la lettura); «nessun errore dal 25 novembre» resta senza fonte.
- **2026-12-08** — Riemann: tolta su tua decisione la frase senza fonte «Dal 25 novembre non è stato segnalato alcun errore…». Resta da verificare solo il testo esatto di Tao nel video Numberphile.
- **2026-12-08** — PR #37 unita in `main` (bc07339) su tua richiesta, CI verde su 7051140; deploy riuscito ([run 48011455953](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48011455953)) e pagina Riemann controllata in produzione. Decisione dell'autore: il punto su Tao resta com'è («Lascia così il punto su Tao»).
- **2026-12-08** — Nuova fase F4d, colophon 3D. Proposte quattro alternative (strati, prisma esagonale, cubi sulla griglia, libro a pagine); scelte dell'autore: strati con pagine per i pannelli lunghi, 3D da 47,5rem, vista 3D predefinita con «Leggi come testo», musica in un pannello a pagine. Criteri F4d-1…14 proposti; in attesa dell'ordine degli strati e dell'approvazione dello schizzo. Nessun codice prima dell'approvazione.
- **2026-12-08** — F4d: approvati dall'autore l'ordine degli strati (S1), i testi «Leggi come testo» / «Vista a strati» (S3) e i criteri F4d-1…14. Schizzo approvato con una modifica: lo strato scelto si muove e diventa il pannello di lettura, lasciando il suo posto vuoto e debolmente evidenziato, con un legame luminoso fra il bordo del pannello e il centro del posto vuoto; senza selezione tutto lo spazio va alla scena 3D. Registrata come criterio F4d-15. Si parte con il codice.
- **2026-12-08** — F4d: vista a strati del colophon realizzata. Dopo la tua revisione la linea verso il pannello parte dal centro del posto vuoto (spezzata, il primo tratto nascosto dalle lastre sopra). Criteri F4d-1…13 e F4d-15 DONE con prove (CI verde su aea1074, riferimenti rigenerati sul runner); resta F4d-14, la tua approvazione nei 3 temi.
- **2026-12-08** — F4d approvata dall'autore («Ok, procedi con le modifiche e dopo fai la PR su mail.»): F4d-14 DONE, fase chiusa. PR #38 unita in `main` su richiesta dell'autore («mail» inteso come «main»).
- **2026-12-28** — F1e: importati «Il telecomando di Syndrome» (data 23 dicembre) e «Migliore di chi?» (data 26 dicembre), con quattro legami motivati nel testo, su richiesta dell'autore (reperto F1e-F4). Le cacce interattive di «Migliore di chi?» staranno sulle pagine GitHub di `hunter-and-prey`: gli articoli del sito non portano script propri, quindi nel post ci sono figure fisse con il link. Il test F4c-24 ora clicca il primo cubo collegato e visibile, con l'approvazione dell'autore del 26 dicembre (reperto F1e-F3). `OFFLINE` resta: lo toglie l'autore.
- **2026-12-28** — F1e: l'autore approva i quattro legami, il tag «Cantor» su «P = NP», l'unione della PR #55 con il sito ancora offline e la creazione di `hunter-and-prey` («Approvo tutto, prosegui»).
- **2026-12-28** — F1e chiusa: PR #55 unita in `main` (a11bc9c), repository `hunter-and-prey` pubblicato con le sue pagine interattive. `OFFLINE` resta: lo toglie l'autore.
- **2026-12-28** — «Il test che deve poter fallire»: su richiesta dell'autore, due frasi aggiornate dopo aver eseguito gli esempi. C# (.NET 10.0.116, xUnit): con 2 test il mutante `>` sopravvive, con 3 viene ucciso; Stryker.NET 5.2.0: 50% e 100%. `cargo-mutants` 27.1.0: su `age >= 18` genera solo `<` (più i ritorni `true`/`false`) e non segnala il confine; su `age > 17` il mutante `>=` sopravvive.
- **2026-12-30** — F1f: importato in bozza «La carta senza margine», con cinque figure e testo invariato. Su delega dell'autore («relates e concepts e tag per i legami aggiungili tu»): quattro legami motivati nei testi, il tag «matematica» e i primi tre concetti (Buco nero, Falsificabilità, Potenza del continuo). I concetti restano spenti fino alla pubblicazione, perché senza un articolo pubblicato comparirebbero sulla mappa con «0 articoli» (reperto F1f-F4). Per uscire il 4 gennaio non basta `draft: false`: il deploy giornaliero è sospeso e `OFFLINE` è presente. Resta aperta la scelta sulle figure piccole sul telefono (reperto F1f-F2).
- **2026-12-30** — F1f: decisione dell'autore: «Metti l'articolo in draft: false, pubblicalo come 31 dicembre, aggiorna l'anteprima del sito qui e lascia offline il sito.» La nuova data sostituisce il 4 gennaio. Fino alla mezzanotte di Roma l'articolo resta nascosto nelle build: concetti, riferimenti visivi e unione in `main` seguono dal 31 dicembre (reperto F1f-F6). `OFFLINE` non è stato toccato.
- **2026-12-30** — F1f: l'autore, sulle figure piccole sul telefono (F1f-F2): «Lascia le figure così, non applicare la patch». Punto chiuso.
- **2026-12-30** — «Chi aspetta chi»: saggio rivisto (registro in `docs/verifiche/2026-12-30-chi-aspetta-chi.md`) e tolto dalle bozze su richiesta dell'autore, con data 30 dicembre e livello `tecnico` confermati. Il tamburo interattivo sta sulle pagine GitHub di `who-waits-for-whom`; nel post c'è una figura fissa con il link. Relazioni ancora vuote: proposta nel registro, §8. `OFFLINE` resta: «lascia il sito offline».
- **2026-12-31** — F1f: «La carta senza margine» visibile nelle build, con i concetti Buco nero, Falsificabilità e Potenza del continuo. Riferimenti visivi rifatti in CI (5ef8684). Il sito resta offline.
- **2026-12-31** — Esplora: il volo verso un cubo era sceso a 44,5 fps in CI (minimo 45), perché ogni legame scritto dall'autore aveva un filtro suo per l'alone. Ora il filtro è uno solo per tutti: 56,5 fps in CI, stesso aspetto (reperto F1f-F8).
- **2026-12-31** — RV31: l'autore approva le sei spec della sua review («Approvo le spec RV31A–F con le scelte proposte, procedi in sessioni nuove e se possibile parallele»). Il codice di RV31A arriva come patch già scritta, provata solo in locale.
- **2026-12-31** — RV31B: l'autore approva i testi nuovi del colophon («Approvo tutti i testi»). Conferma anche i testi di «Chi sono» ridotti nelle finestre basse, come 840 × 700 px. La frase sull'uso dell'AI resta sua da scrivere.
- **2026-12-31** — RV31D, decisione dell'autore («Si») che sostituisce quella del 2026-12-07 sulle altezze a riposo: a riposo le altezze restano per PageRank, ma appena si muove una leva seguono la propagazione anche senza un cubo scelto. «Vista d'insieme» riporta il PageRank.
- **2026-12-31** — RV31D, reperto: i due cubi più lontani della mappa sono tre coppie a pari merito, a distanza 8. La pagina le elenca tutte. Il cammino più lungo senza ripassare misura 44 e tocca 12 cubi su 16.
- **2026-12-31** — RV31D: l'autore approva i testi nuovi di Esplora («approvo i testi, con la frase sulle leve corretta»). L'unione della PR #80 aspetta il suo sì.
- **2026-12-31** — RV31D, reperti: il margine di Esplora sui 45 fps è sottile sui runner lenti, qui come su `main` (RV31D-F7). Il test della rotella nel lettore (RV28A-1/4/5) conta due gesti se il runner si ferma più di 220 ms: è il test da correggere, non il lettore (RV31D-F8).
- **2026-12-31** — Test della rotella corretti a parte, su richiesta dell'autore: i quattro test che girano pagina con la rotella non dipendono più dalla velocità della macchina. Con una pausa forzata di 260 ms i vecchi fallivano 4 su 4, i nuovi passano; su una pagina rotta apposta i nuovi falliscono. Il sito non cambia.
- **2026-12-31** — RV31E: Esplora ha il pannello «Matrice» (PR #83). Decisioni dell'autore: il secondo autovettore cita solo Fiedler 1975, senza «piega principale» né «tre blocchi» (RV31E-D7); per i cicli l'articolo di Blanuša, Atasu e Ienne al posto di Johnson 1975, a pagamento (RV31E-D8); testi approvati, con una frase del colophon corretta. Resta al limite il tempo di calcolo: con molti più cubi servirà un worker.
- **2026-12-31** — RV31F: Esplora ha il pannello «Gravità» (PR #85). Decisione dell'autore: un cubo di cui la misura scelta non dice niente non pesa («nessuna massa, come un cubo spento»). L'autore approva i testi.
- **2026-12-31** — Prove di velocità, su richiesta dell'autore: tutte giudicano la misura centrale su 5, comprese le 10 che misuravano una volta sola; la soglia resta 45 fotogrammi al secondo. Se una è rossa in una PR, la CI rimisura le stesse scene anche sul ramo di base, sulla stessa macchina, e scrive il confronto nel riepilogo: la prova resta rossa, ma si capisce se è più lento il codice o la macchina. Il sito non cambia.
- **2026-12-31** — RV31C: i pannelli si spostano, si chiudono e si massimizzano (PR #84). L'autore approva i nomi dei comandi e l'aspetto dei pannelli. Con questa le sei fasi di RV31 sono tutte in `main`.
- **2026-12-31** — F2b-7: un concetto compare, con la sua pagina e il suo cubo in Esplora, solo quando un articolo pubblicato ne parla. Oggi non cambia niente: i tre concetti hanno tutti il loro articolo. Un collegamento sbagliato rompe la build anche in un concetto nascosto.
- **2027-01-01** — «Per testare il futuro non serve aspettarlo» (PODD 50): importato in bozza, riscritto in prosa su richiesta dell'autore. Registro in `docs/verifiche/2027-01-01-per-testare-il-futuro.md`, con cinque punti da decidere; il tema è lo stesso del PODD 02, in calendario per il 4 febbraio. `OFFLINE` resta.
- **2027-01-01** — «Per testare il futuro non serve aspettarlo»: l'autore approva le frasi in prima persona e i legami (`il-test-che-puo-fallire`, `cita`; concetto Potenza del continuo), conferma che la vignetta è generata con IA e toglie il PODD 02 dal calendario. `OFFLINE` resta.
- **2027-01-01** — Reperto per la sessione tecnica: il quattordicesimo articolo pubblicato fa fallire 6 test di Home ed Esplora (RV31E-5, RV31D-1, F4c-1 ×3, F4c-15), e i riferimenti visivi non si rigenerano. «Per testare il futuro non serve aspettarlo» resta quindi in bozza, con i legami già approvati. Dettagli in `docs/verifiche/2027-01-01-per-testare-il-futuro.md`, capitolo 6.
- **2027-01-01** — Decisione dell'autore: «Ok al merge, ma con draft: false, i test falli tu qui». «Per testare il futuro non serve aspettarlo» esce dalle bozze con la PR #90. I sei test sono sistemati nella stessa PR: tre corretti nei test (RV31E-5, F4c-1, F4c-15), uno nel sito (RV31D-1: scala delle altezze in Esplora da 240 a 260, soglia invariata). Rettifica del reperto precedente: i cubi coperti non erano un difetto nuovo. Riferimenti visivi rifatti in CI (d292203); «Chi sono» cambia di pochi pixel, perché la linea del tempo dipende dalla data del giorno. `OFFLINE` resta.
