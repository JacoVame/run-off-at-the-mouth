---
title: "Il test che deve poter fallire"
description: "Cento per cento di copertura e nessuna certezza: il mutation testing da Lipton a Stryker, con Popper, i mutanti equivalenti e un confine che nessuno aveva testato."
publishedAt: 2026-11-30
updatedAt: 2026-12-28
draft: false
level: tecnico
tags: ["il trucco sul tavolo", "mutation testing", "test", "falsificabilità", "Popper", "code coverage", "C#", "Java", "Rust"]
relates:
  - { to: il-terzo-mondo, type: analogo }
---

*Il trucco sul tavolo · mutation testing, o come sabotare la propria macchina*

<img src="/img/il-test-che-puo-fallire/01-ruote-quadrate.webp" alt="Un ispettore certifica una macchina con le ruote quadrate mentre un tecnico infila un ingranaggio difettoso" width="1376" height="768" loading="eager" decoding="async">

C'è qualcosa di rassicurante in una dashboard tutta verde: test superati, pipeline completata, copertura al cento per cento. Possiamo dormire tranquilli? Dipende da che cosa abbiamo davvero verificato. Prendiamo un metodo di una riga:

```csharp
public bool CanAccess(int age)
    => age >= 18;
```

Due test, entrambi verdi, e la copertura tocca ogni riga:

```csharp
Assert.True(CanAccess(25));
Assert.False(CanAccess(10));
```

Ora introduciamo un errore di proposito, cambiando `>=` in `>`. I test continuano a passare, la copertura non si muove, il comportamento è cambiato: un diciottenne, adesso, non entra. **Abbiamo verificato che il codice viene eseguito, non che il suo comportamento sia corretto.** Il resto di questo articolo è un modo di prendere sul serio quella frase.

## Una domanda di filosofia della scienza

Karl Popper, nella ricostruzione dell'*Internet Encyclopedia of Philosophy*, sostiene che le teorie scientifiche si riconoscono perché implicano previsioni che future osservazioni potrebbero rivelare false. Una teoria che si protegge da qualunque smentita, aggiungendo ipotesi *ad hoc* ogni volta che qualcosa va storto, smette di essere scientifica. Il criterio serve a separare la scienza dalla metafisica e dal mito, e Popper lo propone come criterio di **demarcazione**.

L'analogia con i test è mia, e la dichiaro tale: Popper parlava di teorie fisiche, non di xUnit. Ma mi sembra impossibile non vederla. Un test che non può fallire, qualunque cosa succeda al codice che sta controllando, è una teoria immunizzata: afferma qualcosa di così vago che nessun fatto può smentirla. Verde per sempre non vuol dire corretto, vuol dire **non falsificabile**. La copertura misura se il test ha *toccato* il codice; non misura se il test sarebbe in grado di accorgersi di un'alterazione. Per saperlo bisogna alterare il codice e vedere se qualcuno protesta.

## Dietro le quinte: sabotare la macchina

L'idea è quella del *mutation testing*, più vecchia di quanto si pensi. La storia raccontata da Wikipedia e dalla ricerca accademica la fa risalire al 1971, a un lavoro di Richard Lipton, allora studente; il testo che l'ha resa nota è del 1978, *Hints on Test Data Selection: Help for the Practicing Programmer*, di DeMillo, Lipton e Sayward, uscito sulla rivista *Computer*. La prima implementazione di uno strumento è di Timothy Budd, nel suo dottorato a Yale, e Budd ringrazia Lipton come colui che ha originato il concetto.

Il meccanismo è semplice: lo strumento genera tante copie del programma, ciascuna con una piccola alterazione, i *mutanti*, e fa girare su ognuna la suite di test. Se almeno un test fallisce, il mutante è **ucciso** e la suite si è accorta della modifica. Se tutti passano, il mutante **sopravvive**, e c'è un buco: una modifica al comportamento che nessun test nota.

