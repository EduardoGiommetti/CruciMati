export type StatoCella = 'fuori' | 'bianca' | 'nera';
export type TipoSchema = 'cruciverba' | 'crucintarsio';
export type Direzione = 'orizzontale' | 'verticale';
export type Orientamento = 'verticale' | 'orizzontale';
export type ContenutoExport = 'vuoto' | 'soluzione' | 'entrambi';
export type VistaFuori = 'nascoste' | 'grigie' | 'bianche';

export interface Cella {
  stato: StatoCella;
  carattere: string;
  /** Numero scelto a mano: null = automatico, 0 = nessun numero. */
  numeroManuale: number | null;
  /** Colore di sfondo di una cella bianca (es. "#FFF2CC"), null = bianco. */
  sfondo: string | null;
  /** Colore della lettera di questa cella, null = quello delle lettere dello schema. */
  coloreLettera: string | null;
}

export interface StileGriglia {
  latoMm: number;
  bordoPt: number;
  font: string;
  letteraPt: number;
  numeroPt: number;
  /** Colore delle celle fuori schema nell'editor e nell'export "grigie". */
  coloreFuori: string;
  /** false = nessun numerino nello schema (editor, anteprima ed export). */
  numerini: boolean;
  coloreLettere: string;
  coloreNumerini: string;
  coloreLinee: string;
  coloreNere: string;
}

/** Nodo rich text nel formato JSON di Tiptap/ProseMirror. */
export interface NodoRich {
  type: string;
  attrs?: Record<string, unknown>;
  content?: NodoRich[];
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  text?: string;
}

export interface Schema {
  versione: 1;
  id: string;
  titolo: string;
  tipo: TipoSchema;
  creato: string;
  modificato: string;
  righe: number;
  colonne: number;
  celle: Cella[][];
  stile: StileGriglia;
  definizioni: { contenuto: NodoRich | null; colonne: 1 | 2 | 3 };
  pagina: { orientamento: Orientamento; margineMm: number };
  /** titoli: il nome dello schema in cima alle pagine esportate. */
  esportazione: { contenuto: ContenutoExport; fuori: VistaFuori; titoli: boolean };
  vista: { fuoriNascoste: boolean; simmetria: boolean };
}

export const FONT_DISPONIBILI = ['Arial', 'Times New Roman', 'Courier New', 'Verdana', 'Georgia'];

export const LIMITI = { righeMin: 2, righeMax: 60, colonneMin: 2, colonneMax: 60 };

export const stileIniziale: StileGriglia = {
  latoMm: 10,
  bordoPt: 1,
  font: 'Arial',
  letteraPt: 16,
  numeroPt: 6,
  coloreFuori: '#D9D9D9',
  numerini: true,
  coloreLettere: '#000000',
  coloreNumerini: '#000000',
  coloreLinee: '#000000',
  coloreNere: '#000000',
};

/** Stato di una cella nuova: il cruciverba parte tutto bianco, il crucintarsio tutto fuori schema. */
export function statoIniziale(tipo: TipoSchema): StatoCella {
  return tipo === 'crucintarsio' ? 'fuori' : 'bianca';
}

export function cellaVuota(tipo: TipoSchema): Cella {
  return { stato: statoIniziale(tipo), carattere: '', numeroManuale: null, sfondo: null, coloreLettera: null };
}

export function grigliaVuota(tipo: TipoSchema, righe: number, colonne: number): Cella[][] {
  return Array.from({ length: righe }, () => Array.from({ length: colonne }, () => cellaVuota(tipo)));
}

export function nuovoSchema(
  tipo: TipoSchema,
  opzioni: { titolo?: string; righe?: number; colonne?: number; adesso?: Date; id?: string } = {},
): Schema {
  const righe = opzioni.righe ?? (tipo === 'crucintarsio' ? 15 : 13);
  const colonne = opzioni.colonne ?? (tipo === 'crucintarsio' ? 15 : 13);
  const adesso = (opzioni.adesso ?? new Date()).toISOString();
  return {
    versione: 1,
    id: opzioni.id ?? crypto.randomUUID(),
    titolo: opzioni.titolo ?? (tipo === 'crucintarsio' ? 'Nuovo crucintarsio' : 'Nuovo cruciverba'),
    tipo,
    creato: adesso,
    modificato: adesso,
    righe,
    colonne,
    celle: grigliaVuota(tipo, righe, colonne),
    stile: { ...stileIniziale },
    definizioni: { contenuto: null, colonne: 2 },
    pagina: { orientamento: 'verticale', margineMm: 20 },
    esportazione: { contenuto: 'entrambi', fuori: tipo === 'crucintarsio' ? 'nascoste' : 'grigie', titoli: true },
    vista: { fuoriNascoste: false, simmetria: false },
  };
}

const SIMBOLO_ASCII = /^[\x21-\x7E]$/;
const LETTERA_O_CIFRA = /^[\p{L}\p{Nd}]$/u;

/**
 * Normalizza un carattere digitato: lettere di qualsiasi alfabeto in maiuscolo, cifre e simboli
 * ASCII stampabili. Restituisce null per tutto il resto (spazi, emoji, più caratteri).
 */
export function normalizzaCarattere(testo: string): string | null {
  const carattere = testo.normalize('NFC');
  if (!LETTERA_O_CIFRA.test(carattere) && !SIMBOLO_ASCII.test(carattere)) return null;
  const maiuscolo = carattere.toLocaleUpperCase('it');
  // Alcune lettere diventano due caratteri in maiuscolo (ß → SS): restano come sono.
  return Array.from(maiuscolo).length === 1 ? maiuscolo : carattere;
}

/** Divide un testo in caratteri visibili, tenendo insieme lettera e accento combinato. */
export function caratteriDi(testo: string): string[] {
  const segmenter = new Intl.Segmenter('it', { granularity: 'grapheme' });
  return Array.from(segmenter.segment(testo.normalize('NFC')), (s) => s.segment);
}
