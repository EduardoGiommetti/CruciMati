import { existsSync } from 'node:fs';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { SchemaNonValido, validaSchema } from '../src/core/validazione.ts';
import { SchemaNonTrovato, type Archivio } from './archivio.ts';

export async function creaServer(archivio: Archivio, cartellaDist?: string) {
  const server = Fastify({ logger: { level: 'warn' }, bodyLimit: 20 * 1024 * 1024 });

  server.setErrorHandler((errore, _richiesta, risposta) => {
    if (errore instanceof SchemaNonTrovato) return risposta.code(404).send({ errore: 'Schema non trovato' });
    if (errore instanceof SchemaNonValido) return risposta.code(400).send({ errore: errore.message });
    server.log.error(errore);
    return risposta.code(500).send({ errore: 'Errore del server' });
  });

  server.get('/api/salute', async () => ({ ok: true, cartella: archivio.cartella }));

  server.get('/api/schemi', async () => archivio.elenca());

  server.get<{ Params: { id: string } }>('/api/schemi/:id', async (richiesta) => archivio.leggi(richiesta.params.id));

  server.put<{ Params: { id: string } }>('/api/schemi/:id', async (richiesta, risposta) => {
    const schema = validaSchema(richiesta.body);
    if (schema.id !== richiesta.params.id) throw new SchemaNonValido("L'identificativo non corrisponde");
    await archivio.salva(schema);
    return risposta.code(204).send();
  });

  server.delete<{ Params: { id: string } }>('/api/schemi/:id', async (richiesta, risposta) => {
    await archivio.elimina(richiesta.params.id);
    return risposta.code(204).send();
  });

  // In sviluppo l'interfaccia la serve Vite; dopo `npm run build` la serve questo server.
  if (cartellaDist && existsSync(cartellaDist)) {
    await server.register(fastifyStatic, { root: cartellaDist });
    server.setNotFoundHandler((richiesta, risposta) => {
      if (richiesta.url.startsWith('/api/')) return risposta.code(404).send({ errore: 'Non trovato' });
      return risposta.sendFile('index.html');
    });
  }

  return server;
}
