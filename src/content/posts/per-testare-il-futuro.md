---
title: "Per testare il futuro non serve aspettarlo"
description: "Un lettore musicale che si blocca a San Silvestro, un buono che scade a mezzanotte e un orologio con la manopola: il tempo come ingrediente di un programma."
publishedAt: 2027-01-01
draft: false
level: tecnico
tags: ["il trucco sul tavolo", "tempo", "test", "fusi orari", "anno bisestile", "C#", ".NET", "Java", "Rust", "Dedekind"]
relates:
  - { to: il-test-che-puo-fallire, type: cita }
concepts: [potenza-del-continuo]
---

*Il trucco sul tavolo · il tempo come ingrediente di un programma, da un Capodanno andato storto a un taglio nella retta*

<figure>
<img src="/img/posts/per-testare-il-futuro/01-copertina.webp" alt="Vignetta in bianco e nero: un impiegato annoiato aspetta sotto un grande orologio, mentre accanto un inventore sorridente fa avanzare le lancette di un secondo orologio girando una manopola" width="1376" height="774" loading="eager" decoding="async">
<figcaption>

Due modi di arrivare a mezzanotte.

</figcaption>
</figure>

La mattina del 31 dicembre 2008 molti possessori di un lettore musicale lo accesero e lo trovarono bloccato. Il modello era lo stesso per tutti, e si era fermato in tutto il mondo nello stesso giorno.

Il produttore trovò la causa in giornata e pubblicò le istruzioni: lascia scaricare la batteria, aspetta il mezzogiorno di Greenwich del primo gennaio, ricarica, riaccendi.

La cura, in pratica, era domani.

L'errore era nel programma da molto prima di quella mattina. Per vederlo bastava trovarsi al 31 dicembre 2008 con qualche anno di anticipo, e un programma, a differenza di te, ci può andare.

## 1. Un buono che scade a mezzanotte

Un negozio ti regala un buono valido fino alla mezzanotte di Capodanno. Il programma alla cassa deve accettarlo un istante prima e rifiutarlo a mezzanotte in punto. La regola sta in una riga di C#:

```csharp
bool IsValid(DateTimeOffset expiresAt)
    => DateTimeOffset.UtcNow < expiresAt;
```

Si legge così: il buono vale finché *adesso* viene prima della scadenza.

Per provarla ti serve la mezzanotte. Puoi aspettare Capodanno, e hai un tentativo all'anno. Puoi spostare l'orologio del computer, e lo sposti anche a tutti gli altri programmi che ci girano sopra.

Guarda le parentesi: la funzione dichiara di aver bisogno di una cosa sola, la scadenza. Poi, mentre lavora, alza gli occhi verso l'orologio appeso al muro. Chiamala due volte con la stessa scadenza e può darti due risposte diverse. Chi legge la prima riga non ha modo di sospettarlo.

Il tempo è un ingrediente di quel programma, e dalla ricetta manca.

## 2. L'orologio con la manopola

Allora l'orologio glielo passi tu:

```csharp
bool IsValid(TimeProvider clock, DateTimeOffset expiresAt)
    => clock.GetUtcNow() < expiresAt;
```

`TimeProvider` vuol dire «qualcosa che sa che ore sono». .NET lo include dalla versione 8. Alla cassa del negozio passi l'orologio vero, `TimeProvider.System`. Nella prova ne passi uno con la manopola, che segna l'ora scelta da te e va avanti quando la giri:

```csharp
var mezzanotte = new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero);
var clock = new FakeTimeProvider(mezzanotte.AddTicks(-1));

Assert.True(IsValid(clock, mezzanotte));     // un istante prima

clock.Advance(TimeSpan.FromTicks(1));
Assert.False(IsValid(clock, mezzanotte));    // mezzanotte in punto

clock.Advance(TimeSpan.FromTicks(1));
Assert.False(IsValid(clock, mezzanotte));    // un istante dopo
```

Un prestigiatore terrebbe nascosto il secondo orologio. Qui lo appoggi sul tavolo, fra le parentesi, e chi legge la prima riga sa che la risposta dipende dall'ora.

`FakeTimeProvider` lo fornisce Microsoft in un pacchetto a parte, e con lui avanzano anche le attese. Gli ho chiesto di aspettare trenta giorni, ho girato la manopola e l'attesa è finita in pochi millesimi di secondo.

