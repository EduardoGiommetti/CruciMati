import { render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Libreria } from './Libreria.tsx';

afterEach(() => vi.unstubAllGlobals());

test('mostra gli schemi salvati con tipo e dimensioni', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json([
        {
          id: 'a',
          titolo: 'Vacanze',
          tipo: 'crucintarsio',
          creato: '2026-10-01T10:00:00Z',
          modificato: '2026-10-02T10:00:00Z',
          righe: 2,
          colonne: 3,
          sagoma: ['_._', '___'],
        },
      ]),
    ),
  );
  render(<Libreria onApri={() => {}} />);
  expect(await screen.findByText('Vacanze')).toBeTruthy();
  expect(screen.getByText('Crucintarsio · 2×3')).toBeTruthy();
});

test('invita a creare il primo schema quando non ce ne sono', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json([])));
  render(<Libreria onApri={() => {}} />);
  expect(await screen.findByText(/Non ci sono ancora schemi/)).toBeTruthy();
});
