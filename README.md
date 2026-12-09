# AGENDA DM · Fiorella Rubino

Frontend su GitHub Pages, con autenticazione, dati e permessi gestiti da Google Apps Script.

## Struttura

- `index.html`: stessa interfaccia HTML, dati seed e riferimenti agli asset separati.
- `assets/css/app.css`: CSS estratto **senza modifiche** dalla precedente pagina.
- `assets/js/cloud-api.js`: client cloud, cache, sessioni e caricamento Excel, **senza modifiche**.
- `assets/js/app.js`: calendari, ferie, report, navigation, WOP e ruoli, **senza modifiche**.
- `manifest.webmanifest` e icone nella radice: conservati.
- `scripts/check.mjs`: controllo statico senza dipendenze aggiuntive.
- `scripts/bump-asset-versions.mjs`: aggiornamento delle versioni cache di CSS e JS.
- `.github/workflows/quality.yml`: controlli automatici su push/PR, senza modificare il deploy.
- `docs/ARCHITECTURE.md`, `SECURITY.md`: architettura e limiti di sicurezza.

## Verifica

Servire il progetto via HTTP, non tramite `file://`:

```sh
python3 -m http.server 8000
node scripts/check.mjs
```

Quando si modifica intenzionalmente una risorsa CSS o JavaScript, aggiornare i parametri di versione:

```sh
node scripts/bump-asset-versions.mjs
node scripts/check.mjs
```

I browser scaricano le risorse indipendentemente e le riutilizzano in cache quando l'impronta non cambia. I due script sono di tipo classico, con `defer`, e mantengono l'ordine di esecuzione precedente. Non sono stati aggiunti pacchetti npm, service worker o nuovi endpoint.

**La configurazione GitHub Pages resta invariata.** L'azione GitHub verifica il codice: non modifica autonomamente la pubblicazione.

La sicurezza dei dati e i permessi rimangono responsabilità del backend; leggere `SECURITY.md`.

## Archivio su Google Drive

Tutti i file e le cartelle Drive usati dal backend stanno in un'unica cartella, `AGENDA_DM_Database`, in Il mio Drive dell'account proprietario:

- `AGENDA_DM_DATABASE`: il database, cioè il Google Sheet;
- il progetto Apps Script del backend;
- `AGENDA_DM_IMPORT_ARCHIVIO/DISTRETTO_<id>`: copie dei file Excel importati;
- `STORICO_E_BACKUP`: backup e versioni iniziali, che l'app non usa.

Il backend apre database e archivio per ID, quindi spostare o rinominare la cartella non interrompe l'app. Se l'archivio non esiste più, il backend lo ricrea dentro `AGENDA_DM_Database`. La funzione `organizzaDriveAgendaDM` del backend, lanciata dall'editor Apps Script, riporta tutto nella struttura. Si può eseguire più volte senza effetti collaterali.
