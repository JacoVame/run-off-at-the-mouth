---
title: "Lo stesso fiume, due volte"
description: "Una query, due domande, due risposte. L'esecuzione differita in C#, Java e Rust, con Eraclito che non l'ha mai detto e l'insieme vuoto che dice sempre la verità."
publishedAt: 2026-11-20
updatedAt: 2026-12-08
draft: false
level: tecnico
tags: ["il trucco sul tavolo", "LINQ", "esecuzione differita", "iteratori", "C#", "Java", "Rust", "Eraclito", "verità vacua"]
relates:
  - { to: il-vuoto-ha-un-brutto-carattere, type: cita }
---

*Il trucco sul tavolo · esecuzione differita in C#, Java e Rust, con un Eraclito citato male*

<img src="/img/lo-stesso-fiume/01-fiume.webp" alt="Due immagini della stessa ansa di un fiume affiancate: la riva è identica, l'acqua no (a sinistra una foglia galleggia, a destra il flusso è increspato)" width="1376" height="768" loading="eager" decoding="async">

Cinque righe di C# che, in una code review, meritano sempre un secondo sguardo:

```csharp
var numbers = new List<int> { 1, 2, 3 };

var query = numbers.Where(n => n > 1);

Console.WriteLine(query.Count()); // 2

numbers.Add(4);

Console.WriteLine(query.Count()); // 3
```

Stessa variabile, stessa espressione, risultato diverso. Nessun bug nel framework, nessuna magia: la riga `query` non ha mai calcolato niente. Ha solo promesso di farlo.

Mi interessa meno la regola tecnica (la conoscete, o la trovate in cinque minuti) e più la domanda che si porta dietro, quella che si pone ogni volta che un'espressione descrive un'azione invece di compierla: **quando una domanda posta due volte è la stessa domanda?** È un viaggio breve, con qualche deviazione, e parte da lontano.

## Una ricetta, non un piatto

La documentazione di Microsoft lo dice senza giri di parole: gli operatori che restituiscono una sequenza, come `Where`, `Select` o `OrderBy`, non girano nel momento in cui li scrivete. Costruiscono la ricetta per produrre i risultati. Se enumerate la stessa query più volte, i risultati possono essere diversi ogni volta, perché dipendono dal contenuto della sorgente *al momento dell'esecuzione* e non al momento della definizione.

Una ricetta non è un piatto. Chi la rilegge tra un anno, con gli stessi ingredienti ma una dispensa diversa, cucina un'altra cena. È un vantaggio enorme (la query si può riusare, comporre, rimandare) e una trappola altrettanto grande, perché la sintassi dichiarativa ci dice **cosa** vogliamo e tace su **quando** e **quante volte** pagheremo il conto.

## Dietro le quinte: il compilatore che si ricorda

Dove sta la ricetta? Nel punto in cui la maggior parte di noi non guarda mai: negli iteratori. Il compilatore C# prende un metodo con dentro dei `yield return` e lo trasforma in una **macchina a stati**: a ogni `yield return` registra dove si trova, restituisce un elemento e, alla richiesta successiva, riparte da lì. Lo spiegava già nel 2008 Raymond Chen, sul blog *The Old New Thing*, mostrando la classe che il compilatore genera con uno stato e un elemento corrente; la documentazione ufficiale aggiunge che il compilatore genera per noi `Current`, `MoveNext` e `Dispose`, e che gli iteratori sono la base del comportamento differito di LINQ.

Si può vedere a occhio nudo, con un metodo che parla:

```csharp
IEnumerable<int> Fiume()
{
    Console.WriteLine("parto");
    yield return 1;
    Console.WriteLine("riparto");
    yield return 2;
}

var f = Fiume();                              // nessuna stampa
foreach (var x in f) Console.WriteLine(x);    // parto, 1, riparto, 2
foreach (var x in f) Console.WriteLine(x);    // parto, 1, riparto, 2
```

Chiamare `Fiume()` non stampa niente: il corpo non è ancora iniziato. Ogni `foreach` ricomincia dall'inizio, con un enumeratore nuovo. Quello che resta uguale è `f`, la ricetta. Quello che cambia a ogni passaggio, o potrebbe, è tutto il resto.

## Eraclito non l'ha detto (così)

