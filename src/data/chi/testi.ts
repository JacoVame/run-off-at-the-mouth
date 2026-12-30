// Spec CHI (docs/spec/CHI-chi-sono.md): the author's text on /chi/, in one place so the author can rewrite it.
// Every block starts as BOZZA (Appendix B, updated with the answers of 2026-12-12) and is rendered with data-bozza:
// check-dist refuses a production build that still carries one (CHI-14). Only the author moves a block to `approvato`.
// The page shows facts only from the timeline data; these blocks are prose around them.

export type Stato = 'bozza' | 'approvato';
export interface Testo { stato: Stato; paragrafi: string[] }
export interface Elenco { stato: Stato; voci: string[] }

/** CHI-D1 (approved 2026-12-12): the heading is the author's name; one line says the texts are signed Jacob Vame.
 *  CHI4 (author 2026-12-26, «Cambia il nome in "Luca Gagliano"»). CHI7 (author 2026-12-28): «I testi sono firmati
 *  Jacob Vame», on one line. */
export const NOME = 'Luca Gagliano';
export const FIRMA: Testo = { stato: 'approvato', paragrafi: ['I testi sono firmati Jacob Vame'] };

/** CHI4-4: the kind of an entry, as the card over the 3D scene names it (one word per `kind` of voci.yaml). */
export const KIND_LABEL: Record<string, string> = {
  lavoro: 'Lavoro', studio: 'Studio', ricerca: 'Ricerca', progetto: 'Progetto', certificazione: 'Certificazione', corso: 'Corso', comunita: 'Comunità',
};

/** CHI-D15: the author's photo (flat until the 3D face model arrives); alt text by the author, 2026-12-12. */
export const FOTO_ALT = 'Jacob Vame';

/** Apertura (Appendix B, CHI-D6). Origins and the closing sentence from the author (2026-12-16); the «filo» paragraph is the agent's proposal. */
export const APERTURA: Testo = {
  stato: 'approvato',
  paragrafi: [
    'Ho cominciato a programmare a dodici anni, in BASIC su un Commodore VIC-20, poi in GW-BASIC sui primi PC Ericsson con l’8088. Mio padre è stato il mio mentore: sviluppatore della vecchia guardia, dalle schede perforate fino ad ASP.NET WebForms, e divulgatore di astronomia. Con lui ho cominciato a guardare le stelle a dieci anni.',
    "Nel 1995 mi sono diplomato all'istituto tecnico A. Volta. A Palermo ho frequentato un anno di Ingegneria elettronica e tre di Scienze geologiche, senza concluderli. Nel 2000 sono diventato tecnico IT nell'azienda di mio padre, mentre studiavo Informatica a Palermo.",
    "Fra il 2006 e il 2007, a Palermo, ho fatto ricerca: ricostruzione 3D e mosaicatura di fondali per l'archeologia. Dal 2008 scrivo software per le aziende, fra Torino, Napoli e Roma: prima applicazioni in Java, Flex, WPF e Silverlight, poi piattaforme enterprise su SharePoint, poi backend e architetture .NET. Dal 2022 sono in Euroged, dove da giugno 2025 sono Technical Lead.",
    'Se c’è un filo che tiene insieme tutto questo, comincia sotto il cielo, accanto a mio padre. Guardando le stelle si impara presto che la luce arriva da lontano e in ritardo, e che per credere a ciò che vedi devi misurarlo, aspettare, guardare di nuovo. Quella pazienza è diventata una domanda che mi segue dal BASIC del VIC-20 fino ai sistemi che costruisco oggi: come faccio a sapere che funziona davvero? Su questo sito provo a porla ad alta voce, insieme a voi.',
    'La scuola tecnica e il pensiero scientifico mi hanno permesso di arrivare dove sono oggi, con quattro carte su cui costruire e una strada solida su cui camminare.',
  ],
};

