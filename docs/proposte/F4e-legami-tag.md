# Proposta F4e-14 · Legami e tag degli articoli pubblicati

Stato: **PROPOSTA, da approvare dall'autore** (2026-12-08). Non è applicato niente finché l'autore non approva, voce per voce.
Metodo: ho letto le 9 voci pubblicate in `src/content/posts/` e ho cercato i rimandi espliciti tra articoli (link `/p/…`, citazioni di titoli) e i concetti in comune. Ogni voce riporta la frase del testo che la giustifica, con file e riga. Non ho inventato relazioni: quelle del gruppo B sono una mia lettura e le segnalo come tali.

Tipi di legame disponibili (schema): `cita`, `estende`, `analogo`, `contraddice`, `applica`.

## A · Legami già scritti nel testo (rimandi espliciti)

| # | Da | A | Tipo | Frase che lo giustifica | Stato attuale |
|---|---|---|---|---|---|
| A1 | p-uguale-np | riemann-e-le-macchine | `cita` | «Levent Alpöge ha pubblicato con Claude la dimostrazione dell'ipotesi di Riemann […] (ne ho scritto in *Riemann e le macchine*)» (`p-uguale-np.md:20`) | **manca**: da aggiungere |
| A2 | lo-stesso-fiume | il-vuoto-ha-un-brutto-carattere | `cita` | «È la *verità vacua* di cui parlavo ne [Il vuoto ha un brutto carattere](/p/il-vuoto-ha-un-brutto-carattere/)» (`lo-stesso-fiume.md:86`) | presente: da confermare |

## B · Legami di lettura (decide l'autore)

| # | Da | A | Tipo proposto | Frasi che lo giustificano | Stato attuale |
|---|---|---|---|---|---|
| B1 | il-test-che-puo-fallire | il-terzo-mondo | `analogo` | Test: «Karl Popper […] sostiene che le teorie scientifiche si riconoscono perché implicano previsioni che future osservazioni potrebbero rivelare false» (`il-test-che-puo-fallire.md:35`). Terzo mondo: «Il filosofo Karl Popper divideva la realtà in tre "mondi" […]» (`il-terzo-mondo.md:69`). Popper è in entrambi, ma con due idee diverse (falsificabilità / tre mondi): `analogo` è debole, va confermato o tolto. | presente: da confermare |
| B2 | p-uguale-np | il-terzo-mondo | `analogo` | P = NP: «Claude ha ricombinato il passato in un modo che nessuno aveva trovato, senza inventare una matematica aliena» (`p-uguale-np.md:275`). Terzo mondo: «Un modello che impara da tutta la musica già scritta tende a restituire la risposta media […] a una macchina servirebbe un vincolo suo, qualcosa che la costringa a inventare invece di ricordare» (`il-terzo-mondo.md:64`). Stessa domanda (la macchina ricombina o inventa?) in due campi. | assente |
| B3 | p-uguale-np | riemann-e-le-macchine | (oltre a A1) nessun secondo legame: il parallelo «come in teoria dei numeri si cominciava con "assumendo l'ipotesi di Riemann…"» (`p-uguale-np.md:131`) rafforza A1, non ne crea un altro | — | — |

Non propongo altri legami: tra «Legami che non possono esistere» e «Il bottone dell'ascensore» (entrambi backend C#) non ho trovato una frase che li colleghi; il legame verrebbe solo dai tag in comune, che la mappa mostra già come «linea tenue».

## C · Tag

Regola seguita: un tag si propone solo se l'argomento ha nel testo una sezione o un passaggio esplicito. I tag esistenti restano tutti; nessuna rimozione proposta.

| # | Articolo | Tag da aggiungere | Frase che lo giustifica |
|---|---|---|---|
| C1 | il-bottone-dellascensore | `Java`, `Rust` | «Gli esempi in Java e Rust sono stati compilati ed eseguiti (OpenJDK 21, rustc 1.97)» (`il-bottone-dellascensore.md:124`); blocchi di codice: 2 `java`, 1 `rust`. Allinea la serie «il trucco sul tavolo» (gli altri due articoli hanno già C#, Java, Rust). |
| C2 | il-terzo-mondo | `intelligenza artificiale` | Sezione «8. Un ponte fragile verso le macchine di oggi»: «Allora provo la domanda fino in fondo: un'AI potrebbe scrivere "World Three"?» (`il-terzo-mondo.md:62`) |
| C3 | il-terzo-mondo | `Popper` | «Il filosofo Karl Popper divideva la realtà in tre "mondi"» (`il-terzo-mondo.md:69`); Popper è tra le fonti. Rende visibile in mappa il legame B1. |
| C4 | il-vuoto-ha-un-brutto-carattere | `verità vacua` | «Ho scoperto poi che in logica esiste una cosa chiamata *verità vacua*» (`il-vuoto-ha-un-brutto-carattere.md:50`). È il tag con cui «Lo stesso fiume» lo cita (A2). |
| C5 | p-uguale-np | `Lean` | «Il 2026 ha portato un linguaggio nuovo, **Lean**. Ti dà certezze indipendenti dalla fiducia nell'autore, e ci ha dato l'ipotesi di Riemann» (`p-uguale-np.md:295`) |
| C6 | riemann-e-le-macchine | `Lean` | «La dimostrazione esiste solo come codice: circa 17 milioni di righe che un computer ha controllato una per una» (`riemann-e-le-macchine.md:14`); «Lean FRO e Mathlib Initiative […] hanno certificato insieme enunciato e dimostrazione» (`riemann-e-le-macchine.md:112`) |
| C7 | riemann-e-le-macchine | `Claude` | Il tag non esiste ancora sul sito. Proposto solo se l'autore vuole un tag per l'IA specifica: «Levent Alpöge […] ha annunciato di aver dimostrato l'ipotesi di Riemann lavorando insieme a Claude» (`riemann-e-le-macchine.md:13`). Senza approvazione esplicita resta fuori. |

Nessuna proposta per «Un giro completo» e «Legami che non possono esistere»: i loro tag coprono già le sezioni, e non hanno rimandi ad altri articoli.

## Dopo l'approvazione (F4e-15)
Applico solo le voci approvate (frontmatter `relates:` e `tags:`), rifaccio le misure della mappa di Esplora (PageRank, gruppi, ponti) e le registro come reperto datato nella ROADMAP, con il prima e il dopo.

## Esito (2026-12-08)
Approvata dall'autore: «Approvo i legami e tags.» Applicate tutte le voci (A1, A2, B1, B2, C1–C7). Misure della mappa prima e dopo: reperto F4e-F8 in `docs/spec/F4e-author-fixes-1208.md`.
