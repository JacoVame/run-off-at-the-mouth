# Chi aspetta chi · revisione del 30 dicembre 2026

Testo di partenza: `saggio/chi-aspetta-chi.md` del bundle di revisione. Il brief chiedeva di non riscrivere il saggio: qui ci sono 35 sostituzioni, tutte elencate: 15 di sostanza, 18 di forma e 2 scelte dall'autore. Il resto del testo è identico; le note finali sono state riscritte dove le fonti lo richiedevano.

## 1. Correzioni di sostanza

La più seria è quella del capitolo 6 (Dataflow): il testo spiegava la misura al contrario.

| Cap. | Prima | Dopo | Perché |
| --- | --- | --- | --- |
| 2 | Per sedici processori sarebbero bastati due turni, e ne servivano quindici. | Con sedici processori in riga sarebbero bastati due turni, e ne servivano quindici. | Vale per la disposizione 1 × 16. In quella 4 × 4, usata per i 66 secondi, i turni sono tre per direzione |
| 3 | Il colpevole stava in due righe, le più innocenti del programma: | Il colpevole, secondo i miei conti, stava in due righe, le più innocenti del programma: | La certezza era più alta della prova: è una stima su tempi letti a occhio |
| 3 | misure dell'epoca su macchine sorelle dicono che in quattro ne ottenevano meno del doppio di uno solo. | misure dell'epoca sullo stesso modello dicono che in quattro ne ottenevano meno del doppio di uno solo. | Nella tabella STREAM c'è anche il modello a 667 MHz con 4 processori: 2.473 MB/s contro 1.331 (1,86 volte) |
| 3 | Ma ho rimesso in moto il programma originale su due processori di oggi, e il comportamento è quello: raddoppiando i processori il calcolo si accorcia, le copie no. | Ho però rimesso in moto il programma originale su due processori di oggi, e il comportamento è quello: raddoppiando i processori il tempo di calcolo si dimezza, quello delle copie resta quasi intero. | Nel programma originale le copie scendono un poco (2,25 → 1,77 o 2,18 s; rifatto oggi: 2,67 → 2,35 o 2,62). «Le copie no» vale solo con i cicli corretti |
| 3 | Dei tre secondi che il mio conto non sa spiegare, può darsi che qualcuno sia nostro. | Dei due secondi che il mio conto non sa spiegare, può darsi che qualcuno sia nostro. | Con la banda del modello giusto i secondi non spiegati sono 2,1 |
| 4 | Nella primavera del 2005, pochi mesi prima che cominciassimo, un programmatore pubblicò un articolo con un titolo che sarebbe rimasto: il pasto gratis è finito. | Nel marzo del 2005, pochi mesi prima che cominciassimo, un programmatore pubblicò un articolo con un titolo che sarebbe rimasto: il pasto gratis è finito. | Dr. Dobb's Journal 30(3), marzo 2005; in rete da dicembre 2004 |
| 4 | Il muro che stavamo toccando era un altro, e chi progettava i processori di ziz lo conosceva bene. Uno di loro lo aveva riassunto nel titolo di un articolo: *È la memoria, stupido!* | Il muro che stavamo toccando era un altro, e chi aveva concepito quella famiglia di processori lo conosceva bene. Già nel 1996 uno di loro lo aveva riassunto nel titolo di un articolo: *È la memoria, stupido!* | L'autore guidò, con un collega, la definizione dell'architettura; non risulta che abbia progettato il processore di ziz |
| 5 | differiscono alla settima cifra. | differiscono dalla settima cifra decimale. | Scarto massimo 5 × 10⁻⁷ su un'onda alta 1 |
| 5 | I processori di oggi sanno applicare la stessa operazione a sedici numeri in un colpo. Si chiama SIMD, un'istruzione e molti dati. In C# il compilatore non lo fa al posto tuo, devi chiederlo: | I processori di oggi sanno applicare la stessa operazione a quattro, otto o sedici numeri in un colpo. Si chiama SIMD, un'istruzione e molti dati. Su un ciclo come questo il compilatore di C# non lo fa al posto tuo, devi chiederlo: | Sedici richiede AVX-512, che molti processori non hanno (il codice stesso prevede 128 e 256 bit). La seconda frase ora dice quello che la misura mostra |
| 5 | quindi il terzo quaderno e le copie spariscono. | quindi il terzo quaderno e le copie spariscono. In C# l'ho fatto fin dalla prima versione: nei tempi qui sopra le copie del 2005 non ci sono. | `WaveField` ha due soli livelli in tutte le varianti: il testo lasciava credere che le 37 volte comprendessero le copie eliminate |
| 6 | Sembra il metodo migliore. Nella mia prova va un po' meglio sui tamburi piccoli e pareggia con il direttore su quello grande. I messaggi costano, e ripagano solo se ogni messaggio porta con sé parecchio lavoro. Un attore per ogni punto sarebbe un disastro. | Sembra il metodo migliore. Nella mia prova va meglio sul tamburo piccolo, appena meglio su quello medio, e pareggia con il direttore su quello grande. Può darsi che la sosta al via costi più o meno uguale a ogni istante: sul tamburo piccolo pesa, su quello grande si perde nel resto. Anche i messaggi costano, però, e un attore per ogni punto sarebbe un disastro. | La spiegazione contraddiceva la misura: il guadagno c'è dove ogni messaggio porta MENO lavoro (−30% a 1000, −6% a 2000, +1% a 4000). Quella nuova è un'ipotesi e lo dice |
| 7 | Il programma usava 0,6 e quindi funzionava. Se però gli chiedevi 0,9 accettava senza protestare. Prova tu: | Il programma usava 0,6 e quindi funzionava. La versione per un processore solo, però, se le chiedevi 0,9 accettava senza protestare. Poco sopra il limite succede questo: | Solo il seriale chiede il valore; nel parallelo è fisso. «Prova tu» non regge con una figura ferma: il tamburo da battere è nel link della didascalia |
| 7 | non possono influenzarsi, e non ha nemmeno senso chiedere quale sia avvenuto prima. | non possono influenzarsi, e quale sia avvenuto prima dipende da chi guarda. | Più preciso: per eventi separati così, l'ordine cambia con l'osservatore |
| 8 | E il gruppo di Palermo che ci aveva aperto la porta di ziz non ha smesso. | E l'Osservatorio di Palermo, che ci aveva aperto la porta di ziz, non ha smesso. | Verificabile è l'Osservatorio, non che il gruppo sia lo stesso |
| Legame | Se conosci il valore su una griglia abbastanza fitta, quelli in mezzo non hanno scelta. | Se conosci i valori su quella griglia raffinata all'infinito, quelli in mezzo non hanno scelta. | Con una griglia finita, per quanto fitta, è falso: fra due punti passano infinite onde continue. Serve un insieme denso |

