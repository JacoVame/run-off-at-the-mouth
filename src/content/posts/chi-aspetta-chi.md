---
title: "Chi aspetta chi"
description: "Un'onda del 2005, sedici processori e una domanda: che cosa vuol dire fare le cose insieme?"
publishedAt: 2026-12-30
draft: false
level: tecnico
tags: ["calcolo parallelo", "concorrenza", "equazione delle onde", "memoria", "SIMD", "MPI", "Fortran", "C#", "stabilità numerica"]
relates: []
concepts: []
---

*Un'onda del 2005, sedici processori e una domanda: che cosa vuol dire fare le cose insieme?*

<figure>
<img src="/img/posts/chi-aspetta-chi/01-copertina.svg" alt="Una rete di linee su fondo viola disegna un'onda con due creste e due avvallamenti" width="1200" height="600" loading="eager" decoding="async">
<figcaption>

L'onda della tesina, ricalcolata.

</figcaption>
</figure>

Batti un dito al centro di un tamburo. L'onda parte, arriva al bordo, torna indietro. Miliardi di miliardi di particelle si muovono nello stesso momento, e nessuna aspetta il permesso di un direttore.

Prova a far calcolare la stessa onda a una macchina e ti accorgi che il permesso serve eccome. Nel 2005, a Palermo, eravamo in tre a provarci. La tesina che ne uscì si intitolava *Programmazione parallela*, e portava in copertina il disegno di un osservatorio.

L'ho ripresa in mano dopo ventun anni. Il programma compila ancora e dà lo stesso risultato. La spiegazione che avevamo scritto nelle ultime pagine, invece, non regge.

## 1. Cinque punti

Un computer non sa che cosa sia un'onda. Sa riempire una tabella di numeri, uno per ogni punto del tamburo, e poi riempirne un'altra un istante dopo, e un'altra ancora.

La regola per passare da una tabella alla successiva sta in una riga:

> domani = 2 × oggi − ieri + tiro dei vicini

Il *tiro dei vicini* dice quanto un punto sta più in alto o più in basso dei quattro che lo circondano: sopra, sotto, destra, sinistra. Se è rimasto indietro, loro lo tirano su. Se si è spinto troppo avanti, lo riportano giù.

<figure>
<img src="/img/posts/chi-aspetta-chi/02-cinque-punti.svg" alt="Tre griglie: ieri, oggi e domani. Il punto di domani dipende da un punto di ieri e da cinque di oggi" width="748" height="316" loading="lazy" decoding="async">
<figcaption>

Per calcolare il punto rosso servono i sei punti viola. Gli altri possono fare quello che vogliono.

</figcaption>
</figure>

Guarda che cosa serve a un punto per conoscere il proprio domani: sé stesso, com'era ieri e com'è oggi, e quattro vicini, com'erano oggi. Del resto del tamburo può ignorare tutto.

I punti della stessa tabella, quindi, non si aspettano fra loro. Con un milione di calcolatori potresti darne uno a ciascuno e finirebbero tutti insieme.

La tabella di domani, invece, deve aspettare quella di oggi. Se vuoi cinquecento istanti, li fai in fila, e il milione di calcolatori non ti aiuta.

Lo spazio si può dividere, il tempo no. Mi sembrava una distinzione netta.

## 2. Un nome sulle monete

La macchina si chiamava *ziz*. È una parola che si legge su antiche monete di Palermo, e per tradizione la si traduce «fiore». Era un armadio, viola nella foto della tesina, con dentro quattro computer, ciascuno con quattro processori: sedici in tutto, comprati per studiare le stelle.

Il nostro problema era più modesto. Tagliare il tamburo in sedici pezzi, darne uno a ogni processore e cucire i bordi. Chi sta in mezzo al proprio pezzo ha tutti i vicini in casa. Chi sta sul margine ha un vicino che abita dall'altra parte, in un'altra memoria, e a ogni istante deve chiedergli il suo valore.

