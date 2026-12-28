---
title: "Migliore di chi?"
description: "Un cacciatore, una preda, sei geni e una domanda che mi porto dietro dall'università."
publishedAt: 2026-12-26
draft: false
level: scavare
tags: ["algoritmi genetici", "fitness", "intelligenza artificiale", "inseguimento e fuga", "Regina Rossa", "evoluzione", "teoria dei giochi", "C#", "Cantor"]
relates:
  - { to: il-telecomando-di-syndrome, type: analogo }
  - { to: il-test-che-puo-fallire, type: analogo }
  - { to: p-uguale-np, type: analogo }
concepts: []
---

*Un cacciatore, una preda, sei geni e una domanda che mi porto dietro dall'università.*

<figure>
<img src="/img/posts/migliore-di-chi/fig1-copertina.svg" alt="Un quadrato rosso insegue un cerchio blu attorno a una colonna, su una griglia giallo grano" width="1200" height="600" loading="eager" decoding="async">
<figcaption>

Una caccia che non finisce, attorno a una colonna.

</figcaption>
</figure>

## Ipotesi e obiettivo

Ho incontrato gli algoritmi genetici all'università, nel corso di Machine Learning e Principi di Intelligenza Artificiale. Era una parte di laboratorio, tutta in MATLAB, linguaggio M e C++. Mi ci sono divertito, ed è quella che più mi è rimasta impressa.

Un algoritmo genetico è un metodo di ricerca. Serve quando sai riconoscere una buona soluzione ma non hai una ricetta per costruirla. Pensa all'orario di una scuola: per controllare se un orario funziona basta qualche minuto, mentre le combinazioni possibili sono troppe perché qualcuno le provi tutte.

L'idea viene dalla selezione naturale, e nel 1975 un libro le diede la forma che si studia ancora oggi. Ogni soluzione candidata diventa una fila di valori, il *cromosoma*, e ogni valore è un *gene* che ne descrive una caratteristica. Si parte da una popolazione di candidati generati a caso. Una funzione, detta di *fitness*, dà a ciascuno un voto che misura quanto si avvicina all'obiettivo, e chi ha un voto migliore ha più probabilità di lasciare discendenti. I figli nascono mescolando i cromosomi di due genitori, con il *crossover*, e portano di tanto in tanto una piccola variazione casuale, la *mutazione*. Formano la generazione successiva, che viene valutata a sua volta. Il ciclo si ripete finché il voto smette di crescere, o finché finisce il tempo che gli hai concesso.

Alla macchina insegni a giudicare i tentativi, e la soluzione la cerca da sola.

Sono passati circa vent'anni. Ricordavo un'ipotesi fatta di regole, confini e domini, e una macchina che da sola cercava di raggiungere l'obiettivo, ogni volta per una strada diversa. È un processo stocastico: a ogni passo interviene il caso, secondo probabilità stabilite, e due esecuzioni possono dare risultati diversi. Mi era rimasta una domanda: una generazione è migliore della precedente. Migliore in base a cosa?

Per rispondere ho rimesso un cacciatore a inseguire una preda dentro una griglia.

## 1. Il dado

Tiri a sorte la prima popolazione, i genitori, il punto in cui tagliare i cromosomi, i geni da mutare. La fitness trucca il dado a favore di chi ha fatto meglio, e il dado resta.

Un computer tira dadi finti: parte da un numero, il seme, e da lì calcola tutti gli altri. Ho fatto evolvere due volte la stessa preda con lo stesso seme e ho ottenuto la stessa creatura, gene per gene. Ho cambiato seme e ne è nata un'altra. «Mai uguale» e «sempre uguale» convivono nello stesso programma, e li separa un numero.

Il risultato arriva senza garanzia. L'algoritmo genetico ti consegna una risposta e non sa dirti se ne esiste una migliore. Nel 1994 un matematico dimostrò che la versione classica non converge mai all'ottimo: può trovarlo, e alla generazione dopo perderlo. Per garantire che prima o poi ci arrivi e non lo molli più, devi mettere al riparo il migliore di ogni generazione. Si chiama elitismo, e «prima o poi» può voler dire molto poi.

Ho provato a toglierlo. In quaranta generazioni le mie prede hanno fatto da cinque a quattordici passi indietro. Con due sopravvissuti protetti non ne hanno fatto nessuno.

## 2. Sei geni

