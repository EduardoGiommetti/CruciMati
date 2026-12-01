import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { schemaDa } from '../../core/test-utili.ts';
import { PannelloGriglia } from './PannelloGriglia.tsx';
import { statoIniziale } from './statoEditor.ts';

function mostra() {
  const stato = statoIniziale(schemaDa('cruciverba', ['CASA', 'A...']));
  return render(<PannelloGriglia stato={stato} modifica={() => {}} invia={() => {}} />);
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

test('le impostazioni si riducono a una colonna e si riaprono', () => {
  mostra();
  expect(screen.getByLabelText('Titolo')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: /Riduci/ }));
  expect(screen.queryByLabelText('Titolo')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: /Impostazioni/ }));
  expect(screen.getByLabelText('Titolo')).toBeTruthy();
});

test('la scelta di ridurre le impostazioni resta anche riaprendo lo schema', () => {
  mostra();
  fireEvent.click(screen.getByRole('button', { name: /Riduci/ }));
  cleanup();

  mostra();
  expect(screen.queryByLabelText('Titolo')).toBeNull();
  expect(screen.getByRole('button', { name: /Impostazioni/ }).getAttribute('aria-expanded')).toBe('false');
});