## 2. Passata stop-slop

**Sui punteggi.** Sono giudizi miei sulla griglia della skill (Directness, Rhythm, Trust, Authenticity, Density; sotto 35/50 si riscrive). I conteggi più sotto sono misure, sul testo senza note, codice e didascalie.

| | Directness | Rhythm | Trust | Authenticity | Density | Totale |
| --- | --- | --- | --- | --- | --- | --- |
| Prima | 8 | 7 | 8 | 8 | 8 | **39/50** |
| Dopo | 9 | 8 | 9 | 8 | 8 | **42/50** |

| Schema | Prima | Dopo |
| --- | --- | --- |
| Trattini lunghi | 0 | 0 |
| Avverbi in -mente | 1 | 1 («esattamente») |
| Davvero, proprio, soltanto, insomma | 7 | 5 (tre sono «il proprio» possessivo) |
| Annunci («due cose», «dice questo», «il motivo è»…), contati a mano | 7 | 0 |
| Domande con risposta immediata | 1 | 0 |
| Frasi di quattro parole o meno | 28 | 20 (sei sono titoletti) |
| Paragrafi con chiusa di sette parole o meno | 17 su 65 | 13 su 65 |

| Cap. | Prima | Dopo | Perché |
| --- | --- | --- | --- |
| sottotitolo | che cosa vuol dire, davvero, fare le cose insieme? | che cosa vuol dire fare le cose insieme? | «davvero» rafforza senza aggiungere |
| 1 | Se si è spinto troppo avanti, lo riportano giù. L'onda è tutta qui. | Se si è spinto troppo avanti, lo riportano giù. | Chiusa a effetto: la regola in evidenza lo dice già |
| 1 | Ne seguono due cose. La prima è che i punti della stessa tabella non si aspettano fra loro. | I punti della stessa tabella, quindi, non si aspettano fra loro. | Annuncio («due cose, la prima, la seconda») |
| 1 | La seconda è che la tabella di domani deve aspettare quella di oggi. | La tabella di domani, invece, deve aspettare quella di oggi. | Come sopra |
| 1 | Mi sembrava una distinzione netta. Più avanti si incrina. | Mi sembrava una distinzione netta. | Anticipazione: l'imperfetto basta, e il capitolo 6 riprende il filo |
| 3 | Si volta pagina. Solo che in Fortran, scritto così, il computer non volta pagina. Ricopia il quaderno, numero per numero. E ogni processore ricopiava il quaderno *intero*, anche le quindici parti che non erano sue. | Si volta pagina. In Fortran, scritto così, il computer ricopia invece tutto il quaderno, numero per numero. E ogni processore ricopiava il quaderno *intero*, anche le quindici parti che non erano sue. | Contrasto «non X. Y» |
| 3 | Il collo di bottiglia, insomma, stava in quello che ciascuno faceva da solo, e che facevano tutti. | Il collo di bottiglia stava in quello che ciascuno faceva da solo, e che facevano tutti. | Riempitivo |
| 5 | rende il programma otto volte più rapido. Con un processore solo. | rende il programma otto volte più rapido, sempre con un processore solo. | Frammento a effetto |
| 5 | Sono i cinque punti del primo capitolo, sedici alla volta. Altre quattro volte e mezzo. | Sono i cinque punti del primo capitolo, sedici alla volta, e il programma accelera di altre quattro volte e mezzo. | Frammento a effetto |
| 5 | Fin qui ha lavorato un processore solo, e il programma è già trentasette volte più rapido. Solo adesso ne aggiungo un secondo. | Fin qui ha lavorato un processore solo, e il programma è già trentasette volte più rapido. Adesso ne aggiungo un secondo. | «solo» ripetuto |
| 6 | Qui torna la distinzione del primo capitolo. Il domani aspetta l'oggi, ma quale oggi? Solo quello dei vicini. | Qui la distinzione del primo capitolo si incrina. A un punto, per avere il suo domani, basta l'oggi dei vicini. | Domanda con risposta immediata; «si incrina» arriva qui, dove succede |
| 7 | Il limite dice questo: *la notizia deve arrivare prima dell'effetto*. | Il limite chiede che *la notizia arrivi prima dell'effetto*. | Annuncio |
| 7 | Parallelo, di solito, si traduce con *nello stesso momento*. Dopo questa rilettura direi un'altra cosa: due lavori sono paralleli quando nessuno dei due ha bisogno di una notizia dall'altro. | *Parallelo*, di solito, si traduce con *nello stesso momento*. Dopo questa rilettura direi che due lavori sono paralleli quando nessuno dei due ha bisogno di una notizia dall'altro. | Annuncio («direi un'altra cosa:») |
| 7 | E allora parallelizzare un programma è un lavoro di ascolto. Si va da ogni pezzo e gli si chiede: tu, chi stai aspettando? | Parallelizzare un programma è un lavoro di ascolto. Vai da ogni pezzo e gli chiedi: tu, chi stai aspettando? | Impersonale: ora il lettore è nella stanza |
| 8 | C'è chi, davanti alla memoria lenta, ha rovesciato il problema. Un'azienda costruisce processori | Davanti alla memoria lenta un'azienda ha rovesciato il problema: costruisce processori | Soggetto vago |
| Legame | Dovrebbe perdersi quasi tutto. ¶ Invece l'onda la ritrova. Il motivo è che l'onda è *continua*: punti vicini hanno valori vicini. | Dovrebbe perdersi quasi tutto. ¶ Invece l'onda si ritrova intera, perché è *continua*: punti vicini hanno valori vicini. | «la ritrova» non aveva un oggetto chiaro; annuncio del motivo |
| Legame | Quasi nessuno di quei tamburi ha una forma, un ritmo, un'onda. Sono rumore. | Quasi tutti quei tamburi sono rumore, senza una forma né un ritmo. | Terna più frammento finale |
| 5 | var sum = Vector512.Load(down + j) + Vector512.Load(c + j + 1) + Vector512.Load(up + j)         + Vector512.Load(c + j - 1) - (four * m); | var sum = Vector512.Load(down + j) + Vector512.Load(c + j + 1)         + Vector512.Load(up + j) + Vector512.Load(c + j - 1)         - (four * m); | Solo a capo: la riga usciva dal riquadro. Operazioni e ordine identici |

