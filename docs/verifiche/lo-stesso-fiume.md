# Registro di verifica — "Lo stesso fiume, due volte" (2026-12-02)

Stato: VERIFICATO = fonte recuperata o codice eseguito in sessione; DA RIVERIFICARE = URL non riaperto in questa fase.

| # | Affermazione | Evidenza | Stato |
|---|---|---|---|
| 1 | `Count()` 2 poi 3 dopo `Add(4)` in C# | Logica documentata (query ricalcolata a ogni enumerazione, MS Learn); NON eseguito: nessun SDK .NET | NON ESEGUITO (script in snippets/csharp) |
| 2 | Query LINQ = ricetta, risultati diversi a ogni enumerazione | MS Learn, introduction-to-linq-queries | VERIFICATO |
| 3 | Java: secondo `count()` → IllegalStateException "stream has already been operated upon or closed" | Eseguito, OpenJDK 21 | VERIFICATO |
| 4 | Java: sorgente modificata prima del terminale → 3 | Eseguito; Javadoc ("well-behaved stream sources") | VERIFICATO |
| 5 | Java: `allMatch` su vuoto true | Eseguito | VERIFICATO |
| 6 | Rust: E0382 al secondo `count()`, E0502 su `push` | Compilato con rustc 1.97 | VERIFICATO |
| 7 | Rust: `all` su vuoto true; `map` senza consumatore non stampa | Eseguito | VERIFICATO |
| 8 | Rust iteratori pigri, avvertimento del compilatore | Rust Book cap. 13.2 | VERIFICATO |
| 9 | Platone Cratilo 402a; DK B12; Cratilo "nemmeno una volta" (Aristotele, Met. 1010a13) | IEP, St-Andre, Wikipedia/Cratylus | VERIFICATO |
| 10 | `Enumerable.All` true su vuoto | MS Learn | VERIFICATO (sessione precedente) |
| 11 | Iteratori C# = macchina a stati; Current/MoveNext/Dispose | Raymond Chen 2008; MS Learn | VERIFICATO (sessione precedente) |
| 12 | Lazy evaluation: Wadsworth 1971, Henderson-Morris 1976, Friedman-Wise 1976 | Hudak et al. 2007 | VERIFICATO (sessione precedente), URL da riverificare |
| 13 | C# 3.0 / .NET 3.5, 19 nov 2007 | Wikipedia | VERIFICATO (sessione precedente), URL da riverificare |
| 14 | Link interno /p/il-vuoto-ha-un-brutto-carattere/ | Slug ipotizzato: il saggio non è ancora nel repo | DA CONFERMARE |

Elucubrazioni dichiarate come tali: l'interpretazione "query = fiume" e la domanda finale.
Traduzioni dal greco/inglese: mie, dichiarate nell'articolo.