A questo punto, in ogni articolo sull'argomento, qualcuno cita Eraclito: *non si può entrare due volte nello stesso fiume*. Anche io stavo per farlo. Poi ho controllato, e la storia è più interessante della citazione.

La frase nella forma che conosciamo è di Platone, nel *Cratilo* (402a): Socrate dice che Eraclito paragona le cose al flusso di un fiume e afferma che non potresti entrare due volte nello stesso. Quello che ci è arrivato di Eraclito stesso, il frammento che gli studiosi indicano come DK 22 B12, è diverso. In una mia traduzione libera: *su chi entra negli stessi fiumi scorrono acque sempre diverse*. Notate l'ordine delle cose: i fiumi sono **gli stessi**, e sono le acque a cambiare. Il frammento non nega che il fiume esista, dice che la sua identità è fatta di cambiamento. Aristotele, poi, racconta che il discepolo Cratilo andò oltre il maestro e sostenne che non si può entrare nemmeno una volta. Tra Eraclito e «tutto scorre» ci sono dunque due passaggi di mano e un po' di pensiero altrui.

Ora riguardate la nostra query. `query` è il fiume: ha un'identità stabile, lo stesso nome, la stessa definizione. Ogni enumerazione è un'immersione, e le acque (i numeri che escono) dipendono da cosa scorre nella sorgente in quell'istante. Il codice C# non ha cambiato idea. Gli abbiamo fatto la stessa domanda due volte, nell'unico senso in cui una domanda può essere ripetuta: **la formulazione è la stessa, il momento no**.

## La pigrizia, inventata tre volte

LINQ è arrivato in C# 3.0 con il .NET Framework 3.5, il 19 novembre 2007, ma rimandare il calcolo fino al momento del bisogno è un'idea più antica, con una storia curiosa. La storia di Haskell, scritta da alcuni dei suoi autori, ricostruisce l'origine della valutazione pigra attraverso tre contributi indipendenti: Wadsworth la introduce per il calcolo lambda nel 1971, e per i linguaggi di programmazione la propongono nel 1976, senza conoscersi, Henderson e Morris con *A lazy evaluator* e Friedman e Wise con un articolo dal titolo che è già un programma: *CONS should not evaluate its arguments*. Non valutare gli argomenti prima del tempo: sembra una regola di buone maniere, ed è un modo diverso di pensare al calcolo.

C'è una parola per la versione «furba» di questa idea, *call-by-need*: la valutazione ritardata che però non si ripete, perché il risultato, una volta calcolato, viene ricordato. Ed è qui che LINQ e i suoi cugini si dividono. Il LINQ che usiamo ogni giorno è pigro ma **smemorato**: a ogni enumerazione rifà il lavoro.

## Il vuoto, di nuovo

Un'ultima deviazione, perché c'entra con un altro pezzo di questo blog. Se `Where` su una sorgente vuota restituisce una sequenza vuota, cosa risponde `All`, la domanda «tutti gli elementi soddisfano questa condizione?», a una sequenza che non ne ha?

```csharp
Console.WriteLine(Enumerable.Empty<int>().All(n => false)); // True
Console.WriteLine(Enumerable.Empty<int>().Any(n => true));  // False
```

La documentazione di `Enumerable.All` è esplicita: restituisce `true` se ogni elemento supera il test **o se la sequenza è vuota**. È la *verità vacua* di cui parlavo ne [Il vuoto ha un brutto carattere](/p/il-vuoto-ha-un-brutto-carattere/): tutti gli elementi dell'insieme vuoto sono arrabbiati, e sono anche tutti sereni, perché nessuno può smentirlo. La libreria standard di C# ha dato una risposta coerente con la logica, e un po' sorprendente per chi la incontra in produzione, alla stessa domanda a cui rispondono i matematici.

Mi ha incuriosito vedere se fosse un'abitudine locale. Ho provato Java e Rust, e concordano: `Stream.empty().allMatch(n -> false)` dà `true`, e in Rust `Vec::<i32>::new().iter().all(|_| false)` dà `true`. Tre linguaggi con sintassi, filosofie e comunità diverse, e sul vuoto la pensano tutti allo stesso modo. Quando le decisioni sulla sintassi divergono, la logica no.

## Tre risposte alla stessa domanda

