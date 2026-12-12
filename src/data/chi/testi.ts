// Spec CHI (docs/spec/CHI-chi-sono.md): the author's text on /chi/, in one place so the author can rewrite it.
// Every block starts as BOZZA (Appendix B, updated with the answers of 2026-12-12) and is rendered with data-bozza:
// check-dist refuses a production build that still carries one (CHI-14). Only the author moves a block to `approvato`.
// The page shows facts only from the timeline data; these blocks are prose around them.

export type Stato = 'bozza' | 'approvato';
export interface Testo { stato: Stato; paragrafi: string[] }
export interface Elenco { stato: Stato; voci: string[] }

/** CHI-D1 (approved 2026-12-12): the heading is the author's name; one line says the texts are signed Jacob Vame. */
export const NOME = 'Gianluca Gagliano';
export const FIRMA: Testo = { stato: 'bozza', paragrafi: ['I testi di questo sito sono firmati Jacob Vame.'] };

/** CHI-D15: the author's photo (flat until the 3D face model arrives); alt text by the author, 2026-12-12. */
export const FOTO_ALT = 'Jacob Vame';

/** Apertura (Appendix B, CHI-D6). The second paragraph is the agent's reading of a common thread: a proposal. */
export const APERTURA: Testo = {
  stato: 'bozza',
  paragrafi: [
    "Ho cominciato nel 2000, da tecnico IT nell'azienda di mio padre, mentre studiavo Informatica a Palermo. Fra il 2006 e il 2007, a Palermo, ho fatto ricerca: ricostruzione 3D e mosaicatura di fondali per l'archeologia. Dal 2008 scrivo software per le aziende, fra Torino, Napoli e Roma: prima interfacce ricche in Java, Flex, WPF e Silverlight, poi piattaforme enterprise su SharePoint, poi backend e architetture .NET. Dal 2022 sono in Euroged, dove da giugno 2025 sono Technical Lead.",
    'Se c’è un filo, è una domanda: come faccio a sapere che funziona davvero? Su questo sito provo a farla anche a voi.',
  ],
};

/** One line per era (Appendix B), keyed by era id. */
export const ERE: Record<string, Testo> = {
  radici: { stato: 'bozza', paragrafi: ["Tecnico IT nell'azienda di mio padre e laurea in Informatica a Palermo."] },
  ricerca: { stato: 'bozza', paragrafi: ["Ricostruzione 3D e mosaicatura subacquea per l'archeologia, a Palermo."] },
  interfacce: { stato: 'bozza', paragrafi: ['Java EE e Flex in Italtel, poi RIA, WPF, Silverlight, Windows Phone, CRM.'] },
  piattaforme: { stato: 'bozza', paragrafi: ['SharePoint e servizi REST, fra Napoli e Roma.'] },
  architettura: { stato: 'bozza', paragrafi: ['.NET dalle API a SharePoint, poi una piattaforma documentale e PEC con valore legale.'] },
  guida: { stato: 'bozza', paragrafi: ['Architettura, sicurezza e un team che sviluppa con l’AI secondo regole verificabili; i corsi Anthropic su Claude Academy.'] },
};

/** Competenze, from the CV (Appendix A): the author trims. */
export const COMPETENZE: Elenco = {
  stato: 'bozza',
  voci: [
    'Architettura e .NET: C#, .NET Framework e .NET moderno, ASP.NET Core Web API, ASP.NET WebForms (Telerik), Blazor, .NET MAUI, REST, design pattern, Entity Framework Core',
    'Dati: SQL Server e T-SQL, SQLite',
    'Cloud e infrastruttura: Azure (anche Key Vault), IIS, Windows Server, Docker a livello di progetto',
    'Automazione: PowerShell, più di dieci anni',
    'Linguaggi: Python, JavaScript e TypeScript, Java',
    "Sviluppo assistito dall'AI: governance, sviluppo guidato da specifiche, orchestrazione di agenti",
  ],
};

export const LINGUE: Elenco = { stato: 'bozza', voci: ['Italiano (madrelingua)', 'Inglese (professionale)'] };

export const FUORI: Testo = { stato: 'bozza', paragrafi: ['Matematica, fisica e astronomia; varianti degli scacchi e game design.'] };

/** CHI-D4 (approved 2026-12-12): GitHub only, no email, no LinkedIn. */
export const CONTATTI = [{ label: 'GitHub', href: 'https://github.com/JacoVame' }];
