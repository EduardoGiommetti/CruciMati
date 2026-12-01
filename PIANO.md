# Piano: webapp per cruciverba e crucintarsi

Documento condiviso: https://claude.ai/artifact/SKDzE95vPexu5XLeiCqFNt

## Obiettivo

Una webapp locale, solo per uso personale, per creare cruciverba e crucintarsi: schema in alto,
definizioni sotto, il tutto scaricabile in .docx.

- Solo desktop, su Windows. Nessun utente o login.
- Il .docx deve aprirsi bene in OpenOffice e in Google Docs (caricato su Drive).
- Gli schemi si salvano, si lasciano a metà e si riprendono.
- Si parte sempre da una scacchiera editabile in modalità libera.

## Architettura

Tutto in TypeScript, eseguito in locale. Si avvia con un doppio clic su `avvia.bat`.

| Parte | Tecnologia | Compito |
| --- | --- | --- |
| Interfaccia | React + Vite | Schermate e stato dell'app |
| Griglia | SVG | Zoom e precisione, celle cliccabili |
| Definizioni | Tiptap | Editor rich text stile Word |
| Server locale | Node + Fastify | Salva e legge gli schemi come file `.json` |
| Esportazione | libreria `docx` | Genera il .docx nativo (non immagini) |

Gli schemi stanno in una cartella del computer: backup, copia e spostamento sono semplici.

## Modello dati

Ogni schema è un file JSON con queste parti:

- **Griglia**: righe, colonne, dimensione cella, spessore linee, font e dimensione dei caratteri.
- **Celle**: stato (fuori schema, bianca o nera), carattere opzionale (lettera di qualsiasi
  alfabeto, accentate e straniere comprese, sempre maiuscola; numero; simbolo ASCII), numerino,
  colore di sfondo.
- **Definizioni**: contenuto rich text, con intestazioni e colonne.
- **Pagina**: formato A4, orientamento verticale o orizzontale, margini.
- **Meta**: titolo, tipo (cruciverba o crucintarsio), data di creazione e di modifica.

## Editor della griglia

Parte da una scacchiera vuota, tutta modificabile.

**Impostazioni**

- Larghezza e altezza (numero di celle), dimensione delle celle.
- Spessore della griglia, font e dimensione dei caratteri.

**Contenuto delle celle**

- Digitazione diretta di qualsiasi lettera, accentate e straniere comprese (À, È, Ç, Ñ…),
  sempre convertita in maiuscolo, più numeri e simboli ASCII, con frecce e tab per spostarsi
  e direzione di scrittura orizzontale o verticale.
- Quadrato nero (solo cruciverba) con un tasto (es. `.`) o doppio clic.
- Numerini di definizione: numerazione automatica in ordine di lettura, poi ogni numero si può
  modificare a mano.

**Colori**

| Tipo di cella | Aspetto |
| --- | --- |
| Bianca (lettera opzionale) | Bordo nero, sfondo bianco |
| Fuori schema | Grigio chiaro ben distinguibile (es. `#D9D9D9`), regolabile |
| Quadrato nero | Riempimento nero pieno |

**Funzioni extra proposte**

- Simmetria rotazionale automatica dei neri (solo cruciverba).
- Selezione multipla, copia e incolla di blocchi.
- Annulla e ripeti.
- Zoom.
- Aggiunta e rimozione di righe e colonne.
- Modelli di griglia predefiniti.

## Crucintarsio

Il crucintarsio usa la stessa scacchiera libera del cruciverba, ma senza caselle nere né
simmetria: solo celle bianche e celle fuori schema. A schema completato, le celle fuori schema
spariscono.

- **Rimuovi celle fuori schema**: le celle fuori schema diventano trasparenti, senza bordo né
  riempimento. Restano solo le celle bianche, cioè la sagoma del crucintarsio. Le celle restano
  al loro posto, quindi la geometria non si deforma.
- **Ritaglia**: opzionale, riduce la griglia al rettangolo minimo che contiene le celle piene,
  eliminando righe e colonne vuote ai bordi.
- **Reversibile**: annulla, più un pulsante "mostra celle fuori schema" per tornare alla vista
  di modifica.
- **Numerini**: servono anche nel crucintarsio, con la stessa numerazione del cruciverba. Due
  parole che partono dalla stessa cella condividono il numero. L'editor avvisa quando due parole
  parallele si toccano e formano sequenze di lettere non volute.
- **Esportazione**: le celle fuori schema sono nascoste di default, in alternativa grigie o bianche.

## Editor delle definizioni

Un editor stile Word, sotto lo schema.

