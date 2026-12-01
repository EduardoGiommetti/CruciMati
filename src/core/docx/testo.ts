import { AlignmentType, ColumnBreak, LevelFormat, LineRuleType, Paragraph, TextRun, type INumberingOptions } from 'docx';
import type { NodoRich } from '../modello.ts';

export const NUMERAZIONI: INumberingOptions['config'] = [
  {
    reference: 'puntato',
    levels: [0, 1, 2].map((level) => ({
      level,
      format: LevelFormat.BULLET,
      text: ['•', '◦', '▪'][level],
      alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 360 * (level + 1), hanging: 260 } } },
    })),
  },
  {
    reference: 'numerato',
    levels: [0, 1, 2].map((level) => ({
      level,
      format: [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN][level],
      text: `%${level + 1}.`,
      alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 360 * (level + 1), hanging: 300 } } },
    })),
  },
];

const ALLINEAMENTI: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};

/** "12pt", "16px" o "12" in mezzi punti. */
function dimensione(valore: unknown): number | undefined {
  if (typeof valore !== 'string' && typeof valore !== 'number') return undefined;
  const testo = String(valore).trim();
  const numero = parseFloat(testo);
  if (!Number.isFinite(numero) || numero <= 0) return undefined;
  const pt = testo.endsWith('px') ? numero * 0.75 : numero;
  return Math.round(pt * 2);
}

/** "#c00" o "#CC0000" in "CC0000"; altri formati vengono ignorati. */
function colore(valore: unknown): string | undefined {
  if (typeof valore !== 'string') return undefined;
  const corto = valore.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (corto) return `${corto[1]}${corto[1]}${corto[2]}${corto[2]}${corto[3]}${corto[3]}`.toUpperCase();
  const lungo = valore.match(/^#([0-9a-f]{6})$/i);
  return lungo ? lungo[1].toUpperCase() : undefined;
}

function corsa(nodo: NodoRich, base: { grassetto?: boolean; dimensione?: number }): TextRun {
  if (nodo.type === 'hardBreak') return new TextRun({ break: 1 });
  const segni = nodo.marks ?? [];
  const ha = (tipo: string) => segni.some((s) => s.type === tipo);
  const stile = segni.find((s) => s.type === 'textStyle')?.attrs ?? {};
  return new TextRun({
    text: nodo.text ?? '',
    bold: ha('bold') || base.grassetto || undefined,
    italics: ha('italic') || undefined,
    underline: ha('underline') ? {} : undefined,
    strike: ha('strike') || undefined,
    color: colore(stile.color),
    font: typeof stile.fontFamily === 'string' && stile.fontFamily ? stile.fontFamily.replace(/["']/g, '') : undefined,
    size: dimensione(stile.fontSize) ?? base.dimensione,
  });
}

function paragrafo(
  nodo: NodoRich,
  extra: {
    numerazione?: { reference: string; level: number; instance: number };
    grassetto?: boolean;
    dimensione?: number;
    /** Il paragrafo parte in cima alla colonna successiva. */
    saltoColonna?: boolean;
  } = {},
): Paragraph {
  const interlinea = Number(nodo.attrs?.interlinea);
  return new Paragraph({
    alignment: ALLINEAMENTI[String(nodo.attrs?.textAlign)] ?? undefined,
    spacing: {
      after: 80,
      ...(Number.isFinite(interlinea) && interlinea > 0 ? { line: Math.round(interlinea * 240), lineRule: LineRuleType.AUTO } : {}),
    },
    numbering: extra.numerazione,
    keepNext: extra.grassetto || undefined,
    children: [...(extra.saltoColonna ? [new ColumnBreak()] : []), ...(nodo.content ?? []).map((figlio) => corsa(figlio, extra))],
  });
}

/**
 * Converte il contenuto dell'editor (JSON di Tiptap) in paragrafi Word. Il salto di colonna
 * chiesto da `nuovaColonna` si scrive solo con più colonne: con una sola, Word lo tratta come
 * un salto di pagina.
 */
export function paragrafiDa(contenuto: NodoRich | null, colonne = 1): Paragraph[] {
  const risultato: Paragraph[] = [];
  let istanzaElenco = 0;
  const saltoColonna = (nodo: NodoRich) => colonne > 1 && nodo.attrs?.nuovaColonna === true;

  function blocchi(nodi: NodoRich[], livello: number, elenco?: { reference: string; instance: number }) {
    for (const nodo of nodi) {
      switch (nodo.type) {
        case 'paragraph':
          risultato.push(paragrafo(nodo, { saltoColonna: saltoColonna(nodo), ...(elenco ? { numerazione: { ...elenco, level: livello } } : {}) }));
          break;
        case 'heading':
          risultato.push(paragrafo(nodo, { grassetto: true, dimensione: nodo.attrs?.level === 2 ? 28 : 24, saltoColonna: saltoColonna(nodo) }));
          break;
        case 'bulletList':
        case 'orderedList': {
          // Ogni elenco numerato riparte da 1: serve un'istanza nuova della numerazione.
          const nuovo = { reference: nodo.type === 'bulletList' ? 'puntato' : 'numerato', instance: ++istanzaElenco };
          blocchi(nodo.content ?? [], elenco ? Math.min(livello + 1, 2) : 0, nuovo);
          break;
        }
        case 'listItem': {
          const [primo, ...altri] = nodo.content ?? [];
          if (primo) blocchi([primo], livello, elenco);
          // I paragrafi successivi dello stesso punto non ripetono il simbolo dell'elenco.
          for (const altro of altri) {
            if (altro.type === 'paragraph') risultato.push(paragrafo(altro));
            else blocchi([altro], livello, elenco);
          }
          break;
        }
        default:
          if (nodo.content) blocchi(nodo.content, livello, elenco);
      }
    }
  }

  blocchi(contenuto?.content ?? [], 0);
  return risultato;
}