> **[Aneddoto]**
> **Il teatro del tempo.** Nel 1922 un matematico inglese immaginò di prevedere il tempo atmosferico con sessantaquattromila persone sedute in una sala enorme, simile a un teatro. Ognuna calcolava una sola equazione per un pezzetto di mondo e mostrava il risultato ai vicini su piccoli cartelli luminosi. Al centro un direttore puntava una luce su chi correva troppo e una di altro colore su chi restava indietro. Aveva descritto un computer parallelo prima che esistessero i computer. Uno studioso irlandese ha poi rifatto la stima: di persone ne sarebbero servite più di duecentomila.

Scambiarsi i bordi è più delicato di quanto sembri. Se due vicini si chiamano nello stesso momento, e ciascuno aspetta che l'altro risponda, restano al telefono per sempre. Usavamo una tecnica nota: si colorano i processori di rosso e di nero, i rossi prima parlano e poi ascoltano, i neri fanno il contrario. Funziona, nessuno si blocca.

Rileggendo il codice ho visto un particolare. Rossi o neri, tutti cominciavano dal vicino di sinistra. Il terzo processore non poteva parlare con il quarto finché non aveva finito con il secondo, che aspettava il primo.

<figure>
<img src="/img/posts/chi-aspetta-chi/03-in-fila.svg" alt="Otto processori in riga. Nella tesina i sette scambi occupano sette turni, uno dopo l'altro. Alternando il lato di partenza ne bastano due" width="748" height="560" loading="lazy" decoding="async">
<figcaption>

Otto processori in riga, sette scambi. Ogni trattino è una coppia che si parla.

</figcaption>
</figure>

Avevamo scritto uno scambio in parallelo e i processori lo eseguivano in fila, come tessere di domino. Bastava che i neri cominciassero da destra. Con sedici processori in riga sarebbero bastati due turni, e ne servivano quindici.

Il programma dava comunque i numeri giusti, e un errore così dai risultati non si vede.

## 3. Il colpevole sbagliato

Nelle ultime pagine c'erano i grafici. Con due processori il programma ne sfruttava fra il 70 e l'83 per cento. Con sedici, fra il 21 e il 27. Avevamo sedici operai e il lavoro di quattro.

La nostra spiegazione fu quella dei manuali: più processori, più messaggi, e i messaggi pesano.

C'era un indizio contrario, stampato nella pagina accanto. Con il tamburo più grande ogni operaio ha più lavoro in casa e, in proporzione, meno bordo da scambiare. L'efficienza doveva salire. Era scesa.

Il colpevole, secondo i miei conti, stava in due righe, le più innocenti del programma:

```fortran
up = uc
uc = un
```

Vuol dire: ieri diventa oggi, oggi diventa domani. Si volta pagina. In Fortran, scritto così, il computer ricopia invece tutto il quaderno, numero per numero. E ogni processore ricopiava il quaderno *intero*, anche le quindici parti che non erano sue.

Quel lavoro non si divide. Se aggiungi un operaio, aggiungi un altro che ricopia tutto. E i quattro processori dello stesso computer attingevano alla stessa memoria: misure dell'epoca sullo stesso modello dicono che in quattro ne ottenevano meno del doppio di uno solo.

<figure>
<img src="/img/posts/chi-aspetta-chi/04-66-secondi.svg" alt="Dove vanno i 66 secondi: copie circa 52, calcolo circa 12, non spiegati circa 2, messaggi circa 0,2" width="748" height="388" loading="lazy" decoding="async">
<figcaption>

Tamburo da 2000 punti per lato, sedici processori, 66 secondi letti sul grafico del 2005. La divisione è una stima: le ipotesi sono nelle note.

</figcaption>
</figure>

Ho provato a stimare quanto pesasse. Per il tamburo grande, con sedici processori, il grafico segna circa 66 secondi. Le copie ne spiegano una cinquantina. I messaggi, due decimi.

È una stima, fatta su un grafico letto a occhio e su una macchina che non ho più. Ho però rimesso in moto il programma originale su due processori di oggi, e il comportamento è quello: raddoppiando i processori il tempo di calcolo si dimezza, quello delle copie resta quasi intero.

Il collo di bottiglia stava in quello che ciascuno faceva da solo, e che facevano tutti.

