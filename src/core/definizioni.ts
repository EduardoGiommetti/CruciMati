import type { NodoRich, Schema } from './modello.ts';
import { paroleDiSchema, type ParolaSchema } from './numerazione.ts';

function paragrafo(grassetto: string, testo = ' '): NodoRich {
  return {
    type: 'paragraph',
    content: [
      { type: 'text', text: grassetto, marks: [{ type: 'bold' }] },
      { type: 'text', text: testo },
    ],
  };
}

function intestazione(testo: string): NodoRich {
  return { type: 'paragraph', content: [{ type: 'text', text: testo, marks: [{ type: 'bold' }] }] };
}

/** Etichetta della definizione: "1." oppure, nel crucintarsio, "1 →" / "1 ↓" se due parole condividono il numero. */
export function etichettaParola(parola: ParolaSchema, tutte: ParolaSchema[]): string {
  const condiviso = tutte.some((altra) => altra !== parola && altra.numero === parola.numero);
  if (!condiviso) return `${parola.numero}.`;
  return `${parola.numero} ${parola.direzione === 'orizzontale' ? '→' : '↓'}`;
}

/**
 * Elenco delle definizioni da completare, generato dai numerini della griglia:
 * cruciverba diviso in Orizzontali e Verticali, crucintarsio in un'unica lista.
 */
export function definizioniPrecompilate(schema: Schema): NodoRich {
  const parole = paroleDiSchema(schema).filter((p) => p.numero !== null);

  if (schema.tipo === 'cruciverba') {
    const gruppo = (direzione: ParolaSchema['direzione']) =>
      parole.filter((p) => p.direzione === direzione).map((p) => paragrafo(`${p.numero}.`));
    return {
      type: 'doc',
      content: [intestazione('ORIZZONTALI'), ...gruppo('orizzontale'), intestazione('VERTICALI'), ...gruppo('verticale')],
    };
  }

  return { type: 'doc', content: parole.map((p) => paragrafo(etichettaParola(p, parole))) };
}

/** Vero se il contenuto non ha testo (null, documento vuoto o solo paragrafi vuoti). */
export function definizioniVuote(contenuto: NodoRich | null): boolean {
  if (!contenuto) return true;
  const haTesto = (nodo: NodoRich): boolean => Boolean(nodo.text?.trim()) || (nodo.content ?? []).some(haTesto);
  return !haTesto(contenuto);
}
