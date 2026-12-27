---
title: "Legami che non possono esistere"
description: "La Dependency Injection come legge del tempo: singleton, scoped e transient, la captive dependency e chi può trattenere chi."
publishedAt: 2026-12-07
draft: false
level: tecnico
tags: ["dependency injection", "C#", ".NET", "ASP.NET Core", "lifetime", "captive dependency", "composition root"]
relates: []
concepts: []
---

*Un saggio sulla Dependency Injection, sul tempo e su chi può trattenere chi*

## Ogni parte dipende da un'altra

Un controller ha bisogno di un repository, il repository di una connessione, la connessione di una stringa di configurazione. Nessuna parte del tuo software vive da sola, e la Dependency Injection lascia intatto questo fatto.

La DI fa due cose alla dipendenza. La dichiara, perché la scrivi nel costruttore dove chiunque la legge. E le assegna una durata, il dettaglio che le lezioni sulla DI di solito saltano.

Quando registri un servizio come singleton, scoped o transient, decidi chi potrà trattenerlo e per quanto. Le tre lifetime sono tre modi di stare nel tempo, e i legami tra loro seguono una legge che si scrive in una riga di teoria degli insiemi.

## Il «folle» che rinunciò al controllo

Un inventore unico della DI non esiste. L'idea di farsi fornire ciò che serve, invece di procurarselo, arriva a pezzi, in cinque tappe, tra il 1983 e il 2014.