**Aggiunta dopo la revisione della PR:** «Un studioso» diventa «Uno studioso» (cap. 2), un refuso del testo di partenza che la passata non aveva visto.

**Lasciato com'è, perché è la tua voce:** «Era scesa.», «Funziona, nessuno si blocca.», «E non suona.», «Un operaio che non spreca ne vale due.», la chiusa sui legami.

**Le cinque frasi in prima persona**, riviste con l'autore il 30 dicembre. Restano come sono «Mi sembrava una distinzione netta», «me compreso» e «la rilettura e le critiche sono soltanto mie». Cambiano le altre due:

| Cap. | Prima | Dopo | Perché |
| --- | --- | --- | --- |
| 4 | Aspettare un vicino, aspettare un messaggio, aspettare la memoria. Comincio a pensare che la programmazione parallela si occupi soprattutto di questo. | Rileggendo la tesina ho trovato soprattutto attese: di un vicino, di un messaggio, della memoria. | Scelta tua del 30 dicembre |
| 7 | Quel numero ha una spiegazione che trovo bellissima, e risale a un articolo del 1928. | La spiegazione di quel numero risale a un articolo del 1928. | Scelta tua del 30 dicembre |

## 3. Priorità A del brief

| Punto | Esito |
| --- | --- |
| Cap. 3, il colpevole | La parte solida: i messaggi pesano pochissimo (0,2 s su 66, meno di 0,5 anche con una latenza dieci volte peggiore). La parte stimata: che le copie pesino 52 s. Oggi, nel programma originale, le copie sono il 7-14% del tempo, quindi l'ablazione prova che non si dividono, non che nel 2005 pesassero così. Testo attenuato |
| Cap. 3, «l'efficienza doveva salire» | Regge: conta il rapporto fra bordo e area a ogni passo, e il numero di passi si semplifica. Confronto fra figure 6 e 7, stessa geometria: 83→70, 60→50, 44→36, 23→21 |
| Cap. 2, la coda | Regge per 1 × 16: risimulata, 15 turni contro 2 (4 processori: 3 contro 2; 8: 7 contro 2). Aggiunto «in riga» |
| Cap. 7, perché 0,707 | Semplificazione onesta: il testo spiega perché sopra non può funzionare, la nota dice che il resto si dimostra a parte. Risimulato: 0,707 regge 700 istanti, 0,71 esplode a 139, 0,72 a 59 |
| Legame, cardinalità | I conti sono giusti. Sbagliata una frase: «griglia abbastanza fitta» (vedi sopra) |
| Cap. 6, «ne vale due» | Vero su quella macchina e quella griglia. Sulla griglia 2000 no: 0,457 s da solo contro 0,317 in due a fasce. Il testo dice già quale tamburo, e le note mettono in guardia |