Con un orologio così sono tornato dal lettore musicale. Il suo programma contava i giorni a partire dal primo gennaio 1980 e toglieva un anno alla volta, finché quelli rimasti stavano in un anno solo. Questo è il ciclo che circolò in rete in quei giorni, riscritto in C#:

```csharp
while (days > 365)
{
    if (DateTime.IsLeapYear(year))
    {
        if (days > 366) { days -= 366; year++; }
        // con days == 366 non succede niente, e si ricomincia
    }
    else { days -= 365; year++; }
}
```

Il 31 dicembre di un anno bisestile è il giorno 366. Sono troppi per uscire dal ciclo, che si ferma a 365, e troppo pochi per togliere un anno bisestile, che ne chiede più di 366. Il programma girava in tondo fino al giorno dopo. Il 2008 era il primo anno bisestile nella vita di quel lettore.

Sono partito dal 1980 e ho girato la manopola un giorno alla volta, fino a tutto il 2012. Sono trentatré anni, 12.054 giorni. Il computer ci ha messo meno di tre millesimi di secondo e ha trovato nove giorni in cui il ciclo non finisce.

<figure>
<img src="/img/posts/per-testare-il-futuro/02-nove-giorni.svg" alt="Trentatré colonne, una per anno dal 1980 al 2012. Nove hanno un punto rosso in fondo: il 31 dicembre degli anni bisestili" width="748" height="412" loading="lazy" decoding="async">
<figcaption>

I nove giorni trovati girando la manopola. Il penultimo è quello del 2008.

</figcaption>
</figure>

## 3. A che servono tre prove

Torniamo al buono. Le prove sono tre: un istante prima, in punto, un istante dopo. L'istante, per .NET, si chiama *tick* e dura cento miliardesimi di secondo.

Per vedere se servono tutte ho sabotato la regola, un simbolo alla volta. È il gioco che raccontavo in [Il test che deve poter fallire](/p/il-test-che-puo-fallire/).

| Il programma sbagliato | Chi se ne accorge |
| --- | --- |
| rifiuta tutti i buoni | la prova di un istante prima |
| usa `<=` al posto di `<` | la prova di mezzanotte in punto |
| usa `!=` al posto di `<` | la prova di un istante dopo |

Ogni errore ha una prova sola che lo vede. Togline una, e il suo errore arriva alla cassa.

Il caso di mezzanotte in punto merita una parola in più. Il buono a quell'ora è scaduto perché così ha deciso il negozio, e un altro negozio potrebbe accettarlo ancora. C# offre `<` e `<=` e non ha preferenze. Conviene chiederlo a chi ha scritto il regolamento, prima che lo chieda un cliente.

## 4. Mezzanotte di chi?

La mezzanotte del nostro buono è quella UTC, il tempo di riferimento mondiale. In quel momento a Roma è l'una di notte. A Tokyo sono le nove del mattino. A New York sono le sette di sera del 31 dicembre, e chi lì ha letto «valido fino al 31» si vede rifiutare il buono con cinque ore di giornata davanti.

> **[Aneddoto]**
> **Il giorno perduto.** Nel luglio del 1522 una nave che stava completando il primo giro del mondo si fermò alle isole di Capo Verde. A bordo un vicentino teneva il diario, e non aveva saltato un giorno. Per lui era mercoledì. A terra i portoghesi risposero che era giovedì. Il vicentino se ne meravigliò, e capì più tardi che nessuno aveva sbagliato: navigando sempre verso ovest, dietro al sole, l'equipaggio aveva visto un'alba in meno di chi era rimasto a casa.

La manopola non ti salva da questo. L'orologio finto ubbidisce a te, e se hai scelto la mezzanotte sbagliata la proverà alla perfezione. E non mette d'accordo gli orologi di due computer lontani, che restano ciascuno con la propria ora.

## 5. Che ore sono, quanto tempo è passato

Sono due domande, e vogliono due strumenti. Alla prima risponde l'orologio da parete, che ogni tanto qualcuno corregge. Alla seconda risponde il cronometro, che non sa che giorno è e non torna mai indietro.

> **[Aneddoto]**
> **Il secondo di troppo.** Alla mezzanotte UTC fra il 2016 e il 2017 gli orologi del mondo aggiunsero un secondo, per restare al passo con la rotazione della Terra. In una grande azienda della rete un programma misurava la durata delle risposte sottraendo due letture dell'orologio da parete. L'orologio tornò indietro, la durata venne negativa, e una funzione che pretendeva numeri positivi mandò in errore il programma. Nel momento peggiore ne risentirono circa due richieste su mille. Alle 6:45 del primo gennaio la correzione era dappertutto.