Torniamo alla questione di prima. «Cosa succede se enumero due volte?» e «cosa succede se la sorgente cambia nel frattempo?» sono domande che ogni linguaggio con valutazione pigra deve affrontare. Le risposte sono tre, e ho voluto vederle girare davvero.

**C#** lascia fare. `IEnumerable<T>` si può enumerare quante volte si vuole, e se la sorgente cambia prima dell'enumerazione, la query vede il cambiamento: abbiamo visto 2 e poi 3. La responsabilità è del programmatore.

**Java** ha le *Stream*, e la risposta cambia. Il Javadoc dice che uno stream va usato una volta sola, e che l'implementazione *può* lanciare `IllegalStateException` se rileva un riuso. Nei fatti, con OpenJDK 21:

```java
var s = Stream.of(1, 2, 3).filter(n -> n > 1);
System.out.println(s.count());      // 2
System.out.println(s.count());      // IllegalStateException:
                                    // stream has already been operated upon or closed
```

Il fiume si attraversa una sola volta, e il divieto arriva **a runtime**. Sulla seconda questione Java si comporta come C#: la documentazione dice che per sorgenti ben educate la sorgente può essere modificata prima che parta l'operazione terminale, e le modifiche si vedranno. Con una `ArrayList`, nel mio test, `add(4)` prima del `count()` ha prodotto 3.

