import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { definizioniPrecompilate } from '../../core/definizioni.ts';
import type { Schema } from '../../core/modello.ts';
import { schemaDa } from '../../core/test-utili.ts';
import { DialogoEsporta } from './DialogoEsporta.tsx';

function schemaProva(modifiche: Partial<Schema> = {}): Schema {
  const schema = schemaDa('crucintarsio', ['PANNA', 'E....', 'R....']);
  return { ...schema, titolo: 'Vacanze: mare', definizioni: { contenuto: definizioniPrecompilate(schema), colonne: 2 }, ...modifiche };
}

beforeEach(() => {
  // jsdom non ha le finestre modali.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  document.title = 'CruciMati';
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('Stampa / PDF apre la stampa col nome del file al posto del titolo della pagina', () => {
  let titoloDuranteLaStampa = '';
  const stampa = vi.fn(() => {
    titoloDuranteLaStampa = document.title;
  });
  vi.stubGlobal('print', stampa);
  render(<DialogoEsporta schema={schemaProva()} onCambia={() => {}} onChiudi={() => {}} />);

  fireEvent.click(screen.getByRole('button', { name: 'Stampa / PDF' }));

  expect(stampa).toHaveBeenCalledOnce();
  expect(titoloDuranteLaStampa).toBe('Vacanze mare - con soluzione');
  expect(document.title).toBe('CruciMati');
});

test("l'area di stampa ha una pagina per ogni pagina dell'anteprima, nell'orientamento scelto", () => {
  const schema = schemaProva({ pagina: { orientamento: 'orizzontale', margineMm: 15 } });
  render(<DialogoEsporta schema={schema} onCambia={() => {}} onChiudi={() => {}} />);

  const area = document.querySelector('.area-stampa')!;
  expect(area.parentElement).toBe(document.body);
  expect(area.querySelector('style')?.textContent).toContain('size: A4 landscape');
  const pagine = area.querySelectorAll('.pagina-anteprima');
  // Vuoto + soluzione: schema vuoto, soluzione e definizioni.
  expect(pagine).toHaveLength(3);
  expect((pagine[0] as HTMLElement).style.padding).toBe('15mm');
  expect(pagine[2].textContent).toContain('VERTICALI');
});

test("chiudendo la finestra l'area di stampa sparisce", () => {
  const { unmount } = render(<DialogoEsporta schema={schemaProva()} onCambia={() => {}} onChiudi={() => {}} />);
  expect(document.querySelector('.area-stampa')).not.toBeNull();
  unmount();
  expect(document.querySelector('.area-stampa')).toBeNull();
});
