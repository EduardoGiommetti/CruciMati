import { nuovoSchema, type Schema, type TipoSchema } from './modello.ts';

/**
 * Crea uno schema da un disegno: una riga di testo per riga della griglia.
 * `#` = cella nera, `.` = fuori schema, `_` = bianca vuota, ogni altro carattere = bianca con lettera.
 */
export function schemaDa(tipo: TipoSchema, disegno: string[]): Schema {
  const righe = disegno.length;
  const colonne = Math.max(...disegno.map((r) => Array.from(r).length));
  const schema = nuovoSchema(tipo, { righe, colonne, id: 'test', adesso: new Date('2026-01-01T00:00:00Z') });
  schema.celle = disegno.map((riga) =>
    Array.from(riga.padEnd(colonne, '.')).map((segno) => {
      if (segno === '#') return { stato: 'nera' as const, carattere: '', numeroManuale: null, sfondo: null, coloreLettera: null };
      if (segno === '.') return { stato: 'fuori' as const, carattere: '', numeroManuale: null, sfondo: null, coloreLettera: null };
      return { stato: 'bianca' as const, carattere: segno === '_' ? '' : segno, numeroManuale: null, sfondo: null, coloreLettera: null };
    }),
  );
  return schema;
}

/** Il disegno di uno schema, nello stesso formato di `schemaDa`. */
export function disegnoDi(schema: Schema): string[] {
  return schema.celle.map((riga) =>
    riga
      .map((cella) => (cella.stato === 'nera' ? '#' : cella.stato === 'fuori' ? '.' : cella.carattere || '_'))
      .join(''),
  );
}