/** One line per era (Appendix B), keyed by era id. */
export const ERE: Record<string, Testo> = {
  radici: { stato: 'approvato', paragrafi: ['Il diploma tecnico nel 1995, poi Ingegneria elettronica e Scienze geologiche a Palermo, non concluse.'] },
  informatica: { stato: 'approvato', paragrafi: ["Tecnico IT nell'azienda di mio padre e laurea in Informatica a Palermo."] },
  ricerca: { stato: 'approvato', paragrafi: ["Ricostruzione 3D e mosaicatura subacquea per l'archeologia, a Palermo."] },
  interfacce: { stato: 'approvato', paragrafi: ['Java EE e Flex in Italtel, poi RIA, WPF, Silverlight, Windows Phone, CRM.'] },
  piattaforme: { stato: 'approvato', paragrafi: ['SharePoint e servizi REST, fra Napoli e Roma.'] },
  architettura: { stato: 'approvato', paragrafi: ['.NET dalle API a SharePoint, poi una piattaforma documentale e PEC con valore legale.'] },
  guida: { stato: 'approvato', paragrafi: ['Architettura, sicurezza e un team che sviluppa con l’AI secondo regole verificabili; i corsi Anthropic su Claude Academy.'] },
};

/** Competenze, from the CV (Appendix A): the author trims. */
export const COMPETENZE: Elenco = {
  stato: 'approvato',
  voci: [
    'Architettura e .NET: C#, .NET Framework e .NET moderno, ASP.NET Core Web API, ASP.NET WebForms (Telerik), Blazor, .NET MAUI, REST, design pattern, Entity Framework Core',
    'Dati: SQL Server e T-SQL, SQLite',
    'Cloud e infrastruttura: Azure (anche Key Vault), IIS, Windows Server, Docker a livello di progetto',
    'Automazione: PowerShell, più di dieci anni',
    'Linguaggi: Python, JavaScript e TypeScript, Java',
    "Sviluppo assistito dall'AI: governance, sviluppo guidato da specifiche, orchestrazione di agenti",
  ],
};

export const LINGUE: Elenco = { stato: 'approvato', voci: ['Italiano (madrelingua)', 'Inglese (professionale)'] };

export const FUORI: Testo = { stato: 'approvato', paragrafi: ['Musica, matematica, fisica e astronomia; varianti degli scacchi e game design.'] };

/** CHI-D4 (GitHub only, no email, no LinkedIn) now lives in src/data/contatti/testi.ts (CON-D1, 2026-12-28). */

/**
 * The three lenses of the 3D view (CHI3D; author's decisions 2026-12-18, docs/spec/CHI-chi-sono.md). One sentence
 * above the wheel (variant A), then for each lens: name, sentence (the metaphor) and line (what the drawing encodes).
 * Keys are the form ids of src/lib/chi/shapes.ts. Variant C of the intro is kept in the spec for a future choice.
 */
export interface Lente { nome: string; frase: string; riga: string }
export const LENTI_INTRO: Testo = {
  stato: 'approvato',
  paragrafi: ['La vita è costellata di eventi: alcuni durano anni, altri pochi mesi; alcuni corrono in parallelo, altri si chiudono prima che ne cominci un altro. Come in cielo, non tutto si osserva con lo stesso strumento. Per questo qui la stessa storia passa sotto tre lenti diverse.'],
};
export const LENTI: { stato: Stato; lenti: Record<'elica' | 'strati' | 'sentiero', Lente> } = {
  stato: 'approvato',
  lenti: {
    elica: { // CHI8-D5: «i soli sono due» and «ai due soli» were the agent's proposal, approved by the author on 2026-12-30 (CHI8-7)
      nome: 'Orbite',
      frase: 'Gli anni si contano in orbite: un giro della Terra intorno al Sole. Qui i soli sono due, il VIC-20 e il 1995, e a girarci intorno sono le ere: ognuna ha la sua orbita, e nessuna somiglia a un’altra.',
      riga: 'Ogni era è un’orbita, la più antica vicino ai due soli, e un giro intero la copre tutta. Ogni voce è un pianeta: la scia è lunga quanto è durata, e ciò che è accaduto in parallelo le corre di fianco.',
    },
    strati: {
      nome: 'Strati',
      frase: 'Un geologo legge il tempo in un blocco di roccia: dal basso verso l’alto, strato dopo strato. Dentro corrono filoni di materiali diversi e, dove la vita ha spinto o strappato, restano pieghe e faglie.',
      riga: 'Si scava nel tempo: ogni era è uno strato spesso quanto è durata, la più antica sul fondo, oggi in superficie.',
    },
    sentiero: {
      nome: 'Cammino',
      frase: 'Lungo le strade antiche le pietre miliari segnavano la strada già fatta. Qui il cielo è sopra e la roccia sotto: in mezzo, la strada su cui cammino.',
      riga: 'Il tempo è la strada percorsa: ogni voce è una pietra posata dove comincia, alta quanto è durata.',
    },
  },
};