Perché una modifica minuscola dovrebbe dirci qualcosa sui difetti veri? Perché la teoria poggia su due ipotesi, entrambe dichiarate nel 1978. La prima è l'*ipotesi del programmatore competente*: chi scrive codice produce programmi vicini a quello giusto, dove «vicino» va inteso, precisa Wikipedia, in termini di comportamento e non di sintassi. La seconda è l'*effetto di accoppiamento*: i test capaci di scovare errori semplici tendono a scovare anche errori più complessi. Sono ipotesi, non teoremi; ed è bello che una tecnica per verificare le verifiche dichiari con onestà le proprie.

Si può simulare a mano. Nel nostro `CanAccess` il mutante `>` sopravvive finché la suite è fatta di due test, e viene ucciso appena ne aggiungiamo uno sul confine. L'ho eseguito in Java, con la stessa logica:

```java
static boolean originale(int age) { return age >= 18; }
static boolean mutante(int age)   { return age >  18; }
```

```text
suite 2 test su originale: true
suite 2 test su mutante:   true  (mutante SOPRAVVIVE)
suite 3 test su originale: true
suite 3 test su mutante:   false  (mutante UCCISO)
```

Il terzo test è `Assert.True(CanAccess(18))`: il valore al confine. Non serviva scrivere *più* test, serviva scriverne uno *più significativo*. In questo caso il mutante sopravvissuto racconta una storia che conosciamo bene: nessuno aveva guardato il bordo.

## Gli strumenti, nelle tre lingue di casa

Per .NET c'è Stryker.NET, e la documentazione Microsoft spiega che dopo l'esecuzione il report classifica i mutanti come uccisi, sopravvissuti o in timeout. Con una nota che trovo saggia: non rincorrete il cento per cento di *mutation score*, concentratevi sulle aree a rischio o critiche per il business, dove un difetto non rilevato costerebbe di più.

Per Java il capostipite storico è µJava, che secondo la pagina di PIT è precedente persino a JUnit. Poi c'è PIT, un progetto nato quasi per gioco: la pagina che lo confronta con gli altri racconta che fu sviluppato «per divertimento», all'inizio come framework di test paralleli e distribuiti, prima di essere deviato verso il mutation testing. Oggi si presenta come un sistema di mutation testing «state of the art» per Java e la JVM, e il lavoro accademico che lo descrive spiega che è veloce perché manipola il bytecode invece di riscrivere il sorgente: una scelta di progetto che dice parecchio su quanto pesi il costo di compilare migliaia di varianti. Per Rust c'è `cargo-mutants`, che nella sua presentazione promette di trovare i punti dove si potrebbero inserire dei bug senza che nessun test fallisca, e funziona sui progetti i cui test sono affidabili (non *flaky*) e girano con `cargo test` o `cargo nextest`. Alla prova, sul nostro `age >= 18` con i soli due test di partenza, la versione 27.1.0 non segnala alcun buco: non genera il mutante `>`. Se la stessa regola si scrive `age > 17`, invece, lo trova.

Quella di Rust è anche una piccola storia istruttiva. Nicolas Fränkel, che dice di essere appassionato di mutation testing da quando ha scoperto PIT, ha provato `cargo-mutants` su un predicato con soglia, sapendo di non aver testato il caso in cui il valore è uguale al limite. Si aspettava che un mutante sopravvivesse. Non successe: lo strumento non generava la mutazione `>` in `>=`. Ha proposto una modifica per aggiungerla e la richiesta è stata accettata. **Il caso era lo stesso del nostro diciottenne** in un linguaggio diverso. Un errore al confine è un errore al confine in qualsiasi lingua, e persino lo strumento che li cerca poteva non averlo previsto.

## Il limite: i mutanti che non muoiono mai

Qui il discorso si fa scivoloso, e conviene non fare finta che non lo sia. Esistono mutanti che **non possono essere uccisi da nessun test** perché non cambiano il comportamento: sono *equivalenti* al programma originale pur essendo diversi nella sintassi. Un esempio che ho verificato:

```java
int m1 = x > y ? x : y;
int m2 = x >= y ? x : y;
```

