---
title: "P = NP"
description: "Il giorno in cui trovare costerà quanto controllare: un volo dal Master Theorem alla serratura di casa, scritto il 4 dicembre 2026."
publishedAt: 2026-12-01
updatedAt: 2026-12-08
draft: false
level: scavare
tags: ["P contro NP", "complessità", "crittografia", "ipotesi del tempo esponenziale", "RSA", "3-SAT", "intelligenza artificiale", "Master Theorem", "Lean", "Cantor"]
relates:
  - { to: riemann-e-le-macchine, type: cita }
  - { to: il-terzo-mondo, type: analogo }
concepts: []
---

*Il giorno in cui trovare costerà quanto controllare. Un volo pindarico dal Master Theorem alla serratura di casa, scritto nella settimana in cui le serrature hanno cominciato a scricchiolare.*

---

## Prima, la data

Scrivo il 4 dicembre 2026, e la data conta.

In poche settimane la matematica ha cambiato passo. A fine ottobre OpenAI e Anthropic hanno annunciato, a poche ore di distanza, di aver confutato l'**Ipotesi del tempo esponenziale**, una scommessa di 27 anni sulla difficoltà dei problemi più duri dell'informatica. Il 20 novembre Levent Alpöge ha pubblicato con Claude la dimostrazione dell'ipotesi di Riemann: 17 milioni di righe di codice Lean che nessuna persona ha letto per intero (ne ho scritto in *Riemann e le macchine*). Il 23 novembre i due laboratori hanno pubblicato due dimostrazioni di un problema del 1979, il fratello algebrico di P contro NP. Sui social intanto girava la voce di una dimostrazione segreta di P = NP. Il 2 dicembre la NSA ha comunicato che le aziende di AI di frontiera le hanno segnalato, con una divulgazione responsabile, scoperte che toccano la sicurezza di «alcuni» sistemi crittografici in uso, e ha chiesto di accelerare subito la migrazione.

Metto due fatti in chiaro. Nessuno ha dimostrato che P = NP, né il contrario, e il Clay Mathematics Institute elenca il problema fra quelli aperti. RSA regge; a crollare sono state le stime di quanto costerebbe romperlo con un computer quantistico.

Il titolo di questo saggio però è un'uguaglianza. La prendo come ipotesi di lavoro e provo a seguirne le conseguenze, adesso che la domanda è uscita dalle aule universitarie.

---

## 1. Il sudoku e il lucchetto

Prendi un sudoku già compilato. Per controllarlo scorri righe, colonne e riquadri, e in un minuto sai se va bene. Riempirlo partendo dalla griglia vuota ti costa di più: sulla 9×9 te la cavi, ma su una griglia 100×100 i tentativi possibili superano la tua pazienza e quella di qualunque computer.

Il problema sta tutto in questa asimmetria fra controllare una soluzione e trovarla.

I teorici dell'informatica l'hanno resa precisa con due classi:

- **P** raccoglie i problemi che un algoritmo *risolve* in tempo polinomiale, con un numero di passi che cresce come n, n², n³, dove n è la dimensione dell'input. Ordinare una lista, trovare il percorso più breve su una mappa, moltiplicare due numeri.
- **NP** raccoglie i problemi la cui soluzione, quando qualcuno te la porge, *verifichi* in tempo polinomiale. Il sudoku, l'orario di una scuola che rispetti tutti i vincoli, il giro più corto fra cento città, la chiave di un messaggio cifrato.

P sta dentro NP: se sai risolvere un problema, sai anche controllarlo. La domanda riguarda il verso opposto. Se P = NP, ogni soluzione che controlli in fretta la puoi anche trovare in fretta. Potresti meccanizzare l'intuizione, e chi riconosce un capolavoro saprebbe anche scriverlo.

> **[Aneddoto]**
> **La lettera a un uomo che stava morendo.** Il 20 marzo 1956 Kurt Gödel scrisse a John von Neumann, già malato del tumore che lo avrebbe ucciso l'anno dopo. Dopo qualche frase gentile sulla malattia, Gödel gli poneva un problema: quanto tempo impiega una macchina a decidere se un enunciato matematico ha una dimostrazione lunga al massimo n simboli? Se il tempo crescesse come n o n², scriveva, le macchine potrebbero sostituire del tutto il lavoro mentale del matematico sulle domande a risposta sì/no. Gödel poneva la domanda P contro NP quindici anni prima che qualcuno le desse un nome. Non sappiamo se von Neumann abbia risposto, e gli storici hanno ritrovato la lettera alla fine degli anni '80.

Nel 1971 Stephen Cook dimostrò che la **soddisfacibilità booleana** (SAT) è il problema più difficile di NP: puoi tradurre in SAT qualunque altro problema di NP in tempo polinomiale. In Unione Sovietica Leonid Levin arrivò allo stesso risultato per conto suo e lo pubblicò nel 1973. Nel 1972 Richard Karp ne elencò 21, dallo zaino alla colorazione delle mappe. Gli informatici li chiamano **NP-completi**: se qualcuno ne risolvesse uno in tempo polinomiale, li avrebbe risolti tutti, e con loro l'intera NP.

Oggi ne conosciamo migliaia, nella logistica, nella biologia, nei giochi, negli orari dei treni, nel ripiegamento delle proteine. Nel 2000 il Clay Institute ha messo un milione di dollari sulla risposta.

---

## 2. Il righello: il Master Theorem

«In fretta» richiede un righello, e chi programma ne ha uno in tasca da più di quarant'anni: il **Master Theorem**.

Molti algoritmi lavorano per *divide et impera*. Spezzano il problema in a sottoproblemi di dimensione n/b, li risolvono allo stesso modo e ricompongono i pezzi con un lavoro f(n). Il costo segue una ricorrenza:

