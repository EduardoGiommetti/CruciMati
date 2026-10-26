import { test } from 'node:test';
import assert from 'node:assert/strict';
import { costruisciSchema, numeraSchema, paroleFantasma } from './schema.ts';
import { paroleCrucintarsio, paroleCruciverba } from './esempi.ts';

test('numera il cruciverba in ordine di lettura', () => {
  const schema = costruisciSchema('cruciverba', 'Prova', 5, 5, paroleCruciverba);
  const trovate = numeraSchema(schema);
  assert.deepEqual(
    trovate.map((p) => `${p.numero} ${p.direzione} ${p.testo}`),
    [
      '1 orizzontale CANTO',
      '1 verticale CARTA',
      '2 verticale NOTTE',
      '3 verticale OLIVA',
      '4 orizzontale RATTI',
      '5 orizzontale ARENA',
    ],
  );
  assert.equal(schema.celle[1][1].stato, 'nera');
});

test('il crucintarsio mette in maiuscolo anche accentate e lettere straniere', () => {
  const schema = costruisciSchema('crucintarsio', 'Prova', 12, 12, paroleCrucintarsio);
  const testi = numeraSchema(schema).map((p) => p.testo);
  assert.ok(testi.includes('PERCHÉ'));
  assert.ok(testi.includes('FAÇADE'));
  assert.ok(testi.includes('DÉJÀ'));
  assert.equal(schema.celle[0][0].stato, 'fuori');
});

test('gli esempi non contengono parole fantasma', () => {
  for (const [tipo, lato, parole] of [
    ['cruciverba', 5, paroleCruciverba],
    ['crucintarsio', 12, paroleCrucintarsio],
  ] as const) {
    const schema = costruisciSchema(tipo, 'Prova', lato, lato, parole);
    assert.deepEqual(paroleFantasma(numeraSchema(schema), parole), []);
  }
});

test('segnala due parole parallele che si toccano', () => {
  const parole = [
    { riga: 0, colonna: 0, direzione: 'orizzontale' as const, testo: 'ab', definizione: '' },
    { riga: 1, colonna: 0, direzione: 'orizzontale' as const, testo: 'cd', definizione: '' },
  ];
  const schema = costruisciSchema('crucintarsio', 'Prova', 2, 2, parole);
  assert.deepEqual(
    paroleFantasma(numeraSchema(schema), parole).map((p) => p.testo),
    ['AC', 'BD'],
  );
});

test('rifiuta due parole in conflitto sulla stessa cella', () => {
  assert.throws(() =>
    costruisciSchema('crucintarsio', 'Prova', 3, 3, [
      { riga: 0, colonna: 0, direzione: 'orizzontale', testo: 'abc', definizione: '' },
      { riga: 0, colonna: 1, direzione: 'verticale', testo: 'xyz', definizione: '' },
    ]),
  );
});
