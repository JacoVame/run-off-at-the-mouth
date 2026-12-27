# Verifica delle fonti

Stato: **verificato** = controllato sulla fonte durante la stesura (pagina aperta o estratto della fonte primaria); **da ricontrollare** = verificato solo su fonte secondaria o su estratto parziale; **interpretazione** = lettura dell'autore, non un fatto attribuibile.

| # | Affermazione nel saggio | Fonte | Stato |
| --- | --- | --- | --- |
| 1 | Richard Sweet, 1983, Mesa: "Don't call us, we'll call you (Hollywood's Law)" tra gli obiettivi di progetto | [Fowler, Inversion Of Control](https://www.martinfowler.com/bliki/InversionOfControl.html) | Verificato (Fowler scrive che il nome "sembra avere origine" lì: attribuzione prudente) |
| 2 | Johnson e Foote, 1988, prima comparsa nota di "inversion of control" | Fowler, come sopra; [Designing Reusable Classes](https://www.laputan.org/drc.html), JOOP vol. 1 n. 2, giu/lug 1988 | Verificato (Fowler: "per quanto ne so") |
| 3 | Johnson e Foote credono di aver preso il termine altrove ma non ricordano da chi | Fowler, come sopra | Verificato |
| 4 | Martin, DIP, The C++ Report, 1996 (giugno); la cascata di modifiche imprevedibili come sintomo di rigidità | [DIP 1996 (PDF)](https://cs.utexas.edu/~downing/papers/DIP-1996.pdf) | Verificato |
| 5 | Fowler, 23 gennaio 2004: chiede quale aspetto del controllo venga invertito, propone il nome "Dependency Injection", principio della separazione tra configurazione e uso | [Fowler, injection.html](https://www.martinfowler.com/articles/injection.html) | Verificato |
| 6 | Fowler "coniò un nome nuovo per togliere mistica all'idea" | Fowler, come sopra (cercava un nome più specifico e autoesplicativo) | Interpretazione |
| 7 | Seemann, 2014: Captive Dependency, servizio a vita lunga che tiene prigioniero uno a vita breve | [Captive Dependency](https://blog.ploeh.dk/2014/06/02/captive-dependency/) | Verificato |
| 8 | Seemann: con Pure DI il compilatore aiuta il lifetime matching, con un container l'aiuto si perde | [Compile-time Lifetime Matching](https://blog.ploeh.dk/2014/06/03/compile-time-lifetime-matching/) | Verificato |
| 9 | Seemann: il Service Locator nasconde la complessità | [Intervista InfoQ](https://www.infoq.com/articles/di-mark-seemann) | Verificato |
| 10 | Autofac: vita del consumatore minore o uguale a quella del servizio consumato | [Autofac, Captive Dependencies](https://autofaccn.readthedocs.io/en/v7.0.0/lifetime/captive-dependencies.html) | Verificato |
| 11 | `ValidateScopes` vale true di default solo in Development | [API ServiceProviderOptions.ValidateScopes](https://learn.microsoft.com/dotnet/api/microsoft.extensions.dependencyinjection.serviceprovideroptions.validatescopes) | Verificato sulla documentazione API; da ricontrollare per la versione .NET del pubblico |
| 12 | Messaggio `Cannot consume scoped service 'X' from singleton 'Y'` | Più fonti secondarie concordi; testo stabile da .NET Core 2.0 secondo startdebugging.net | Da ricontrollare (eseguire il codice 01) |
| 13 | ValidateScopes blocca gli scoped risolti dal provider radice anche indirettamente | [Wullems, Scope Validation](https://bartwullems.blogspot.com/2019/02/aspnet-core-scope-validation.html) | Da ricontrollare su documentazione Microsoft |
| 14 | Scope leakage: un singleton cattura scoped o transient e li promuove a singleton | [Microsoft, DI guidelines](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection-guidelines) | Verificato |
| 15 | IDisposable transient risolti dalla radice trattenuti fino allo spegnimento, possibile memory leak | Microsoft, DI guidelines | Verificato |
| 16 | IServiceScopeFactory come via accettabile per usare uno scoped da un singleton | [Microsoft, Service lifetimes](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection/service-lifetimes) | Verificato |
| 17 | Transient e scoped smaltiti alla fine dello scope in cui sono stati risolti | Microsoft, DI guidelines | Verificato |
| 18 | Il container verifica il grafo di costruzione ma non la fuga dei riferimenti a runtime (escape analysis) | Ragionamento dell'autore, coerente con il funzionamento di ValidateScopes | Interpretazione tecnica |
| 19 | Ciclo nel grafo ⇒ nessun ordinamento topologico | Teorema standard di teoria dei grafi | Verificato |
| 20 | Metafora dei provini, lettura "sul potere", parallelo con i legami umani | Autore | Interpretazione |


## Reperti del 2026-12-08 (aggiunti, la cronologia sopra non si riscrive)

- **ValidateScopes, default.** La pagina API dice che il default è il valore di `IsDevelopment`. La pagina Minimal APIs dice che con l'host di ASP.NET Core `ValidateScopes` e `ValidateOnBuild` sono attivi in Development e disattivi altrove; la nota di breaking change per .NET 9 conferma che prima non c'era alcuna validazione per default. Testo riscritto: ora parla dell'host, non dell'API in astratto.
- **Fowler, Inversion Of Control (26 giugno 2005).** Letta: l'Hollywood Principle «sembra nascere» da un articolo di Richard Sweet su Mesa del 1983; Johnson e Foote «pensano di aver preso il termine da altrove, ma non ricordano dove». La glossa su Johnson e Foote regge. Il dettaglio «provini di Hollywood» è dell'autore e ora è presentato come immagine, non come origine. Tolto «Xerox», non presente nella fonte.
- **Fowler, 2004.** Letto: il nome Dependency Injection fu scelto dopo molte discussioni con i sostenitori dell'IoC. Tolta la data «23 gennaio 2004», non verificata.
- **Johnson e Foote.** URL corretto in `laputan.org/drc/drc.html`; JOOP, giugno/luglio 1988, vol. 1 n. 2, pp. 22-35 confermati.
- **Seemann.** Captive Dependency (2 giugno 2014) e Compile-Time Lifetime Matching (3 giugno 2014) letti. InfoQ: URL corretto in `/articles/DI-Mark-Seemann/`.
- **«Scope leakage».** La frase è nella guida Microsoft alle dipendenze, con questo senso: un singleton può catturare per errore dipendenze scoped o transient e promuoverle a singleton.
- **IDisposable transient dalla radice.** Confermato dalla guida Microsoft: il container trattiene i riferimenti fino alla chiusura dell'applicazione.
- **Autofac.** Regola «la vita del consumatore deve essere minore o uguale a quella del servizio» confermata; URL spostato sulla versione `latest`.
- **Bart Wullems.** Il blog non è stato riletto: tolta l'affermazione «né direttamente né tramite un transient intermedio» e rimossa la fonte. Sostituita da Microsoft Learn.
- **Ancora non fatto.** I quattro esempi C# non sono stati compilati (nessun SDK .NET disponibile).

## Reperti del 2026-12-27 (revisione testi, voce L5; aggiunti)

- **L5.** Entrambe le forme rispondono 200; l'URL canonico dichiarato dalla pagina è `https://www.infoq.com/articles/DI-Mark-Seemann/` («Dependency Injection with Mark Seemann»). Si usa questo in tutte e due le righe.
