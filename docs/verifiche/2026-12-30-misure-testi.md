# Verifica delle misure sui testi (fase MIS)

Data: 30 dicembre 2026. Spec: `docs/spec/MIS-misure-testi.md`. Codice: `src/lib/readability.ts`.

## In breve

Il calcolo precedente contava bene i paragrafi semplici, ma sbagliava sul resto: una tabella diventava una frase sola, un titolo si attaccava alla frase dopo, didascalie e fonti valevano come prosa. Il nuovo calcolo divide prima il testo in blocchi e conta solo la prosa. Il Gulpease dei saggi cambia al massimo di 4 punti, i minuti al massimo di 3. Nessun testo è stato modificato.

## Come ho contato a mano

- Quattro passaggi di almeno 300 parole, scelti perché diversi: HTML con figure e tabelle, elenchi e riquadri, didascalie in mezzo al testo, codice.
- I paragrafi vengono dalle pagine pubblicate come le mostra il browser, non dal nostro codice.
- **Frasi:** contate leggendo ogni paragrafo, dall'agente e non dall'autore.
- **Parole:** i gruppi di caratteri tra spazi, tolti i segni isolati («=», «/»). «L'uomo» è una parola, «1859» anche. Il conto dei gruppi l'ha fatto il computer.
- **Lettere:** non contate a mano. Sono le lettere e le cifre delle parole contate.
- I passaggi con i conteggi sono in `tests/fixtures/measures-by-hand.json`.

| Passaggio | Parole a mano | Prima | Dopo | Frasi a mano | Prima | Dopo | Gulpease prima → dopo |
|---|---|---|---|---|---|---|---|
| Riemann e le macchine | 326 | 383 (+17,5%) | 326 | 20 | 24 (+20,0%) | 20 | 66 → 65 |
| P = NP | 318 | 314 (−1,3%) | 318 | 19 | 18 (−5,3%) | 19 | 58 → 59 |
| Un giro completo | 320 | 321 (+0,3%) | 320 | 22 | 23 (+4,5%) | 22 | 63 → 63 |
| Il bottone dell'ascensore | 359 | 351 (−2,2%) | 359 | 19 | 18 (−5,3%) | 19 | 57 → 57 |

Lo scarto nullo vale per questi passaggi. Fuori dal campione ho riletto tutti i punti dove il codice non chiude una frase: 6 erano errori (per esempio «il CAP. Nel 1997», scambiato per l'abbreviazione «cap.») e li ho corretti.

## Prima e dopo, tutti i saggi pubblicati

| Saggio | Minuti | Gulpease | Parole di prosa | Frasi | Parole per frase | Frase più lunga | Varietà | Oltre la prosa | Sezione più fitta |
|---|---|---|---|---|---|---|---|---|---|
| il-bottone-dellascensore | 9 → 10 | 56 → 58 | 1697 → 1641 | 92 → 95 | 18,4 → 17,3 | 49 | 72% | 12% | L'ascensore (55) |
| il-telecomando-di-syndrome | 15 → 15 | 62 → 64 | 2939 → 2402 | 220 → 185 | 13,4 → 13,0 | 29 | 79% | 11% | 3. I primi gradini (61) |
| il-terzo-mondo | 15 → 16 | 63 → 63 | 3000 → 2708 | 218 → 190 | 13,8 → 14,3 | 40 | 77% | 7% | Come ho misurato (56) |
| il-test-che-puo-fallire | 10 → 10 | 52 → 55 | 1906 → 1708 | 89 → 92 | 21,4 → 18,6 | 57 | 75% | 8% | Quanto costa, e come si legge un sopravvissuto (51) |
| il-vuoto-ha-un-brutto-carattere | 9 → 8 | 58 → 60 | 1641 → 1377 | 96 → 84 | 17,1 → 16,4 | 45 | 76% | 9% | Il muro del secondo piano (58) |
| legami-che-non-possono-esistere | 10 → 12 | 55 → 59 | 1733 → 1661 | 104 → 116 | 16,7 → 14,3 | 32 | 75% | 27% | Il «folle» che rinunciò al controllo (57) |
| lo-stesso-fiume | 11 → 11 | 54 → 57 | 1828 → 1657 | 89 → 90 | 20,5 → 18,4 | 67 | 76% | 23% | Cosa ti porti a casa (51) |
| migliore-di-chi | 20 → 19 | 62 → 64 | 3784 → 3345 | 270 → 250 | 14,0 → 13,4 | 40 | 78% | 5% | Ipotesi e obiettivo (58) |
| p-uguale-np | 29 → 26 | 56 → 57 | 5422 → 4715 | 330 → 289 | 16,4 → 16,3 | 40 | 76% | 7% | 5. La settimana delle serrature (52) |
| riemann-e-le-macchine | 26 → 26 | 57 → 60 | 4774 → 4178 | 303 → 278 | 15,8 → 15,0 | 52 | 77% | 12% | 9. 20 novembre 2026: il castello (55) |
| un-giro-completo | 10 → 11 | 58 → 61 | 1928 → 1556 | 115 → 95 | 16,8 → 16,4 | 38 | 77% | 17% | Il braccialetto della gigante (55) |

## Fonti lette

- **Formula del Gulpease.** Letta nel codice di [textstat 0.7.13](https://pypi.org/project/textstat/), `backend/metrics/_gulpease_index.py`: `return (300 * spw) - (10 * cpw) + 89`, con `spw` frasi per parola e `cpw` caratteri per parola. È la stessa formula usata qui. L'articolo originale di Lucisano e Piemontese (1988) non è stato letto: le due pagine italiane trovate non sono raggiungibili dalla sessione.
- **Velocità di lettura.** [Brysbaert (2019)](https://gwern.net/doc/psychology/linguistics/2019-brysbaert.pdf), tabella per lingua: in italiano 285 parole al minuto in silenzio (3 studi, 253 lettori) e 182 ad alta voce (5 studi, 511 lettori). Restiamo a 200, un valore prudente per testi densi.
- **MATTR.** Covington e McFall (2010), conosciuto attraverso i risultati di ricerca e non letto per intero. La finestra di 100 parole è quella predefinita del pacchetto [koRpus](https://search.r-project.org/CRAN/refmans/koRpus/html/MATTR.html).

## Limiti

- I secondi per figura (10), tabella (15), formula a sé (10) e riga di codice (3) sono ipotesi nostre, non misure. La pagina lo dichiara.
- Il codice e le formule dentro una frase contano come parole, perché chi legge li legge.
- La varietà conta le forme, non i lemmi: «vado» e «andare» sono due.
- Un'iniziale puntata e una classe di complessità («P. Se…») si distinguono con una regola pratica, che può sbagliare.