Il programma del 2005 è stato ricompilato ed eseguito oggi (gfortran, Open MPI, 2 processori): `docs/riproducibilita-chi-aspetta-chi/ablation-fortran-2005-riprova.csv`. Il sorgente non è pubblico; nel repository c'è il metodo riscritto in F#, e la sua ablazione dice la stessa cosa: con le copie intere il secondo processo rende 1,36 volte, copiando solo la propria parte 1,88. Il C# non è stato rieseguito: qui non c'è .NET 11.

## 4. Fonti

Lette il 30 dicembre 2026, quasi tutte con uno strumento che riassume la pagina.

| Fonte | Esito |
| --- | --- |
| Treccani, tag *ziz* | Pagina di ricerca, a volte vuota. **Sostituita** con la voce del Dizionario di Storia («forse si chiamava»); aggiunta Balarm per le monete |
| Rapporto 2006 dell'Osservatorio | Si apre. Nomina l'HPC160 e il file `ziz_schema`; non dà processori né memoria |
| Richardson, 1922 | Confermati luci, cartelli, un'equazione a testa, 64.000. **Aggiunta** la nota di Lynch con il brano |
| Lynch, 204.800 | Confermato |
| STREAM, ES40 | **Migliorata**: c'è la riga del modello a 667 MHz con 4 processori, che la revisione della tesina dava per non trovata. Copie da 51 a 52 s, non spiegati da 3 a 2 |
| Memory Channel | La latenza di 3,3 µs **non è nella fonte**: dice 2,9 per la prima generazione e 2,17 per la seconda. 66 MB/s è la prima; la seconda, quella di ziz, ne dà 88. Nota riscritta, conto invariato |
| Sutter, 2005 | gotw.ca non si apre da qui. **Sostituita** con la copia dell'Università del Texas, che porta la data |
| Sites, 1996 | **Aggiunto l'originale**. Guidò con un collega la definizione dell'architettura Alpha |
| Picco dell'Alpha | 1,33 miliardi: confermato |
| Memoria di ziz, Xeon 6980P | Mancavano le fonti. **Aggiunte** la scheda tecnica Compaq (5,2 GB/s per quattro processori) e la pagina Intel |
| .NET 11, Dataflow, SIMD | Confermati. Nessuna pagina ufficiale trovata dice se il JIT vettorizzi i cicli: la frase ora si appoggia alla misura (2,57 contro 0,58 s) |
| Courant, Friedrichs, Lewy | Confermati volume e pagine; **aggiunto** il link |
| Pike, 2012 | Confermato |
| Wafer | Confermati onde sismiche, tre dimensioni, 25 punti, 850.000 calcolatori, quattro vicini |
| Cassiopea A | Confermati Palermo, Leonardo e i 20 milioni di ore, per la prova più grande. **Aggiunto** il riferimento alla rivista. |