/** CHI5 · the scars of the «Strati» block: placed by date only (src/lib/chi/blocco.ts); texts written for the author
 *  and approved by the author on 2026-12-27 («Ok così»): they hint, they do not tell what happened. */
export const CICATRICI: { stato: Stato; voci: Record<'laurea' | 'cassa' | 'firstel', { quando: string; righe: [string, string] }> } = {
  stato: 'approvato',
  voci: {
    laurea: { quando: 'fine 2003', righe: ['Qui la roccia si è spezzata.', 'Per un tempo che nessuno ha misurato non si è depositato nulla.'] },
    cassa: { quando: 'dal gennaio 2010', righe: ['Una spinta lunga mesi, senza rottura:', 'gli strati non si sono spezzati, si sono piegati.'] },
    firstel: { quando: 'giugno 2011', righe: ['Uno strappo deciso:', 'oltre questa linea il terreno scorre in un’altra direzione.'] },
  },
};

/** CHI6 · the second page (spec docs/spec/CHI6-seconda-pagina.md). Address, title and link line: D2 and D3, proposed by
 *  the agent and approved by the author with the spec on 2026-12-28 («Approvo»). The reading key is the agent's text,
 *  approved by the author on 2026-12-29. */
export const OLTRE = { path: '/chi/oltre/', titolo: 'Oltre il percorso', link: 'Competenze, corsi, progetti e altro:' };
export const OLTRE_GUIDA: Testo = {
  stato: 'approvato',
  paragrafi: [
    'Una sola battuta di sette ottavi, scritta come per pianoforte a due mani: ogni voce di questa pagina è una nota. Nella mano destra canta ciò che ha una data, in ordine di tempo: corsi, certificazione, progetti; i corsi completati lo stesso giorno formano un accordo, e gli interessi fuori dal lavoro accompagnano le note che altrimenti sarebbero sole. Nella mano sinistra ci sono le competenze, gruppo dopo gruppo, e le due lingue sono i bassi su cui poggia tutto.',
    'Altezze e durate sono musica, non misure: nessuna nota vale più di un’altra. Il passaggio su una nota accende la sua sezione, un clic la fa suonare e ne mostra la voce. «Suona» fa partire il tema che nasce da qui: la battuta, poi la sua progressione, l’inversione e il retrogrado, con lo stesso ritmo. Sotto, le stesse voci come testo.',
  ],
};

/**
 * CHI8 (author 2026-12-30: «I "soli" devono essere 2, il primo è la programmazione col vic20, il secondo è il 1995»).
 * Each sun's card holds only a sentence already approved in APERTURA, cut from it word for word. No year for the VIC-20:
 * the approved text says «a dodici anni» and the author has given none (CHI8-D1). `voce`: the timeline entry that the sun
 * stands for in Orbite, so that the same fact is not drawn twice (CHI8-D3).
 */
const taglia = (testo: string, re: RegExp): string => {
  const m = testo.match(re);
  if (!m) throw new Error(`chi: the sentence ${re} is no longer in APERTURA`);
  return m[0];
};
export interface Sole { id: string; titolo: string; quando: string; testo: string; voce?: string }
export const SOLI: [Sole, Sole] = [
  { id: 'sole-vic20', titolo: 'La programmazione, col VIC-20', quando: 'a dodici anni', testo: taglia(APERTURA.paragrafi[0], /^Ho cominciato a programmare .*?l’8088\./) },
  { id: 'sole-1995', titolo: 'Il diploma', quando: '1995', testo: taglia(APERTURA.paragrafi[1], /^Nel 1995 .*?A\. Volta\./), voce: 'diploma-tecnico' },
];