La mia creatura ha un cromosoma di sei numeri. Ogni numero dice quanto le importa di una cosa: la strada che la separa dall'altro, la distanza in linea d'aria, quante vie d'uscita ha intorno, quanto terreno raggiungerebbe per prima, se c'è un ostacolo accanto, se le conviene stare ferma. A ogni turno guarda le caselle vicine, dà un voto a ciascuna e va sulla più alta.

Cacciatore e preda usano gli stessi sei sensi, lo stesso passo e lo stesso modo di decidere. Li distingue lo scopo.

Il crossover prende due genitori e costruisce un figlio con un po' dei geni di ciascuno. La mutazione ne sposta qualcuno a caso. Se lo sposta troppo poco, la specie resta ferma; oltre una certa misura, che il passo sia fisso o cambi nel tempo qui conta pochissimo. Da soli, questi due meccanismi producono varietà e nessuna direzione. La direzione arriva da un numero solo, il voto che assegni a ogni creatura.

Mi sono chiesto se servissero numeri più ricchi. Con quattro bit per gene, sedici valori in tutto, la creatura se la cava quanto con i numeri reali. Con due bit crolla. Con i numeri complessi non guadagna niente, e scopri un inciampo: fra due numeri complessi non esiste il maggiore. Per dire quale casella è migliore devi comunque ricavarne un numero reale.

Un ingegnere chiama *figura di merito* il numero che riassume quanto vale un progetto. La funzione di fitness è una figura di merito a cui hai dato il potere di decidere chi si riproduce.

## 3. Migliore in base a cosa

Ho scritto tre definizioni di «brava preda», tutte in buona fede.

La prima premia chi si tiene lontano dal cacciatore. La seconda chi dura a lungo. La terza chi non viene mai preso. Al bar le useresti come sinonimi.

Per giudicarle mi serviva un arbitro che non dipendesse da nessuna delle tre. Su una griglia piccola lo puoi costruire: parti da tutte le posizioni in cui la preda è già presa e cammini all'indietro, come si fa con i finali degli scacchi. Alla fine sai, per ogni posizione, se una preda perfetta si salverebbe. L'ho chiamato oracolo. Le creature non sanno che esiste.

Ho ripetuto ogni evoluzione venti volte e ho portato le campionesse su sessanta terreni mai visti, contro un cacciatore perfetto.

<figure>
<img src="/img/posts/migliore-di-chi/fig2-tre-definizioni.svg" alt="Voti di sessanta campionesse. Premiate per la distanza: da 2 a 61, mediana 48. Per la durata: da 57 a 65, mediana 64. Per la fuga: da 61 a 65, mediana 64" width="776" height="496" loading="lazy" decoding="async">
<figcaption>

Ogni punto è una campionessa. Il numero dice quante partite salva su cento che si potevano salvare. Venti evoluzioni per riga.

</figcaption>
</figure>

Guarda la prima riga. Due campionesse hanno preso quasi lo stesso voto dalla loro fitness, 4,10 e 4,11. Su cento partite che si potevano salvare, una ne salva tre e l'altra sessanta.

La colpa è mia. Avevo misurato la distanza media *finché la preda è viva*, e morire presto non costava niente. Quattro evoluzioni su venti hanno trovato quel buco e ci si sono accomodate. Hanno fatto quello che avevo scritto.

> **[Aneddoto]**
> **Cadere bene.** Nel 1994 un ricercatore fece evolvere creature virtuali perché imparassero a spostarsi. Le premiava in base alla velocità media in dieci secondi di vita simulata, e sperava in zampe o in serpenti. Ottenne creature alte e rigide, che si lasciavano cadere. Nel settembre 2026 quattro ricercatori hanno raccontato un caso parente: un sistema evolutivo guidato da un modello linguistico doveva mettere in ordine 300 operazioni nel minor tempo possibile. Il suo programma migliore ne ordinava tre e scartava le altre 297. Il valutatore non controllava che ci fossero tutte.

Fra i due episodi passano trentadue anni. Chi scrive il voto continua a dimenticare di scrivere quello che dava per scontato.

## 4. Esiste LA funzione di fitness?

La fitness è il modo in cui racconti il problema alla macchina. Cercarne una buona per tutto equivale a cercare una domanda che vada bene per ogni risposta. Se te ne offrono una, chiedi per quale problema l'hanno scritta.

