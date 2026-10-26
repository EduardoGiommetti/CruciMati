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
import type { Schema } from './schema.ts';
import { eVisibile, riempimento, visibileIn, type StileGriglia } from './stile.ts';

const TWIP_PER_MM = 1440 / 25.4;

/** Schema come tabella Word nativa: celle quadrate fisse, numerino in alto a sinistra e lettera centrata. */
export function tabellaSchema(schema: Schema, stile: StileGriglia): Table {
  const lato = Math.round(stile.latoMm * TWIP_PER_MM);
  const bordo = { style: BorderStyle.SINGLE, size: Math.round(stile.bordoPt * 8), color: '000000' };
  const nessuno = { style: BorderStyle.NIL, size: 0, color: 'auto' };
  // Margine sopra il numerino: senza, Google Docs lo appoggia sul bordo superiore.
  const margineAlto = 70;
  const margineSinistro = 60;
  const rigaNumero = Math.round(stile.numeroPt * 1.15 * 20);
  // La riga della lettera non deve superare lo spazio rimasto, o la riga a altezza fissa la taglia.
  const rigaLettera = Math.min(Math.round(stile.letteraPt * 1.15 * 20), lato - margineAlto - rigaNumero - 20);

  const righe = schema.celle.map(
    (riga, r) =>
      new TableRow({
        height: { value: lato, rule: HeightRule.EXACT },
        cantSplit: true,
        children: riga.map((cella, c) => {
          const visibile = eVisibile(cella, stile);
          // Una cella nascosta ripete il bordo delle vicine visibili, così ogni lato condiviso
          // ha lo stesso bordo in entrambe le celle e nessun programma deve risolvere un conflitto.
          const bordoVerso = (dr: number, dc: number) =>
            visibile || visibileIn(schema, stile, r + dr, c + dc) ? bordo : nessuno;
          const fill = riempimento(cella, stile);
          const conTesto = cella.stato === 'bianca';
          return new TableCell({
            width: { size: lato, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.TOP,
            margins: { top: margineAlto, bottom: 0, left: margineSinistro, right: 20 },
            borders: { top: bordoVerso(-1, 0), bottom: bordoVerso(1, 0), left: bordoVerso(0, -1), right: bordoVerso(0, 1) },
            shading: fill ? { type: ShadingType.CLEAR, color: 'auto', fill } : undefined,
            children: conTesto
              ? [
                  new Paragraph({
                    spacing: { before: 0, after: 0, line: rigaNumero, lineRule: LineRuleType.EXACT },
                    children: [
                      new TextRun({ text: cella.numero ? String(cella.numero) : '', size: stile.numeroPt * 2, font: stile.font }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 0, after: 0, line: rigaLettera, lineRule: LineRuleType.EXACT },
                    children: [
                      new TextRun({ text: stile.conLettere ? cella.carattere : '', size: stile.letteraPt * 2, font: stile.font }),
                    ],
                  }),
                ]
              : [
                  new Paragraph({
                    spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT },
                    children: [new TextRun({ text: '', size: 2 })],
                  }),
                ],
          });
        }),
      }),
  );

  return new Table({
    rows: righe,
    layout: TableLayoutType.FIXED,
    // Google Docs usa i margini della tabella e ignora quelli delle singole celle.
    margins: { top: margineAlto, bottom: 0, left: margineSinistro, right: 20 },
    alignment: AlignmentType.CENTER,
    width: { size: lato * schema.colonne, type: WidthType.DXA },
    columnWidths: Array(schema.colonne).fill(lato),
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
