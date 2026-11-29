# GSD con Claude Code — guida d'avvio

GSD (*Get Shit Done*, pacchetto `get-shit-done-cc`) è adottato come ciclo di esecuzione: discuss → plan → execute → verify. Decisione D-D chiusa il 2026-11-29.

## Cosa ho verificato prima di adottarlo (2026-11-29)
- Pacchetto `get-shit-done-cc` **1.42.3**, repository `gsd-build/get-shit-done`, licenza MIT: coincide con il progetto ufficiale.
- Nessuno script `install`/`postinstall` nel `package.json`; l'installer è `bin/install.js`, eseguito solo quando lo lanci tu.
- Rete: nel codice letto l'unica chiamata è un hook di avvio sessione che esegue `npm view get-shit-done-cc version` (controllo aggiornamenti). Gli altri indirizzi trovati sono link nei testi.
- Installa 18 comandi, 6 agenti e 9 hook nel profilo `standard`. Gli hook su commit, stato di sessione e confini di fase sono **opt-in** via configurazione.
- **Limite dell'audit:** ho letto metadati, script di installazione e due hook, non l'intero codice (10 MB). È una verifica di ragionevolezza, non una garanzia.

## Perché `.claude/` non è nel repo
L'installer scrive nei comandi i **percorsi assoluti dell'ambiente** dove gira (e un percorso assoluto di `node` negli hook). Committarli romperebbe tutto altrove. Quindi `.claude/` è in `.gitignore` e si genera con uno script, pinnato alla 1.42.3, in ogni ambiente nuovo. Lo script corregge anche il percorso di `node` negli hook (`scripts/portable-gsd-hooks.cjs`).

## Avvio (una volta per ambiente)
Nella radice del repo, nell'ambiente dove gira Claude Code:

```bash
bash scripts/install-gsd.sh        # Linux/macOS/WSL/cloud
```
```powershell
pwsh scripts/Install-Gsd.ps1       # Windows (non collaudato: pwsh non disponibile dove l'ho scritto)
```

Poi apri Claude Code nella cartella e lancia `/gsd-help`.

## Primo giro consigliato
1. `/gsd-new-project` — raccoglie contesto e crea `.planning/` (`PROJECT.md`, `config.json`, requisiti, roadmap). Alla richiesta di contesto indica `docs/ARCHITETTURA.md` e `docs/ROADMAP.md`. Il flag `--auto` esiste, ma **non lo consiglio al primo giro**: le decisioni di struttura e di scope sono tue.
2. `/gsd-progress` — situazione e prossimo passo.
3. `/gsd-discuss-phase`, `/gsd-plan-phase`, `/gsd-execute-phase`, `/gsd-verify-work` — il ciclo per fase.

Non ho eseguito `/gsd-new-project` end-to-end: nel mio ambiente gli slash command interattivi non sono disponibili. Il flusso qui sopra viene dalla documentazione dei comandi installati, non da una prova.

## Chi è la fonte di verità
- **Stato operativo e piani di fase:** `.planning/` (GSD), da quando lo inizializzi.
- **Milestone, decisioni dell'autore, reperti:** `docs/ROADMAP.md`, aggiornato ai gate di fase. I criteri binari restano quelli delle spec in `docs/spec/`.
- Se i due divergono, prevale `.planning/STATE.md` per lo stato e `docs/ROADMAP.md` per le decisioni; la divergenza si registra come reperto.

## Contenuti
Gli articoli passano dalla chat: li incolli qui, li trasformo in file Markdown con frontmatter, con le relazioni che dichiari tu. Nessuna relazione o nodo viene aggiunto da me.