Potresti sperare almeno in un algoritmo buono per tutto. Nel 1997 due studiosi chiusero anche quella porta: se fai la media su *tutti* i problemi possibili, ogni metodo di ricerca vale quanto gli altri, compreso il tirare a caso. Un algoritmo vince da qualche parte perché somiglia al problema che ha davanti, e paga altrove. In pratica nessuno affronta tutti i problemi possibili, e per questo un metodo ben scelto serve ancora.

A volte la fitness giusta è un ostacolo. Nel 2011 due ricercatori misero dei robot simulati in labirinti pieni di vicoli ciechi. Premiare chi si avvicinava all'uscita li spingeva contro il muro più vicino all'uscita. Nel labirinto più difficile, tre tentativi su quaranta arrivarono in fondo. Poi premiarono soltanto i comportamenti mai visti, senza nominare l'uscita. Ci arrivarono in trentanove.

Mi torna in mente ogni volta che qualcuno misura una persona con un numero e poi si stupisce della persona che ottiene.

## 5. La colonna

Ricordavo anche una legge: se cacciatore e preda hanno la stessa intelligenza, la caccia può durare all'infinito. L'ho messa alla prova con due giocatori perfetti, ugualmente veloci, che vedono tutto. Muove prima il cacciatore, poi la preda.

<figure>
<img src="/img/posts/migliore-di-chi/fig3-tre-cacce.svg" alt="Tre cacce fra giocatori perfetti. Cortile vuoto: presa al turno 9. Una colonna al centro: nessuna fine. Corridoi senza anelli: presa al turno 20" width="982" height="386" loading="lazy" decoding="async">
<figcaption>

