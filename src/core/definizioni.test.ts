import { describe, expect, test } from 'vitest';
import type { NodoRich } from './modello.ts';
import {
  definizioniPrecompilate,
  definizioniVuote,
  dividiOrizzontaliVerticali,
  divisoInColonne,
  togliDivisione,
} from './definizioni.ts';
import { schemaDa } from './test-utili.ts';

function righe(doc: NodoRich): string[] {
  return (doc.content ?? []).map((p) => (p.content ?? []).map((t) => t.text).join('').trim());
}

test('il cruciverba ha Orizzontali e Verticali', () => {
  const schema = schemaDa('cruciverba', ['CANTO', 'A#O#L', 'RATTI', 'T#T#V', 'ARENA']);
  expect(righe(definizioniPrecompilate(schema))).toEqual([
    'ORIZZONTALI',
    '1.',
    '4.',
    '5.',
    'VERTICALI',
    '1.',
    '2.',
    '3.',
  ]);
});

/** Le righe del crucintarsio: le intestazioni così come sono, le voci di elenco come "• testo". */
function righeConElenchi(doc: NodoRich): string[] {
  return (doc.content ?? []).flatMap((nodo) =>
    nodo.type === 'bulletList'
      ? (nodo.content ?? []).map((voce) => `• ${righe(voce)[0]}`)
      : righe({ type: 'doc', content: [nodo] }),
  );
}

describe('crucintarsio', () => {
  test('divide i numeri in Orizzontali e Verticali con elenchi puntati', () => {
    // 1 = PANNA e PER, 2 = AO, 3 = RETE, 4 = RUM, 5 = AU
    const schema = schemaDa('crucintarsio', ['PANNA.', 'E...O.', 'RETE.R', '....AU', '.....M']);
    expect(righeConElenchi(definizioniPrecompilate(schema))).toEqual([
      'ORIZZONTALI',
      '• 1.',
      '• 3.',
      '• 5.',
      'VERTICALI',
      '• 1.',
      '• 2.',
      '• 4.',
    ]);
  });

  test("ogni voce è un punto dell'elenco con il numero in grassetto e lo spazio per la definizione", () => {
    const doc = definizioniPrecompilate(schemaDa('crucintarsio', ['PANNA', 'E....', 'R....']));
    const elenco = doc.content?.[1];
    expect(elenco?.type).toBe('bulletList');
    const voce = elenco?.content?.[0];
    expect(voce?.type).toBe('listItem');
    expect(voce?.content).toEqual([
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: '1.', marks: [{ type: 'bold' }] },
          { type: 'text', text: ' ' },
        ],
      },
    ]);
  });

  test('una direzione senza parole non ha la sua sezione', () => {
    const schema = schemaDa('crucintarsio', ['PANNA', '.....', 'RETE.']);
    expect(righeConElenchi(definizioniPrecompilate(schema))).toEqual(['ORIZZONTALI', '• 1.', '• 2.']);
  });

  test('senza parole resta un paragrafo vuoto', () => {
    const doc = definizioniPrecompilate(schemaDa('crucintarsio', ['...', '...']));
    expect(doc).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] });
  });
});

test('riconosce le definizioni vuote', () => {
  expect(definizioniVuote(null)).toBe(true);
  expect(definizioniVuote({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe(true);
  expect(definizioniVuote({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }] })).toBe(false);
});

describe('orizzontali e verticali in due colonne', () => {
  const testo = (t: string, marks?: NodoRich['marks']): NodoRich => ({ type: 'text', text: t, ...(marks ? { marks } : {}) });
  const par = (...figli: NodoRich[]): NodoRich => ({ type: 'paragraph', content: figli });
  const nuovaColonna = (doc: NodoRich) => (doc.content ?? []).map((b) => Boolean(b.attrs?.nuovaColonna));

  test('fa partire la riga VERTICALI in una nuova colonna, senza toccare il resto', () => {
    const schema = schemaDa('crucintarsio', ['PANNA', 'E....', 'R....']);
    const doc = definizioniPrecompilate(schema);
    const diviso = dividiOrizzontaliVerticali(doc);
    expect(diviso).not.toBeNull();
    expect(nuovaColonna(diviso!)).toEqual([false, false, true, false]);
    expect(righe(diviso!)).toEqual(righe(doc));
    expect(divisoInColonne(doc)).toBe(false);
    expect(divisoInColonne(diviso!)).toBe(true);
  });

  test('riconosce "Verticali" scritto a mano, anche con i due punti o come titolo', () => {
    const doc: NodoRich = {
      type: 'doc',
      content: [
        par(testo('Orizzontali')),
        par(testo('1. ', [{ type: 'bold' }]), testo('Verticali di un fiume')),
        { type: 'heading', attrs: { level: 2, interlinea: '1.5' }, content: [testo(' Verticali: ')] },
        par(testo('1. Fiume')),
      ],
    };
    const diviso = dividiOrizzontaliVerticali(doc)!;
    expect(nuovaColonna(diviso)).toEqual([false, false, true, false]);
    expect(diviso.content?.[2].attrs).toEqual({ level: 2, interlinea: '1.5', nuovaColonna: true });
  });

  test('senza la riga VERTICALI non si può dividere', () => {
    const doc: NodoRich = { type: 'doc', content: [par(testo('ORIZZONTALI')), par(testo('1. Mare'))] };
    expect(dividiOrizzontaliVerticali(doc)).toBeNull();
    expect(dividiOrizzontaliVerticali(null)).toBeNull();
  });

  test('togliere la divisione rimette il testo continuo', () => {
    const doc = definizioniPrecompilate(schemaDa('crucintarsio', ['PANNA', 'E....', 'R....']));
    const unito = togliDivisione(dividiOrizzontaliVerticali(doc)!);
    expect(divisoInColonne(unito)).toBe(false);
    expect(unito).toEqual(doc);
  });
});
