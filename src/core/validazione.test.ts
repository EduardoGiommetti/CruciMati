import { expect, test } from 'vitest';
import { nuovoSchema } from './modello.ts';
import { SchemaNonValido, validaSchema } from './validazione.ts';

test('uno schema salvato torna identico', () => {
  const schema = nuovoSchema('crucintarsio', { righe: 3, colonne: 4 });
  schema.celle[1][2] = { stato: 'bianca', carattere: 'Ç', numeroManuale: 4, sfondo: '#FFF2CC', coloreLettera: '#C00000' };
  expect(validaSchema(JSON.parse(JSON.stringify(schema)))).toEqual(schema);
});

test('completa i campi mancanti con i valori predefiniti', () => {
  const schema = nuovoSchema('cruciverba', { righe: 2, colonne: 2 });
  const { stile: _stile, vista: _vista, ...ridotto } = schema;
  const letto = validaSchema(ridotto);
  expect(letto.stile.font).toBe('Arial');
  expect(letto.vista.simmetria).toBe(false);
});

test('gli schemi salvati prima dell\'opzione dei titoli li esportano ancora', () => {
  const schema = nuovoSchema('cruciverba', { righe: 2, colonne: 2 });
  const vecchio = { ...schema, esportazione: { contenuto: 'vuoto', fuori: 'grigie' } };
  expect(validaSchema(vecchio).esportazione).toEqual({ contenuto: 'vuoto', fuori: 'grigie', titoli: true });
});

test('gli schemi salvati prima di numerini e colori li mostrano neri', () => {
  const schema = nuovoSchema('cruciverba', { righe: 2, colonne: 2 });
  const { numerini: _n, coloreLettere: _l, coloreNumerini: _cn, coloreLinee: _li, coloreNere: _ne, ...vecchioStile } = schema.stile;
  const letto = validaSchema({ ...schema, stile: vecchioStile }).stile;
  expect(letto).toMatchObject({
    numerini: true,
    coloreLettere: '#000000',
    coloreNumerini: '#000000',
    coloreLinee: '#000000',
    coloreNere: '#000000',
  });
});

test.each([
  ['null', null],
  ['versione sconosciuta', { ...nuovoSchema('cruciverba'), versione: 2 }],
  ['id con percorso', { ...nuovoSchema('cruciverba'), id: '../segreto' }],
  ['celle sbagliate', { ...nuovoSchema('cruciverba', { righe: 3, colonne: 3 }), righe: 4 }],
])('rifiuta %s', (_, dato) => {
  expect(() => validaSchema(dato)).toThrow(SchemaNonValido);
});