Quando `x == y`, `m1` restituisce `y` e `m2` restituisce `x`, che hanno lo stesso valore: i due massimi sono indistinguibili. Provando tutte le coppie in un quadrato di 101 per 101 valori, le differenze tra `>` e `>=` sono state zero. Nessun test, per quanto bravo, ucciderà quel mutante.

Il punto filosofico è che **stabilire in generale se due programmi sono equivalenti è indecidibile**, e la letteratura sul mutation testing lo riconosce senza giri di parole: dopo oltre trent'anni di ricerca, il problema dei mutanti equivalenti resta il principale ostacolo alla diffusione della tecnica. Se ne possono scartare alcuni, in modo conservativo, con trucchi come confrontare il codice compilato; ma mai tutti. Per questo un mutation score del cento per cento non è l'obiettivo giusto, e le istruzioni di Microsoft fanno bene a dirlo: certi sopravvissuti vanno **letti**, non uccisi.

C'è in tutto questo un'ironia che ricorda i discorsi sui limiti del calcolo. Lo strumento che vuole dimostrare che i nostri test sono abbastanza sensibili incontra, a un certo punto, una domanda che nessun algoritmo risolve per tutti i casi. È una suggestione, non un teorema, e non pretendo che sia più di questo.

## Quanto costa, e come si legge un sopravvissuto

La ragione per cui questa tecnica ha impiegato decenni a uscire dai laboratori è nel nome del problema: i mutanti sono moltissimi. Una rassegna del 2022 sugli studi che confrontano gli strumenti per Java ricorda che il mutation-based testing è stato a lungo considerato impraticabile proprio per il numero di mutanti anche in programmi piccoli, e che oggi si diffonde nell'industria anche grazie a un cambio di prospettiva: mutazioni incrementali a livello di commit e soppressione dei mutanti improduttivi. In pratica, non si muta tutto ogni volta: si muta quello che hai appena toccato.

E quando un mutante sopravvive, che cosa significa? La documentazione Microsoft suggerisce di rivederlo per individuare buchi di copertura o asserzioni troppo deboli. Aggiungo io, per ragionamento e non per citazione, che le possibilità sono tre: manca un test, il test c'è ma asserisce poco, oppure il mutante è equivalente e non c'è nulla da correggere. Distinguere tra le tre è il lavoro umano che nessuno strumento fa per noi, ed è per questo che il report si legge e non si firma.

## Quando la misura diventa obiettivo

Il motivo per cui mi interessa più la discussione che la percentuale ha un nome dagli anni Settanta. Marilyn Strathern, in un articolo del 1997, formula così quella che chiamiamo legge di Goodhart: quando una misura diventa un obiettivo, cessa di essere una buona misura. Charles Goodhart l'aveva espressa, nel 1975 e in contesto monetario, dicendo che ogni regolarità statistica osservata tende a crollare quando viene messa sotto pressione per fini di controllo.

La copertura al cento per cento è un obiettivo che si raggiunge scrivendo test che non asseriscono niente. Il mutation score, se diventa a sua volta una soglia da superare, produrrà test pensati per uccidere mutanti e non per descrivere un comportamento. Nessuna metrica è al sicuro da chi la gioca. A mio giudizio il mutation testing porta **un tipo di domanda diverso**. La copertura dice dove siamo passati. Il mutation testing chiede se ci siamo accorti di qualcosa durante il viaggio.

## Cosa ti porti a casa

Non serve adottare Stryker domani. Serve cambiare un'abitudine di lettura: davanti a un test verde, chiedersi *che cosa dovrebbe cambiare nel codice perché questo test diventi rosso?* Se la risposta è «niente di ragionevole», il test sta facendo da scenografia. Se la risposta è «il confine, un segno, una condizione invertita», allora sta facendo il suo lavoro.

Un buon test non deve soltanto confermare che il software funziona. Deve essere capace di accorgersi quando smette di funzionare. Nei vostri progetti, qualcuno ha mai provato, anche solo una volta e a mano, a sabotare il codice per vedere se la suite se ne accorge?

---

