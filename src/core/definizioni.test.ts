import { expect, test } from 'vitest';
import type { NodoRich } from './modello.ts';
import { definizioniPrecompilate, definizioniVuote } from './definizioni.ts';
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

test('il crucintarsio ha una lista unica con le frecce sui numeri condivisi', () => {
  const schema = schemaDa('crucintarsio', ['PANNA', 'E....', 'R....']);
  expect(righe(definizioniPrecompilate(schema))).toEqual(['1 →', '1 ↓']);
});

test('riconosce le definizioni vuote', () => {
  expect(definizioniVuote(null)).toBe(true);
  expect(definizioniVuote({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe(true);
  expect(definizioniVuote({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }] })).toBe(false);
});
