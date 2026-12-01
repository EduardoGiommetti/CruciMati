import {
  AlignmentType,
  BorderStyle,
  HeightRule,
  LineRuleType,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlignTable,
  WidthType,
} from 'docx';
import type { Cella, Schema, VistaFuori } from '../modello.ts';
import { numeriVisibili } from '../numerazione.ts';

const TWIP_PER_MM = 1440 / 25.4;
// Margine sopra e a sinistra del numerino. Va messo anche sulla tabella: Google Docs ignora quello delle celle.
const MARGINE_ALTO = 70;
const MARGINE_SINISTRO = 60;
const MARGINE_DESTRO = 20;

export interface OpzioniTabella {
  latoMm: number;
  /** Fattore con cui ridurre caratteri e linee quando lo schema è stato rimpicciolito. */
  scala: number;
  conLettere: boolean;
  fuori: VistaFuori;
}

function hex(colore: string): string {
  return colore.replace('#', '').toUpperCase();
}

/** Mezzi punti, l'unità dei caratteri nel .docx; mai sotto 4 pt. */
function mezziPunti(pt: number): number {
  return Math.max(8, Math.round(pt * 2));
}

/** Schema come tabella Word nativa: celle quadrate fisse, numerino in alto a sinistra e lettera centrata. */
export function tabellaSchema(schema: Schema, opzioni: OpzioniTabella): Table {
  const { stile } = schema;
  const lato = Math.round(opzioni.latoMm * TWIP_PER_MM);
  const numeroPt = stile.numeroPt * opzioni.scala;
  const letteraPt = stile.letteraPt * opzioni.scala;
  const bordo = { style: BorderStyle.SINGLE, size: Math.max(2, Math.round(stile.bordoPt * opzioni.scala * 8)), color: hex(stile.coloreLinee) };
  const nessuno = { style: BorderStyle.NIL, size: 0, color: 'auto' };
  const rigaNumero = Math.round(numeroPt * 1.15 * 20);
  // La riga della lettera non deve superare lo spazio rimasto, o la riga ad altezza fissa la taglia.
  const rigaLettera = Math.max(20, Math.min(Math.round(letteraPt * 1.15 * 20), lato - MARGINE_ALTO - rigaNumero - 20));
  const numeri = stile.numerini ? numeriVisibili(schema) : null;

  const visibile = (cella: Cella | undefined) => !!cella && (cella.stato !== 'fuori' || opzioni.fuori !== 'nascoste');
  const riempimento = (cella: Cella): string | null => {
    if (cella.stato === 'nera') return hex(stile.coloreNere);
    if (cella.stato === 'fuori') return opzioni.fuori === 'grigie' ? hex(stile.coloreFuori) : null;
    return cella.sfondo ? hex(cella.sfondo) : null;
  };
  const vuoto = (altezza: number) =>
    new Paragraph({
      spacing: { before: 0, after: 0, line: altezza, lineRule: LineRuleType.EXACT },
      children: [new TextRun({ text: '', size: 2 })],
    });

  const righe = schema.celle.map(
    (riga, r) =>
      new TableRow({
        height: { value: lato, rule: HeightRule.EXACT },
        cantSplit: true,
        children: riga.map((cella, c) => {
          const mostra = visibile(cella);
          // Una cella nascosta ripete il bordo delle vicine visibili, così ogni lato condiviso
          // ha lo stesso bordo in entrambe le celle e nessun programma deve risolvere un conflitto.
          const bordoVerso = (dr: number, dc: number) =>
            mostra || visibile(schema.celle[r + dr]?.[c + dc]) ? bordo : nessuno;
          const fill = mostra ? riempimento(cella) : null;
          const numero = numeri?.[r][c];
          return new TableCell({
            width: { size: lato, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.TOP,
            margins: { top: MARGINE_ALTO, bottom: 0, left: MARGINE_SINISTRO, right: MARGINE_DESTRO },
            borders: { top: bordoVerso(-1, 0), bottom: bordoVerso(1, 0), left: bordoVerso(0, -1), right: bordoVerso(0, 1) },
            shading: fill ? { type: ShadingType.CLEAR, color: 'auto', fill } : undefined,
            children:
              cella.stato === 'bianca'
                ? [
                    new Paragraph({
                      spacing: { before: 0, after: 0, line: rigaNumero, lineRule: LineRuleType.EXACT },
                      children: [
                        new TextRun({
                          text: numero ? String(numero) : '',
                          size: mezziPunti(numeroPt),
                          font: stile.font,
                          color: hex(stile.coloreNumerini),
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 0, after: 0, line: rigaLettera, lineRule: LineRuleType.EXACT },
                      children: [
                        new TextRun({
                          text: opzioni.conLettere ? cella.carattere : '',
                          size: mezziPunti(letteraPt),
                          font: stile.font,
                          color: hex(cella.coloreLettera ?? stile.coloreLettere),
                        }),
                      ],
                    }),
                  ]
                : [vuoto(20)],
          });
        }),
      }),
  );

  return new Table({
    rows: righe,
    layout: TableLayoutType.FIXED,
    alignment: AlignmentType.CENTER,
    width: { size: lato * schema.colonne, type: WidthType.DXA },
    columnWidths: Array(schema.colonne).fill(lato),
    margins: { top: MARGINE_ALTO, bottom: 0, left: MARGINE_SINISTRO, right: MARGINE_DESTRO },
    borders: {
      top: nessuno,
      bottom: nessuno,
      left: nessuno,
      right: nessuno,
      insideHorizontal: nessuno,
      insideVertical: nessuno,
    },
  });
}
