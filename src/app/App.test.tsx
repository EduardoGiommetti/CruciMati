import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { App } from './App.tsx';

test("mostra il nome dell'app e apre un nuovo cruciverba", () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'CruciMati' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Cruciverba/ }));
  expect(screen.getByRole('toolbar', { name: 'Strumenti della griglia' })).toBeTruthy();
});
