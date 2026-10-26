import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { PORTA } from './server/porta.ts';

export default defineConfig({
  plugins: [react()],
  // L'app gira in locale: un unico file grande si carica comunque all'istante.
  build: { chunkSizeWarningLimit: 2000 },
  server: {
    proxy: { '/api': `http://127.0.0.1:${PORTA}` },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
  },
});
