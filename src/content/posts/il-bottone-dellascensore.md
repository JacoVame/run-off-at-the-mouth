---
title: "Il bottone dell'ascensore"
description: "Premere due volte come premere una: l'idempotenza da Peirce all'HTTP, il timeout che lascia il client al buio e il check-then-act che ti tradisce."
publishedAt: 2026-12-08
draft: false
level: tecnico
tags: ["il trucco sul tavolo", "idempotenza", "HTTP", "retry", "concorrenza", "sistemi distribuiti", "C#", "algebra", "Java", "Rust"]
relates: []
concepts: []
---

*Il trucco sul tavolo · idempotenza, dall'algebra all'HTTP*

<img src="/img/posts/il-bottone-dellascensore/01-bottone-ascensore.webp" alt="Un impiegato spazientito preme più volte il bottone dell'ascensore; nella stanza accanto un cliente perplesso, con il telefono in mano, sta vicino a un carrello pieno di bottiglie di latte identiche" width="1318" height="736" loading="eager" decoding="async">

Un client C# invia un ordine. Il server lo salva, conferma la transazione, e proprio mentre sta per rispondere la connessione cade. Il client non riceve niente: non sa se l'ordine esiste o no. Cosa fa? Riprova. E il nostro backend, diligente, crea un secondo ordine.

Due richieste, due ordini, un solo acquisto voluto. Il punto scomodo è che nessuno ha sbagliato: il client ha fatto la cosa ragionevole, il server ha fatto quello che gli era stato chiesto. **Un timeout è un'informazione mancante: il client non può sapere se l'ordine esiste.** E il modo con cui un sistema sopravvive all'informazione mancante ha un nome vecchio di un secolo e mezzo.

## Un'idea più vecchia dei server

*Idempotente* viene da *idem* e *potentia*, "stesso" e "potenza": ciò che elevato a se stesso resta uguale. Secondo Wikipedia la parola risale a Benjamin Peirce, 1870: molto prima che esistessero i server. Nella forma più semplice dice che una funzione è idempotente se `f(f(x)) = f(x)`: applicarla due volte è come applicarla una.

I primi esempi sono quasi comici: la funzione identità, qualsiasi funzione costante, il valore assoluto, la funzione segno. `|-3| = 3` e `||-3|| = 3`. Ogni proiezione geometrica è idempotente (proiettare due volte è come proiettare una), e lo sono le operazioni sugli insiemi: `A ∪ A = A` e `A ∩ A = A`, per ogni insieme, vuoto compreso, anche se qui l'insieme vuoto non fa niente di speciale e se ne sta zitto, per una volta.

C'è un fatto che mi piace più degli altri: in un gruppo, l'elemento neutro è l'**unico** elemento idempotente. Se `a·a = a`, moltiplicando per l'inverso di `a` si ottiene `a = e`. Nei gruppi, cioè dove tutto si può annullare, ripetere cambia sempre qualcosa; l'idempotenza è la proprietà di ciò che **non si può annullare e non si accumula**. È una buona definizione anche di un'operazione "sicura da ritentare": non accumula effetti.

## L'ascensore

Una pagina di Google Cloud sull'idempotenza usa un'immagine che non si dimentica: il pulsante "su" dell'ascensore. Lo premi una volta e l'ascensore viene al tuo piano; lo premi altre dieci volte mentre aspetti, e arriva sempre un ascensore solo. All'opposto c'è il carrello della spesa: se clicchi cinque volte "aggiungi", ti ritrovi con cinque articoli.

Il pulsante dell'ascensore è un buon modo di pensarlo, perché mostra la cosa che sfugge sempre: **l'idempotenza riguarda lo stato che resta, non la risposta che ricevi.** Il tuo pollice non sa se hai premuto per primo o per undicesimo, e il sistema se ne infischia.

## Dietro le quinte: HTTP e il suo patto

HTTP ha preso la parola e l'ha scritta nel contratto. Secondo la specifica, ripresa dalla documentazione di MDN, un metodo è idempotente se l'effetto voluto sul server di una singola richiesta è lo stesso di più richieste identiche. `GET`, `HEAD`, `OPTIONS`, `PUT` e `DELETE` lo sono; `POST` e `PATCH` no. Per questo un client può ritentare `PUT` e `DELETE` senza paura, e deve pensarci due volte con `POST`: è il nostro ordine duplicato. La stessa pagina di Google lo spiega con un esempio quotidiano: `PUT` sostituisce una risorsa per intero, quindi aggiornare tre volte l'email di un utente con lo stesso valore lascia lo stesso stato finale che aggiornarla una volta sola. `POST` che aggiunge una riga, invece, ne aggiunge tre.

Tre dettagli che trovo più istruttivi della regola.

