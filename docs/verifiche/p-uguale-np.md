# Checklist di revisione: P = NP

Le affermazioni sono divise per grado di rischio. Accanto a ognuna trovi la sezione del saggio e dove verificarla. I link completi sono nella sezione Fonti del saggio.

## A. Notizia in evoluzione: ricontrollare il giorno della pubblicazione

Il saggio fotografa la situazione al 4 dicembre 2026. Al 5 dicembre nessuna fonte ha ancora detto quale algoritmo riguardino le scoperte segnalate alla NSA, ma la storia si muove ogni giorno.

- [ ] **Sez. 5.** Le scoperte segnalate alla NSA restano senza nome: nessun algoritmo, nessuna azienda, nessun metodo. Se nel frattempo escono dettagli, va riscritto il paragrafo "I fatti noti sono pochi" e va aggiornata la frase "RSA manca dall'elenco". *(The Record, SecureWorld, The Hacker News)*
- [ ] **Sez. 5.** L'elenco degli algoritmi da inventariare della NSA: DSA, EdDSA, curve diverse da P-384/P-521, vecchi gruppi DH, pairing; RSA assente. *(SecureWorld)*
- [ ] **Sez. 5.** Le otto aziende firmatarie la sera del 2 dicembre. *(SecureWorld)*
- [ ] **Sez. 5.** Mozilla dice di non essere stata informata; il direttore tecnico dell'NCSC conferma la scoperta senza descriverla. *(The Record)*
- [ ] **Sez. 5.** Il gruppo esterno che ha esaminato gli articoli Anthropic sui reticoli si chiama Cryptography Incident Review Group (CIRG). Il saggio scrive "un gruppo indipendente di 21 crittografi": verifica il numero ed eventualmente aggiungi il nome. *(Defense One, CIO.com)*
- [ ] **Sez. 4 e 6.** Lo stato di P contro NP resta "aperto" per il Clay Institute e su pequalnp.com.
- [ ] **Sez. 4.** Lo stato della revisione umana delle confutazioni dell'ETH e delle dimostrazioni di VP ≠ VNP: se qualcuno ha trovato un errore, il saggio va corretto.

## B. Fatti del 2026: verificare su fonte primaria

