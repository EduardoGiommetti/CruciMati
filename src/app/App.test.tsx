import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { App } from './App.tsx';

test("mostra il nome dell'app", () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'CruciMati' })).toBeTruthy();
});
