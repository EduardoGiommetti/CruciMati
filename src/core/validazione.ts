import { LIMITI, nuovoSchema, type Cella, type Schema, type StatoCella } from './modello.ts';

export class SchemaNonValido extends Error {}

const STATI: StatoCella[] = ['fuori', 'bianca', 'nera'];
export const ID_VALIDO = /^[A-Za-z0-9-]{1,64}$/;

function oggetto(valore: unknown, nome: string): Record<string, unknown> {
  if (typeof valore !== 'object' || valore === null || Array.isArray(valore)) throw new SchemaNonValido(`${nome} mancante`);
  return valore as Record<string, unknown>;
}

function cella(valore: unknown, tipo: Schema['tipo']): Cella {
  const c = oggetto(valore, 'Cella');
  const stato = STATI.includes(c.stato as StatoCella) ? (c.stato as StatoCella) : 'bianca';
  return {
    stato: tipo === 'crucintarsio' && stato === 'nera' ? 'fuori' : stato,
    carattere: typeof c.carattere === 'string' ? c.carattere : '',
    numeroManuale: typeof c.numeroManuale === 'number' ? c.numeroManuale : null,
    sfondo: typeof c.sfondo === 'string' ? c.sfondo : null,
    coloreLettera: typeof c.coloreLettera === 'string' ? c.coloreLettera : null,
  };
}

/**
 * Controlla un oggetto letto da un file .json e lo trasforma in uno Schema completo:
 * i campi mancanti prendono i valori predefiniti, quelli incoerenti fanno fallire.
 */
export function validaSchema(dato: unknown): Schema {
  const d = oggetto(dato, 'Schema');
  if (d.versione !== 1) throw new SchemaNonValido('Versione del file non riconosciuta');
  if (d.tipo !== 'cruciverba' && d.tipo !== 'crucintarsio') throw new SchemaNonValido('Tipo di schema non riconosciuto');
  if (typeof d.id !== 'string' || !ID_VALIDO.test(d.id)) throw new SchemaNonValido('Identificativo non valido');
  const righe = d.righe;
  const colonne = d.colonne;
  if (
    typeof righe !== 'number' ||
    typeof colonne !== 'number' ||
    righe < LIMITI.righeMin ||
    righe > LIMITI.righeMax ||
    colonne < LIMITI.colonneMin ||
    colonne > LIMITI.colonneMax
  ) {
    throw new SchemaNonValido('Dimensioni della griglia non valide');
  }
  if (!Array.isArray(d.celle) || d.celle.length !== righe || d.celle.some((r) => !Array.isArray(r) || r.length !== colonne)) {
    throw new SchemaNonValido('Le celle non corrispondono alle dimensioni');
  }

  const base = nuovoSchema(d.tipo, { righe, colonne, id: d.id });
  const stile = typeof d.stile === 'object' && d.stile ? (d.stile as Partial<Schema['stile']>) : {};
  const definizioni = typeof d.definizioni === 'object' && d.definizioni ? (d.definizioni as Partial<Schema['definizioni']>) : {};
  return {
    ...base,
    titolo: typeof d.titolo === 'string' ? d.titolo : base.titolo,
    creato: typeof d.creato === 'string' ? d.creato : base.creato,
    modificato: typeof d.modificato === 'string' ? d.modificato : base.modificato,
    celle: (d.celle as unknown[][]).map((riga) => riga.map((c) => cella(c, d.tipo as Schema['tipo']))),
    stile: { ...base.stile, ...stile },
    definizioni: {
      contenuto: definizioni.contenuto ?? null,
      colonne: [1, 2, 3].includes(definizioni.colonne as number) ? (definizioni.colonne as 1 | 2 | 3) : base.definizioni.colonne,
    },
    pagina: { ...base.pagina, ...(d.pagina as object) },
    esportazione: { ...base.esportazione, ...(d.esportazione as object) },
    vista: { ...base.vista, ...(d.vista as object) },
  };
}