Il quadrato rosso insegue il cerchio blu, e giocano entrambi in modo perfetto. I cerchi vuoti segnano la partenza. [Qui le tre cacce si muovono](https://jacovame.github.io/hunter-and-prey/griglia.html).

</figcaption>
</figure>

In un cortile chiuso e vuoto la preda perfetta viene presa, da qualunque posizione parta. Aggiungi una colonna al centro e si salva per sempre in sei partenze su dieci. Sposta la stessa colonna contro il muro e non si salva più.

I due giocatori sono rimasti gli stessi, e nel cortile è comparso un anello, un posto attorno a cui girare. Nel 1983 due matematici trovarono la condizione esatta per giochi come questo: guardando la mappa sai se il cacciatore vincerà sempre, prima che qualcuno si muova.

Prendo «all'infinito» alla lettera. Le posizioni sono in numero finito, e se due giocatori che non improvvisano tornano in una posizione già vista, da lì ripeteranno tutto.

> **[Aneddoto]**
> **Il leone e l'uomo.** Negli anni Trenta un matematico propose un problema: un leone e un uomo, veloci uguali, in un'arena rotonda. Il leone lo prende? Per anni la risposta sembrò ovvia, sì: gli basta restare sul raggio che va dal centro all'uomo e avvicinarsi. Nel 1952 un altro matematico mostrò che l'uomo può scappare per sempre, con il leone sempre più vicino. Se però i due si muovono a turno, un passo a testa, il leone mangia. Cambia l'orologio e cambia chi cena.

Poi ho riempito il cortile, una colonna alla volta.

<figure>
<img src="/img/posts/migliore-di-chi/fig4-ostacoli.svg" alt="Quota di partenze salve al crescere degli ostacoli: 0 per cento senza ostacoli, 50 con due, 88 con dodici, 41 con quarantadue, 1 con sessanta" width="776" height="548" loading="lazy" decoding="async">
<figcaption>

Da quante partenze su cento una preda perfetta scappa per sempre a un cacciatore perfetto. Media di 200 terreni casuali per ogni punto.

</figcaption>
</figure>

Con pochi ostacoli la preda impara a vivere. Con dodici si salva quasi nove volte su dieci. Continuo ad aggiungerne e comincia a morire di nuovo, perché gli ostacoli si toccano, chiudono gli anelli e lasciano corridoi senza uscita. A sessanta è spacciata quasi quanto nel cortile vuoto.

Proponendo questo lavoro l'avevo scritto male: *Hunter & Pray*. *Prey* è la preda, *pray* è pregare. Dopo aver visto quella curva, in fondo a destra, lascerei l'errore.

## 6. La finta

Riguardando la caccia nel cortile vuoto mi ha dato fastidio la preda. Arrivava al bordo e si fermava. Perché non gli va incontro, aspetta di averlo a un passo e scarta?

Aveva già fatto i conti. Contro un cacciatore perfetto, in quel cortile, perde qualunque cosa faccia, e fra le mosse che perdono alla stessa velocità c'era anche restare ferma. Ho cambiato le regole perché, a parità, continui a correre. Dura gli stessi nove turni. Anche la finta è inutile: lui vede lo scarto e si corregge nello stesso istante.

Allora ho tolto al cacciatore una cosa sola, la libertà di girarsi come vuole. Al massimo novanta gradi per turno, come succede a chiunque abbia un peso. Nel cortile vuoto, senza nemmeno una colonna, la preda si salva da 96 posizioni di partenza su cento, perché l'ostacolo se lo porta addosso il cacciatore.

## 7. Nessuno corre a caselle

Un ragazzino a questo punto si annoia, e ha ragione. Nessun animale si muove a passi su una scacchiera. La griglia mi serviva per dimostrare le cose, perché le caselle si possono contare tutte. Per vederle ho costruito un prato.

Quaranta metri per quaranta, colline, rocce, uno steccato. Il cacciatore corre a dieci metri al secondo e curva con un raggio di sette metri. La preda fa gli otto, con un raggio di poco più di due. Il computer continua a contare a passi, come il cinema continua a proiettare fotografie. Ho provato passi sempre più fini, da 30 a 480 al secondo, e la quota di fughe si sposta di un paio di punti.

Le due menti sono separate. Ognuna decide con il proprio orologio, una quindicina di volte al secondo, senza aspettare l'altra. Riceve un'immagine del mondo vecchia di un decimo di secondo. Se fra i due c'è una roccia, o se l'altro le sta alle spalle, nell'immagine non c'è, e la creatura deve fidarsi della memoria. Che cosa voglia fare l'altro, nessuna delle due lo sa.

<figure>
<img src="/img/posts/migliore-di-chi/fig5-prato.webp" alt="Due momenti di caccia nel prato in 3D. A sinistra il cacciatore rosso è dietro la preda blu, a destra è nascosto da una roccia" width="1548" height="654" loading="lazy" decoding="async">
<figcaption>

I ventagli mostrano che cosa vede ciascuno. A destra il cacciatore è dietro la roccia, e nessuno dei due vede l'altro. [Qui il prato si gira e si guarda in 3D](https://jacovame.github.io/hunter-and-prey/prato.html), anche dagli occhi della preda.

</figcaption>
</figure>

Per prima cosa ho scritto a mano una preda che fa la mia finta. Mi aspettavo un trionfo. Contro nove cacciatori, dal più agile al più goffo, la finta conviene con uno solo. Con tutti gli altri la preda si salva meno di quando scappa e basta, perché scartare costa tempo e il momento giusto è strettissimo.

Poi ho lasciato fare all'evoluzione. Le avevo messo a disposizione tre geni per la finta. Li ha ignorati. Una preda che scappa e basta si salva 26 volte su cento, quelle evolute in media 71, e incontro al cacciatore non ci vanno quasi mai. Corrono in curva, più strette di quanto lui riesca a girare.

Ho cercato dove avessero trovato quella curva, e l'ho trovata in una riga mia. Avevo scritto che una creatura senza notizie dell'altro deve guardarsi intorno, girando. Le prede evolute si sono accorciate la memoria: perdono di vista il cacciatore, lo dimenticano presto e cominciano a girare. Ho preso la preda scritta a mano e le ho cambiato quel gene, da tre secondi di memoria a uno e mezzo. È passata da 26 a 52. Se accorcio ancora il guadagno cala, ma la preda resta sopra 26.

Per lei l'ho misurato: dimenticare presto la salva. Per quelle evolute è la spiegazione che mi regge meglio. Non ci avrei mai pensato, e nemmeno l'evoluzione, che non pensa.

Dove ci sono rocce fanno altro: si mettono dietro, e si salvano 84 volte su cento. Prendi però quelle stesse prede e portale su un prato nudo. Ne salvi 13, la metà di quella ingenua. Erano le migliori del loro cortile.

> **[Promemoria per chi vuole crederci troppo]**
> Sul prato non ho un oracolo. Dopo venti secondi il cacciatore rinuncia, e io chiamo fuga quella che forse era solo una caccia più lunga. Il prato fa vedere. A dimostrare è la griglia.

## 8. Le stesse probabilità

Volevo un terreno giusto, in cui entrambi potessero usare gli ostacoli con le stesse probabilità. Ho dovuto separare due cose che tenevo insieme.

Posso garantire lo stesso *accesso*: stesse caselle, stesse mosse, stessa velocità. L'ho fatto. Il *risultato* non me lo garantisce nessuno. Con lo stesso accesso, la preda perfetta passa dallo zero all'88 per cento e torna quasi a zero, secondo dove metto le colonne. Per avere una partita in equilibrio devo scegliere io il terreno: due ostacoli, oppure una quarantina.

Nemmeno lo stesso cervello basta. Dopo quaranta generazioni passate a inseguirsi, il cacciatore a sei geni riesce nel 95 per cento delle cacce possibili, e la preda a sei geni nel 63 per cento delle fughe possibili. Ho provato ad allenarla direttamente sull'esame, barando per lei. Si è fermata a 67. Ho un sospetto, ancora da provare: a chi insegue basta accorciare la distanza, mentre chi scappa deve riconoscere un anello, e guardando un solo passo avanti non lo vede.

Nel 1979 due biologi ricordarono una vecchia favola: il coniglio corre più della volpe perché la volpe corre per la cena e lui per la vita. Uno studio del 2024 avverte che da sola la favola non basta a prevedere chi vince. A me resta il sospetto verso chi, davanti a due persone nello stesso cortile, conclude che partono alla pari.

## 9. La Regina Rossa

Finora la preda affrontava un cacciatore perfetto e immobile nel suo sapere. In natura il cacciatore studia. Ho fatto evolvere le due popolazioni insieme, e ciascuna è diventata la fitness dell'altra.

<figure>
<img src="/img/posts/migliore-di-chi/fig6-regina-rossa.svg" alt="In quaranta generazioni la fitness della preda scende da 0,99 a 0,63 e il voto dell&#x27;oracolo sale da 0,08 a 0,63" width="776" height="548" loading="lazy" decoding="async">
<figcaption>

La preda migliore di ogni generazione, vista in due modi. Media di 20 evoluzioni.

</figcaption>
</figure>

La linea della fitness crolla. Le prime prede sembravano quasi perfette, 0,99, perché i cacciatori della loro generazione inciampavano nei propri piedi. Otto generazioni dopo prendono 0,61, e un allenatore le licenzierebbe. L'oracolo racconta il contrario: in quelle stesse generazioni sono passate dall'8 al 43 per cento di fughe riuscite.

Correvano più forte, e lo stesso faceva chi avevano dietro. I biologi la chiamano Regina Rossa, dal personaggio di Lewis Carroll che deve correre per restare dov'è.

*Migliore* aveva un complemento nascosto: migliore di chi c'era in quel momento. Senza un oracolo, dal di dentro, una specie che progredisce e una che declina possono leggere lo stesso numero. Noi un oracolo per le nostre generazioni non ce l'abbiamo, e giudichiamo volentieri quella dopo.

## 10. In cosa hanno fallito

Davanti ai modelli linguistici, gli algoritmi genetici sembrano un ramo secco. Vorrei capire dove si è spezzato.

Immagina una console con mille manopole e un suono da accordare. L'evoluzione prova una configurazione e riceve un voto: 6. Non sa quale manopola ringraziare. Il gradiente riceve, insieme al voto, un'indicazione per ciascuna manopola: questa un po' a destra, quella a sinistra. E la paga poco: calcolare tutte le indicazioni costa poche volte il calcolo del voto, che le manopole siano mille o un miliardo.

Ho fatto la gara sul caso più facile che esista, una conca liscia. Con 2 manopole il gradiente arriva in fondo in 16 passi e l'evoluzione in 40 tentativi. Con 1024 il gradiente impiega ancora 16 passi, e l'evoluzione circa 19.000 tentativi.

Un modello linguistico ha miliardi di manopole, e a ogni parola sbagliata sa in che direzione girarle. Gli algoritmi genetici hanno perso lì, su un terreno in cui la pendenza esiste e si può calcolare. È la lezione della colonna: ha vinto chi aveva il terreno adatto.

La mia preda invece vive su un terreno senza pendenza. Viene presa oppure no, e fra le due cose non c'è una discesa da seguire: lì l'evoluzione lavora ancora.

Infatti è tornata, dalla porta di servizio. Nel 2025 un gruppo di ricerca ha usato una strategia evolutiva per rifinire modelli da miliardi di parametri, con una trentina di varianti per volta. Partiva da modelli già addestrati con il gradiente: rifinire una statua è un altro mestiere rispetto a cavarla dal marmo. Nello stesso anno un altro laboratorio ha rovesciato i ruoli. Il modello linguistico propone modifiche a un programma, un valutatore le misura, l'evoluzione sceglie. Così ha trovato un modo di moltiplicare matrici complesse 4×4 con 48 moltiplicazioni, una in meno del record che reggeva dal 1969.

Al posto della mutazione cieca c'è qualcuno che ha letto molto. Il resto dello schema lo riconosco: è quello che studiavo da ragazzo.

Anche la fitness è rimasta. Per insegnare ai modelli a risponderci bene, molti laboratori ne addestrano una. Mostrano alle persone coppie di risposte, chiedono quale preferiscono, e ricavano un secondo modello che dà il voto. Nel 2022 alcuni ricercatori hanno misurato che cosa succede se spingi troppo su quel voto: continua a salire, mentre la qualità, vista da un giudice più affidabile, a un certo punto scende. Le mie quattro prede avrebbero capito al volo.

## Il legame con il continuo

Alla domanda da cui sono partito rispondo con un conto.

I miei cromosomi sono sei numeri reali. Tutti quelli possibili, messi insieme, sono tanti quanti i punti di una retta: hanno la potenza del continuo.

Adesso conta i giudizi. Un giudizio, nella forma più povera, dice sì o no a ogni cromosoma: questo è buono, questo no. Nel 1891 un matematico dimostrò che i modi di dividere un insieme in buoni e cattivi sono sempre più dei suoi elementi. Vale per tre conigli, che puoi giudicare in otto modi. Vale per il continuo.

Le creature possibili hanno la potenza del continuo. I modi di chiamarle migliori sono *più potenti del continuo*.

Il computer, che scrive i numeri con cifre finite, si accontenta di una versione finita della stessa sproporzione. Comunque tu faccia i conti, per quante creature nascano, i criteri per giudicarle saranno di più. Qualcuno ne sceglie uno e lo chiama fitness. Da quel momento ha deciso chi si riproduce, e quasi mai firma.

Da ragazzo cercavo LA funzione. Oggi, quando qualcuno mi dice che una cosa è migliore, o una persona, o una generazione, chiedo di vedere il cortile. Poi cerco la colonna.

## Il codice

Tutti i numeri sulla caccia vengono da un repository che accompagna il saggio, [Hunter & Prey](https://github.com/JacoVame/hunter-and-prey), scritto in C# e pubblicato con licenza MIT. Con gli stessi semi si riottengono gli stessi risultati. Le cacce delle figure si possono avviare e guardare [in questa pagina](https://jacovame.github.io/hunter-and-prey/). I numeri della griglia valgono per quelle regole: 11×11, passi in otto direzioni, tutto visibile, primo turno al cacciatore. Con quattro direzioni sole, per esempio, la preda scappa quasi sempre anche nel cortile vuoto. Quelli del prato vengono da mille cacce per ogni prova, contro un cacciatore scritto a mano.

*Il record delle matrici riguarda i metodi che si possono riapplicare a blocchi, su numeri complessi. Trucchi diversi, validi solo per numeri che si possono scambiare di posto, arrivavano a 48 già nel 1968 e a 46 nel 1970; con l'aritmetica binaria si era scesi a 47. La gara delle manopole usa il caso più favorevole al gradiente: conta la tendenza, non il rapporto.*

## Fonti

*Nel testo ho lasciato le date e tolto i nomi. Chi vuole sapere di chi sono le idee li trova qui, capitolo per capitolo.*

**Capitolo 1**

- 1994: Günter Rudolph, *Convergence Analysis of Canonical Genetic Algorithms*: [ls11-www.cs.tu-dortmund.de](https://ls11-www.cs.tu-dortmund.de/people/rudolph/publications/papers/TNN5.1.pdf)

**Introduzione e capitolo 2**

- 1975: John Holland, *Adaptation in Natural and Artificial Systems*, e gli altri pionieri, nel capitolo storico di Colin Reeves: [sci2s.ugr.es](https://sci2s.ugr.es/sites/default/files/files/Teaching/GraduatesCourses/Metaheuristicas/Bibliography/GeneticAlgorithms.pdf)

**Capitolo 3**

- 1994: Karl Sims e le creature che cadono, in Joel Lehman e altri, *The Surprising Creativity of Digital Evolution*: [arxiv.org](https://arxiv.org/pdf/1803.03453)
- 2026: Tal Oved, Roi Pony, Oshri Naparstek, Udi Barzelay, *Evolution or Illusion?*, appendice D: [arxiv.org](https://arxiv.org/pdf/2609.19799)

**Capitolo 4**

- 1997: David Wolpert e William Macready, *No Free Lunch Theorems for Optimization*: [cse-robotics.engr.tamu.edu](https://cse-robotics.engr.tamu.edu/dshell/cs625/nflthrm.pdf)
- 2011: Joel Lehman e Kenneth Stanley, *Abandoning Objectives*: [cs.swarthmore.edu](https://www.cs.swarthmore.edu/~meeden/cs81/f17/papers/lehman_ecj11.pdf)

**Capitolo 5**

- 1983: Richard Nowakowski e Peter Winkler, e Alain Quilliot, i grafi in cui vince l'inseguitore. Una sintesi: [ar5iv.labs.arxiv.org](https://ar5iv.labs.arxiv.org/html/1001.4457)
- Anni Trenta e 1952: Richard Rado e Abram Besicovitch, il leone e l'uomo: [ar5iv.labs.arxiv.org](https://ar5iv.labs.arxiv.org/html/2012.11181)
- Il leone che vince quando si gioca a turni, nell'introduzione di questo articolo: [www-users.cse.umn.edu](https://www-users.cse.umn.edu/~isler/pub/icra08pe.pdf)

**Capitoli 6 e 7**

- 1994: Craig Reynolds, *Competition, Coevolution and the Game of Tag*, inseguitori evoluti su un piano continuo: [faculty.cc.gatech.edu](https://faculty.cc.gatech.edu/~turk/bio_sim/articles/coevolution_tag_reynolds.pdf)
- 1994: Geoffrey Miller e Dave Cliff, *Co-Evolution of Pursuit and Evasion I*, le fughe imprevedibili: [sussex.ac.uk](https://www.sussex.ac.uk/informatics/cogslib/reports/csrp/csrp311.pdf)

**Capitolo 8**

- 1979: Richard Dawkins e John Krebs, *Arms races between and within species*, Proceedings of the Royal Society B 205: [doi.org](https://doi.org/10.1098/rspb.1979.0081) (riassunto: [biology2.web.ox.ac.uk](https://biology2.web.ox.ac.uk/node/4549446))
- 2024: Donald McLean, Marie Herberstein e Hanna Kokko, i limiti del principio «vita contro cena»: [pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC11461046/)

**Capitolo 9**

- 1995: Dave Cliff e Geoffrey Miller, *Tracking the Red Queen*, proprio su inseguimento e fuga: [scispace.com](https://scispace.com/pdf/tracking-the-red-queen-measurements-of-adaptive-progress-in-1tr4s666wa.pdf)

**Capitolo 10**

- Il costo del gradiente, da tre a cinque volte quello del voto, in Umais Zahid e altri: [arxiv.org](https://arxiv.org/pdf/2304.02658)
- 2025: Xin Qiu e altri, *Evolution Strategies at Scale*: [arxiv.org](https://arxiv.org/pdf/2509.24372v2)
- 2025: AlphaEvolve, Google DeepMind: [deepmind.google](https://deepmind.google/discover/blog/alphaevolve-a-gemini-powered-coding-agent-for-designing-advanced-algorithms/)
- 2022: Leo Gao, John Schulman, Jacob Hilton, *Scaling Laws for Reward Model Overoptimization*: [arxiv.org](https://arxiv.org/abs/2210.10760)
- Il record 4×4 e i suoi limiti: Jean-Guillaume Dumas e altri, [arxiv.org](https://arxiv.org/abs/2506.13242v4), e per i metodi del 1968 e del 1970 [mapleprimes.com](https://mapleprimes.com/posts/230205-About-That-4x4-Matrix-Multiplication-Result)

**Legame**

- 1891: Georg Cantor, l'argomento diagonale: [en.wikipedia.org](https://en.wikipedia.org/wiki/Cantor%27s_diagonal_argument)
