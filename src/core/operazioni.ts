import { cellaVuota, LIMITI, type Cella, type Schema, type StatoCella, type StileGriglia } from './modello.ts';

export interface Posizione {
  riga: number;
  colonna: number;
}

export interface Rettangolo {
  riga: number;
  colonna: number;
  righe: number;
  colonne: number;
}

export function dentro(schema: Schema, p: Posizione): boolean {
  return p.riga >= 0 && p.colonna >= 0 && p.riga < schema.righe && p.colonna < schema.colonne;
}

export function rettangoloTra(a: Posizione, b: Posizione): Rettangolo {
  const riga = Math.min(a.riga, b.riga);
  const colonna = Math.min(a.colonna, b.colonna);
  return { riga, colonna, righe: Math.abs(a.riga - b.riga) + 1, colonne: Math.abs(a.colonna - b.colonna) + 1 };
}

export function posizioniIn(r: Rettangolo): Posizione[] {
  const posizioni: Posizione[] = [];
  for (let i = 0; i < r.righe; i++) {
    for (let j = 0; j < r.colonne; j++) posizioni.push({ riga: r.riga + i, colonna: r.colonna + j });
  }
  return posizioni;
}

/** Applica `modifica` alle celle indicate e restituisce un nuovo schema; le altre righe restano condivise. */
function modificaCelle(
  schema: Schema,
  posizioni: Posizione[],
  modifica: (cella: Cella, p: Posizione) => Cella,
): Schema {
  const daCambiare = new Map<number, Set<number>>();
  for (const p of posizioni) {
    if (!dentro(schema, p)) continue;
    if (!daCambiare.has(p.riga)) daCambiare.set(p.riga, new Set());
    daCambiare.get(p.riga)!.add(p.colonna);
  }
  if (daCambiare.size === 0) return schema;
  const celle = schema.celle.map((riga, r) => {
    const colonne = daCambiare.get(r);
    return colonne ? riga.map((cella, c) => (colonne.has(c) ? modifica(cella, { riga: r, colonna: c }) : cella)) : riga;
  });
  return { ...schema, celle };
}

export function impostaCarattere(schema: Schema, p: Posizione, carattere: string): Schema {
  return modificaCelle(schema, [p], (cella) => ({ ...cella, stato: 'bianca', carattere }));
}

/**
 * Cancella la lettera. Nel crucintarsio la cella torna fuori schema, perché lì una cella
 * bianca esiste solo se fa parte di una parola.
 */
export function cancellaCarattere(schema: Schema, p: Posizione): Schema {
  return modificaCelle(schema, [p], (cella) =>
    schema.tipo === 'crucintarsio'
      ? { ...cella, stato: 'fuori', carattere: '', numeroManuale: null }
      : { ...cella, carattere: '' },
  );
}

/** Cella simmetrica rispetto al centro della griglia (simmetria rotazionale di 180°). */
export function simmetrica(schema: Schema, p: Posizione): Posizione {
  return { riga: schema.righe - 1 - p.riga, colonna: schema.colonne - 1 - p.colonna };
}

export function impostaStato(schema: Schema, posizioni: Posizione[], stato: StatoCella): Schema {
  if (stato === 'nera' && schema.tipo === 'crucintarsio') return schema;
  const tutte =
    schema.vista.simmetria && schema.tipo === 'cruciverba'
      ? [...posizioni, ...posizioni.map((p) => simmetrica(schema, p))]
      : posizioni;
  return modificaCelle(schema, tutte, (cella) =>
    stato === 'bianca'
      ? { ...cella, stato }
      : { ...cella, stato, carattere: '', numeroManuale: null, sfondo: null, coloreLettera: null },
  );
}

/** Nero ↔ bianco nel cruciverba, bianco ↔ fuori schema nel crucintarsio. */
export function alternaStato(schema: Schema, p: Posizione): Schema {
  const attuale = schema.celle[p.riga]?.[p.colonna];
  if (!attuale) return schema;
  const alternativo: StatoCella = schema.tipo === 'cruciverba' ? 'nera' : 'fuori';
  return impostaStato(schema, [p], attuale.stato === alternativo ? 'bianca' : alternativo);
}

export function impostaSfondo(schema: Schema, posizioni: Posizione[], sfondo: string | null): Schema {
  return modificaCelle(schema, posizioni, (cella) => (cella.stato === 'bianca' ? { ...cella, sfondo } : cella));
}

export function impostaColoreLettera(schema: Schema, posizioni: Posizione[], coloreLettera: string | null): Schema {
  return modificaCelle(schema, posizioni, (cella) => (cella.stato === 'bianca' ? { ...cella, coloreLettera } : cella));
}

export function impostaNumeroManuale(schema: Schema, p: Posizione, numero: number | null): Schema {
  return modificaCelle(schema, [p], (cella) => ({ ...cella, numeroManuale: numero }));
}