> **[Aneddoto]**
> **Il cronometro e le dita.** Il programma avviava il cronometro e subito dopo chiedeva due numeri da tastiera. Li digitavamo a mano, a ogni prova. I tempi dei nostri grafici contengono quindi anche la velocità delle nostre dita, ed è una parte del lavoro difficile da parallelizzare. Dei due secondi che il mio conto non sa spiegare, può darsi che qualcuno sia nostro.

## 4. Il pasto gratis

Nel marzo del 2005, pochi mesi prima che cominciassimo, un programmatore pubblicò un articolo con un titolo che sarebbe rimasto: il pasto gratis è finito.

Per trent'anni bastava aspettare. Scrivevi un programma lento, l'anno dopo usciva un processore più rapido e il programma correva di più, senza toccarlo. In quegli anni i processori avevano smesso di accelerare, perché scaldavano troppo. I costruttori cominciarono a metterne due, poi quattro, poi cento sullo stesso pezzo di silicio, e lasciarono a chi programma il problema di tenerli occupati.

Il muro che stavamo toccando era un altro, e chi aveva concepito quella famiglia di processori lo conosceva bene. Già nel 1996 uno di loro lo aveva riassunto nel titolo di un articolo: *È la memoria, stupido!* Il processore calcola molto più in fretta di quanto la memoria riesca a servirlo.

Da allora la distanza è cresciuta. Un core di un grande processore di oggi, preso da solo, può fare circa cento volte i calcoli di un processore di ziz. La memoria a sua disposizione, quando lavorano tutti, è cresciuta di quattro o cinque volte. Per il nostro tamburo questo significa usare circa il due per cento della macchina e passare il resto del tempo ad aspettare i numeri.

Rileggendo la tesina ho trovato soprattutto attese: di un vicino, di un messaggio, della memoria.

## 5. Un operaio che non spreca

Ho riscritto il tamburo in C# 15, con .NET 11, e l'ho confrontato con l'uscita del Fortran: differiscono dalla settima cifra decimale. Poi ho cambiato una cosa alla volta.

<figure>
<img src="/img/posts/chi-aspetta-chi/05-tempi.svg" alt="Tempi in secondi: 21,1 nell'ordine del 2005; 2,57 nel verso giusto; 0,58 a manciate; 0,46 a piramidi; 0,23 a piramidi in due" width="748" height="476" loading="lazy" decoding="async">
<figcaption>

Tamburo da 2000 punti per lato, cinquecento istanti. Le prime quattro barre usano un processore solo. Le piramidi sono nel prossimo capitolo.

</figcaption>
</figure>

**Leggere nel verso giusto.** La memoria consegna i numeri a blocchi di sedici, come un libraio che ti dà la pagina intera anche se hai chiesto una parola. Il nostro programma del 2005 leggeva la prima parola di ogni pagina, poi la seconda di ogni pagina, e così via. Scambiare due righe, e leggere le pagine una dopo l'altra, rende il programma otto volte più rapido, sempre con un processore solo.

**Calcolare a manciate.** I processori di oggi sanno applicare la stessa operazione a quattro, otto o sedici numeri in un colpo. Si chiama SIMD, un'istruzione e molti dati. Su un ciclo come questo il compilatore di C# non lo fa al posto tuo, devi chiederlo:

```csharp
var m = Vector512.Load(c + j);
var sum = Vector512.Load(down + j) + Vector512.Load(c + j + 1)
        + Vector512.Load(up + j) + Vector512.Load(c + j - 1)
        - (four * m);
(m + m - Vector512.Load(t + j) + (k * sum)).Store(t + j);
```

Sono i cinque punti del primo capitolo, sedici alla volta, e il programma accelera di altre quattro volte e mezzo.

**Voltare pagina davvero.** L'ultima riga scrive *domani* sopra *ieri*. Nessun altro punto ha più bisogno di quel valore, quindi il terzo quaderno e le copie spariscono. In C# l'ho fatto fin dalla prima versione: nei tempi qui sopra le copie del 2005 non ci sono.

Fin qui ha lavorato un processore solo, e il programma è già trentasette volte più rapido. Adesso ne aggiungo un secondo.

## 6. Tre modi di stare insieme

