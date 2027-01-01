# Per testare il futuro non serve aspettarlo · revisione del 1 gennaio 2027

Testo di partenza: il pacchetto PODD 50 (post LinkedIn di 1.595 caratteri, demo C#, due fonti). Qui è riscritto in prosa per il blog, su richiesta dell'autore: aneddoti, legame con il continuo, lettore di livello medio universitario anche non tecnico.

## 1. Il pacchetto

| Punto | Esito |
| --- | --- |
| Testo | I fatti tecnici sono giusti: `TimeProvider` da .NET 8, `FakeTimeProvider` nel pacchetto di test, la scadenza esclusa come regola del negozio, istante e durata da tenere distinti |
| Codice | `TEST.txt` diceva «non eseguito». Eseguito oggi con .NET SDK 8.0.134: compila e stampa `PASS` |
| Codice, difetto | `ManualClock` controllava solo `GetUtcNow`. Dopo un `Advance` di trenta giorni `GetElapsedTime` segnava meno di un secondo, in silenzio. Ora muove anche il cronometro e rifiuta di avanzare di una quantità negativa |
| Archivio | La checklist lasciava aperto il confronto. **Il tema è lo stesso del PODD 02**, *Il tuo codice funziona. Purché sia il giorno giusto*, in calendario per il 4 febbraio |
| Immagine | Vignetta convertita in WebP. Il diagramma è ridisegnato, con lo zoom fra l'ultimo tick valido e la scadenza |

## 2. Affermazioni e prove

| # | Affermazione | Evidenza | Stato |
| --- | --- | --- | --- |
| 1 | 31 dicembre 2008: blocco del lettore, causa e istruzioni | Nota Microsoft; Digital Trends per «mezzogiorno GMT» e l'estensione mondiale | VERIFICATO |
| 2 | Il ciclo che si ferma a 366 | Princeton CITP, leancrew. L'attribuzione al driver viene dalla rete, e la nota lo dice | VERIFICATO, attribuzione esclusa |
| 3 | 2008 primo anno bisestile del lettore | leancrew: nel 2004 non esisteva ancora | VERIFICATO |
| 4 | 12.054 giorni, 9 blocchi, meno di 3 ms | Eseguito cinque volte: 2,3-2,6 ms | VERIFICATO |
| 5 | Trenta giorni di attesa in pochi millisecondi con `FakeTimeProvider` | Eseguito sei volte (1-3 ms) dal sorgente ufficiale (dotnet/extensions 69efda2). NuGet qui non si apre: proprietà `AutoAdvanceAmount` semplificata e classe interna `Throw` riscritta Codice in `docs/snippet-per-testare-il-futuro-fake/`, aggiunto dopo la revisione automatica della PR #90 | VERIFICATO sul sorgente; con il pacchetto NuGet NON ESEGUITO |
| 6 | Ogni prova vede un errore che le altre due non vedono | Eseguito: sempre falso, `<=`, `!=` | VERIFICATO |
| 7 | Roma 01:00, Tokyo 09:00, New York 19:00 del 31 | Eseguito | VERIFICATO |
| 8 | 9 luglio 1522, mercoledì e giovedì | Pigafetta, testo di Augsburg; Università di Utrecht. Un articolo di Focus parla delle Azzorre: il testo dice Santiago, Capo Verde | VERIFICATO |
| 9 | Secondo intercalare: durata negativa, 0,2% delle richieste DNS, 6:45 UTC | Resoconto di Cloudflare | VERIFICATO |
| 10 | −970 ms e 30 ms | Eseguito | VERIFICATO |
| 11 | `Clock` in Java, `Instant` in Rust, errore E0308 | Tutorial Oracle; documentazione Rust; compilato con rustc 1.100.1 | VERIFICATO |
| 12 | 1858, il taglio, differenza «inessenziale» | Dedekind, trad. Beman: prefazione, par. III e IV. Nel IV parla di numeri razionali, e la nota lo dice | VERIFICATO |
| 13 | Cardinalità | Un intervallo ha $\mathfrak{c}$ punti; le funzioni dalla retta a {sì, no} sono $2^{\mathfrak{c}}$ | DIMOSTRABILE |

Il paragone fra scadenza e taglio di Dedekind è dell'articolo, non delle fonti.

## 3. Passata stop-slop

I punteggi sono giudizi sulla griglia della skill (sotto 35/50 si riscrive), non misure.

| | Directness | Rhythm | Trust | Authenticity | Density | Totale |
| --- | --- | --- | --- | --- | --- | --- |
| Post di partenza | 7 | 7 | 7 | 6 | 8 | **35/50** |
| Articolo | 9 | 8 | 9 | 8 | 8 | **42/50** |

Trattini lunghi 0, avverbi in -mente da 3 a 0. Tolti «Attenzione:», «Il beneficio atteso è», la chiusa «possiamo trattarlo come tale». Lasciata la frase secca «La cura, in pratica, era domani».

## 4. Prove sul sito

Con `draft: false` in locale: `check-post-assets` OK, build di 25 pagine, `check-dist` OK, `npm test` 171 su 171, contrasti OK. Tre temi a 1280 e 390 px: nessuna immagine rotta, nessuna barra orizzontale, nessun errore in console. Test Playwright non eseguiti in locale.

## 5. Decisioni dell'autore, 1 gennaio 2027

- [x] Frasi in prima persona: approvate come sono.
- [x] Vignetta: confermata come generata con IA. La nota nell'articolo lo dichiara già.
- [x] PODD 02: tolto dal calendario. Il 4 febbraio resta libero.
- [x] Legami approvati: `il-test-che-puo-fallire` (`cita`) e il concetto `potenza-del-continuo`.
- [x] `draft: false` e merge, con i test sistemati nella stessa PR (capitolo 7). Il sito resta offline.

## 6. Reperto: il quattordicesimo articolo ferma sei test di Home ed Esplora

Con `draft: false` il workflow *Update visual references* si ferma con 507 test passati e 6 falliti ([run 53157689785](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/53157689785)) e non salva i riferimenti. Rifatti in locale in tre varianti: in bozza passano tutti; pubblicato senza legami ne falliscono 5; pubblicato con i legami approvati, 6. Nessuno riguarda il testo o le figure. Codice e test sono della sessione tecnica (CLAUDE.md, regola 10), quindi qui non sono toccati.

| Test | Che cosa succede | Natura |
| --- | --- | --- |
| RV31E-5 | I giri nella mappa superano il limite di passi di `simpleCycles` e il conteggio non è più esatto. La pagina lo prevede e scrive «almeno»; il test pretende il numero esatto | Test da aggiornare, o limite da alzare |
| RV31D-1 | Con la leva dei passi il terzo cubo si sposta di 14,9 px invece di 15 (14,3 senza legami) | Soglia legata alla mappa |
| F4c-1, tre temi | In Home, dopo la scelta del cubo precedente, il cubo 8 (contando da 0) non ha un punto cliccabile: è coperto dai vicini. Con la tastiera si sceglie | Limite vero per chi usa il mouse, da valutare |
| F4c-15 | In Esplora, scelto «Lo stesso fiume», «Il test che deve poter fallire» è coperto. Succede solo con i legami nuovi | Come sopra |

Quando i sei test sono a posto: `draft: false`, messaggio di commit con `[visual-refs]`, poi CI.

## 7. Come sono stati sistemati i sei test, 1 gennaio 2027

Su richiesta dell'autore («i test falli tu qui»). La diagnosi del capitolo 6 va corretta: i cubi coperti non sono un difetto nuovo del sito.

| Test | Che cosa era | Correzione |
| --- | --- | --- |
| RV31E-5 | La pagina dice «almeno» oltre il limite, come deciso in RV31E-D5 | Cambia il test: «almeno» solo oltre il limite, e un numero minore del totale vero (142.854) |
| RV31D-1 | 14,9 px contro 15 | Cambia il sito: la scala delle altezze passa da 240 a 260, la soglia resta 15. Ora 16,2 px |
| F4c-1, tre temi | In Home un cubo scelto può coprirne altri, e succedeva già prima | Cambia il test: torna alla «Vista d'insieme», come un lettore. Una prova nuova controlla che da lì si possano premere tutti |
| F4c-15 | Il cubo sta sotto il pannello delle leve, che il test apre e il lettore trova chiuso | Cambia il test: ruota la mappa con i comandi della vista |

Riferimenti ai reperti: RV31D-F9, RV31E-F7 e la nota del 1 gennaio in `F4c-ui-revamp.md`.