export function aggiornaStile(schema: Schema, stile: Partial<StileGriglia>): Schema {
  return { ...schema, stile: { ...schema.stile, ...stile } };
}

function limita(valore: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(valore)));
}

/** Cambia le dimensioni tenendo fisso l'angolo in alto a sinistra. */
export function ridimensiona(schema: Schema, righe: number, colonne: number): Schema {
  const nuoveRighe = limita(righe, LIMITI.righeMin, LIMITI.righeMax);
  const nuoveColonne = limita(colonne, LIMITI.colonneMin, LIMITI.colonneMax);
  const celle = Array.from({ length: nuoveRighe }, (_, r) =>
    Array.from({ length: nuoveColonne }, (_, c) => schema.celle[r]?.[c] ?? cellaVuota(schema.tipo)),
  );
  return { ...schema, righe: nuoveRighe, colonne: nuoveColonne, celle };
}

export function inserisciRiga(schema: Schema, indice: number): Schema {
  if (schema.righe >= LIMITI.righeMax) return schema;
  const nuova = Array.from({ length: schema.colonne }, () => cellaVuota(schema.tipo));
  const celle = [...schema.celle.slice(0, indice), nuova, ...schema.celle.slice(indice)];
  return { ...schema, righe: schema.righe + 1, celle };
}

export function eliminaRiga(schema: Schema, indice: number): Schema {
  if (schema.righe <= LIMITI.righeMin) return schema;
  const celle = schema.celle.filter((_, r) => r !== indice);
  return { ...schema, righe: schema.righe - 1, celle };
}

export function inserisciColonna(schema: Schema, indice: number): Schema {
  if (schema.colonne >= LIMITI.colonneMax) return schema;
  const celle = schema.celle.map((riga) => [...riga.slice(0, indice), cellaVuota(schema.tipo), ...riga.slice(indice)]);
  return { ...schema, colonne: schema.colonne + 1, celle };
}

export function eliminaColonna(schema: Schema, indice: number): Schema {
  if (schema.colonne <= LIMITI.colonneMin) return schema;
  const celle = schema.celle.map((riga) => riga.filter((_, c) => c !== indice));
  return { ...schema, colonne: schema.colonne - 1, celle };
}

/** Copia le celle di un rettangolo. */
export function copiaBlocco(schema: Schema, r: Rettangolo): Cella[][] {
  return Array.from({ length: r.righe }, (_, i) =>
    Array.from({ length: r.colonne }, (_, j) => ({ ...schema.celle[r.riga + i][r.colonna + j] })),
  );
}

/** Incolla un blocco con l'angolo in alto a sinistra in `p`; quello che esce dalla griglia si perde. */
export function incollaBlocco(schema: Schema, p: Posizione, blocco: Cella[][]): Schema {
  const posizioni: Posizione[] = [];
  blocco.forEach((riga, i) => riga.forEach((_, j) => posizioni.push({ riga: p.riga + i, colonna: p.colonna + j })));
  return modificaCelle(schema, posizioni, (_, q) => {
    const sorgente = blocco[q.riga - p.riga][q.colonna - p.colonna];
    if (schema.tipo === 'crucintarsio' && sorgente.stato === 'nera') return cellaVuota(schema.tipo);
    return { ...sorgente };
  });
}

/** Il rettangolo più piccolo che contiene tutte le celle bianche e nere; null se non ce ne sono. */
export function areaOccupata(schema: Schema): Rettangolo | null {
  let alto = Infinity;
  let basso = -1;
  let sinistra = Infinity;
  let destra = -1;
  schema.celle.forEach((riga, r) =>
    riga.forEach((cella, c) => {
      if (cella.stato === 'fuori') return;
      alto = Math.min(alto, r);
      basso = Math.max(basso, r);
      sinistra = Math.min(sinistra, c);
      destra = Math.max(destra, c);
    }),
  );
  if (basso < 0) return null;
  return { riga: alto, colonna: sinistra, righe: basso - alto + 1, colonne: destra - sinistra + 1 };
}

/** Riduce la griglia all'area occupata, togliendo righe e colonne vuote ai bordi. */
export function ritaglia(schema: Schema): Schema {
  const area = areaOccupata(schema);
  if (!area) return schema;
  const righe = Math.max(area.righe, LIMITI.righeMin);
  const colonne = Math.max(area.colonne, LIMITI.colonneMin);
  if (righe === schema.righe && colonne === schema.colonne) return schema;
  const celle = Array.from({ length: righe }, (_, i) =>
    Array.from({ length: colonne }, (_, j) => schema.celle[area.riga + i]?.[area.colonna + j] ?? cellaVuota(schema.tipo)),
  );
  return { ...schema, righe, colonne, celle };
}

/** Svuota un rettangolo: le celle tornano allo stato iniziale del tipo di schema. */
export function svuotaBlocco(schema: Schema, r: Rettangolo): Schema {
  return modificaCelle(schema, posizioniIn(r), () => cellaVuota(schema.tipo));
}