**Primo: "effetto voluto".** MDN precisa che la specifica definisce l'idempotenza in termini dell'effetto sul server, e che un metodo idempotente non è un metodo senza effetti collaterali. Ancora: la specifica non impone nulla, e nulla impedisce a un server di esporre un endpoint non idempotente dietro un `PUT`. È un patto, e il compilatore non lo verifica.

**Secondo: la risposta non conta.** Nel 2013 qualcuno chiese sulla lista del gruppo di lavoro HTTP se un metodo idempotente dovesse restituire sempre lo stesso codice di risposta. Julian Reschke rispose che no, l'"effetto" non è pensato per coprire la risposta. In pratica: un secondo `DELETE` può restituire `404` perché la risorsa è già sparita, ed essere comunque idempotente, perché lo stato finale è identico. Lo stato, non la risposta.

**Terzo: la definizione era già più ambiziosa.** L'RFC 2616 dava la definizione anche per le *sequenze*: una sequenza è idempotente se la sua esecuzione completa produce un risultato che non cambia rieseguendo tutto o una parte. È la versione per i flussi di lavoro, quella che serve a chi ha più di una chiamata nel mezzo.

Sulla stessa idea poggia oggi una proposta in corso: l'header `Idempotency-Key`. La bozza IETF che lo definisce, nella versione 07 dell'ottobre 2025, lo descrive come un modo per rendere tollerabili ai guasti metodi non idempotenti come `POST` e `PATCH`: il client genera un valore unico, e il server lo usa per riconoscere i tentativi successivi. Non sono riuscito a verificare in questa sessione se nel frattempo sia diventato un RFC: al momento in cui scrivo, quello che ho in mano è una bozza.

## Lo specchio: stato sì, risposta no

Qui il paragone con Java e con Rust non regge sulla sintassi, perché l'idempotenza è una proprietà del progetto: nessuno dei due ha un tipo "idempotente" che il compilatore controlli. Regge, però, su un dettaglio piccolo e onesto, che ho provato. Un insieme, in tutti e due, si comporta come l'ascensore:

```java
Set<Integer> s = new HashSet<>();
System.out.println(s.add(1) + " " + s.add(1) + " size=" + s.size());
// true false size=1
```

```rust
let mut s = HashSet::new();
println!("{} {} len={}", s.insert(1), s.insert(1), s.len());
// true false len=1
```

Aggiungere due volte lo stesso elemento lascia lo stato uguale (`size=1`) ma **la risposta cambia**: `true`, poi `false`. È il `DELETE` che risponde `404`, in miniatura, in due linguaggi che non si parlano. Quando due ecosistemi indipendenti arrivano alla stessa forma, di solito vuol dire che la forma è della cosa e non delle persone. Chiedere quale linguaggio sia "più idempotente" non ha senso, e trovo che sia la risposta più utile: l'idempotenza vive nel contratto tra chi chiama e chi risponde, e i contratti si scrivono, si testano e si rispettano, ma non si compilano. Il linguaggio può al massimo darci strumenti per non romperli per distrazione, come l'atomicità di un'operazione o il vincolo di un indice.

## Il trucco che non è un trucco: il check-then-act

Torniamo al nostro ordine. La soluzione ingenua è la prima che viene in mente:

```csharp
if (!await ExistsAsync(key))
    await CreateAsync(order);
```

Sembra un'idempotenza fatta in casa: se la chiave esiste già, non creo. Il guaio è che **controllare e agire non sono un'unica azione**: tra le due righe c'è un intervallo di tempo, e in quell'intervallo può entrare qualcun altro. Due richieste concorrenti con la stessa chiave superano entrambe il controllo, perché nessuna delle due ha ancora scritto.

L'ho riprodotto, in Java perché in questo ambiente il C# non si esegue; il principio è identico. Due thread partono insieme con la stessa chiave, e tra il controllo e la scrittura c'è una pausa di 50 millisecondi, la rete e il disco in miniatura:

```java
if (!ordini.containsKey("k1")) {      // check
    Thread.sleep(50);                  // il tempo passa
    creati++;                          // act
    ordini.put("k1", "ordine");
}
```

Risultato dell'esecuzione: `check-then-act: ordini creati = 2`. Due ordini, una sola chiave. Con la stessa prova, sostituendo controllo e scrittura con un'unica operazione atomica (`putIfAbsent` su una `ConcurrentHashMap`), gli ordini creati sono `1`.

Nel backend vero l'atomicità non sta in una mappa in memoria ma nel database, che è l'unico a vedere tutte le richieste insieme. In Entity Framework Core si dichiara un indice univoco sulla colonna della chiave:

```csharp
[Index(nameof(IdempotencyKey), IsUnique = true)]
public class Ordine
{
    public int Id { get; set; }
    public string IdempotencyKey { get; set; }
}
```

