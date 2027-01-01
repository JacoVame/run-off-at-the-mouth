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

## 5. Per l'autore

- [ ] Frasi in prima persona scritte per te: «Gli ho chiesto di aspettare trenta giorni», «sono tornato dal lettore musicale», «ho sabotato la regola», «Ho rifatto la scena in piccolo», «Il mio, nella prima versione».
- [ ] La vignetta è dichiarata come generata con IA: lo deduco dal prompt nel pacchetto. Confermare.
- [ ] PODD 02: propongo di toglierlo dal calendario, perché questo articolo lo copre.
- [ ] Legami, lasciati vuoti. Propongo `il-test-che-puo-fallire` (`cita`, il link è nel capitolo 3) e il concetto `potenza-del-continuo`.
- [ ] `draft: false`, poi *Update visual references* in CI.
