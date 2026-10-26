import { mkdirSync, writeFileSync } from 'node:fs';
import {
  AlignmentType,
  Document,
  ImageRun,
  LineRuleType,
  Packer,
  PageOrientation,
  Paragraph,
  SectionType,
  TextRun,
  type ISectionOptions,
  type Table,
} from 'docx';
import { costruisciSchema, numeraSchema, paroleFantasma, type Parola, type ParolaTrovata, type Schema } from './schema.ts';
import { paroleCrucintarsio, paroleCruciverba } from './esempi.ts';
import { tabellaSchema } from './docx-tabella.ts';
import { pngDaSvg, svgSchema } from './svg.ts';
import { stileBase, type StileGriglia, type VistaFuori } from './stile.ts';

type Contenuto = 'vuoto' | 'soluzione' | 'entrambi';
type Orientamento = 'verticale' | 'orizzontale';
type Resa = 'tabella' | 'immagine';

interface OpzioniExport {
  contenuto: Contenuto;
  orientamento: Orientamento;
  resa: Resa;
  latoMm: number;
  fuori: VistaFuori;
}

const A4 = { width: 11906, height: 16838 };
const MARGINE = 1134; // 2 cm
const PX_PER_MM = 96 / 25.4;

function griglia(schema: Schema, opzioni: OpzioniExport, conLettere: boolean): Table | Paragraph {
  const stile: StileGriglia = { ...stileBase, latoMm: opzioni.latoMm, fuori: opzioni.fuori, conLettere };
  if (opzioni.resa === 'tabella') return tabellaSchema(schema, stile);
  const immagine = svgSchema(schema, stile);
  const png = pngDaSvg(immagine, 300);
  const dimensioni = {
    width: Math.round(immagine.larghezzaMm * PX_PER_MM),
    height: Math.round(immagine.altezzaMm * PX_PER_MM),
  };
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [
      new ImageRun({
        type: 'svg',
        data: Buffer.from(immagine.svg, 'utf8'),
        transformation: dimensioni,
        fallback: { type: 'png', data: png },
      }),
    ],
  });
}

function titolo(testo: string, paginaNuova = false): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    pageBreakBefore: paginaNuova,
    spacing: { after: 240 },
    children: [new TextRun({ text: testo, bold: true, size: 32 })],
  });
}

function intestazione(testo: string): Paragraph {
  return new Paragraph({
    keepNext: true,
    spacing: { before: 120, after: 80 },
    children: [new TextRun({ text: testo, bold: true })],
  });
}

function voce(etichetta: string, definizione: string): Paragraph {
  return new Paragraph({
    spacing: { after: 60 },
    children: [new TextRun({ text: `${etichetta} `, bold: true }), new TextRun(definizione)],
  });
}

function definizioni(schema: Schema, trovate: ParolaTrovata[], parole: Parola[]): Paragraph[] {
  const definizioneDi = (t: ParolaTrovata) =>
    parole.find((p) => p.riga === t.riga && p.colonna === t.colonna && p.direzione === t.direzione)?.definizione ?? '';

  if (schema.tipo === 'cruciverba') {
    const gruppo = (direzione: ParolaTrovata['direzione']) =>
      trovate.filter((t) => t.direzione === direzione).map((t) => voce(`${t.numero}.`, definizioneDi(t)));
    return [
      intestazione('ORIZZONTALI'),
      ...gruppo('orizzontale'),
      intestazione('VERTICALI'),
      ...gruppo('verticale'),
    ];
  }

  // Crucintarsio: lista unica. Se due parole condividono il numero, la freccia indica quale.
  return trovate.map((t) => {
    const condiviso = trovate.some((altra) => altra !== t && altra.numero === t.numero);
    const etichetta = condiviso ? `${t.numero} ${t.direzione === 'orizzontale' ? '→' : '↓'}` : `${t.numero}.`;
    return voce(etichetta, definizioneDi(t));
  });
}

