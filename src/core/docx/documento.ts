import {
  AlignmentType,
  Document,
  LineRuleType,
  PageOrientation,
  Paragraph,
  SectionType,
  TextRun,
  type ISectionOptions,
  type Table,
} from 'docx';
import type { Schema } from '../modello.ts';
import { A4_MM, misurePagina } from './pagina.ts';
import { tabellaSchema } from './tabella.ts';
import { NUMERAZIONI, paragrafiDa } from './testo.ts';

const TWIP_PER_MM = 1440 / 25.4;

function titolo(testo: string, paginaNuova: boolean): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    pageBreakBefore: paginaNuova,
    keepNext: true,
    spacing: { after: 240 },
    children: [new TextRun({ text: testo, bold: true, size: 32 })],
  });
}

/**
 * Il .docx dello schema: schema vuoto, soluzione o entrambi, poi le definizioni.
 * Con "entrambi" ogni schema ha la sua pagina e le definizioni partono su una pagina nuova;
 * altrimenti le definizioni seguono lo schema sulla stessa pagina.
 */
export function documentoDocx(schema: Schema): Document {
  const misure = misurePagina(schema);
  const { contenuto, fuori } = schema.esportazione;
  const margine = Math.round(schema.pagina.margineMm * TWIP_PER_MM);
  const pagina = {
    size: {
      width: Math.round(A4_MM.larghezza * TWIP_PER_MM),
      height: Math.round(A4_MM.altezza * TWIP_PER_MM),
      orientation: schema.pagina.orientamento === 'orizzontale' ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
    },
    margin: { top: margine, bottom: margine, left: margine, right: margine },
  };
  const griglia = (conLettere: boolean) =>
    tabellaSchema(schema, { latoMm: misure.latoMm, scala: misure.scala, conLettere, fuori });
  const nome = schema.titolo.trim();
  const conTitoli = schema.esportazione.titoli;

  const schemi: (Paragraph | Table)[] = [];
  if (contenuto !== 'soluzione') {
    if (conTitoli && nome) schemi.push(titolo(nome, false));
    schemi.push(griglia(false));
  }
  if (contenuto !== 'vuoto') {
    const etichetta = !conTitoli ? '' : contenuto === 'entrambi' ? `${nome || 'Schema'} – soluzione` : nome;
    if (etichetta) schemi.push(titolo(etichetta, schemi.length > 0));
    else if (schemi.length > 0) schemi.push(new Paragraph({ pageBreakBefore: true }));
    schemi.push(griglia(true));
  }

  // La fine sezione va in un paragrafo vuoto a parte: se finisce nel paragrafo
  // dell'ultimo elemento, OpenOffice sposta quell'elemento nella sezione successiva.
  const distanziatore = new Paragraph({ spacing: { before: 0, after: 0 } });
  const fineSezione = new Paragraph({
    spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT },
    children: [new TextRun({ text: '', size: 2 })],
  });

  const definizioni = paragrafiDa(schema.definizioni.contenuto, schema.definizioni.colonne);
  const sezioni: ISectionOptions[] = [{ properties: { page: pagina }, children: [...schemi, distanziatore, fineSezione] }];
  if (definizioni.length > 0) {
    sezioni.push({
      properties: {
        page: pagina,
        type: contenuto === 'entrambi' ? SectionType.NEXT_PAGE : SectionType.CONTINUOUS,
        column: { count: schema.definizioni.colonne, space: 567 },
      },
      children: definizioni,
    });
  }

  return new Document({
    creator: 'CruciMati',
    title: nome || undefined,
    styles: { default: { document: { run: { font: 'Arial', size: 22 } } } },
    numbering: { config: NUMERAZIONI },
    sections: sezioni,
  });
}
