// Copy of /contatti/ (spec docs/spec/CON-contatti.md, CON-D3), approved by the author on 2026-12-28 («ok» to the
// proposals). Do not change a word without the author.
export const TITOLO = 'Contatti';
export const INTRO = "Per scrivermi una nota, un'idea o una correzione.";
export const CAMPI = { nome: 'Nome', cognome: 'Cognome', email: 'Email', note: 'Note' } as const;
export const BOTTONE = 'Invia';
export const NON_ATTIVO = 'Il modulo non è ancora attivo: il messaggio non è stato inviato e nessun dato è uscito dal browser.';

/** CON-D1 (author 2026-12-28): the GitHub profile moves here from /chi/ (CHI-D4: GitHub only, no email, no LinkedIn). */
export const PROFILI = [{ label: 'GitHub', href: 'https://github.com/JacoVame' }];
