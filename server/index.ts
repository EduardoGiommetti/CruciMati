import { exec } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { PORTA } from './porta.ts';

const cartellaDist = fileURLToPath(new URL('../dist/', import.meta.url));
const indirizzo = `http://localhost:${PORTA}`;
const apriBrowser = process.argv.includes('--apri');

function apri(url: string) {
  exec(`start "" "${url}"`);
}

const server = Fastify({ logger: { level: 'warn' } });

server.get('/api/salute', async () => ({ ok: true }));

// In sviluppo l'interfaccia la serve Vite; dopo `npm run build` la serve questo server.
if (existsSync(cartellaDist)) {
  await server.register(fastifyStatic, { root: cartellaDist });
  server.setNotFoundHandler((richiesta, risposta) => {
    if (richiesta.url.startsWith('/api/')) return risposta.code(404).send({ errore: 'Non trovato' });
    return risposta.sendFile('index.html');
  });
}

try {
  await server.listen({ port: PORTA, host: '127.0.0.1' });
  console.log(`CruciMati è attivo su ${indirizzo}`);
  if (apriBrowser) apri(indirizzo);
} catch (errore) {
  if ((errore as NodeJS.ErrnoException).code === 'EADDRINUSE') {
    // CruciMati è già aperto: basta riaprire la pagina.
    console.log(`CruciMati è già attivo su ${indirizzo}`);
    if (apriBrowser) apri(indirizzo);
    process.exit(0);
  }
  throw errore;
}
