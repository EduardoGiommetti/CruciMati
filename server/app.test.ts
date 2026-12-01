// @vitest-environment node
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { nuovoSchema } from '../src/core/modello.ts';
import { creaArchivio } from './archivio.ts';
import { creaServer } from './app.ts';

let cartella: string;
let server: Awaited<ReturnType<typeof creaServer>>;

beforeEach(async () => {
  cartella = await mkdtemp(join(tmpdir(), 'crucimati-'));
  server = await creaServer(creaArchivio(cartella));
});

afterEach(async () => {
  await server.close();
  await rm(cartella, { recursive: true, force: true });
});

test('salva, elenca, rilegge ed elimina uno schema', async () => {
  const schema = nuovoSchema('crucintarsio', { righe: 2, colonne: 3, titolo: 'Prova' });
  schema.celle[0][1] = { stato: 'bianca', carattere: 'Ñ', numeroManuale: null, sfondo: null, coloreLettera: null };

  expect((await server.inject({ method: 'PUT', url: `/api/schemi/${schema.id}`, payload: schema })).statusCode).toBe(204);

  const elenco = (await server.inject({ url: '/api/schemi' })).json();
  expect(elenco).toHaveLength(1);
  expect(elenco[0]).toMatchObject({ id: schema.id, titolo: 'Prova', sagoma: ['._.', '...'] });

  expect((await server.inject({ url: `/api/schemi/${schema.id}` })).json()).toEqual(schema);

  expect((await server.inject({ method: 'DELETE', url: `/api/schemi/${schema.id}` })).statusCode).toBe(204);
  expect((await server.inject({ url: '/api/schemi' })).json()).toEqual([]);
  expect(await readdir(join(cartella, 'cestino'))).toHaveLength(1);
});

test('rifiuta uno schema non valido o con id diverso', async () => {
  const schema = nuovoSchema('cruciverba');
  expect((await server.inject({ method: 'PUT', url: '/api/schemi/altro', payload: schema })).statusCode).toBe(400);
  expect((await server.inject({ method: 'PUT', url: `/api/schemi/${schema.id}`, payload: { ...schema, righe: 99 } })).statusCode).toBe(400);
});

test('risponde 404 per uno schema che non esiste o un id con percorso', async () => {
  expect((await server.inject({ url: '/api/schemi/inesistente' })).statusCode).toBe(404);
  expect((await server.inject({ url: '/api/schemi/..%2F..%2Fsegreto' })).statusCode).toBe(404);
});