## 5. Immagini

| Figura | Esito |
| --- | --- |
| 1, copertina | Il PNG era una cattura sbagliata: pagina a sinistra, metà destra vuota. **Ridisegnata**, senza titolo dentro |
| 2, 3, 6 | Corrette. Ridisegnate in SVG |
| 4, i 66 secondi | Aggiornati i numeri (52, 12, 2, 0,2) |
| 5, i tempi | «Come nel 2005» diventa «Nell'ordine del 2005»: quella barra non contiene le copie |
| 7, il tamburo | Negli articoli il sito non ammette script (spec F1e). Nel post c'è una figura ferma, 0,60 contro 0,72 dopo 59 istanti, calcolata con lo stesso schema; il tamburo da battere sta su una pagina a parte |

Gli SVG portano il proprio fondo, come in *Migliore di chi?*, e si leggono nei tre temi. Li genera `docs/riproducibilita-chi-aspetta-chi/figure.py`.

## 6. Prove sul sito

In una copia di `main` (a1f34b7) con `draft: false`: `check-post-assets` OK; `npm test` 129 su 129; contrasti OK; build 20 pagine; `check-dist` OK. Tre temi a 1280 e 390 px: nessuna immagine rotta, nessuna barra orizzontale, nessun errore in console. Test Playwright di Esplora, Leggi, lettore, home e codice: 135 passati, 2 saltati. I riferimenti visivi non sono stati rigenerati: va fatto in CI.

A 390 px il lettore riduce le figure 2 e 6 a francobolli, in parte sotto la lente (88 e 85 px). È il comportamento già registrato in F1e-F8; con la lente si vedono intere.

## 7. Decisioni dell'autore, 30 dicembre 2026

- Data 30 dicembre 2026 e livello `tecnico`: confermati.
- Il Fortran originale resta fuori dal repository `who-waits-for-whom`; la nota lo dice.

## 8. Ancora aperto

- [x] Pagina del tamburo, a cui rimanda la figura del capitolo 7: [online](https://jacovame.github.io/who-waits-for-whom/) dal 30 dicembre.
- [x] `draft: false` e riferimenti visivi rigenerati in CI. Il sito resta offline per scelta dell'autore.
- [ ] Relazioni, che lascio vuote. Ne propongo una: `migliore-di-chi`, `analogo`. Là due menti «ognuna decide con il proprio orologio […] senza aspettare l'altra», e tutti e due i saggi chiudono su «più potenti del continuo».