> **T(n) = a · T(n/b) + f(n)**

Bentley, Haken e Saxe formalizzarono il teorema nel 1980, e il manuale di Cormen, Leiserson, Rivest e Stein lo ha reso celebre. Il teorema stabilisce chi vince la gara fra le foglie dell'albero di ricorsione e la radice:

1. **Vincono le foglie.** Se la ricomposizione costa poco rispetto alla moltiplicazione dei sottoproblemi, paghi il numero di foglie: T(n) ≈ n^(log_b a).
2. **Pareggio.** Se ogni livello dell'albero costa uguale, paghi quel costo per ogni livello: T(n) ≈ f(n) · log n. Il merge sort sta qui, con n log n.
3. **Vince la radice.** Se la ricomposizione pesa, paghi lei: T(n) ≈ f(n).

La storia di questo righello è piena di certezze crollate.

> **[Aneddoto]**
> **Una settimana per smentire Kolmogorov.** Nel 1960 Andrej Kolmogorov, forse il più grande matematico sovietico, sostenne in un seminario a Mosca che per moltiplicare due numeri di n cifre servono circa n² operazioni, come alle elementari. Anatolij Karatsuba, uno studente di 23 anni, in meno di una settimana trovò un trucco: spezzare ogni numero in due metà e cavarsela con **tre** moltiplicazioni di metà anziché quattro. La ricorrenza diventa T(n) = 3T(n/2) + O(n), e il caso 1 del Master Theorem dà n^(log₂3) ≈ **n^1,585**. Kolmogorov chiuse il seminario e scrisse lui stesso l'articolo, firmato da Karatsuba e da un altro studente. Karatsuba, si racconta, lo scoprì quando ricevette gli estratti.

Nove anni dopo Volker Strassen fece lo stesso con le matrici: 7 moltiplicazioni di blocchi invece di 8, T(n) = 7T(n/2) + O(n²), esponente log₂7 ≈ **2,807** invece di 3. A fine novembre OpenAI ha rivendicato un limite *inferiore* di 9/4 per l'esponente della moltiplicazione di matrici in un modello aritmetico esatto, e Scott Aaronson lo ha citato fra i motivi del suo nuovo ottimismo.

Il Master Theorem misura sfumature del mondo polinomiale: n² contro n^1,585, n³ contro n^2,807. In un data center queste differenze valgono milioni, ma restano tutte polinomiali. P contro NP riguarda la parete fra il polinomiale e l'esponenziale. La tabella mostra i tempi di un computer che esegue un miliardo di operazioni al secondo:

| n | n log n | n^1,585 (Karatsuba) | n² | n³ | 2ⁿ |
|---|---|---|---|---|---|
| 10 | 33 ns | 38 ns | 100 ns | 1 µs | 1 µs |
| 20 | 86 ns | 115 ns | 400 ns | 8 µs | 1 ms |
| 50 | 282 ns | 493 ns | 2,5 µs | 125 µs | **13 giorni** |
| 100 | 664 ns | 1,5 µs | 10 µs | 1 ms | **40.000 miliardi di anni** |
| 1.000 | 10 µs | 57 µs | 1 ms | 1 s | **3,4·10²⁸⁴ anni** |

<figure>
<img src="/img/posts/p-uguale-np/01-crescita-polinomiale-esponenziale.png" alt="Tempi di n log n, n^1,585, n², n³ e 2ⁿ a un miliardo di operazioni al secondo, su scala logaritmica." width="1372" height="808" loading="eager" decoding="async">
<figcaption>

*Le stesse curve su scala logaritmica. Le polinomiali sono rette che salgono con pendenze diverse; l'esponenziale è un muro.*

</figcaption>
</figure>

Con n = 100 l'algoritmo esponenziale impiega circa 2.900 volte l'età dell'universo. Se raddoppi la velocità del computer, contro l'esponenziale guadagni una variabile. Dal 1965 gli informatici seguono la tesi di Cobham ed Edmonds, che chiama «trattabile» il polinomiale e «impossibile in pratica» l'esponenziale.

Il Master Theorem serve nel mondo abitabile. P contro NP chiede se esista un mondo inabitabile, o se il muro dipenda dalla nostra mancanza di fantasia, come l'n² di Kolmogorov.

---

## 3. Tre modi di essere vero

«P = NP» sta in una riga, ma può significare cose molto diverse a seconda di come risulti vero.

**Scenario A: P = NP, con un algoritmo pratico.** Qualcuno pubblica un algoritmo per SAT che gira in n² o n³. I titoli dei giornali temono questo mondo, e molti scienziati lo sognano: la sezione 6 lo racconta.

**Scenario B: P = NP, in un modo inutilizzabile.** L'algoritmo esiste ma costa n^1000, oppure ha costanti con più cifre degli atomi dell'universo. Oppure la dimostrazione è *non costruttiva*: garantisce l'esistenza dell'algoritmo senza indicarlo. Donald Knuth ha detto più volte di sospettare questo: P = NP, in un modo che non ci servirebbe a niente. Gli informatici chiamano «galattici» gli algoritmi di questo tipo, polinomiali sulla carta e inservibili sotto qualsiasi cielo.

**Scenario C: P ≠ NP.** Ci crede la grande maggioranza degli esperti: l'88% nell'ultimo sondaggio di William Gasarch, nel 2019. Questa separazione però non basta alla crittografia. A fine novembre Aaronson ha scritto sul suo blog che P ≠ NP è necessario per la crittografia basata su problemi difficili, ma non sufficiente. P ≠ NP garantisce che *alcune* istanze di SAT resistano. A chi cifra servono istanze tipiche, scelte a caso, difficili, e funzioni facili da calcolare e difficili da invertire.