La documentazione di EF Core dice che di default gli indici non sono univoci, e che tentare di inserire più entità con gli stessi valori della colonna fa sollevare un'eccezione. È proprio quello che vogliamo: il secondo tentativo **fallisce in modo prevedibile**, e il codice applicativo può catturare quel fallimento e restituire il risultato già registrato per quella chiave. Il vincolo è l'unico punto in cui due richieste concorrenti sono costrette a mettersi in fila.

Gli esempi in C# qui sopra non sono stati eseguiti in questo ambiente (nessun SDK .NET); i frammenti vengono dalla documentazione Microsoft e la forma `[Index(..., IsUnique = true)]` è quella riportata lì.

## Quando l'unicità non basta

Il vincolo univoco risolve la corsa, ma non tutto il problema, e conviene dirlo prima che qualcuno si senta troppo al sicuro. Restano almeno due buchi, e sono ragionamenti miei, non citazioni.

Il primo: **la richiesta che non è finita**. Se la chiave viene registrata all'inizio e il server muore a metà del lavoro, il tentativo successivo trova una chiave già presente e un'operazione incompleta. Restituire "già fatto" sarebbe una bugia, rifare tutto potrebbe duplicare gli effetti già prodotti. Serve distinguere almeno due stati per la chiave, *in corso* e *completata*, e decidere con calma che cosa significa ritentare sul primo.

Il secondo: **i sistemi esterni**. L'idempotenza del nostro database non rende idempotente il pagamento che abbiamo chiesto a un terzo, né il messaggio che abbiamo pubblicato su una coda. Ciascuno di quei confini ha bisogno della sua chiave, o di un modo di chiedere "l'hai già fatto?" prima di ripetere. Nessun interruttore in cima allo stack la accende: è un patto da rinnovare a ogni confine che si attraversa.

## Cosa ti porti a casa

Il retry non rende sicura un'operazione: **rende sicuro solo ciò che era già sicuro da ripetere**. E può amplificare il guaio, perché un client che ritenta con più entusiasmo di quanto il server meriti moltiplica proprio le richieste che non sa riconoscere.

Alla domanda di code review che mi faccio ogni volta, davanti a un endpoint che modifica lo stato, ora do una forma più precisa: *se questa richiesta arriva due volte, e arriva due volte nello stesso istante, lo stato finale è lo stesso?* Non "la risposta è la stessa": lo stato. E non "di solito": per costruzione, con un vincolo che qualcun altro, non io, deve far rispettare.

L'ascensore, in fondo, funziona perché il sistema ricorda una cosa sola: che qualcuno vuole salire. Quante volte l'hai chiesto non gli interessa. Il tuo codice ricorda che cosa?

---

## Nota sul metodo

Gli esempi in Java e Rust sono stati compilati ed eseguiti (OpenJDK 21, rustc 1.97); il risultato "2 ordini" della corsa tra thread è prodotto da una pausa forzata di 50 ms ed è quindi deterministico solo nella forma, non nei tempi. Gli esempi in C# non sono stati eseguiti. Le traduzioni dall'inglese sono mie. Il legame tra "elemento neutro" e "operazione sicura da ritentare" è una mia elucubrazione, non una tesi della letteratura.

Le illustrazioni di questo articolo sono generate con strumenti di intelligenza artificiale e rielaborate dall'autore: sono rappresentazioni di fantasia.

## Fonti

- Wikipedia, *Idempotence* (etimologia, Peirce 1870, `∪` e `∩`, elemento neutro come unico idempotente nei gruppi): [en.wikipedia.org](https://en.wikipedia.org/wiki/Idempotence)
- Art of Problem Solving, *Idempotence* (identità, funzioni costanti, valore assoluto, segno): [wiki.artofproblemsolving.com](https://wiki.artofproblemsolving.com/wiki/index.php/Idempotence)
- Wikipedia, *Projection (mathematics)*: [wikipedia.org](https://www.Wikipedia.org/wiki/Projection_map)
- MDN, *Idempotent*: [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Glossary/Idempotent)
- W3C, RFC 2616 §9.1 (sequenze idempotenti): [w3.org](https://www.w3.org/Protocols/rfc2616/rfc2616-sec9)
- IETF HTTP WG, messaggio di Willy Tarreau con la risposta di Julian Reschke, 2013: [lists.w3.org](https://lists.w3.org/Archives/Public/ietf-http-wg/2013OctDec/0121.html)
- IETF, *The Idempotency-Key HTTP Header Field*, draft-ietf-httpapi-idempotency-key-header-07: [ietf.org](https://www.ietf.org/archive/id/draft-ietf-httpapi-idempotency-key-header-07.txt)
- Google Cloud, *What is idempotency?* (ascensore, carrello): [cloud.google.com](https://cloud.google.com/discover/idempotency?hl=en)
- Microsoft Learn, *Indexes (EF Core)*: [learn.microsoft.com](https://learn.microsoft.com/en-us/ef/core/modeling/indexes)