| Anno | Chi | Cosa |
| --- | --- | --- |
| 2014 | [Mark Seemann](https://blog.ploeh.dk/2014/06/02/captive-dependency/) | Battezza l'errore di lifetime più comune: Captive Dependency |
| 2004 | [Martin Fowler](https://www.martinfowler.com/articles/injection.html) | Si chiede quale controllo venga invertito e conia «Dependency Injection» |
| 1996 | [Robert C. Martin](https://cs.utexas.edu/~downing/papers/DIP-1996.pdf) | Dependency Inversion Principle: alto e basso livello dipendono entrambi da astrazioni |
| 1988 | [Ralph Johnson e Brian Foote](https://www.laputan.org/drc/drc.html) | Secondo Fowler, prima comparsa del termine «inversion of control», in Designing Reusable Classes |
| 1983 | [Richard Sweet](https://www.martinfowler.com/bliki/InversionOfControl.html) (Mesa) | Secondo Fowler, da qui sembra nascere l'«Hollywood Principle» |

Le cinque tappe compiono lo stesso gesto mentale: rinunciano all'onnipotenza. Un oggetto che chiama `new` sulle proprie dipendenze crea il proprio mondo. Un oggetto che le riceve dal costruttore ammette di non sapere chi gliele fornirà, né come sono fatte dentro.

L'immagine è quella dei provini: l'attore lascia il numero e aspetta che il regista lo chiami. Nel software il framework fa il regista e il tuo componente fa l'interprete.

Nel 2004 Fowler chiese ai container che vantavano l'inversion of control quale controllo invertissero, e rispose da sé: quello con cui cercano l'implementazione di un plugin. Dopo molte discussioni, lui e i sostenitori del termine scelsero il nome Dependency Injection, e Fowler indicò il principio da salvare, separare la configurazione dall'uso.

Fowler racconta anche che Johnson e Foote credono di aver preso il termine da qualcun altro, senza ricordare da chi. Per un'idea che parla di fornitori sconosciuti, mi sembra un'origine coerente.

Martin, nel 1996, scrive in chiaro il movente psicologico. Un software si irrigidisce quando una modifica innesca una cascata di altre modifiche e nessuno sa prevedere fin dove arriverà. Chi ha costruito la DI temeva quella cascata, e aveva buone ragioni per temerla.

## Tre modi di stare nel tempo

Ogni servizio che registri in un container vive dentro un intervallo, e le tre lifetime di .NET fissano quando quell'intervallo si apre e si chiude.

- **Singleton**: un intervallo solo, lungo quanto il processo. Il continuo.
- **Scoped**: un intervallo per scope; in ASP.NET Core, uno per richiesta HTTP. Il discreto.
- **Transient**: nessun intervallo proprio. Il container crea un'istanza nuova a ogni risoluzione e la smaltisce quando chiude lo scope che l'ha risolta.

<figure>
<img src="/img/posts/legami-che-non-possono-esistere/01-tre-orizzonti-temporali.png" alt="Diagramma a barre: i tre orizzonti temporali di singleton, scoped e transient in un processo ASP.NET Core." width="1440" height="642" loading="eager" decoding="async">
<figcaption>

*Tre orizzonti temporali in un processo ASP.NET Core (orari illustrativi).*

</figcaption>
</figure>

Guarda la riga transient: le sue barre finiscono insieme alla richiesta che le contiene. Il transient prende in prestito la durata dello scope, o dell'oggetto, che lo trattiene.

Di solito metti le lifetime in fila, transient < scoped < singleton, come tre durate crescenti. Quella fila mescola due categorie. Singleton e scoped sono durate; transient è una politica di creazione, e la sua durata effettiva dipende da chi lo trattiene.

## La legge del contenimento

Chiama L(X) l'intervallo in cui l'istanza X esiste ed è valida. Se A riceve B nel costruttore e lo conserva in un campo, A può usare B in qualsiasi istante della propria vita. Ogni uso resta legittimo solo se la vita di A sta dentro quella di B:

$$
A \to B \;\Longrightarrow\; L(A) \subseteq L(B)
$$

In pratica A può appoggiarsi a B solo se B dura almeno quanto A. La documentazione di [Autofac](https://autofac.readthedocs.io/en/latest/lifetime/captive-dependencies.html) dice la stessa cosa in prosa: la vita del consumatore deve essere minore o uguale a quella del servizio che consuma.

Quando violi la legge ottieni uno di due guasti, speculari tra loro:

- **Lo zombie**: B muore prima di A e A continua a usarlo. Di solito te ne accorgi da una ObjectDisposedException su un DbContext.
- **Il prigioniero**: il container tiene B in vita quanto A. B nasceva "per richiesta" e diventa globale. [Seemann](https://blog.ploeh.dk/2014/06/02/captive-dependency/) chiama questo errore Captive Dependency.

<figure>
<img src="/img/posts/legami-che-non-possono-esistere/02-captive-dependency.png" alt="Un singleton PriceCache trattiene il DbContext della prima richiesta e non vede quello della seconda." width="1440" height="678" loading="lazy" decoding="async">
<figcaption>

*Captive dependency: il singleton trattiene per sempre il contesto della prima richiesta.*

</figcaption>
</figure>

PriceCache cattura il DbContext della prima richiesta e lo riusa per tutte le successive; il contesto della seconda richiesta non gli arriva mai.

```csharp
builder.Services.AddScoped<AppDbContext>();
builder.Services.AddSingleton<PriceCache>();

// Il singleton chiede nel costruttore un servizio per-richiesta.
public sealed class PriceCache(AppDbContext db)
{
    public Task<decimal> GetAsync(string sku, CancellationToken ct) =>
        db.Prices.Where(p => p.Sku == sku)
                 .Select(p => p.Amount)
                 .SingleAsync(ct);
}
```

Con la validazione attiva il container rifiuta questa registrazione: `Cannot consume scoped service 'AppDbContext' from singleton 'PriceCache'`. Le due righe di registrazione affermano cose incompatibili. La prima dice che AppDbContext vive una richiesta, la seconda che PriceCache lo trattiene per tutto il processo, e il container ti segnala la contraddizione.

Attenzione al default. L'host di ASP.NET Core abilita ValidateScopes e ValidateOnBuild solo nell'ambiente Development e le lascia disattivate altrove ([Minimal APIs](https://learn.microsoft.com/aspnet/core/fundamentals/minimal-apis), [ServiceProviderOptions.<wbr>ValidateScopes](https://learn.microsoft.com/dotnet/api/microsoft.extensions.dependencyinjection.serviceprovideroptions.validatescopes)). In produzione il container non controlla, e il contesto della prima richiesta serve tutte le altre: il change tracker cresce e utenti diversi condividono lo stesso stato. Per avere il controllo anche lì devi attivarlo tu:

```csharp
builder.Host.UseDefaultServiceProvider(o =>
{
    o.ValidateScopes  = true; // anche in produzione
    o.ValidateOnBuild = true; // l'errore all'avvio, non alla prima richiesta
});
```

La tabella applica la legge alle nove combinazioni:

| Chi consuma ↓ / cosa consuma → | Singleton | Scoped | Transient |
| --- | --- | --- | --- |
| Singleton | Lecito | Vietato dalla validazione: prigioniero | Lecito ma ingannevole: il transient diventa singleton di fatto |
| Scoped | Lecito | Lecito | Lecito: vive quanto lo scope |
| Transient | Lecito | Lecito se risolto in uno scope, vietato dal provider radice | Lecito |

La casella singleton → transient inganna più delle altre, perché il container non solleva eccezioni. La [guida Microsoft](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection-guidelines) la chiama scope leakage: il singleton cattura il transient e lo promuove a singleton senza che tu l'abbia deciso.

## Il transient che consuma uno scoped

La legge del contenimento spiega anche questo caso. Il container crea il transient dentro uno scope già aperto e lo smaltisce quando chiude lo scope, quindi L(T) ⊆ L(S) vale per costruzione, senza che tu debba imporla.

Il pattern funziona quando il transient trasforma senza ricordare: un validatore, un mapper, un handler che riceve un DbContext, lo usa durante la chiamata e poi lo lascia. Lavora come una funzione pura con un contesto iniettato; il contesto è per-richiesta, e lo diventa anche lui.

Il rischio sta nella trasparenza del transient. Senza una durata propria, eredita quella di chi lo trattiene. Un controller lo tiene per una richiesta, un singleton per tutto il processo, insieme allo scoped che il transient contiene.

<figure>
<img src="/img/posts/legami-che-non-possono-esistere/03-catena-fluida-vs-spezzata.png" alt="Due catene di dipendenze con lo stesso transient: una fluida, una spezzata da un singleton in cima." width="1440" height="522" loading="lazy" decoding="async">
<figcaption>

*Catena fluida e catena spezzata: cambia l'oggetto in cima, e con esso la durata trasmessa.*

</figcaption>
</figure>

Le due catene hanno lo stesso transient e lo stesso scoped. Cambia l'oggetto in cima, e con esso la durata che la catena trasmette.

Il container di .NET intercetta questo caso. Con ValidateScopes controlla che nessuno scoped venga risolto dal provider radice e che nessun singleton catturi uno scoped ([Microsoft](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection)).

Il container però controlla solo il grafo di costruzione. Mentre il programma gira, non segue dove finiscono i riferimenti:

```csharp
public sealed class AuditWriter(AppDbContext db) // registrato transient
{
    public void WriteLater(AuditEntry entry) =>
        _ = Task.Run(async () =>
        {
            db.Audit.Add(entry);          // lo scope potrebbe essere già chiuso
            await db.SaveChangesAsync();  // ObjectDisposedException, a volte
        });
}
```

In AuditWriter il grafo rispetta ogni regola: un transient consuma uno scoped dentro una richiesta. La lambda però porta `db` fuori dal suo intervallo, e ti ritrovi con lo zombie. Per scoprirlo servirebbe l'escape analysis dei compilatori, e il container di .NET non la esegue.

Un transient può quindi consumare uno scoped perché non impone una durata sua. Perde questo diritto in due casi: un singleton gli presta la propria durata, oppure il tuo codice lascia scappare il riferimento.

## Quando una catena è fluida

Chiamo fluida una catena di injection che soddisfa tre condizioni. Le prime due le verifichi prima di eseguire una riga di codice; la terza ti chiede disciplina.

1. **Aciclicità.** Il grafo delle dipendenze deve essere un DAG. Il container costruisce gli oggetti visitando il grafo in ordine topologico, e un ciclo A → B → A rende impossibile quell'ordine. Un teorema sui grafi lo stabilisce prima ancora del container.
2. **Monotonia del tempo.** Lungo ogni freccia la durata effettiva resta uguale o cresce: ogni dipendenza vive almeno quanto chi la usa. Per un transient conta la durata che eredita.
3. **Nessuna fuga.** Nessun riferimento esce dal proprio intervallo. In concreto: nessun fire-and-forget che cattura uno scoped, nessuno scoped in un campo statico, nessun IDisposable transient risolto dal provider radice. Sull'ultimo caso [Microsoft](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection-guidelines) avverte che il container trattiene quelle istanze fino allo spegnimento e la memoria cresce.

La seconda condizione, in simboli:

$$
\mathrm{eff}(X)=\begin{cases} L(X) & X \text{ singleton o scoped}\\ \mathrm{eff}(\text{chi trattiene } X) & X \text{ transient}\end{cases}
\qquad \forall\, A\to B:\ \mathrm{eff}(A)\subseteq \mathrm{eff}(B)
$$

Immagina il grafo come un edificio. Le parti effimere stanno ai piani alti e poggiano su strutture che durano di più; i singleton formano le fondamenta e non poggiano su niente che duri meno di loro.

Se un singleton deve usare qualcosa di breve, lo prende in prestito:

```csharp
public sealed class PriceRefresher(IServiceScopeFactory scopes) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            await using (var scope = scopes.CreateAsyncScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                await RefreshAsync(db, ct).ConfigureAwait(false); // corpo omesso
            } // qui il DbContext muore, come deve

            await Task.Delay(TimeSpan.FromMinutes(5), ct).ConfigureAwait(false);
        }
    }
}
```

PriceRefresher apre uno scope, ci risolve il DbContext, lo usa e chiude lo scope. Il DbContext muore alla fine di ogni giro e il singleton non ne conserva traccia. La [documentazione Microsoft sulle lifetime](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection/service-lifetimes) indica IServiceScopeFactory come la strada accettabile per questo caso.

Devo anche ammettere un limite dei container. [Seemann](https://blog.ploeh.dk/2014/06/03/compile-time-lifetime-matching/) mostra che con la Pure DI, quando componi a mano nel composition root, il compilatore ti aiuta a far corrispondere le lifetime, e che passando a un container perdi quell'aiuto. Il container ti offre comodità e una validazione a runtime al posto di una garanzia statica, e la fluidità che certifica vale meno di quella che un sistema di tipi potrebbe dimostrare.

## Legami che vanno oltre il codice

Leggo la legge del contenimento anche come una legge sul potere. Il singleton dura per tutto il processo, vede ogni richiesta e lo condividono tutti. Se trattiene ciò che dovrebbe finire, gli nega la fine: lo rende globale e mescola il suo stato con quello di sconosciuti. Per questo errore Seemann ha scelto la parola prigioniero, e la trovo esatta.

Tra persone lo schema si ripete. Ti appoggi bene a qualcuno quando quella persona regge il tempo del tuo bisogno. Il legame si guasta quando chi ha più potere e più stabilità trattiene chi aveva un compito breve oltre quel compito. Lo scope factory descrive l'alternativa: chiedi, usi, restituisci.

La DI dice qualcosa anche sulla debolezza. Quando scrivi una dipendenza nel costruttore, confessi che senza di essa la classe non funziona. Un Service Locator, o uno static nascosto, tiene segreta la stessa debolezza; Seemann osserva in [un'intervista](https://www.infoq.com/articles/DI-Mark-Seemann/) che il Service Locator nasconde la complessità.

Preferisco il codice in cui vedo ogni dipendenza, perché nessuno può usarne una nascosta per sorprendermi. Un composition root ben fatto assomiglia al mondo che vorrei, dove ognuno dichiara le proprie debolezze e nessuno le usa per umiliarlo.

Il composition root porta anche un rischio. Lì qualcuno decide chi parla con chi, e quel qualcuno detiene potere. Un sistema in cui ogni parte rinuncia al controllo regge finché chi compone lavora bene e altri possono verificarne il lavoro. ValidateOnBuild serve a questo: all'avvio sottopone chi compone a un controllo.

Un singleton che tiene tutto vive nel continuo e confonde un momento con l'altro. Un sistema ben composto taglia il continuo in intervalli e li rispetta, e forse il motto «più potenti del continuo» chiede questo.

## Fonti

- Martin Fowler, [Inversion Of Control](https://www.martinfowler.com/bliki/InversionOfControl.html) (2005): Sweet 1983, Johnson e Foote 1988, Hollywood Principle
- Ralph Johnson, Brian Foote, [Designing Reusable Classes](https://www.laputan.org/drc/drc.html), JOOP, 1988
- Robert C. Martin, [The Dependency Inversion Principle](https://cs.utexas.edu/~downing/papers/DIP-1996.pdf), The C++ Report, 1996
- Martin Fowler, [Inversion of Control Containers and the Dependency Injection pattern](https://www.martinfowler.com/articles/injection.html), 2004
- Mark Seemann, [Captive Dependency](https://blog.ploeh.dk/2014/06/02/captive-dependency/) e [Compile-time Lifetime Matching](https://blog.ploeh.dk/2014/06/03/compile-time-lifetime-matching/), 2014
- Mark Seemann, [intervista InfoQ](https://www.infoq.com/articles/DI-Mark-Seemann/) su Service Locator e lifetime
- Autofac, [Captive Dependencies](https://autofac.readthedocs.io/en/latest/lifetime/captive-dependencies.html)
- Microsoft Learn, [Service lifetimes](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection/service-lifetimes), [Dependency injection guidelines](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection-guidelines), [ServiceProviderOptions.<wbr>ValidateScopes](https://learn.microsoft.com/dotnet/api/microsoft.extensions.dependencyinjection.serviceprovideroptions.validatescopes)
- Microsoft Learn, [Minimal APIs quick reference](https://learn.microsoft.com/aspnet/core/fundamentals/minimal-apis), [Dependency injection in .NET](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection)
