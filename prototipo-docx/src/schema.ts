export type StatoCella = 'fuori' | 'bianca' | 'nera';
export type Direzione = 'orizzontale' | 'verticale';
export type TipoSchema = 'cruciverba' | 'crucintarsio';

export interface Cella {
  stato: StatoCella;
  carattere: string;
  numero: number | null;
}

export interface Schema {
  tipo: TipoSchema;
  titolo: string;
  righe: number;
  colonne: number;
  celle: Cella[][];
}

export interface Parola {
  riga: number;
  colonna: number;
  direzione: Direzione;
  testo: string;
  definizione: string;
}

export interface ParolaTrovata {
  numero: number;
  riga: number;
  colonna: number;
  direzione: Direzione;
  testo: string;
}

export function normalizzaCarattere(carattere: string): string {
  return carattere.toLocaleUpperCase('it');
}

function eBianca(schema: Schema, riga: number, colonna: number): boolean {
  return (
    riga >= 0 &&
    colonna >= 0 &&
    riga < schema.righe &&
    colonna < schema.colonne &&
    schema.celle[riga][colonna].stato === 'bianca'
  );
}

function leggiParola(schema: Schema, riga: number, colonna: number, direzione: Direzione): string {
  const [dr, dc] = direzione === 'orizzontale' ? [0, 1] : [1, 0];
  let testo = '';
  for (let r = riga, c = colonna; eBianca(schema, r, c); r += dr, c += dc) {
    testo += schema.celle[r][c].carattere;
  }
  return testo;
}

/** Numera in ordine di lettura le celle bianche da cui parte una parola di almeno due lettere. */
export function numeraSchema(schema: Schema): ParolaTrovata[] {
  const parole: ParolaTrovata[] = [];
  let numero = 0;
  for (let r = 0; r < schema.righe; r++) {
    for (let c = 0; c < schema.colonne; c++) {
      const cella = schema.celle[r][c];
      cella.numero = null;
      if (cella.stato !== 'bianca') continue;
      const iniziaOrizzontale = !eBianca(schema, r, c - 1) && eBianca(schema, r, c + 1);
      const iniziaVerticale = !eBianca(schema, r - 1, c) && eBianca(schema, r + 1, c);
      if (!iniziaOrizzontale && !iniziaVerticale) continue;
      cella.numero = ++numero;
      if (iniziaOrizzontale) {
        parole.push({ numero, riga: r, colonna: c, direzione: 'orizzontale', testo: leggiParola(schema, r, c, 'orizzontale') });
      }
      if (iniziaVerticale) {
        parole.push({ numero, riga: r, colonna: c, direzione: 'verticale', testo: leggiParola(schema, r, c, 'verticale') });
      }
    }
  }
  return parole;
}

/**
 * Costruisce uno schema dalle parole posizionate. Le celle non coperte diventano
 * `riempimento` ('fuori' per il crucintarsio, 'nera' per il cruciverba).
 */
export function costruisciSchema(
  tipo: TipoSchema,
  titolo: string,
  righe: number,
  colonne: number,
  parole: Parola[],
): Schema {
  const riempimento: StatoCella = tipo === 'crucintarsio' ? 'fuori' : 'nera';
  const celle: Cella[][] = Array.from({ length: righe }, () =>
    Array.from({ length: colonne }, () => ({ stato: riempimento, carattere: '', numero: null })),
  );
  for (const parola of parole) {
    const [dr, dc] = parola.direzione === 'orizzontale' ? [0, 1] : [1, 0];
    Array.from(parola.testo).forEach((lettera, i) => {
      const r = parola.riga + dr * i;
      const c = parola.colonna + dc * i;
      if (r >= righe || c >= colonne) throw new Error(`"${parola.testo}" esce dallo schema`);
      const cella = celle[r][c];
      const carattere = normalizzaCarattere(lettera);
      if (cella.stato === 'bianca' && cella.carattere !== carattere) {
        throw new Error(`"${parola.testo}" in conflitto in riga ${r}, colonna ${c}`);
      }
      cella.stato = 'bianca';
      cella.carattere = carattere;
    });
  }
  return { tipo, titolo, righe, colonne, celle };
}

/** Parole trovate nello schema che non corrispondono a nessuna parola posizionata. */
export function paroleFantasma(trovate: ParolaTrovata[], parole: Parola[]): ParolaTrovata[] {
  return trovate.filter(
    (t) =>
      !parole.some(
        (p) =>
          p.riga === t.riga &&
          p.colonna === t.colonna &&
          p.direzione === t.direzione &&
          normalizzaCarattere(p.testo) === t.testo,
      ),
  );
}
