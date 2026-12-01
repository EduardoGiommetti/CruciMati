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

function testoDi(nodo: NodoRich): string {
  return nodo.text ?? (nodo.content ?? []).map(testoDi).join('');
}

/** Vero per una riga "VERTICALI" (maiuscole o minuscole, anche con due punti o punto finale). */
export function eRigaVerticali(testo: string): boolean {
  return testo.trim().replace(/[:.]$/, '').trim().toLocaleUpperCase('it') === 'VERTICALI';
}

function eVerticali(blocco: NodoRich): boolean {
  return (blocco.type === 'paragraph' || blocco.type === 'heading') && eRigaVerticali(testoDi(blocco));
}

/** Il blocco con l'attributo nuovaColonna impostato (o tolto, se `valore` è falso). */
function conNuovaColonna(blocco: NodoRich, valore: boolean): NodoRich {
  const { nuovaColonna: _, ...altri } = blocco.attrs ?? {};
  const attrs = valore ? { ...altri, nuovaColonna: true } : altri;
  const { attrs: __, ...resto } = blocco;
  return Object.keys(attrs).length > 0 ? { ...resto, attrs } : resto;
}

/** Vero se un blocco delle definizioni inizia una nuova colonna. */
export function divisoInColonne(contenuto: NodoRich | null): boolean {
  return (contenuto?.content ?? []).some((blocco) => Boolean(blocco.attrs?.nuovaColonna));
}

/**
 * Fa partire la riga "VERTICALI" in cima a una nuova colonna, così le orizzontali stanno nella
 * prima colonna e le verticali nella seconda. Null se nel testo non c'è la riga "VERTICALI".
 */
export function dividiOrizzontaliVerticali(contenuto: NodoRich | null): NodoRich | null {
  const blocchi = contenuto?.content ?? [];
  const indice = blocchi.findIndex(eVerticali);
  if (!contenuto || indice < 0) return null;
  return { ...contenuto, content: blocchi.map((blocco, i) => conNuovaColonna(blocco, i === indice)) };
}

/** Toglie l'inizio di colonna forzato: il testo torna a scorrere da una colonna all'altra. */
export function togliDivisione(contenuto: NodoRich): NodoRich {
  return { ...contenuto, content: (contenuto.content ?? []).map((blocco) => conNuovaColonna(blocco, false)) };
}

/** Vero se il contenuto non ha testo (null, documento vuoto o solo paragrafi vuoti). */
export function definizioniVuote(contenuto: NodoRich | null): boolean {
  if (!contenuto) return true;
  const haTesto = (nodo: NodoRich): boolean => Boolean(nodo.text?.trim()) || (nodo.content ?? []).some(haTesto);
  return !haTesto(contenuto);
}