## Nota sul metodo

L'esempio Java sul confine `>=` / `>` e il confronto tra massimi sono stati compilati ed eseguiti (OpenJDK 21). Anche l'esempio in C# è stato compilato ed eseguito (.NET 10, xUnit), a mano e con Stryker.NET 5.2.0: con due test il mutante `>` sopravvive, con il terzo viene ucciso. `cargo-mutants` 27.1.0 è stato eseguito sulla stessa regola scritta in Rust. L'analogia con Popper e il parallelo con l'indecidibilità sono mie elucubrazioni e come tali vanno lette. Le traduzioni dall'inglese sono mie.

Le illustrazioni di questo articolo sono generate con strumenti di intelligenza artificiale e rielaborate dall'autore: sono rappresentazioni di fantasia.

## Fonti

- Internet Encyclopedia of Philosophy, *Karl Popper: Philosophy of Science* (falsificazione, demarcazione, ipotesi ad hoc): [iep.utm.edu](https://iep.utm.edu/pop-sci/)
- Wikipedia, *Mutation testing* (Lipton 1971, DeMillo-Lipton-Sayward, Budd, ipotesi del programmatore competente e coupling effect): [en.wikipedia.org](https://en.wikipedia.org/wiki/Mutation_testing)
- DeMillo, Lipton, Sayward, *Hints on Test Data Selection: Help for the Practicing Programmer*, *Computer* 11(4), 1978, pp. 34-41, DOI 10.1109/C-M.1978.218136 (riferimento bibliografico riportato in: [users.cs.northwestern.edu](https://users.cs.northwestern.edu/~chrdimo/teaching/eecs396-w19/16.pdf))
- Budd, *Mutation Analysis of Program Test Data*, Yale PhD, 1980: [gwern.net](https://gwern.net/doc/cs/algorithm/1980-budd.pdf)
- Budd, DeMillo, Lipton, Sayward, *Theoretical and Empirical Studies on Using Program Mutation to Test the Functional Correctness of Programs*, 1980: [apps.dtic.mil](https://apps.dtic.mil/sti/pdfs/ADA083078.pdf)
- Microsoft Learn, *Mutation testing* (Stryker.NET; uccisi, sopravvissuti, timeout; non inseguire il 100%): [learn.microsoft.com](https://learn.microsoft.com/en-us/dotnet/core/testing/mutation-testing)
- Stryker Mutator, *Announcing .NET Framework support* (mutante ucciso se almeno un test fallisce): [stryker-mutator.io](https://stryker-mutator.io/blog/announcing-dotnet-framework-support/)
- PIT: [pitest.org](https://pitest.org/) e [pitest.org](https://pitest.org/java_mutation_testing_systems/) e Coles, Laurent, Ventresque, *PIT: a practical mutation testing tool for Java*: [researchrepository.ucd.ie](https://researchrepository.ucd.ie/rest/bitstreams/22815/retrieve)
- cargo-mutants: [github.com](https://github.com/sourcefrog/cargo-mutants)
- Nicolas Fränkel, *Mutation Testing in Rust*, 2025: [dev.to](https://dev.to/nfrankel/mutation-testing-in-rust-3hpl)
- Amalfitano, Paiva, Inquel, Pinto, Fasolino, Just, rassegna sugli studi che confrontano gli strumenti di mutation testing per Java, 2022: [par.nsf.gov](https://par.nsf.gov/servlets/purl/10429380)
- Papadakis et al., *Trivial Compiler Equivalence* (problema dei mutanti equivalenti, indecidibilità), ICSE 2015: [orbilu.uni.lu](https://orbilu.uni.lu/bitstream/10993/20289/1/ICSE15.pdf)
- Wikipedia, *Goodhart's law* (Strathern 1997): [en.wikipedia.org](https://en.wikipedia.org/wiki/Goodhart%27s_law); Goodhart 1975, via *Journal of Graduate Medical Education*: [pmc.ncbi.nlm.nih.gov](https://pmc.ncbi.nlm.nih.gov/articles/PMC7901608)