- Font, dimensione, grassetto, corsivo, sottolineato, colore.
- Elenchi puntati e numerati, allineamento, interlinea.
- Incolonnamento a 1, 2 o 3 colonne.
- Intestazioni "Orizzontali" e "Verticali". Nel crucintarsio ogni sezione è un elenco puntato
  con i soli numeri delle parole in quella direzione; una sezione senza parole non compare.
- Crucintarsio: pulsante "Orizzontali | Verticali" che mette le definizioni su due colonne, le
  orizzontali nella prima e le verticali nella seconda (la riga "VERTICALI" parte in cima alla
  seconda colonna; nel .docx è un salto di colonna). Ripremendolo il testo torna a scorrere.
- Opzionale: elenco definizioni precompilato dai numerini della griglia.

## Salvataggio

- Salvataggio automatico a ogni modifica, più "Salva con nome".
- Schermata "I miei schemi" con anteprima, data, apertura, duplicazione ed eliminazione.
- Uno schema lasciato a metà si riapre esattamente com'era.
- Importazione ed esportazione del `.json` per backup.

## Esportazione .docx

All'export si sceglie il contenuto e l'orientamento della pagina A4, verticale o orizzontale.
Con "schema vuoto" o "soluzione" il file ha quello schema e poi le definizioni. Con "entrambi"
ha lo schema vuoto, lo schema pieno e poi le definizioni, ogni schema sulla sua pagina. Le
definizioni conservano formattazione e colonne.

- Lo schema è una tabella Word nativa (celle quadrate di dimensione fissa, bordi, riempimenti
  espliciti, lettere centrate). Scelta dopo il prototipo: regge bene in OpenOffice e in Google
  Docs e resta modificabile dopo l'export.
- Si usano solo funzioni semplici e ben supportate, per aprirsi bene in OpenOffice e Google
  Docs, non solo in Word.
- Numerino in alto a sinistra nella cella, come nell'esempio: due paragrafi (numerino piccolo a
  sinistra, lettera centrata).
- Anteprima di pagina nell'app prima di scaricare.
- Google Docs: si scarica il .docx e si carica su Drive, dove si apre come Google Doc.

**Accorgimenti emersi dal prototipo**

- La fine di ogni sezione va in un paragrafo vuoto a parte, altrimenti OpenOffice sposta
  l'ultimo elemento nella sezione successiva.
- Google Docs usa i margini della tabella e ignora quelli delle singole celle: vanno impostati
  su entrambe, con almeno ~1 mm sopra il numerino.

## Esportazione PDF

Nella finestra di esportazione, "Stampa / PDF" stampa le stesse pagine dell'anteprima a
grandezza reale, con il formato A4 e l'orientamento scelti: per il PDF si sceglie "Salva come
PDF" come stampante. Il nome proposto è quello dello schema. Le definizioni lunghe continuano
sul foglio successivo con lo stesso margine; celle grigie e sfondi colorati vengono stampati.

## Fasi di lavoro

Si parte dal punto più rischioso, l'esportazione, e si arriva alla rifinitura. Al 26/10/2026 tutte
le fasi sono completate; resta da provare l'app con schemi veri e i .docx in Google Docs.

1. Prototipo .docx: tabella nativa e immagine vettoriale a confronto, con numerini, lettere,
   neri e celle nascoste, provate in OpenOffice e Google Docs. **Completata: si usa la tabella
   nativa.** Il codice è in `prototipo-docx/`.
2. Scheletro del progetto (Vite, React, server Node) e file `avvia.bat`. **Completata.**
3. Editor della griglia: dimensioni, stile, colori per celle bianche, fuori schema e nere. **Completata.**
4. Numerazione automatica, simmetria, annulla e ripeti. **Completata.**
5. Modalità crucintarsio: rimozione celle fuori schema, ritaglio e avviso parole fantasma.
   **Completata**: l'avviso segnala ogni quadrato 2×2 di celle bianche.
6. Editor delle definizioni (Tiptap). **Completata.**
7. Salvataggio e libreria degli schemi. **Completata**: i file sono in `Documenti\CruciMati\schemi`.
8. Esportazione .docx completa con anteprima: schema vuoto, soluzione o entrambi, in verticale
   o orizzontale. **Completata**: se lo schema non entra nella pagina viene rimpicciolito.
9. Rifinitura: scorciatoie da tastiera, test con schemi veri. **Completata** la parte tecnica;
   le prove con schemi veri le fai tu usando l'app.

## Ambiente

Windows 11, con OpenOffice 4.1.15 e Node.js 24 già installati.