**Tutti al via.** La libreria TPL di .NET divide il tamburo in fasce, le affida ai processori e aspetta che finiscano tutti prima di passare all'istante successivo. È il direttore con la sua luce. Si scrive in tre righe e per molti problemi basta.

**Basta il vicino.** Con TPL Dataflow ogni fascia è un piccolo attore con una casella di posta. Quando finisce un istante avvisa i due vicini, e riparte appena entrambi l'hanno raggiunta. Nessuno aspetta l'ultimo della sala. È l'erede dei nostri messaggi del 2005, con una differenza che mi piace: il messaggio non trasporta più i numeri. Dice soltanto *puoi andare*.

```csharp
while (mine < last && above >= mine && below >= mine)
{
    mine++;
    Kernel.Rows(field, lambda2, mine, from, to);
    neighbours.Post(new Completed(me, mine));
}
```

Sembra il metodo migliore. Nella mia prova va meglio sul tamburo piccolo, appena meglio su quello medio, e pareggia con il direttore su quello grande. Può darsi che la sosta al via costi più o meno uguale a ogni istante: sul tamburo piccolo pesa, su quello grande si perde nel resto. Anche i messaggi costano, però, e un attore per ogni punto sarebbe un disastro.

**Rubare al tempo.** Qui la distinzione del primo capitolo si incrina. A un punto, per avere il suo domani, basta l'oggi dei vicini. Il centro di una fascia può andare avanti di due istanti, di tre, di dieci, senza sapere niente dei bordi lontani. A ogni istante perde un punto per lato, e il pezzo sicuro si restringe come una piramide. Poi si riempiono gli spazi rimasti fra una piramide e l'altra.

<figure>
<img src="/img/posts/chi-aspetta-chi/06-piramidi.svg" alt="Punti del tamburo in orizzontale, istanti in verticale. Tre zone viola avanzano prima e si restringono; poi due zone rosse riempiono gli spazi" width="748" height="500" loading="lazy" decoding="async">
<figcaption>

Le zone viola avanzano insieme senza parlarsi. Quando hanno finito, insieme avanzano quelle rosse.

</figcaption>
</figure>

Chi lavora così prende un pezzo di tamburo, lo tiene vicino a sé e gli fa vivere sedici istanti prima di rimetterlo a posto. Va in memoria molto meno.

Sul tamburo più grande che ho provato, quattromila punti per lato, **un processore che lavora a piramidi ci mette 2,1 secondi. Due processori che lavorano a fasce, 2,2.** Un operaio che non spreca ne vale due.

In due, a piramidi, scendono a 1,1.

## 7. La velocità delle notizie

Nella tesina c'era un altro errore, stampato in mezzo alle formule.

Se fai passi troppo lunghi nel tempo, il calcolo impazzisce. C'è un limite, e noi avevamo scritto che valeva 1. Vale 0,707. Il nostro 1 è giusto per una corda. Un tamburo ha due dimensioni, e il limite si abbassa.

Il programma usava 0,6 e quindi funzionava. La versione per un processore solo, però, se le chiedevi 0,9 accettava senza protestare. Poco sopra il limite succede questo:

<figure>
<img src="/img/posts/chi-aspetta-chi/07-tamburo.svg" alt="Due tamburi visti dall'alto dopo lo stesso colpo. Con passo 0,60 un'onda ad anello. Con passo 0,72 una scacchiera di valori impazziti al centro" width="748" height="440" loading="lazy" decoding="async">
<figcaption>