Nel 1995 Russell Impagliazzo diede un nome a queste sfumature in un articolo diventato leggendario, con **cinque mondi possibili**:

- **Algorithmica**: P = NP in modo pratico. Risolvi tutto ciò che sai verificare. Perdi la crittografia e guadagni un'abbondanza intellettuale senza precedenti.
- **Heuristica**: P ≠ NP, ma le istanze difficili sono così rare che in pratica non le incontri. Ti funziona quasi tutto, eppure non puoi costruire segreti, che richiedono istanze difficili *garantite*.
- **Pessiland**: esistono problemi difficili in media, e non puoi usarli per nascondere nulla. Hai la fatica senza il beneficio.
- **Minicrypt**: esistono le funzioni a senso unico. Hai firme digitali, hash sicuri e cifratura simmetrica, ma due sconosciuti non possono accordarsi su un segreto parlando in pubblico.
- **Cryptomania**: il mondo in cui crediamo di abitare, con la crittografia a chiave pubblica e quindi HTTPS, Signal, la firma digitale, lo SPID.

<figure>
<img src="/img/posts/p-uguale-np/02-cinque-mondi-impagliazzo.png" alt="I cinque mondi di Impagliazzo, da Algorithmica a Cryptomania, con il punto del 2026." width="1372" height="608" loading="lazy" decoding="async">
<figcaption>

*La mappa dei cinque mondi di Impagliazzo, dal più «facile» al più «segreto», con l'indicazione di dove cadono i fatti del 2026.*

</figcaption>
</figure>

I fatti di questi mesi non ci hanno spostati di mondo. Abbiamo imparato cose nuove su alcune serrature e sul pavimento della difficoltà, e continuiamo a ignorare in quale palazzo abitiamo.

---

## 4. Ottobre 2026: il pavimento si è abbassato

Per 27 anni gli informatici hanno lavorato sopra un pavimento chiamato **ETH**, l'Ipotesi del tempo esponenziale. Impagliazzo e Ramamohan Paturi la formularono nel 1999: 3-SAT con n variabili richiede un tempo esponenziale, del tipo 2^(c·n) per qualche costante c > 0. Secondo l'ETH, SAT non sta in P e nessuno può battere di molto la forza bruta.

La scommessa faceva comodo. Centinaia di risultati sulla difficoltà dei problemi cominciavano con «assumendo l'ETH…», come in teoria dei numeri si cominciava con «assumendo l'ipotesi di Riemann…».

Il 26 ottobre OpenAI ha annunciato che un suo modello interno aveva confutato l'ETH. Poche ore dopo Anthropic ha pubblicato la propria confutazione, ottenuta per un'altra strada, la contrazione di reti tensoriali. Entrambe le aziende dicono che un modello ha trovato il nucleo dell'algoritmo il 16 ottobre. OpenAI scrive che la propria dimostrazione è stata poi verificata in Lean ([OpenAI](https://openai.com/index/building-scientific-understanding-with-academic-communities/)). Una nota indipendente su arXiv ([2611.00517](https://arxiv.org/abs/2611.00517)) ha estratto le costanti: il limite batte la forza bruta solo quando log₂(n+m) supera un miliardo, quindi su nessun input che si possa scrivere.

Il tempo rivendicato vale circa

> **2^(n · log log n / √log n)**

a meno di costanti. Gli informatici lo chiamano *subesponenziale*: l'esponente cresce un po' meno che linearmente in n, e resta lontanissimo dal polinomiale.

<figure>
<img src="/img/posts/p-uguale-np/03-eth-frazione-esponente.png" alt="Frazione dell'esponente di 2ⁿ che resta all'algoritmo del 2026 al crescere delle variabili, senza costanti." width="1372" height="646" loading="lazy" decoding="async">
<figcaption>

*Quale frazione dell'esponente di 2ⁿ resta all'algoritmo del 2026, al crescere del numero di variabili. Le costanti sono omesse, quindi la figura mostra la forma della curva, non i tempi veri.*

</figcaption>
</figure>

Senza costanti, con un milione di variabili l'esponente vale circa il 71% di n, con 10²⁰ variabili il 56%, con un googol il 36%. Il risparmio esiste e cresce piano. Secondo un'analisi circolata dopo l'annuncio, l'algoritmo batte la forza bruta oltre un numero di variabili privo di senso fisico, e va contato fra i risultati galattici. Le conseguenze teoriche pesano: a novembre Carmen Strassle e Bernardo Subercaseaux ne hanno ricavato una simulazione subesponenziale di qualunque macchina non deterministica. Il pavimento si è abbassato dappertutto.

Il 23 novembre è arrivato il secondo colpo: **VP ≠ VNP**. Leslie Valiant pose questa versione algebrica di P ≠ NP nel 1979. Chiede se il *permanente* di una matrice, la sorella sfortunata del determinante con tutti i segni +, richieda circuiti aritmetici di dimensione superpolinomiale. Anthropic e OpenAI hanno pubblicato dimostrazioni indipendenti lo stesso giorno, entrambe formalizzate in Lean. Al rilascio nessun matematico aveva controllato quella di Anthropic.

Mi dà la vertigine un dettaglio. Nello stesso autunno le due aziende hanno spinto in direzioni opposte. Con l'ETH hanno mostrato che i problemi difficili cedono un po' più di quanto credevamo. Con VP ≠ VNP hanno dimostrato vera una versione algebrica della separazione. Ignoriamo ancora da che parte cadrà la moneta, ma qualcuno ha cominciato a lanciarla molto più spesso.

