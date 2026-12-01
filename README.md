# CruciMati

Webapp locale per creare cruciverba e crucintarsi ed esportarli in .docx (Word, OpenOffice,
Google Docs) o in PDF. Il piano completo è in [PIANO.md](PIANO.md).

## Avvio

Doppio clic su `avvia.bat`. La prima volta installa le librerie (serve internet), poi apre
CruciMati nel browser. Per spegnerlo basta chiudere la finestra nera. Se è già acceso, un
nuovo doppio clic riapre solo la pagina.

Serve Node.js 20.19 o più recente.

## Dove sono gli schemi

Ogni schema è un file `.json` in `Documenti\CruciMati\schemi`. Uno schema eliminato finisce
in `Documenti\CruciMati\schemi\cestino` e si recupera rimettendo il file nella cartella sopra.
Per salvarli altrove si imposta la variabile d'ambiente `CRUCIMATI_DATI` con la cartella voluta.

## Uso

| Tasto | Cosa fa |
| --- | --- |
| Lettere, cifre, simboli | Scrivono e avanzano (le lettere diventano maiuscole, accenti compresi) |
| Frecce | Spostano il cursore e cambiano direzione di scrittura |
| Tab o clic sulla cella | Cambia direzione (orizzontale / verticale) |
| Spazio o doppio clic | Casella nera nel cruciverba, cella bianca / fuori schema nel crucintarsio |
| Backspace, Canc | Cancellano |
| Maiusc + frecce, trascinamento | Selezione di un blocco |
| Ctrl+C, Ctrl+X, Ctrl+V | Copia, taglia e incolla blocchi; incollare un testo lo scrive nella griglia |
| Ctrl+Z, Ctrl+Y | Annulla e ripeti sulla griglia (le definizioni hanno il loro annulla) |
| Ctrl+S | Salva subito (il salvataggio è comunque automatico) |
| Ctrl+E | Esporta in .docx o PDF |

Le lettere che non sono sulla tastiera (Ñ, Ø…) si possono incollare con Ctrl+V.

## Sviluppo

```bash
npm install
npm run dev
```

`npm run dev` avvia l'interfaccia su http://localhost:5173 e salva gli schemi di prova in
`dati-sviluppo/`, lontano da quelli veri.

```bash
npm test
```

```bash
npm run typecheck
```

`node strumenti/esempi-docx.ts` genera dei .docx di esempio in `dati-sviluppo/esempi/` da
aprire in OpenOffice e Google Docs.