Lo stesso colpo, dopo 59 istanti. A sinistra il passo è 0,60, a destra 0,72. [Qui il tamburo si batte](https://jacovame.github.io/who-waits-for-whom/), con il passo che vuoi.

</figcaption>
</figure>

La spiegazione di quel numero risale a un articolo del 1928. Nella griglia una notizia viaggia di una casella per istante, perché ogni punto guarda solo i vicini. In diagonale va più piano: per arrivare alla casella in obliquo deve fare un passo di lato e uno in su. Due istanti per una distanza di 1,414 caselle, cioè 0,707 per istante.

L'onda vera ha la sua velocità e non conosce caselle. Se corre più in fretta della notizia, un punto deve calcolare il proprio domani senza avere ricevuto quello che lo determina. Tira a indovinare, e l'errore si gonfia.

Il limite chiede che *la notizia arrivi prima dell'effetto*.

È la stessa regola che permette le piramidi del capitolo precedente. Se una notizia fa una casella per istante, so esattamente quanto a lungo due regioni lontane possono ignorarsi senza rischio. Anche l'universo ha una regola del genere, con la luce al posto delle caselle. Due eventi abbastanza lontani, in un tempo abbastanza breve, non possono influenzarsi, e quale sia avvenuto prima dipende da chi guarda.

*Parallelo*, di solito, si traduce con *nello stesso momento*. Dopo questa rilettura direi che due lavori sono paralleli quando nessuno dei due ha bisogno di una notizia dall'altro. Il momento in cui li fai è un dettaglio dell'orologio.

Parallelizzare un programma è un lavoro di ascolto. Vai da ogni pezzo e gli chiedi: tu, chi stai aspettando? Molte volte la risposta è *nessuno*. Molte altre è *la memoria*. Qualche volta è *lui, ma solo perché ci siamo messi in fila male*.

## 8. Che cosa è cambiato

**È cambiato**

- Il vicino: nel 2005 stava in un altro computer, oggi spesso sta sullo stesso pezzo di silicio
- Il prezzo: il calcolo è diventato quasi gratis, spostare un numero no
- Gli attrezzi: quello che chiedeva una biblioteca di messaggi oggi sta in un linguaggio di uso comune
- Chi paga: le macchine più parallele di oggi si costruiscono per l'intelligenza artificiale, e i tamburi ne approfittano

**È rimasto**

- I cinque punti
- Il limite di 0,707
- La tentazione di aggiungere operai prima di guardare come lavora il primo

Davanti alla memoria lenta un'azienda ha rovesciato il problema: costruisce processori grandi quanto un piatto, con centinaia di migliaia di piccoli calcolatori, ciascuno con la propria memoria accanto e quattro vicini con cui parlare. È la nostra griglia, fatta di silicio, e c'è chi l'ha usata per calcolare onde sismiche.

E l'Osservatorio di Palermo, che ci aveva aperto la porta di ziz, non ha smesso. Nel 2025 ha pubblicato la simulazione di una stella esplosa: venti milioni di ore di calcolo su uno dei supercomputer più grandi d'Europa. Sotto, da qualche parte, ci sono punti che chiedono notizie ai vicini.

## Il legame con il continuo

Il tamburo della matematica ha infiniti punti, tanti quanti quelli di una retta: la potenza del continuo. La mia griglia ne ha quattro milioni, e perfino la griglia più fine che potrei sognare, raffinata all'infinito, ne avrebbe quanti i numeri con cui conti le pecore. Dovrebbe perdersi quasi tutto.

Invece l'onda si ritrova intera, perché è *continua*: punti vicini hanno valori vicini. Se conosci i valori su quella griglia raffinata all'infinito, quelli in mezzo non hanno scelta. Così le onde continue possibili sono tante quante i punti della retta, e nessuna in più.

Adesso togli il vincolo. Lascia che ogni punto del tamburo prenda il valore che vuole, senza guardare chi ha accanto. Il numero dei tamburi possibili esplode, e supera quello dei punti della retta. Sono *più potenti del continuo*.

È il parallelismo perfetto: infiniti punti, nessuno che aspetti nessuno. E non suona. Quasi tutti quei tamburi sono rumore, senza una forma né un ritmo.

A tenere insieme la musica sono i legami, gli stessi che ci costringono ad aspettare. Chi scrive programmi passa le giornate a cercare di toglierne, me compreso. Conviene ricordarsi di lasciare quelli che fanno il suono.

## Note e fonti

*Nel testo ho lasciato le date e tolto i nomi. Chi vuole sapere di chi sono le idee li trova qui.*

**Da dove nasce**

*Programmazione Parallela. Risoluzione numerica dell'equazione dell'onda in due dimensioni*, tesina di tirocinio, Università degli Studi di Palermo e Osservatorio Astronomico, 2005. È un lavoro a più mani; la rilettura e le critiche sono soltanto mie. Per la trascrizione, le prove al computer e la stesura mi sono fatto aiutare da un assistente AI. Gli errori sono miei. Le figure le disegna uno script, con i numeri di queste note.

**Come sono fatte le misure**

Macchina cloud con 2 processori virtuali Intel Xeon (AVX-512) e 8 GB di memoria; .NET 11.0.1; singola precisione; 500 livelli come nel 2005; mediana di 7 prove, inizializzazione esclusa.

| Tamburo da 2000 punti per lato | Un processore | Due |
| --- | --- | --- |
| Ordine di lettura del 2005 | 21,1 s | |
| Nel verso giusto | 2,57 s | |
| SIMD | 0,576 s | |
| Fasce (TPL) | 0,574 s | 0,317 s |
| Attori (Dataflow) | 0,577 s | 0,296 s |
| Piramidi | 0,457 s | 0,229 s |

| Tamburo da 4000 punti per lato | Un processore | Due |
| --- | --- | --- |
| SIMD | 4,84 s | |
| Fasce (TPL) | 4,85 s | 2,20 s |
| Attori (Dataflow) | 3,94 s | 2,23 s |
| Piramidi | 2,10 s | 1,08 s |

Sul tamburo da 1000, in due, le fasce impiegano 0,101 s e gli attori 0,071. Due processori sono pochi e la macchina è condivisa con altri: i rapporti contano più dei secondi, e su un computer con molti core la classifica può cambiare. Tutte le versioni in C# danno risultati identici bit per bit. Dal Fortran originale differiscono al massimo di 5 × 10⁻⁷. Il codice, con il metodo del 2005 riscritto in F# e le versioni di oggi in C#: [github.com](https://github.com/JacoVame/who-waits-for-whom). Il programma originale non c'è.

**Capitolo 2**

- Ziz, le monete e il «fiore», che resta un'ipotesi: [treccani.it](https://www.treccani.it/enciclopedia/palermo_(Dizionario-di-Storia)/) e [balarm.it](https://www.balarm.it/news/da-mabbanath-a-balarm-una-storia-di-2000-anni-l-origine-di-tutti-i-nomi-di-palermo-140085)
- Il cluster Compaq HPC160 nel rapporto 2006 dell'Osservatorio: [cerere.astropa.unipa.it](http://cerere.astropa.unipa.it/Rapporto_Annuale/DOCOSS2006/HTML/node63.html)
- 1922: Lewis Fry Richardson, *Weather Prediction by Numerical Process*, p. 219. Il brano e un dipinto della sala, in una nota di Peter Lynch: [emetsoc.org](https://www.emetsoc.org/?p=1792). La stima corretta a 204.800 persone, sempre di Lynch: [maths.ucd.ie](https://maths.ucd.ie/~plynch/Publications/64000.html)

**Capitolo 3**

I 66 secondi sono letti a occhio, con un margine del 10%, sul grafico della griglia 2000 (circa 223 s con un processore, efficienza 21% con 16). Le copie: 16 GB per processo in 498 passi, 4 processi per computer, 2,47 GB/s di banda misurata nel 2000 su un ES40 a 667 MHz, il modello di ziz. Il calcolo: si suppone che si divida per sedici senza perdite. I messaggi: disposizione 4 × 4, tutti in sequenza, 66 MB/s e 2,9 microsecondi l'uno. Sono i valori della prima generazione di quella rete, e ziz aveva la seconda, più veloce. Anche con una latenza dieci volte peggiore resterebbero sotto il mezzo secondo. I due secondi non spiegati sono meno dell'errore di lettura.

Il programma originale sui due processori di oggi, griglia 2000: il calcolo passa da 30,4 s a 12,4 o 15,3, secondo come si taglia il tamburo; le copie da 2,25 a 1,77 o 2,18. La prova si può rifare con la versione in F#: una volta letta la memoria nel verso giusto, il secondo processo accelera il lavoro di 1,36 volte se ognuno copia tutto, di 1,88 se copia solo la propria parte.

- La banda di memoria degli AlphaServer ES40: John McCalpin, STREAM: [cs.virginia.edu](https://www.cs.virginia.edu/stream/by_name/Bandwidth.html)
- La rete Memory Channel, prima e seconda generazione: [shiftleft.com](http://shiftleft.com/mirrors/www.hpl.hp.com/hpjournal/dtj/vol9num1/vol9num1art3.pdf)

**Capitolo 4**

- 2005: Herb Sutter, *The Free Lunch Is Over*, Dr. Dobb's Journal 30(3), in rete dal dicembre 2004: [cs.utexas.edu](https://www.cs.utexas.edu/~lin/cs380p/Free_Lunch.pdf)
- 1996: Richard Sites, fra i due responsabili dell'architettura Alpha, *It's the Memory, Stupid!*, Microprocessor Report, 5 agosto: [cecs.uci.edu](https://www.cecs.uci.edu/~papers/mpr/MPR/ARTICLES/101004.pdf). La sua influenza sull'ultimo Alpha: [en.wikipedia.org](https://en.wikipedia.org/wiki/Alpha_21364)
- Il confronto fra core usa il picco in singola precisione: 1,33 miliardi di operazioni al secondo per l'Alpha a 667 MHz ([hpcwire.com](https://www.hpcwire.com/1999/12/03/compaq-presents-the-roadmap-of-alpha-and-alphaserver-sc/)), circa 128 per un core di Intel Xeon 6980P a frequenza base, calcolate con due unità vettoriali da 512 bit ([intel.com](https://www.intel.com/content/www/us/en/products/sku/240777.html)). La memoria, sempre di picco e divisa fra tutti i core: 1,3 GB/s su ziz ([manualmachine.com](https://manualmachine.com/compaq/dh64baaaaalphaserveres40/21796584-technical-brief)), da 4,8 a 6,6 sullo Xeon. Il due per cento è una stima con il modello *roofline*.

**Capitoli 5 e 6**

- C# 15 e .NET 11: [devblogs.microsoft.com](https://devblogs.microsoft.com/dotnet/announcing-dotnet-11/)
- SIMD in .NET, e le larghezze che dipendono dal processore: [learn.microsoft.com](https://learn.microsoft.com/en-us/dotnet/standard/simd)
- TPL Dataflow: [learn.microsoft.com](https://learn.microsoft.com/en-us/dotnet/standard/parallel-programming/dataflow-task-parallel-library)
- Il codice del capitolo 6 è semplificato; quello completo gestisce anche errori, cancellazione e fasce di bordo.
- Le piramidi si chiamano *temporal blocking*, qui nella variante *split tiling*.

**Capitolo 7**

- 1928: Richard Courant, Kurt Friedrichs, Hans Lewy, *Über die partiellen Differenzengleichungen der mathematischen Physik*, Mathematische Annalen 100, pp. 32-74: [eudml.org](https://eudml.org/doc/159283). Nel nostro schema il limite è 1/√2. Il ragionamento sulla notizia che arriva in tempo dice che sopra 0,707 non può funzionare. Che sotto funzioni si dimostra con un conto a parte, l'analisi di von Neumann.
- 2012: la distinzione fra parallelismo e concorrenza, Rob Pike: [go.dev](https://go.dev/talks/2012/waza.slide)

**Capitolo 8**

- 2022: Mathias Jacquelin, Mauricio Araya-Polo, Jie Meng, onde sismiche su un processore grande quanto un wafer, 850.000 calcolatori con quattro vicini ciascuno: [arxiv.org](https://arxiv.org/abs/2204.03775). Lì le dimensioni sono tre e i punti venticinque.
- 2025: la simulazione di Cassiopea A sul supercomputer Leonardo, Astronomy & Astrophysics 696, A188. I venti milioni di ore sono della prova più grande: [arxiv.org](https://arxiv.org/pdf/2503.14455). Leonardo era decimo al mondo nel novembre 2025: [top500.org](https://top500.org/lists/2025/11)

**Legame**

Le funzioni continue su un quadrato sono determinate dai valori sui punti razionali, che sono numerabili: sono quindi $\mathfrak{c}$, la potenza del continuo. Le funzioni qualsiasi sono $2^{\mathfrak{c}}$. Il tamburo al limite di tutte le griglie ha una quantità numerabile di punti, ma densa.