Ho rifatto la scena in piccolo. Una risposta impiega trenta millesimi di secondo, e nel mezzo qualcuno sposta l'orologio da parete indietro di un secondo:

```text
orologio da parete: -970 ms
cronometro:           30 ms
```

`TimeProvider` ha tutti e due gli strumenti: `GetUtcNow` per l'ora, `GetTimestamp` e `GetElapsedTime` per le durate. Chi si costruisce un orologio con la manopola deve ricordarsene. Il mio, nella prima versione, muoveva la sola lancetta da parete: gli facevo passare trenta giorni, e per il cronometro non era trascorso nemmeno un secondo.

Altri linguaggi hanno fatto scelte vicine. Java ha un orologio da passare fra le parentesi, `Clock`, anche lui dalla versione 8. Rust dà ai due strumenti due tipi diversi, `SystemTime` e `Instant`. Se provi a confrontare una lettura dell'uno con una dell'altro, il programma non si compila:

```text
error[E0308]: mismatched types
    cronometro < parete
                 ^^^^^^ expected `Instant`, found `SystemTime`
```

## Il legame con il continuo

Dall'anno 1 alla fine del 9999 .NET conosce circa tre miliardi di miliardi di tick. Sono tanti, e sono finiti. Fra un tick e il successivo, per lui, non c'è niente.

Il tempo della fisica, di solito, si disegna come una retta. Fra l'ultimo tick valido e la mezzanotte ci stanno allora infiniti istanti, tanti quanti i punti della retta intera: la potenza del continuo. E fra quegli istanti l'ultimo valido non esiste. Scegline uno vicino quanto vuoi alla mezzanotte, e ne trovi sempre un altro più vicino.

<figure>
<img src="/img/posts/per-testare-il-futuro/03-taglio.svg" alt="Sopra, sette tick in fila: tre validi, poi la mezzanotte e quelli scaduti. Sotto, lo spazio fra l'ultimo tick valido e la mezzanotte ingrandito: una linea continua" width="748" height="564" loading="lazy" decoding="async">
<figcaption>

Il programma ha un ultimo istante valido. La retta no.

</figcaption>
</figure>

La nostra riga di codice se la cava perché quell'ultimo istante non lo nomina: dice dove cade il taglio. Chi scrive «valido fino alle 23:59:59» prova a nominarlo, e perde un secondo.

Nel 1858 un matematico tedesco cercava di dire che cosa rende continua una retta, e scelse proprio un taglio. Dividi i suoi punti in due classi, tutti quelli della prima a sinistra di tutti quelli della seconda. C'è un punto, e uno solo, che produce quella divisione. Puoi metterlo da una parte o dall'altra, e per lui la differenza era inessenziale. Alla cassa, a mezzanotte in punto, è la differenza fra `<` e `<=`.

Adesso conta le regole. Quelle con una sola scadenza sono tante quanti gli istanti in cui può cadere: di nuovo il continuo. Poi lascia che una regola dica sì o no a ogni istante come le pare, valido, scaduto, ancora valido. Le regole possibili superano i punti della retta. Sono *più potenti del continuo*.

Il lettore musicale abitava là in mezzo: funzionava, si fermava un giorno, ripartiva. Per scoprirlo ho dovuto provare i giorni uno per uno.

Al buono bastano poche prove perché so che forma ha la sua regola. Una volta scaduto, resta scaduto. Allora due tick vicini, l'ultimo valido e il primo no, decidono tutti gli altri, dall'anno 1 al 9999. La terza prova controlla la forma: con `!=` il buono scaduto tornerebbe valido un istante dopo.

Prima di contare le prove, quindi, conviene chiedersi se la regola che hai davanti è un taglio. Quando non lo è, preparati a girare la manopola a lungo.

## Note e fonti

*Nel testo ho lasciato le date e tolto i nomi. Chi vuole sapere di chi sono le storie li trova qui.*

Per le prove al computer, la ricerca delle fonti e la stesura mi sono fatto aiutare da un assistente AI. Gli errori sono miei. La vignetta è generata con strumenti di intelligenza artificiale; le altre due figure le disegna uno script.

**Come sono fatte le prove**

