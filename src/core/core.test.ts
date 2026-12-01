import { describe, expect, test } from 'vitest';
import { normalizzaCarattere, nuovoSchema } from './modello.ts';
import {
  alternaStato,
  cancellaCarattere,
  copiaBlocco,
  eliminaColonna,
  impostaCarattere,
  impostaColoreLettera,
  impostaStato,
  incollaBlocco,
  inserisciRiga,
  ridimensiona,
  ritaglia,
} from './operazioni.ts';
import { celleDellaParola, numeriVisibili, paroleAContatto, paroleDiSchema } from './numerazione.ts';
import { disegnoDi, schemaDa } from './test-utili.ts';

describe('normalizzaCarattere', () => {
  test.each([
    ['a', 'A'],
    ['é', 'É'],
    ['ç', 'Ç'],
    ['ñ', 'Ñ'],
    ['ж', 'Ж'],
    ['7', '7'],
    ['&', '&'],
    ['ß', 'ß'],
  ])('%s diventa %s', (input, atteso) => expect(normalizzaCarattere(input)).toBe(atteso));

  test.each([' ', 'ab', '😀', '€'])('rifiuta %j', (input) => expect(normalizzaCarattere(input)).toBeNull());
});

describe('operazioni sulle celle', () => {
  test('digitare in un crucintarsio rende la cella bianca, cancellare la rimette fuori schema', () => {
    let schema = nuovoSchema('crucintarsio', { righe: 2, colonne: 2 });
    schema = impostaCarattere(schema, { riga: 0, colonna: 1 }, 'A');
    expect(disegnoDi(schema)).toEqual(['.A', '..']);
    schema = cancellaCarattere(schema, { riga: 0, colonna: 1 });
    expect(disegnoDi(schema)).toEqual(['..', '..']);
  });

  test('cancellare nel cruciverba lascia la cella bianca', () => {
    const schema = cancellaCarattere(schemaDa('cruciverba', ['AB']), { riga: 0, colonna: 0 });
    expect(disegnoDi(schema)).toEqual(['_B']);
  });

  test('la simmetria annerisce anche la cella opposta', () => {
    let schema = schemaDa('cruciverba', ['___', '___', '___']);
    schema = { ...schema, vista: { ...schema.vista, simmetria: true } };
    schema = alternaStato(schema, { riga: 0, colonna: 1 });
    expect(disegnoDi(schema)).toEqual(['_#_', '___', '_#_']);
  });

  test('il crucintarsio non accetta caselle nere', () => {
    const schema = schemaDa('crucintarsio', ['AB']);
    expect(impostaStato(schema, [{ riga: 0, colonna: 0 }], 'nera')).toBe(schema);
  });

  test('ridimensionare conserva le celle esistenti', () => {
    const schema = ridimensiona(schemaDa('cruciverba', ['ABC', 'DEF']), 3, 2);
    expect(disegnoDi(schema)).toEqual(['AB', 'DE', '__']);
  });

  test('non scende sotto il minimo di righe e colonne', () => {
    const schema = ridimensiona(schemaDa('cruciverba', ['AB', 'CD']), 1, 1);
    expect(disegnoDi(schema)).toEqual(['AB', 'CD']);
  });

  test('inserire una riga e togliere una colonna', () => {
    let schema = inserisciRiga(schemaDa('crucintarsio', ['ABC', 'DEF']), 1);
    schema = eliminaColonna(schema, 0);
    expect(disegnoDi(schema)).toEqual(['BC', '..', 'EF']);
  });

  test('ritaglia la griglia alla sagoma delle parole', () => {
    const schema = schemaDa('crucintarsio', ['.....', '.AB..', '.C...', '.....']);
    expect(disegnoDi(ritaglia(schema))).toEqual(['AB', 'C.']);
  });

  test('ritagliare una griglia senza parole non cambia niente', () => {
    const schema = schemaDa('crucintarsio', ['...', '...']);
    expect(ritaglia(schema)).toBe(schema);
  });

  test('copia e incolla un blocco, tagliando quello che esce dalla griglia', () => {
    const schema = schemaDa('cruciverba', ['AB_', 'CD_', '___']);
    const blocco = copiaBlocco(schema, { riga: 0, colonna: 0, righe: 2, colonne: 2 });
    expect(disegnoDi(incollaBlocco(schema, { riga: 1, colonna: 2 }, blocco))).toEqual(['AB_', 'CDA', '__C']);
  });
});

describe('numerazione', () => {
  const cruciverba = schemaDa('cruciverba', ['CANTO', 'A#O#L', 'RATTI', 'T#T#V', 'ARENA']);

  test('numera in ordine di lettura', () => {
    expect(numeriVisibili(cruciverba).map((r) => r.map((n) => n ?? 0).join(' '))).toEqual([
      '1 0 2 0 3',
      '0 0 0 0 0',
      '4 0 0 0 0',
      '0 0 0 0 0',
      '5 0 0 0 0',
    ]);
  });

  test('elenca le parole con numero e direzione', () => {
    expect(paroleDiSchema(cruciverba).map((p) => `${p.numero} ${p.direzione[0]} ${p.testo}`)).toEqual([
      '1 o CANTO',
      '1 v CARTA',
      '2 v NOTTE',
      '3 v OLIVA',
      '4 o RATTI',
      '5 o ARENA',
    ]);
  });

  test('un numero manuale sostituisce quello automatico, 0 lo toglie', () => {
    const schema = structuredClone(cruciverba);
    schema.celle[0][2].numeroManuale = 9;
    schema.celle[2][0].numeroManuale = 0;
    const numeri = numeriVisibili(schema);
    expect(numeri[0][2]).toBe(9);
    expect(numeri[2][0]).toBeNull();
  });

  test('trova le celle della parola che passa per una cella', () => {
    expect(celleDellaParola(cruciverba, { riga: 2, colonna: 2 }, 'verticale').map((p) => p.riga)).toEqual([0, 1, 2, 3, 4]);
  });

  test('segnala nel crucintarsio le parole parallele a contatto', () => {
    const schema = schemaDa('crucintarsio', ['AB..', 'CD..', '..EF']);
    expect(paroleAContatto(schema)).toEqual([{ riga: 0, colonna: 0 }]);
  });
});

describe('colore delle singole lettere', () => {
  test('colora solo le celle bianche e annerire una cella lo toglie', () => {
    const schema = schemaDa('cruciverba', ['AB', '#C']);
    const tutte = [0, 1].flatMap((riga) => [0, 1].map((colonna) => ({ riga, colonna })));
    const colorato = impostaColoreLettera(schema, tutte, '#C00000');
    expect(colorato.celle.flat().map((c) => c.coloreLettera)).toEqual(['#C00000', '#C00000', null, '#C00000']);
    const annerita = impostaStato(colorato, [{ riga: 0, colonna: 0 }], 'nera');
    expect(annerita.celle[0][0].coloreLettera).toBeNull();
    expect(impostaColoreLettera(colorato, [{ riga: 0, colonna: 1 }], null).celle[0][1].coloreLettera).toBeNull();
  });
});