**Rust** fa una terza cosa. Anche i suoi iteratori sono pigri: il libro ufficiale spiega che non hanno alcun effetto finché non chiamate un metodo che li consuma, e un `map` con una `println!` dentro, lasciato senza consumatore, non stampa niente (l'ho provato: stampa solo la riga successiva, `fine`). Lo stesso libro riporta l'avvertimento del compilatore, che dice in una riga tutto quello che questo articolo cerca di dire in duemila parole: gli iteratori sono pigri e non fanno nulla se nessuno li consuma. Ma il metodo che consuma, come `count` o `sum`, **prende possesso** dell'iteratore. Provate a usarlo due volte:

```rust
let w = vec![1, 2, 3];
let it = w.iter().filter(|&&n| n > 1);
println!("{}", it.count());
println!("{}", it.count());
```

Il compilatore (rustc 1.97) risponde senza compilare:

```text
error[E0382]: use of moved value: `it`
  |     println!("{}", it.count());
  |                       ------- `it` moved due to this method call
  |     println!("{}", it.count());
  |                    ^^ value used here after move
note: `count` takes ownership of the receiver `self`, which moves `it`
```

E la sorgente che cambia? Riproduciamo lo scherzo del C#: creiamo l'iteratore, aggiungiamo un elemento, contiamo.

```rust
let mut v = vec![1, 2, 3];
let it = v.iter().filter(|&&n| n > 1);
v.push(4);
println!("{}", it.count());
```

```text
error[E0502]: cannot borrow `v` as mutable because it is also borrowed as immutable
  |     let it = v.iter().filter(|&&n| n > 1);
  |              - immutable borrow occurs here
  |     v.push(4);
  |     ^^^^^^^^^ mutable borrow occurs here
  |     println!("{}", it.count());
  |                    -- immutable borrow later used here
```

Lo stesso programma che in C# produce «2 poi 3», in Rust **non esiste**. Il compilatore rifiuta di costruire una situazione in cui il fiume cambia mentre qualcuno lo sta guardando.

|  | enumerare due volte | la sorgente cambia prima dell'esecuzione |
|---|---|---|
| **C#** (`IEnumerable<T>`) | consentito, rifà il lavoro | consentito, la query vede la modifica |
| **Java** (`Stream`) | `IllegalStateException` a runtime | consentito per sorgenti ben educate |
| **Rust** (iteratore) | errore di compilazione (`E0382`) | errore di compilazione (`E0502`) |

Due precisazioni, perché non voglio fare una gara. La prima: nessun linguaggio è più saggio degli altri. Sono tre patti diversi tra programmatore e macchina, su **chi si prende la responsabilità del tempo**: la domanda è la stessa, cambia chi ti ferma, e quando. C# la lascia a noi e ci dà libertà, Java la delega a un controllo a runtime, Rust la sposta nel compilatore e ci chiede in cambio di dichiarare chi possiede cosa. La seconda: con Java ho un rapporto da cugini, lo seguo con affetto e un certo fastidio per la verbosità, e Rust è un amore che frequento poco e temo parecchio, quindi qui parlo da appassionato e non da esperto. Gli esempi mostrano quello che il compilatore e la libreria fanno davvero, non un'opinione sul mestiere.

## Cosa ti porti a casa

Il consiglio pratico è quello di sempre, ma ora ha una cornice. Davanti a una pipeline LINQ, in code review, mi chiedo quattro cose: quando viene eseguita davvero, quante volte viene enumerata, quanto costa ogni enumerazione, se la sorgente può cambiare nel frattempo. Non vuol dire mettere `.ToList()` dappertutto (la documentazione stessa ricorda che chiamare `ToList` o `ToArray` significa mettere in cache tutti i dati in una collezione): materializzare significa scattare una fotografia, e una fotografia costa memoria e perde la freschezza della ricetta. Vuol dire **scegliere** se vi serve la fotografia o la ricetta.

Eraclito, il vero Eraclito, ci lascia una domanda più utile della citazione che gli attribuiscono: se l'identità del fiume è fatta di acque che cambiano, quella di una query è la sua definizione o l'insieme di tutte le risposte che potrebbe dare? E nel vostro codice, oggi, c'è una query che avete trattato come una fotografia e che è sempre stata un fiume?

---

## Nota sul metodo

Gli esempi in Java e Rust sono stati compilati ed eseguiti (OpenJDK 21, rustc 1.97). Il comportamento di quelli in C# è quello descritto dalla documentazione Microsoft. Le citazioni filosofiche e storiche sono tratte dalle fonti qui sotto; le traduzioni dal greco e dall'inglese sono mie.

Le illustrazioni di questo articolo sono generate con strumenti di intelligenza artificiale e rielaborate dall'autore: sono rappresentazioni di fantasia.

## Fonti

- Microsoft, *Introduction to LINQ queries* e *LINQ in C#* (esecuzione differita, query riutilizzabile, risultati diversi a ogni enumerazione): [learn.microsoft.com](https://learn.microsoft.com/dotnet/csharp/fundamentals/statements/linq) e [learn.microsoft.com](https://learn.microsoft.com/en-gb/dotnet/csharp/linq/get-started/introduction-to-linq-queries)
- Microsoft Learn, *Iterators (C#)* (il compilatore genera `Current`, `MoveNext`, `Dispose`; gli iteratori sono la base dell'esecuzione differita di LINQ).
- Raymond Chen, *The implementation of iterators in C# and its consequences*, The Old New Thing, 12 agosto 2008: [devblogs.microsoft.com](https://devblogs.microsoft.com/oldnewthing/20080812-00)
- Microsoft Learn, *Enumerable.All* (true se la sequenza è vuota).
- Wikipedia, *C Sharp 3.0* (rilascio il 19 novembre 2007 con .NET Framework 3.5): [en.wikipedia.org](https://en.wikipedia.org/wiki/C_Sharp_3.0)
- Hudak, Hughes, Peyton Jones, Wadler, *A History of Haskell: Being Lazy With Class* (2007) ([Microsoft Research](https://www.microsoft.com/en-us/research/publication/a-history-of-haskell-being-lazy-with-class/)); Henderson, Morris, *A Lazy Evaluator*, POPL 1976; Friedman, Wise, *CONS should not Evaluate its Arguments*, 1976.
- Java SE, package `java.util.stream` (laziness, uso singolo, non-interferenza): [docs.oracle.com](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/stream/package-summary.html)
- The Rust Programming Language, cap. 13.2, *Processing a Series of Items with Iterators*: [doc.rust-lang.org](https://doc.rust-lang.org/book/ch13-02-iterators.html)
- Internet Encyclopedia of Philosophy, *Heraclitus* (Cratilo 402a = DK 22 A6; frammento DK 22 B12): [iep.utm.edu](https://iep.utm.edu/page/heraclit)
- Stanford Encyclopedia of Philosophy, *Heraclitus*: [plato.stanford.edu](https://plato.stanford.edu/entries/heraclitus/)
- Wikipedia, *Cratylus* (Aristotele: Cratilo «nemmeno una volta»): [en.wikipedia.org](https://en.wikipedia.org/wiki/Cratylus)