function documento(schema: Schema, parole: Parola[], opzioni: OpzioniExport): Document {
  const trovate = numeraSchema(schema);
  const fantasma = paroleFantasma(trovate, parole);
  if (fantasma.length > 0) {
    throw new Error(`Parole fantasma: ${fantasma.map((p) => p.testo).join(', ')}`);
  }

  const pagina = {
    size: {
      ...A4,
      orientation: opzioni.orientamento === 'orizzontale' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
    },
    margin: { top: MARGINE, bottom: MARGINE, left: MARGINE, right: MARGINE },
  };

  const schemi: (Table | Paragraph)[] = [];
  if (opzioni.contenuto !== 'soluzione') {
    schemi.push(titolo(schema.titolo), griglia(schema, opzioni, false));
  }
  if (opzioni.contenuto !== 'vuoto') {
    schemi.push(titolo(`${schema.titolo} – soluzione`, schemi.length > 0), griglia(schema, opzioni, true));
  }

  // Con "entrambi" le definizioni vanno su una pagina nuova; altrimenti seguono lo schema
  // sulla stessa pagina, in una sezione continua a due colonne.
  // La fine sezione va in un paragrafo vuoto a parte: se finisce nel paragrafo
  // dell'immagine, OpenOffice sposta l'immagine nella sezione successiva.
  const fineSezione = new Paragraph({
    spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT },
    children: [new TextRun({ text: '', size: 2 })],
  });
  const distanziatore = new Paragraph({ spacing: { before: 0, after: 0 } });
  const sezioni: ISectionOptions[] = [
    { properties: { page: pagina }, children: [...schemi, distanziatore, fineSezione] },
    {
      properties: {
        page: pagina,
        type: opzioni.contenuto === 'entrambi' ? SectionType.NEXT_PAGE : SectionType.CONTINUOUS,
        column: { count: 2, space: 567 },
      },
      children: definizioni(schema, trovate, parole),
    },
  ];

  return new Document({
    creator: 'CruciMati',
    title: schema.titolo,
    styles: { default: { document: { run: { font: 'Arial', size: 22 } } } },
    sections: sezioni,
  });
}

const prove: { file: string; tipo: Schema['tipo']; lato: number; parole: Parola[]; opzioni: OpzioniExport }[] = [
  {
    file: 'crucintarsio-tabella',
    tipo: 'crucintarsio',
    lato: 12,
    parole: paroleCrucintarsio,
    opzioni: { contenuto: 'entrambi', orientamento: 'verticale', resa: 'tabella', latoMm: 10, fuori: 'nascoste' },
  },
  {
    file: 'crucintarsio-immagine',
    tipo: 'crucintarsio',
    lato: 12,
    parole: paroleCrucintarsio,
    opzioni: { contenuto: 'entrambi', orientamento: 'verticale', resa: 'immagine', latoMm: 10, fuori: 'nascoste' },
  },
  {
    file: 'cruciverba-tabella',
    tipo: 'cruciverba',
    lato: 5,
    parole: paroleCruciverba,
    opzioni: { contenuto: 'entrambi', orientamento: 'orizzontale', resa: 'tabella', latoMm: 15, fuori: 'nascoste' },
  },
  {
    file: 'cruciverba-immagine',
    tipo: 'cruciverba',
    lato: 5,
    parole: paroleCruciverba,
    opzioni: { contenuto: 'entrambi', orientamento: 'orizzontale', resa: 'immagine', latoMm: 15, fuori: 'nascoste' },
  },
  {
    file: 'crucintarsio-tabella-grigie-solo-vuoto',
    tipo: 'crucintarsio',
    lato: 12,
    parole: paroleCrucintarsio,
    opzioni: { contenuto: 'vuoto', orientamento: 'verticale', resa: 'tabella', latoMm: 10, fuori: 'grigie' },
  },
];

const cartella = new URL('../output/', import.meta.url);
mkdirSync(cartella, { recursive: true });

for (const prova of prove) {
  const titoloSchema = prova.tipo === 'crucintarsio' ? 'Crucintarsio di prova' : 'Cruciverba di prova';
  const schema = costruisciSchema(prova.tipo, titoloSchema, prova.lato, prova.lato, prova.parole);
  const buffer = await Packer.toBuffer(documento(schema, prova.parole, prova.opzioni));
  writeFileSync(new URL(`${prova.file}.docx`, cartella), buffer);
  console.log(`output/${prova.file}.docx`);
}