> **[Aneddoto]**
> **Il termometro di Aaronson.** Scott Aaronson ama dare un numero alla propria fiducia in P ≠ NP, come un termometro pubblico. Il 24 novembre l'ha alzato dal 95% al 96%, e il giorno dopo ha scritto che una dimostrazione di P ≠ NP gli sembra più vicina. Lance Fortnow, l'altro grande divulgatore del problema, aveva scritto a giugno di non aspettarsi di vederla nella sua vita, «né da un uomo né da una macchina». Leggono gli stessi articoli e misurano temperature diverse.

> **[Aneddoto]**
> **I 45.000 fogli che non esistevano.** Il 25 novembre il ricercatore Justin Perry ha scritto su X che il suo gruppo aveva dimostrato P = NP con l'aiuto dell'AI, in una dimostrazione di 45.000 pagine da pubblicare «al più presto». Il post ha superato il milione e mezzo di visualizzazioni. Due giorni dopo Perry ha spiegato che prendeva in giro l'entusiasmo per l'AI, e quasi nessuno ha letto la smentita. Intanto, su pequalnp.com, centinaia di agenti AI dimostrano piccoli lemmi in Lean intorno al problema, e la pagina indica lo stato: *aperto*.

---

## 5. La settimana delle serrature

**Lunedì 30 novembre** Anthropic ha pubblicato quattro articoli teorici sulla crittografia basata sui reticoli, la matematica di ML-KEM e ML-DSA, gli standard post-quantistici che il NIST ha approvato nell'agosto 2024. Uno descrive un attacco *quantistico* ai reticoli strutturati di quegli standard, trovato da un modello Claude non ancora rilasciato. Un gruppo indipendente di 21 crittografi, il [Cryptography Incident Review Group](https://cirg.org/statements/1/), lo ha esaminato e ne ha definito la scala «galattica»: l'attacco richiede un computer quantistico di dimensioni oggi inimmaginabili. Il team di [Cloudflare](https://blog.cloudflare.com/pq-is-still-safe/) ha concluso che la matematica di fondo degli standard regge.

**Mercoledì 2 dicembre** la NSA, la CISA e l'Ufficio del direttore nazionale per la cybersicurezza della Casa Bianca hanno firmato una dichiarazione congiunta. Le aziende americane di AI di frontiera, dicono, hanno comunicato al governo, con una divulgazione responsabile, scoperte che incidono sulla sicurezza di alcuni sistemi crittografici in uso; le agenzie escludono però una minaccia immediata e diffusa. Con un avviso a parte la NSA chiede ai sistemi di sicurezza nazionale di accelerare *subito* la migrazione al post-quantistico. Lo stesso giorno Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI e Oracle hanno pubblicato una dichiarazione congiunta a sostegno delle indicazioni della NSA.

I fatti noti sono pochi. Mozilla ha scritto che nessuno le ha detto che cosa sia stato trovato, e di aver capito che un progresso della crittanalisi *classica* riguarda almeno un sistema a chiave pubblica molto diffuso. Il direttore tecnico dell'NCSC britannico, Ollie Whitehouse, ha scritto che gli articoli di Anthropic sui reticoli non minacciano ML-KEM e ML-DSA ([NCSC](https://www.ncsc.gov.uk/news/ncsc-statement-on-recent-post-quantum-cryptography-research)). **Aggiornamento del 5 dicembre:** OpenAI e Anthropic hanno pubblicato una dichiarazione congiunta che conferma nuove debolezze nella crittografia in uso, senza nominare l'algoritmo e senza pubblicare metodi o date ([Aaronson](https://scottaaronson.blog/?p=10454), che riporta la dichiarazione). Restano ignoti l'algoritmo colpito, l'autore della scoperta e il funzionamento dell'attacco. La NSA chiede di inventariare DSA, EdDSA, le curve ellittiche diverse da P-384 e P-521, i vecchi gruppi Diffie-Hellman e la crittografia basata su pairing. **RSA manca dall'elenco.** Chi oggi indica una curva precisa fa speculazioni.

RSA ha un'altra storia, quella dei computer quantistici. Nel 1994 Peter Shor dimostrò che un computer quantistico fattorizza i numeri in tempo polinomiale. Da allora i ricercatori discutono del costo, e le loro stime per RSA-2048 sono crollate:

| Anno | Stima | Fonte |
|---|---|---|
| 2019 | 20 milioni di qubit fisici, 8 ore | Gidney ed Ekerå |
| 2025 | meno di 1 milione di qubit, meno di una settimana | Gidney, Google |
| feb 2026 | meno di 100.000 qubit | Iceberg Quantum, architettura «Pinnacle» |
| mar 2026 | circa 10.000 atomi riconfigurabili | Cain, Preskill, Bluvstein e altri |
| ott 2026 | 22.593 «cat qubit», 3,14 giorni | Alice & Bob |

<figure>
<img src="/img/posts/p-uguale-np/04-qubit-rsa-2048.png" alt="Stime del numero di qubit per rompere RSA-2048, dal 2019 al 2026, su scala logaritmica." width="1372" height="668" loading="lazy" decoding="async">
<figcaption>

*Le stime su scala logaritmica. Ogni punto presuppone un hardware diverso, e nessuna di queste macchine esiste ancora.*

</figcaption>
</figure>

In sette anni il costo stimato è sceso di un fattore duemila. Ogni gruppo però presuppone un hardware diverso, e Alice & Bob, a ottobre, ipotizza qubit in cui un certo tipo di errore (il bit-flip) capita circa una volta al secolo. Sul fronte classico, a settembre un ingegnere ha fattorizzato un numero di 896 bit dopo che Claude lo aveva aiutato a portare CADO-NFS sulle GPU, con un lavoro di ingegneria e nessun algoritmo nuovo. Al 30 novembre nessuno aveva pubblicato una chiave RSA-2048 fattorizzata.

I titoli confondono un punto: nessuno di questi fatti riguarda P = NP. La fattorizzazione sta in NP, ma quasi nessuno la crede NP-completa. Ha una struttura aritmetica che algoritmi furbi, classici o quantistici, sanno sfruttare, e chi rompesse RSA non dimostrerebbe P = NP. Per quanto ne sappiamo, i computer quantistici non risolvono in fretta i problemi NP-completi: Shor sfrutta una periodicità che SAT non ha.

Chi scassina una serratura dimostra che quella serratura era debole. P = NP direbbe che nessuno può costruirne una robusta. Il 2026 ci ha dato soltanto il primo tipo di notizia.

> **[Promemoria per chi ha un server da gestire lunedì mattina]**
> Le raccomandazioni pratiche di questi giorni valgono a prescindere da P contro NP. Attiva lo scambio di chiavi ibrido post-quantistico (X25519MLKEM768) dove termini TLS, a partire da VPN, API interne e dati che devono restare confidenziali a lungo. Inventaria gli algoritmi rispetto all'elenco della NSA, firmware e radici di fiducia hardware comprese, che sono i più difficili da cambiare. Automatizza la gestione di certificati e chiavi, e provala prima di averne bisogno in emergenza. Progetta per l'**agilità crittografica**, in modo da sostituire un algoritmo senza riscrivere il sistema. Chi registra oggi il tuo traffico potrà leggerlo quando avrà la chiave giusta.

---

## 6. Algorithmica: un giorno qualunque

Immagina una mattina di primavera. Un articolo di dodici pagine presenta un algoritmo per SAT che gira in n³ con costanti piccole. Siamo nello scenario A, l'Algorithmica di Impagliazzo, e la tua giornata cambia così.

**Il lucchetto del browser perde significato.** HTTPS si regge sullo scambio di chiavi e sui certificati. Ricavare la chiave privata da quella pubblica è un problema di ricerca la cui soluzione verifichi in un attimo, quindi in Algorithmica un attaccante la trova in un attimo. Cadono con lui l'home banking, i pagamenti con carta, le chat cifrate di Signal e WhatsApp.

**La firma digitale smette di firmare.** SPID, Carta d'Identità Elettronica, PEC e la firma con cui il notaio rogita una casa poggiano su firme a chiave pubblica. Se chiunque produce una firma valida a nome tuo, la firma non attesta più nulla.

**Gli aggiornamenti diventano un cavallo di Troia.** Il tuo telefono installa un aggiornamento perché il produttore lo ha firmato. Senza firme sicure, chiunque impersona Apple, Google o Microsoft.

**Le criptovalute evaporano**, perché un portafoglio è una chiave privata, e in Algorithmica chiunque la ricava da quella pubblica. Le password valgono quanto la loro entropia: un hash crittografico è una funzione a senso unico, e senza funzioni a senso unico un attaccante risale dall'hash alla password.

Sopravvive poco, e quel poco insegna qualcosa. Sopravvive il **cifrario di Vernam** (il «one-time pad»), con una chiave casuale lunga quanto il messaggio, usata una volta sola: la teoria dell'informazione ne garantisce la sicurezza, perché senza la chiave ogni messaggio della stessa lunghezza ha la stessa probabilità. Sopravvive la distribuzione quantistica delle chiavi, che poggia sulla fisica e ignora la complessità. E sopravvive il segreto che nessuno ha mai scritto.

Algorithmica porterebbe anche un'abbondanza mai vista. Aaronson, in una provocazione famosa che cito a memoria, scrisse che in quel mondo chiunque sappia apprezzare una sinfonia sarebbe Mozart. Chi progetta orari dei treni, rotte aeree, reti elettriche e catene di approvvigionamento troverebbe la soluzione ottima. I biologi risolverebbero il ripiegamento delle proteine e la progettazione dei farmaci come problemi di ricerca. Il sogno di Gödel si avvererebbe: per ogni enunciato con una dimostrazione ragionevolmente corta, una macchina la troverebbe.

Mi spaventa di più una conseguenza che pochi nominano: in Algorithmica imparare diventa facile. Trovare la spiegazione più corta di un insieme di dati è un problema di ricerca, e i dati stessi la verificano in fretta. Con P = NP una macchina troverebbe *il modello più semplice del tuo comportamento*, cioè la regola più breve compatibile con i tuoi acquisti, i tuoi spostamenti e le tue ricerche notturne.

La tua privacy morirebbe due volte. Prima con la cifratura, quando qualcuno apre i lucchetti. Poi con l'inferenza, quando qualcuno ricompone le briciole che hai lasciato in giro senza lucchetto in una mappa completa di te.

---

## 7. La privacy non aspetta P = NP

Qui devo contraddire il mio stesso titolo.

Se tratti P = NP come la grande minaccia alla privacy, sposti il pericolo in un futuro improbabile e in un territorio da matematici. Intanto la privacy sta già morendo, e la matematica c'entra pochissimo.

> **[Aneddoto]**
> **Il governatore e il CAP.** Nel 1997 il Massachusetts rese pubblici i dati sanitari dei dipendenti statali, dopo averli «anonimizzati» togliendo nomi e indirizzi. Latanya Sweeney, dottoranda del MIT, comprò per venti dollari le liste elettorali di Cambridge, incrociò data di nascita, sesso e codice postale, trovò la cartella clinica del governatore William Weld e gliela spedì. Qualche anno dopo calcolò che quei tre dati bastano a identificare in modo univoco circa l'**87%** dei cittadini americani. Le bastò un incrocio di tabelle, senza rompere una sola chiave.

La crittografia protegge i tuoi dati in transito e a riposo. Quando li consegni a chi li elabora, la crittografia smette di proteggerli, e lo stesso vale per i metadati: chi chiami, quando, da dove, per quanto. Contro chi detiene le chiavi per mestiere non ti protegge affatto.

Ricordo un fatto per onestà. Secondo i documenti che Edward Snowden rese pubblici nel 2013, la stessa agenzia che oggi ci chiede di migrare in fretta aveva spinto uno standard di generazione di numeri casuali, Dual_EC_DRBG, con una debolezza che soltanto lei sapeva sfruttare. Il NIST lo tolse dalla bozza delle raccomandazioni il 21 aprile 2014 e dalla versione definitiva nel giugno 2015 ([NIST](https://www.nist.gov/news-events/news/2014/04/nist-removes-cryptography-algorithm-random-number-generator-recommendations)). Il consiglio di oggi resta giusto, ma la storia ricorda che chi decide che cosa sia «sicuro» esercita un potere, e che conoscere una debolezza prima degli altri è un vantaggio.

> **[Aneddoto]**
> **Il segreto più segreto.** RSA porta i nomi di Rivest, Shamir e Adleman, che lo pubblicarono nel 1977. Nel 1973 però Clifford Cocks, un giovane matematico appena arrivato al GCHQ britannico, aveva inventato lo stesso schema in poche settimane. Il governo tenne classificato il suo lavoro fino al 1997: per ventiquattro anni l'idea alla base della riservatezza del mondo è rimasta un segreto di Stato.

La vera privacy esisterà ancora, secondo me, in due forme diverse. La privacy *crittografica* dipende da una scommessa matematica che regge e che probabilmente reggerà: P ≠ NP resta l'ipotesi più ragionevole, e gli standard post-quantistici hanno superato il primo stress test serio. La privacy *umana* dipende da quanto di te decidi di trasformare in dati, e da chi ha il potere di incrociarli. Nessun teorema ti salverà da questo, e nessun teorema ti condannerà al posto tuo.

---

## 8. Il pollo di Russell e la transizione di fase

Resta la domanda che mi interessa di più, sul bias della storia che si ripete.

> **[Aneddoto]**
> **Il pollo induttivista.** Nel 1912 Bertrand Russell raccontò di un pollo che ogni mattina vede arrivare l'uomo con il becchime. Giorno dopo giorno l'aspettativa diventa certezza. Una mattina l'uomo arriva e gli tira il collo. Il pollo aveva generalizzato in modo impeccabile da dati che non contenevano l'unico evento importante.

Siamo tutti polli di Russell, e ci serve per sopravvivere: il cervello cerca regolarità, e «la storia si ripete» è la regolarità più economica. Ti funziona finché il sistema resta nello stesso regime e ti tradisce quando il sistema attraversa una **soglia**.

L'informatica offre un esempio di soglia dentro SAT. Prendi formule casuali di 3-SAT con n variabili e m clausole, e fai crescere il rapporto m/n. Con poche clausole quasi ogni formula ammette una soluzione, e il risolutore la trova in fretta. Con moltissime clausole quasi ogni formula è impossibile, e il risolutore lo dimostra in fretta. Intorno a un rapporto di circa **4,27** la probabilità di soddisfacibilità crolla da quasi 1 a quasi 0, e il tempo di calcolo esplode.

L'ho verificato con un risolutore SAT su formule casuali da 40, 80 e 150 variabili:

<figure>
<img src="/img/posts/p-uguale-np/05-transizione-fase-3sat.png" alt="Esperimento 3-SAT: probabilità di soddisfacibilità e tempo mediano al variare del rapporto clausole/variabili." width="1372" height="668" loading="lazy" decoding="async">
<figcaption>

*La transizione di fase di 3-SAT. A sinistra, la probabilità che una formula casuale sia soddisfacibile al variare del rapporto clausole/variabili: più variabili ci sono, più il crollo è ripido. A destra, il tempo mediano del risolutore: il picco cade sulla soglia.*

</figcaption>
</figure>

| clausole/variabili | 3,0 | 3,5 | 4,0 | **4,25** | 4,5 | 5,0 | 6,0 |
|---|---|---|---|---|---|---|---|
| soddisfacibili (n = 150) | 100% | 100% | 97% | **55%** | 10% | 0% | 0% |
| tempo mediano (n = 150) | 0,2 ms | 0,3 ms | 1,3 ms | **10,2 ms** | 9,1 ms | 4,9 ms | 2,4 ms |

Ogni colonna usa le stesse regole: stesse variabili, stesso tipo di clausole, stesso risolutore. Il comportamento cambia di natura, e le istanze difficili si concentrano sul bordo, dove il sistema esita fra due regimi.

Leggo così il bias. La storia attraversa soglie. Per secoli il numero di cervelli umani e il tempo che potevano dedicarci hanno fissato il costo di trovare una dimostrazione, una chiave o un'idea nuova. Nel 2026 quel rapporto sembra aver superato una soglia.

I dati mi costringono però a una seconda obiezione. Il 1° dicembre Leonidas Askianakis ha pubblicato su arXiv uno studio su 58 passaggi della dimostrazione Alpöge–Claude dell'ipotesi di Riemann, e in ognuno ha trovato almeno una tecnica sostanziale già documentata. Claude ha ricombinato il passato in un modo che nessuno aveva trovato, senza inventare una matematica aliena.

Forse allora la storia si ripete a un livello diverso da quello che pensavamo: tornano gli ingredienti, e cambia il ritmo con cui qualcuno li ricombina. Gauss passava a contare i primi ogni quarto d'ora libero, e oggi un laboratorio moltiplica quel quarto d'ora per un milione. Il nostro bias consiste nel credere che la storia si ripeta alla stessa velocità.

---

## 9. Quando il linguaggio vanifica sé stesso

L'ultima domanda è la più filosofica: dove finiscono le nostre certezze quando il linguaggio con cui le abbiamo scritte le vanifica?

La logica la conosce da quasi un secolo. Nel 1931 Gödel dimostrò che ogni sistema formale abbastanza ricco contiene enunciati veri che non può dimostrare. Nel 1936 Turing dimostrò che nessun programma può decidere, per ogni programma, se si fermerà. I logici hanno sempre conosciuto i confini del proprio linguaggio.

P contro NP aggiunge un capitolo più sottile, il mio preferito.

Nel 1975 Theodore Baker, John Gill e Robert Solovay costruirono «mondi con un oracolo» in cui P = NP e altri in cui P ≠ NP. Ne segue che nessuna dimostrazione valida allo stesso modo in tutti quei mondi può risolvere il problema, e molte tecniche classiche, compresa quella con cui Turing dimostrò l'indecidibilità, hanno questa proprietà. È la prima barriera.

Nel 1994 Alexander Razborov e Steven Rudich trovarono la seconda e la chiamarono delle **dimostrazioni naturali**. Quasi tutte le tecniche note per dimostrare che un problema è difficile cercano una proprietà semplice che i problemi facili non hanno. Razborov e Rudich dimostrarono che, **se la crittografia forte esiste**, nessuna tecnica di questo tipo può dimostrare P ≠ NP: chi la possedesse saprebbe distinguere le funzioni pseudocasuali da quelle casuali, e quindi romperebbe la crittografia stessa.

La sicurezza dei lucchetti impedisce di dimostrare che i lucchetti sono sicuri. Il segreto protegge i nostri messaggi e anche la prova della propria esistenza, e chi vorrebbe scrivere la certezza deve usare un linguaggio che la nasconde. Nel 2008 Aaronson e Avi Wigderson aggiunsero una terza barriera, l'*algebrizzazione*. Chi risolverà P contro NP, persona o macchina, dovrà passare fra tre muri che la logica ha costruito contro sé stessa.

Il 2026 ha dato un ruolo nuovo a un linguaggio, **Lean**. Ti dà certezze indipendenti dalla fiducia nell'autore, e ci ha dato l'ipotesi di Riemann. Ci ha consegnato anche una forma nuova di ignoranza: sappiamo *che* il teorema è vero senza sapere *perché*, con diciassette milioni di righe corrette che nessuno sa raccontare. Una dimostrazione di P ≠ NP in questa forma ci direbbe che la crittografia è possibile senza spiegarci il motivo. Una dimostrazione non costruttiva di P = NP ci direbbe che ogni lucchetto si apre, senza metterci in mano una chiave.

La matematica può distruggere il mondo come lo conosciamo, in un modo diverso da quello che temiamo. Nessuno ha mai dimostrato la sicurezza di RSA: migliaia di persone la controllano ogni giorno e la scommettono, con buone ragioni. La matematica distrugge le **ipotesi che avevamo scambiato per leggi di natura**: che moltiplicare costi n², che 3-SAT costi 2ⁿ, che i primi restino un mistero, che un segreto resti segreto perché nessuno ha il tempo di cercarlo.

---

## Coda: più potenti del continuo

Un'ironia mi accompagna da quando ho cominciato a scrivere.

Cantor ci ha insegnato che alcuni infiniti superano altri, e che il continuo, l'insieme dei punti di una retta, supera i numeri interi. P contro NP parla invece di insiemi **finiti**. Cento variabili hanno 2¹⁰⁰ assegnazioni possibili, un numero di trentuno cifre che scrivi su un tovagliolo. Chi deve esplorarlo un elemento alla volta lo vive come un infinito: gli servirebbero migliaia di volte l'età dell'universo. La crittografia abita in questa piega, nella distanza fra ciò che è finito e ciò che puoi raggiungere in pratica.

P = NP spaventa perché annullerebbe quella piega, e con lei la possibilità di nascondere qualcosa in un posto troppo grande per chi cerca.

La privacy che conta abita altrove, in un posto che nessun algoritmo raggiunge perché non contiene dati: la decisione di non trasformare in dati ciò che sei. Comprende il diritto di non vedere le tue debolezze indicizzate, incrociate e usate contro di te. Nessun teorema garantisce questo diritto e nessun teorema può abolirlo; lo garantiscono o lo tradiscono le persone che hanno il potere di leggere.

Gödel, nella lettera a von Neumann, sognava macchine capaci di sostituire il lavoro mentale del matematico. Settant'anni dopo ci siamo quasi. Ci manca l'altra metà del sogno, un mondo in cui chi possiede la macchina che trova tutto scelga di non cercare tutto.

---

### Fonti

**Sul 2026**

- DataCamp, *P vs NP Explained: AI Rumors and What a Proof Would Mean* (dicembre 2026): [datacamp.com](https://www.datacamp.com/blog/p-vs-np-ai-rumor)
- Kingy AI, *The race to solve P vs NP* (tracker, aggiornato a dicembre 2026): [kingy.ai](https://kingy.ai/blog/p-vs-np-race-tracker/)
- Top5Apps, *Has AI Solved P vs NP? What It Means and Who It Affects* (novembre 2026): [top5apps.ai](https://top5apps.ai/news/has-ai-solved-p-vs-np-what-it-means-who-it-affects-should-you-worry-encryption/)
- CellCog, *P = NP Proof Post: Its Author Says It Mocked AI Hype*: [cellcog.ai](https://cellcog.ai/blog/p-equals-np-proof-claim/)
- TechCrunch, *Frontier AI labs say their models refuted the Exponential Time Hypothesis* (27 ottobre 2026): [techcrunch.com](https://techcrunch.com/2026/10/27/frontier-ai-labs-say-their-models-refuted-the-exponential-time-hypothesis-what-does-that-mean/)
- Let's Data Science, *OpenAI and Anthropic Broke a 1999 Conjecture. Both Found It on October 16*: [letsdatascience.com](https://letsdatascience.com/blog/openai-anthropic-broke-1999-conjecture-both-found-it-oct-16)
- C. Strassle, B. Subercaseaux, *Simulating Nondeterministic Turing Machines in Subexponential Deterministic Time*, arXiv:2611.11832
- SecureWorld, *Post-Quantum Cryptography: Decoding the NSA's AI Warning* (dicembre 2026): [secureworld.io](https://www.secureworld.io/industry-news/post-quantum-cryptography-nsa-ai-warning)
- The Record, *Feds: AI firms disclosed 'recent discoveries' on cryptography* (dicembre 2026): [therecord.media](https://therecord.media/cisa-oncd-nsa-cryptography-warnings-quantum-resistance-guidance)
- The Hacker News, *NSA Urges Immediate Post-Quantum Migration After Undisclosed AI Cryptography Discoveries*: [thehackernews.com](https://thehackernews.com/2026/12/nsa-urges-immediate-post-quantum.html)
- PostQuantum.com, *Alice & Bob Estimates 22,593 Qubits Could Break RSA-2048*: [postquantum.com](https://postquantum.com/security-pqc/alice-bob-rsa-2048-cat-qubits/)
- Quantum Nature, *Breaking RSA-2048: Why the Estimate Fell From 20 Million to 10,000 Qubits*: [quantum-nature.com](https://quantum-nature.com/post-quantum-cryptography-rsa-timeline/)
- Eren Ünalsan, *Has RSA-2048 been broken? The quantum threat in 2026*: [erenunalsan.me](https://erenunalsan.me/en/blog/rsa-2048-quantum-threat/)
- L. Askianakis, *Recombining earlier mathematics in an AI-assisted proof: The Alpöge–Claude Lean proof of the Riemann hypothesis*, arXiv:2612.00887
- Scientific American, *The AI Riemann hypothesis proof is true, independent mathematicians confirm*: [scientificamerican.com](https://www.scientificamerican.com/article/the-ai-riemann-hypothesis-proof-is-almost-certainly-true-independent-mathematicians-attest/)

**Fonti primarie lette l'8 dicembre 2026**

- NSA, [comunicato del 2 dicembre 2026](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) e [dichiarazione congiunta ONCD, NSA, CISA](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/)
- Mozilla, [Accelerating our post-quantum transition](https://blog.mozilla.org/en/mozilla/post-quantum-transition/)
- NCSC, [statement on recent post-quantum cryptography research](https://www.ncsc.gov.uk/news/ncsc-statement-on-recent-post-quantum-cryptography-research)
- OpenAI, [Working with academic communities](https://openai.com/index/building-scientific-understanding-with-academic-communities/); arXiv, [2611.00517](https://arxiv.org/abs/2611.00517) (costanti della confutazione dell'ETH)
- Scott Aaronson, [Every call](https://scottaaronson.blog/?p=10387), [Facts only](https://scottaaronson.blog/?p=10430), [BQP lives another day!](https://scottaaronson.blog/?p=10454)
- NIST, [rimozione di Dual_EC_DRBG](https://www.nist.gov/news-events/news/2014/04/nist-removes-cryptography-algorithm-random-number-generator-recommendations) e [SP 800-90A Rev. 1](https://csrc.nist.gov/news/2015/nist-computer-security-released-the-nist-sp-800-90)
- W. Gasarch, [The Third P=?NP Poll](https://www.cs.umd.edu/users/gasarch/BLOGPAPERS/pollpaper3.pdf): 109 su 124 rispondenti (88%) per P ≠ NP
- D. Knuth, [Twenty Questions](https://www.informit.com/articles/article.aspx?p=2213858)
- B. Russell, [The Problems of Philosophy](https://www.gutenberg.org/files/5827/5827-h/5827-h.htm), cap. VI

**Classici**

- K. Gödel, lettera a J. von Neumann, 20 marzo 1956
- J. Edmonds, *Paths, trees, and flowers* (1965); A. Cobham, *The intrinsic computational difficulty of functions* (1965)
- S. Cook, *The complexity of theorem-proving procedures* (1971); R. Karp, *Reducibility among combinatorial problems* (1972); L. Levin (1973)
- T. Baker, J. Gill, R. Solovay, *Relativizations of the P =? NP question* (1975)
- J. Bentley, D. Haken, J. Saxe, *A general method for solving divide-and-conquer recurrences* (1980)
- A. Razborov, S. Rudich, *Natural proofs* (1994)
- R. Impagliazzo, *A personal view of average-case complexity* (1995)
- R. Impagliazzo, R. Paturi, *On the complexity of k-SAT* (1999)
- L. Sweeney, *Simple Demographics Often Identify People Uniquely* (2000)
- S. Aaronson, A. Wigderson, *Algebrization: A New Barrier in Complexity Theory* (2008)
- W. Gasarch, *The Third P =? NP Poll* (2019)

*I tempi della tabella della sezione 2 sono calcolati a un miliardo di operazioni al secondo. La transizione di fase della sezione 8 è un esperimento mio: formule 3-SAT casuali risolte con pycosat, 300 formule per punto con 40 e 80 variabili, 120 con 150 variabili. La frazione di esponente della sezione 4 è calcolata senza costanti, quindi mostra la forma della curva e non tempi reali. I fatti dell'autunno 2026 vengono dalle fonti giornalistiche sopra; le dimostrazioni di ETH e VP ≠ VNP sono ancora in revisione umana, e le scoperte crittografiche segnalate alla NSA non sono pubbliche.*