Il codice è nel [repository del sito](https://github.com/JacoVame/run-off-at-the-mouth/tree/main/docs/snippet-per-testare-il-futuro). C# con .NET SDK 8.0.134, Java con OpenJDK 21, Rust con rustc 1.100.1. I messaggi di errore sono accorciati. `FakeTimeProvider` l'ho compilato dal sorgente ufficiale, con piccoli adattamenti per farlo stare da solo; la prova dei trenta giorni è in [una cartella a parte](https://github.com/JacoVame/run-off-at-the-mouth/tree/main/docs/snippet-per-testare-il-futuro-fake) e usa il pacchetto. Il suo cronometro legge la stessa ora dell'orologio da parete: se sposti indietro l'uno, torna indietro anche l'altro. Per la scena del capitolo 5 ho quindi usato un orologio mio, con due lancette indipendenti.

**Apertura e capitolo 2**

- Il lettore è lo Zune da 30 GB di Microsoft. La causa e le istruzioni: [learn.microsoft.com](https://learn.microsoft.com/en-us/archive/blogs/mthree/advisory-30gb-zune-issues-noted-today-related-to-time-and-the-leap-year) e [digitaltrends.com](https://www.digitaltrends.com/cool-tech/lock-of-ages-30-gb-zunes-freeze-up/)
- Il ciclo, spiegato riga per riga: [blog.citp.princeton.edu](https://blog.citp.princeton.edu/?p=6304) e [leancrew.com](https://leancrew.com/all-this/2009/01/leap-year-and-the-zune/). Viene da un codice pubblicato in rete e attribuito al driver dell'orologio.
- `TimeProvider`: [learn.microsoft.com](https://learn.microsoft.com/it-it/dotnet/standard/datetime/timeprovider-overview). Per .NET da 5 a 7 e .NET Framework dalla 4.6.2 c'è il pacchetto `Microsoft.Bcl.TimeProvider`.
- `FakeTimeProvider`, nel pacchetto `Microsoft.Extensions.TimeProvider.Testing`: [learn.microsoft.com](https://learn.microsoft.com/it-it/dotnet/core/extensions/timeprovider-testing). Il sorgente: [github.com](https://github.com/dotnet/extensions/tree/main/src/Libraries/Microsoft.Extensions.TimeProvider.Testing)

**Capitolo 3**

- Il tick: [learn.microsoft.com](https://learn.microsoft.com/en-us/dotnet/api/system.datetime.ticks)

**Capitolo 4**

- 1522: Antonio Pigafetta, *Relazione del primo viaggio intorno al mondo*, 9 luglio, isola di Santiago: [hs-augsburg.de](https://www2.hs-augsburg.de/~harsch/italica/Cronologia/secolo16/Magellan/mag_re30.html). Chi altro si accorse del giorno mancante: [webspace.science.uu.nl](https://webspace.science.uu.nl/~gent0113/idl/idl_discovery.htm)

**Capitolo 5**

- 2017: il resoconto di Cloudflare. Le due richieste su mille sono quelle DNS, al picco: [blog.cloudflare.com](https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/). Il programma era scritto in Go, che dalla versione 1.9 tiene conto anche del cronometro in ogni lettura dell'ora: [go.dev](https://go.dev/doc/go1.9)
- `Clock` in Java: [docs.oracle.com](https://docs.oracle.com/javase/tutorial/datetime/iso/clock.html). `Instant` in Rust: [doc.rust-lang.org](https://doc.rust-lang.org/std/time/struct.Instant.html)

**Legame**

- 1858: Richard Dedekind. La data è il 24 novembre, la pubblicazione del 1872, *Stetigkeit und irrationale Zahlen*. In inglese: [gutenberg.org](https://www.gutenberg.org/ebooks/21016). Il taglio della retta è nel paragrafo III, le due scelte «inessenzialmente diverse» nel IV, dove parla di numeri razionali.
- I tick sono 3.155.378.976.000.000.000. Un intervallo di retta, per quanto corto, ha tanti punti quanti la retta intera, $\mathfrak{c}$. Le regole con una scadenza sola sono $\mathfrak{c}$, anche contando le due scelte sul bordo. Le regole qualsiasi sono le funzioni dalla retta a {sì, no}, cioè $2^{\mathfrak{c}}$.
- «Due tick vicini decidono tutti gli altri» vale se la regola, una volta diventata falsa, resta falsa.
