import type { Schema } from '../modello.ts';

export const A4_MM = { larghezza: 210, altezza: 297 };
/** Spazio riservato al titolo sopra lo schema. */
export const TITOLO_MM = 16;

export interface Misure {
  paginaLarghezzaMm: number;
  paginaAltezzaMm: number;
  utileLarghezzaMm: number;
  utileAltezzaMm: number;
  /** Lato della cella usato davvero: quello scelto, o meno se lo schema non entra nella pagina. */
  latoMm: number;
  /** 1 = dimensioni scelte; meno di 1 = schema rimpicciolito per stare nella pagina. */
  scala: number;
}

export function misurePagina(schema: Schema): Misure {
  const orizzontale = schema.pagina.orientamento === 'orizzontale';
  const paginaLarghezzaMm = orizzontale ? A4_MM.altezza : A4_MM.larghezza;
  const paginaAltezzaMm = orizzontale ? A4_MM.larghezza : A4_MM.altezza;
  const utileLarghezzaMm = paginaLarghezzaMm - 2 * schema.pagina.margineMm;
  const utileAltezzaMm = paginaAltezzaMm - 2 * schema.pagina.margineMm;
  const titoloMm = schema.esportazione.titoli ? TITOLO_MM : 0;
  const massimo = Math.min(utileLarghezzaMm / schema.colonne, (utileAltezzaMm - titoloMm) / schema.righe);
  const latoMm = Math.min(schema.stile.latoMm, Math.floor(massimo * 10) / 10);
  return { paginaLarghezzaMm, paginaAltezzaMm, utileLarghezzaMm, utileAltezzaMm, latoMm, scala: latoMm / schema.stile.latoMm };
}
