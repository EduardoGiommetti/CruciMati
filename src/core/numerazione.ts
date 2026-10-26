import type { Direzione, Schema } from './modello.ts';
import type { Posizione } from './operazioni.ts';

export interface ParolaSchema {
  /** Numero mostrato nella cella iniziale (manuale o automatico); null se la cella non ha numero. */
  numero: number | null;
  riga: number;
  colonna: number;
  direzione: Direzione;
  testo: string;
  lunghezza: number;
}

function bianca(schema: Schema, riga: number, colonna: number): boolean {
  return schema.celle[riga]?.[colonna]?.stato === 'bianca';
}

function iniziaOrizzontale(schema: Schema, r: number, c: number): boolean {
  return bianca(schema, r, c) && !bianca(schema, r, c - 1) && bianca(schema, r, c + 1);
}

function iniziaVerticale(schema: Schema, r: number, c: number): boolean {
  return bianca(schema, r, c) && !bianca(schema, r - 1, c) && bianca(schema, r + 1, c);
}

/** Numeri automatici in ordine di lettura sulle celle da cui parte una parola di almeno due celle (0 = nessuno). */
export function numeriAutomatici(schema: Schema): number[][] {
  let numero = 0;
  return schema.celle.map((riga, r) =>
    riga.map((_, c) => (iniziaOrizzontale(schema, r, c) || iniziaVerticale(schema, r, c) ? ++numero : 0)),
  );
}

/** Numero da mostrare in ogni cella: quello manuale se c'è, altrimenti l'automatico (null = nessuno). */
export function numeriVisibili(schema: Schema): (number | null)[][] {
  const automatici = numeriAutomatici(schema);
  return schema.celle.map((riga, r) =>
    riga.map((cella, c) => {
      if (cella.stato !== 'bianca') return null;
      if (cella.numeroManuale !== null) return cella.numeroManuale === 0 ? null : cella.numeroManuale;
      return automatici[r][c] || null;
    }),
  );
}

function leggi(schema: Schema, r: number, c: number, direzione: Direzione): string[] {
  const [dr, dc] = direzione === 'orizzontale' ? [0, 1] : [1, 0];
  const lettere: string[] = [];
  for (let i = r, j = c; bianca(schema, i, j); i += dr, j += dc) lettere.push(schema.celle[i][j].carattere);
  return lettere;
}

/** Tutte le parole dello schema, ordinate per numero e, a parità, prima l'orizzontale. */
export function paroleDiSchema(schema: Schema): ParolaSchema[] {
  const numeri = numeriVisibili(schema);
  const parole: ParolaSchema[] = [];
  for (let r = 0; r < schema.righe; r++) {
    for (let c = 0; c < schema.colonne; c++) {
      for (const direzione of ['orizzontale', 'verticale'] as const) {
        const inizia = direzione === 'orizzontale' ? iniziaOrizzontale(schema, r, c) : iniziaVerticale(schema, r, c);
        if (!inizia) continue;
        const lettere = leggi(schema, r, c, direzione);
        parole.push({
          numero: numeri[r][c],
          riga: r,
          colonna: c,
          direzione,
          testo: lettere.map((l) => l || '·').join(''),
          lunghezza: lettere.length,
        });
      }
    }
  }
  return parole.sort((a, b) => (a.numero ?? Infinity) - (b.numero ?? Infinity));
}

/** Le celle della parola che passa per `p` nella direzione data (vuoto se la cella non è bianca). */
export function celleDellaParola(schema: Schema, p: Posizione, direzione: Direzione): Posizione[] {
  if (!bianca(schema, p.riga, p.colonna)) return [];
  const [dr, dc] = direzione === 'orizzontale' ? [0, 1] : [1, 0];
  let r = p.riga;
  let c = p.colonna;
  while (bianca(schema, r - dr, c - dc)) {
    r -= dr;
    c -= dc;
  }
  const celle: Posizione[] = [];
  for (; bianca(schema, r, c); r += dr, c += dc) celle.push({ riga: r, colonna: c });
  return celle;
}

/**
 * Nel crucintarsio le parole si incrociano ma non si affiancano: un quadrato 2×2 di celle bianche
 * significa due parole parallele a contatto, che formano sequenze di lettere non volute.
 * Restituisce l'angolo in alto a sinistra di ogni quadrato trovato.
 */
export function paroleAContatto(schema: Schema): Posizione[] {
  if (schema.tipo !== 'crucintarsio') return [];
  const trovati: Posizione[] = [];
  for (let r = 0; r < schema.righe - 1; r++) {
    for (let c = 0; c < schema.colonne - 1; c++) {
      if (bianca(schema, r, c) && bianca(schema, r + 1, c) && bianca(schema, r, c + 1) && bianca(schema, r + 1, c + 1)) {
        trovati.push({ riga: r, colonna: c });
      }
    }
  }
  return trovati;
}