- [ ] **Sez. 4.** Date dell'ETH: annuncio OpenAI il 26 ottobre, Anthropic poche ore dopo, nucleo dell'algoritmo trovato il 16 ottobre, revisione guidata da Impagliazzo, Paturi e Williams. *(TechCrunch 27/10, Let's Data Science)*
- [ ] **Sez. 4.** Bound 2^(n·log log n/√log n) a meno di costanti. *(DataCamp)*
- [ ] **Sez. 4.** "Batte la forza bruta solo oltre un numero di variabili privo di senso fisico". Viene da una sola analisi: trovane una seconda o attenua la frase.
- [ ] **Sez. 4.** Strassle e Subercaseaux, simulazione subesponenziale delle macchine non deterministiche. *(arXiv:2611.11832)*
- [ ] **Sez. 4.** VP ≠ VNP il 23 novembre; quella di Anthropic non era stata controllata da nessun matematico al rilascio. *(AppleScoop, Kingy tracker)*
- [ ] **Sez. 4.** Aaronson passa dal 95% al 96% il 24 novembre. La frase di Fortnow a giugno, "né da un uomo né da una macchina", è tra virgolette: serve la fonte esatta.
- [ ] **Sez. 4.** Il post di Justin Perry il 25 novembre, oltre 1,5 milioni di visualizzazioni, smentito due giorni dopo. *(CellCog)*
- [ ] **Sez. 2.** Il limite inferiore 9/4 per la moltiplicazione di matrici rivendicato da OpenAI, "in un modello aritmetico esatto". Controlla la formulazione esatta del modello.
- [ ] **Sez. 3.** Aaronson il 27 novembre: P ≠ NP necessario ma non sufficiente per la crittografia.
- [ ] **Sez. 5.** La tabella dei qubit: 20 M (Gidney-Ekerå 2019), < 1 M (Gidney 2025), < 100k (Iceberg "Pinnacle", febbraio 2026), circa 10k atomi (Cain et al., marzo 2026), 22.593 cat qubit in 3,14 giorni (Alice & Bob, ottobre 2026), con bit-flip "circa una volta al secolo". *(PostQuantum.com, Quantum Nature)*
- [ ] **Sez. 5.** RSA-896 fattorizzato a settembre con CADO-NFS portato su GPU con l'aiuto di Claude; nessun RSA-2048 fattorizzato al 30 novembre. *(Eren Ünalsan)*
- [ ] **Sez. 8.** Askianakis, arXiv:2612.00887: 58 passaggi, ognuno con almeno una tecnica già documentata.
- [ ] **Sez. 1, Prima la data.** Certificazione Lean FRO e Mathlib dell'ipotesi di Riemann, 21 novembre. *(Scientific American)*

## C. Fatti storici scritti a memoria: in questa sessione non li ho verificati sul web

Sono noti e li considero solidi, ma non ho controllato la fonte durante la stesura.

- [ ] **Sez. 1.** Lettera di Gödel a von Neumann, 20 marzo 1956; ritrovata alla fine degli anni '80.
- [ ] **Sez. 1.** Cook 1971, Levin 1973, Karp 1972 con 21 problemi, Clay 2000.
- [ ] **Sez. 2.** Kolmogorov e Karatsuba, 1960: "meno di una settimana", 23 anni, Karatsuba che scopre l'articolo dagli estratti. Sono dettagli aneddotici, tenuti volutamente come "si racconta".
- [ ] **Sez. 2.** Bentley, Haken e Saxe 1980; Strassen 1969; tesi di Cobham ed Edmonds 1965.
- [ ] **Sez. 3.** Knuth sospetta P = NP in forma non costruttiva. Sondaggio Gasarch 2019, 88% per P ≠ NP.
- [ ] **Sez. 3.** Impagliazzo, *A personal view of average-case complexity*, 1995, i cinque mondi.
- [ ] **Sez. 6.** Frase di Aaronson su Mozart, **citata a memoria e segnalata come tale nel testo**. Recuperare la formulazione esatta (blog Shtetl-Optimized, 2006) oppure lasciare la parafrasi.
- [ ] **Sez. 7.** Sweeney: 1997, liste elettorali di Cambridge per 20 dollari, governatore Weld, 87%.
- [ ] **Sez. 7.** Dual_EC_DRBG: documenti Snowden 2013, ritiro del NIST nel 2014.
- [ ] **Sez. 7.** Clifford Cocks, GCHQ 1973, declassificato nel 1997.
- [ ] **Sez. 8.** Russell, il pollo induttivista, *The Problems of Philosophy*, 1912.
- [ ] **Sez. 8.** Soglia di 3-SAT casuale intorno a 4,27 (valore empirico noto in letteratura).
- [ ] **Sez. 9.** Baker, Gill e Solovay 1975; Razborov e Rudich 1994; Aaronson e Wigderson 2008.

## D. Numeri calcolati (verificati con script)

- [x] Tempi della tabella della sezione 2 a 10⁹ operazioni al secondo; 2¹⁰⁰ ns ≈ 4,0·10¹³ anni ≈ 2.900 volte l'età dell'universo (13,8 miliardi di anni); 2¹⁰⁰⁰ ns ≈ 3·3,4·10²⁸⁴ anni.
- [x] Frazioni dell'esponente ETH senza costanti: 71% (10⁶), 56% (10²⁰), 36% (10¹⁰⁰).
- [x] log₂3 ≈ 1,585; log₂7 ≈ 2,807.
- [x] Tabella 3-SAT della sezione 8: corrisponde a `riproducibilita/sat.json`, n = 150.

## E. Forma

- [ ] Rileggi le due frasi lasciate volutamente "da citazione" (sez. 9: "La sicurezza dei lucchetti impedisce di dimostrare che i lucchetti sono sicuri"; coda). Decidi se tenerle.
- [ ] Il saggio dà del tu al lettore, come *Legami che non possono esistere*. Verifica che il tono sia coerente con *Riemann e le macchine*, a cui il testo rimanda.
- [ ] LinkedIn: decidi fra la frase su Razborov e Rudich con un soggetto che agisce (attuale) e quella d'effetto ("La sicurezza dei lucchetti nasconde la prova della propria esistenza").
- [ ] Apri l'HTML su telefono: le tabelle scorrono in orizzontale, le figure si ridimensionano.


## Reperti del 2026-12-08 (aggiunti, la cronologia sopra non si riscrive)

- **Correzione numerica.** La riga n=1000 della tabella indicava 10²⁷⁵ anni e figurava come verificata. Ricalcolo: 2¹⁰⁰⁰ / 10⁹ operazioni al secondo = 3,4·10²⁸⁴ anni. Corretti tabella e voce sopra.
- **Lean sull'ETH.** Fonte letta: OpenAI scrive che la propria dimostrazione è stata verificata in Lean. Per Anthropic e per la guida della revisione umana (Impagliazzo, Paturi, Williams) non ho trovato conferme: affermazioni rimosse.
- **NCSC.** La frase «la scoperta esiste ed è valida» non trova riscontro nella dichiarazione dell'NCSC letta (riguarda gli articoli sui reticoli, secondo cui ML-KEM e ML-DSA non sono minacciati). Rimossa.
- **NSA, 2 dicembre.** Il testo dice «responsibly disclose», non «in privato». Corretto.
- **Dichiarazione congiunta delle aziende.** Fonte letta: un commento sul blog di Aaronson la cita; il numero di frasi non è verificato. Rimossa la precisazione.
- **Dual_EC_DRBG.** NIST: tolto dalla bozza il 21 aprile 2014, dalla versione definitiva il 25 giugno 2015.
- **Gasarch.** Verificato: 109 su 124 (88%), sondaggio pubblicato nel 2019.
- **Blocco A, da rileggere il giorno della pubblicazione.** Il 5 dicembre OpenAI e Anthropic hanno pubblicato una dichiarazione congiunta sulle nuove debolezze crittografiche (da Aaronson, fonte di seconda mano). Il testo è aggiornato fino a quel punto.

## Reperti del 2026-12-27 (revisione testi, voce N8; aggiunti)

- **«21 crittografi».** Fonte letta: [cirg.org](https://cirg.org/) elenca 21 membri del *Cryptography Incident Review Group*, «in a personal capacity». La dichiarazione [Initial Assessment of Anthropic's Findings on Lattice Cryptography](https://cirg.org/statements/1/), 30 novembre 2026, definisce «galactic» la scala dell'attacco e dice che Anthropic aveva condiviso i risultati «with several of us» il 16 novembre. Confermato.
- **Cloudflare.** Fonte letta: [Post-quantum cryptography is still safe](https://blog.cloudflare.com/pq-is-still-safe/), 1 dicembre 2026 (Aumasson, Galicer, Patton, Westerbaan): «Anthropic's results don't indicate a fundamental flaw in ML-KEM or ML-DSA». Confermato. Nota: il post è del giorno dopo, mentre il paragrafo è datato lunedì 30 novembre.
