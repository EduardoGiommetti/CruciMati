import { describe, expect, test } from 'vitest';
import { disegnoDi, schemaDa } from '../../core/test-utili.ts';
import { aggiornaStile } from '../../core/operazioni.ts';
import { riduttoreEditor, statoIniziale, type AzioneEditor, type StatoEditor } from './statoEditor.ts';

function applica(stato: StatoEditor, ...azioni: AzioneEditor[]): StatoEditor {
  return azioni.reduce(riduttoreEditor, stato);
}

describe('editor', () => {
  test('scrive in orizzontale e in verticale, in maiuscolo', () => {
    let stato = statoIniziale(schemaDa('crucintarsio', ['....', '....', '....']));
    stato = applica(stato, { tipo: 'scrivi', testo: 'çà' });
    stato = applica(stato, { tipo: 'muovi', dr: 1, dc: 0 }, { tipo: 'scrivi', testo: 'é' });
    expect(disegnoDi(stato.schema)).toEqual(['ÇÀ..', '..É.', '....']);
    expect(stato.direzione).toBe('verticale');
    expect(stato.cursore).toEqual({ riga: 2, colonna: 2 });
  });

  test('si ferma al bordo della griglia', () => {
    const stato = applica(statoIniziale(schemaDa('cruciverba', ['___'])), { tipo: 'scrivi', testo: 'abcd' });
    expect(disegnoDi(stato.schema)).toEqual(['ABD']);
  });

  test('backspace cancella la cella corrente, poi torna indietro', () => {
    let stato = applica(statoIniziale(schemaDa('cruciverba', ['___'])), { tipo: 'scrivi', testo: 'ab' });
    stato = applica(stato, { tipo: 'cancellaIndietro' }, { tipo: 'cancellaIndietro' });
    expect(disegnoDi(stato.schema)).toEqual(['___']);
    expect(stato.cursore).toEqual({ riga: 0, colonna: 0 });
  });

  test('spazio annerisce nel cruciverba e avanza', () => {
    const stato = applica(statoIniziale(schemaDa('cruciverba', ['___'])), { tipo: 'spazio' });
    expect(disegnoDi(stato.schema)).toEqual(['#__']);
    expect(stato.cursore.colonna).toBe(1);
  });

  test('imposta lo stato di tutta la selezione', () => {
    const stato = applica(
      statoIniziale(schemaDa('crucintarsio', ['...', '...'])),
      { tipo: 'seleziona', p: { riga: 1, colonna: 1 }, estendi: true },
      { tipo: 'impostaStato', stato: 'bianca' },
    );
    expect(disegnoDi(stato.schema)).toEqual(['__.', '__.']);
  });

  test('annulla e ripeti', () => {
    let stato = applica(statoIniziale(schemaDa('cruciverba', ['___'])), { tipo: 'scrivi', testo: 'a' }, { tipo: 'scrivi', testo: 'b' });
    stato = applica(stato, { tipo: 'annulla' });
    expect(disegnoDi(stato.schema)).toEqual(['A__']);
    stato = applica(stato, { tipo: 'annulla' }, { tipo: 'ripeti' });
    expect(disegnoDi(stato.schema)).toEqual(['A__']);
    expect(stato.futuro).toHaveLength(1);
  });

  test('annullare una modifica della griglia non tocca le definizioni scritte dopo', () => {
    const definizioni = { contenuto: { type: 'doc', content: [] }, colonne: 3 as const };
    const stato = applica(
      statoIniziale(schemaDa('cruciverba', ['___'])),
      { tipo: 'scrivi', testo: 'a' },
      { tipo: 'modificaFuoriCronologia', modifica: (s) => ({ ...s, definizioni }) },
      { tipo: 'annulla' },
    );
    expect(disegnoDi(stato.schema)).toEqual(['___']);
    expect(stato.schema.definizioni).toBe(definizioni);
  });

  test('modifiche consecutive con la stessa chiave si annullano in un solo passo', () => {
    let stato = statoIniziale(schemaDa('cruciverba', ['___']));
    for (const latoMm of [11, 12, 13]) {
      stato = applica(stato, { tipo: 'modifica', modifica: (s) => aggiornaStile(s, { latoMm }), chiave: 'lato' });
    }
    expect(stato.passato).toHaveLength(1);
    expect(applica(stato, { tipo: 'annulla' }).schema.stile.latoMm).toBe(10);
  });
});
