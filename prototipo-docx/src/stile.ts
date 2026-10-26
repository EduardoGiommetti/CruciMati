import type { Cella, Schema } from './schema.ts';

/** Come appaiono nell'export le celle fuori schema. */
export type VistaFuori = 'nascoste' | 'grigie' | 'bianche';

export interface StileGriglia {
  latoMm: number;
  bordoPt: number;
  font: string;
  letteraPt: number;
  numeroPt: number;
  grigio: string;
  fuori: VistaFuori;
  conLettere: boolean;
}

export const stileBase: Omit<StileGriglia, 'latoMm' | 'conLettere'> = {
  bordoPt: 1,
  font: 'Arial',
  letteraPt: 16,
  numeroPt: 6,
  grigio: 'D9D9D9',
  fuori: 'nascoste',
};

export function eVisibile(cella: Cella, stile: StileGriglia): boolean {
  return cella.stato !== 'fuori' || stile.fuori !== 'nascoste';
}

/** Colore di riempimento esadecimale (senza #), oppure null per nessun riempimento. */
export function riempimento(cella: Cella, stile: StileGriglia): string | null {
  if (cella.stato === 'nera') return '000000';
  if (cella.stato === 'fuori' && stile.fuori === 'grigie') return stile.grigio;
  return null;
}

export function visibileIn(schema: Schema, stile: StileGriglia, riga: number, colonna: number): boolean {
  if (riga < 0 || colonna < 0 || riga >= schema.righe || colonna >= schema.colonne) return false;
  return eVisibile(schema.celle[riga][colonna], stile);
}
