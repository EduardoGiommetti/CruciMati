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

function elencoPuntato(voci: NodoRich[]): NodoRich {
  return { type: 'bulletList', content: voci.map((voce) => ({ type: 'listItem', content: [voce] })) };
}

/**
 * Elenco delle definizioni da completare, generato dai numerini della griglia e diviso in
 * Orizzontali e Verticali. Nel crucintarsio ogni sezione è un elenco puntato e compare solo
 * se ha almeno una parola.
 */
export function definizioniPrecompilate(schema: Schema): NodoRich {
  const parole = paroleDiSchema(schema).filter((p) => p.numero !== null);
  const gruppo = (direzione: ParolaSchema['direzione']) =>
    parole.filter((p) => p.direzione === direzione).map((p) => paragrafo(`${p.numero}.`));

  if (schema.tipo === 'cruciverba') {
    return {
      type: 'doc',
      content: [intestazione('ORIZZONTALI'), ...gruppo('orizzontale'), intestazione('VERTICALI'), ...gruppo('verticale')],
    };
  }

  const sezioni = [
    { titolo: 'ORIZZONTALI', voci: gruppo('orizzontale') },
    { titolo: 'VERTICALI', voci: gruppo('verticale') },
  ].filter((s) => s.voci.length > 0);
  // Un documento vuoto non è valido per l'editor: senza parole resta un paragrafo vuoto.
  if (sezioni.length === 0) return { type: 'doc', content: [{ type: 'paragraph' }] };
  return { type: 'doc', content: sezioni.flatMap((s) => [intestazione(s.titolo), elencoPuntato(s.voci)]) };
}

/** Vero se il contenuto non ha testo (null, documento vuoto o solo paragrafi vuoti). */
export function definizioniVuote(contenuto: NodoRich | null): boolean {
  if (!contenuto) return true;
  const haTesto = (nodo: NodoRich): boolean => Boolean(nodo.text?.trim()) || (nodo.content ?? []).some(haTesto);
  return !haTesto(contenuto);
}
