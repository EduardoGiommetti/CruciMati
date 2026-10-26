# Prototipo .docx (fase 1)

Genera schemi di prova in due rese, tabella Word nativa e immagine (SVG con PNG a 300 dpi
di riserva), per vedere quale regge meglio in OpenOffice e Google Docs.

```bash
npm install
npm test
npm run genera
```

I file finiscono in `output/`:

| File | Contenuto | Pagina | Resa |
| --- | --- | --- | --- |
| `crucintarsio-tabella.docx` | vuoto, soluzione, definizioni | A4 verticale | tabella |
| `crucintarsio-immagine.docx` | vuoto, soluzione, definizioni | A4 verticale | immagine |
| `cruciverba-tabella.docx` | vuoto, soluzione, definizioni | A4 orizzontale | tabella |
| `cruciverba-immagine.docx` | vuoto, soluzione, definizioni | A4 orizzontale | immagine |
| `crucintarsio-tabella-grigie-solo-vuoto.docx` | vuoto con celle fuori schema grigie, definizioni sotto | A4 verticale | tabella |

## Controllo in OpenOffice

Converte i .docx in PDF in `output/pdf-openoffice/`, usando il Python incluso in OpenOffice:

```bash
"/c/Program Files (x86)/OpenOffice 4/program/python.exe" strumenti/converti-pdf.py output/pdf-openoffice output/*.docx
```

## Controllo in Google Docs

Caricare i .docx su Google Drive, aprirli con Google Documenti e verificare: celle quadrate,
bordi delle celle nascoste, nere e grigie, numerino in alto a sinistra, lettere accentate,
pagina orizzontale, definizioni su due colonne.
