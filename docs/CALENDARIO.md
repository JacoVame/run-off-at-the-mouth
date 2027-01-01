# Calendario di pubblicazione · riproposto l'8 dicembre 2026 (sostituisce la proposta del 5 dicembre)

Ritmo: lunedì e giovedì. Tutte le date sono **proposte**: ogni post resta `draft: true` finché F1c (pubblicazione programmata) non è DONE.
Regola sui post C#: mai in due slot consecutivi. Il calendario la rispetta finché ci sono saggi non-C# da intercalare.

## Pezzi pronti

| Data | Slot | Pezzo | Tipo | Da controllare il giorno stesso |
|---|---|---|---|---|
| gio 10/12 | 1 | **Riemann e le macchine** | saggio | Ricontrollo dei fatti il giorno stesso; nuovo record 67,35% da decidere. Fuori da questo bundle |
| lun 14/12 | 2 | **P = NP** | saggio | Blocco A della checklist (notizia NSA/aziende in evoluzione, aggiornata al 5 dicembre); cita *Riemann*, quindi dopo di lui |
| gio 17/12 | 3 | **Lo stesso fiume, due volte** | C# · rubrica | Snippet C# non eseguiti; il link a *Il vuoto* richiede che sia già online |
| lun 21/12 | 4 | **Un giro completo** | saggio, astronomia | Era previsto per il 7/12 e non è uscito: i riferimenti temporali sono ora assoluti, quindi regge in qualunque data. Decisione su coordinate e nome; termini d'uso Lumina; didascalie AI |
| gio 24/12 | – | pausa (vigilia) | | |
| lun 28/12 | 5 | **Legami che non possono esistere** | C# · saggio | Compilare i 4 esempi; i 12 link sono stati riletti l'8/12, ma ricontrolla il default di `ValidateScopes` se esce con una versione nuova di .NET |
| gio 31/12 | – | pausa | | |
| lun 4/1 | 6 | **Il terzo mondo** | saggio | Soglia della matrice di somiglianza ancora da decidere. Spostato dal 21/12 per far posto a *Un giro completo* |
| gio 7/1 | 7 | **Il bottone dell'ascensore** | C# · rubrica | Immagine mancante; stato della bozza IETF Idempotency-Key |
| lun 11/1 | libero | nuovo saggio, da assegnare | non-C# | Se non c'è un saggio, salta lo slot: non mettere un C# qui |
| gio 14/1 | 8 | **Il test che deve poter fallire** | C# · rubrica | Snippet C# non eseguiti; `cargo-mutants` non provato |

Alternativa per *Un giro completo*: gio 10/12 insieme a *Riemann* non rispetta il ritmo; lun 14/12 sposterebbe *P = NP* a un giovedì C# e rompe la regola dei C# non consecutivi. La proposta sopra è la più economica. Decide l'autore.

*Il vuoto ha un brutto carattere* era previsto per il 3 dicembre: se non è ancora uscito, va nello slot del 7/12 e tutto il resto scala di un posto, tranne i vincoli sulle dipendenze (*Riemann* prima di *P = NP*, *Il vuoto* prima di *Lo stesso fiume*).

## Serie PODD, in coda (provvisoria)

Un pezzo C# ogni giovedì dal 21 gennaio, con i lunedì per i saggi nuovi. Questi 18 hanno il solo testo LinkedIn: prima di uscire sul blog vanno adattati come i primi tre (taglio filosofico, fonti verificate, esempi eseguiti).

| Data | PODD | Titolo del post LinkedIn |
|---|---|---|
| gio 21/1 | 05 | È arrivato .NET 11, la supernova dentro il runtime (fatto datato: verificare) |
| gio 28/1 | 01 | Il client se n'è andato (CancellationToken) |
| gio 11/2 | 03 | Il tuo `catch` ha nascosto un bug |
| gio 18/2 | 20 | Eccezioni silenziose |
| gio 25/2 | 17 | Il punto esclamativo (null-forgiving) |
| gio 4/3 | 04 | YAGNI, prima parte |
| gio 11/3 | 15 | YAGNI, seconda parte |
| gio 18/3 | 08 | Il contratto del bool |
| gio 25/3 | 18 | Primitive obsession |
| gio 1/4 | 13 | Record e shallow copy |
| gio 8/4 | 09 | EF Core e N+1 |
| gio 15/4 | 10 | GC e Dispose |
| gio 22/4 | 07 | ConcurrentDictionary |
| gio 29/4 | 16 | Performance |
| gio 6/5 | 14 | Observability |
| gio 13/5 | 19 | Retry e pagamenti (dopo l'idempotenza) |
| gio 20/5 | 21 | Test fragili |
| gio 27/5 | 22 | Dipendenze NuGet |

L'ordine raggruppa i temi (errori, design, dati, runtime, operatività, test) e tiene 04 prima di 15 e 19 dopo 06. Le dipendenze reali sono due: 04→15 e 06→19.

Il PODD 02 (TimeProvider) è stato tolto il 1 gennaio 2027 su decisione dell'autore: lo copre *Per testare il futuro non serve aspettarlo* (PODD 50). Giovedì 4 febbraio resta libero; le altre date non sono cambiate.

## Limiti da conoscere

- Dopo il 14 gennaio i pezzi non-C# pronti sono finiti. I lunedì liberi dipendono dai saggi che scriverai.
- Se salti i lunedì, i giovedì C# restano da soli: non è un problema per la regola, ma il blog diventa solo tecnico.
- Le date a gennaio e oltre sono provvisorie; i giovedì 24 e 31 dicembre sono festivi, quindi li ho lasciati in pausa.
