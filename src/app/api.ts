import type { Schema } from '../core/modello.ts';
import { validaSchema } from '../core/validazione.ts';

export interface VoceLibreria {
  id: string;
  titolo: string;
  tipo: Schema['tipo'];
  creato: string;
  modificato: string;
  righe: number;
  colonne: number;
  sagoma: string[];
}

async function controlla(risposta: Response): Promise<Response> {
  if (risposta.ok) return risposta;
  const corpo = await risposta.json().catch(() => null);
  throw new Error(corpo?.errore ?? `Errore ${risposta.status}`);
}

export async function elencaSchemi(): Promise<VoceLibreria[]> {
  return (await controlla(await fetch('/api/schemi'))).json();
}

export async function leggiSchema(id: string): Promise<Schema> {
  return validaSchema(await (await controlla(await fetch(`/api/schemi/${encodeURIComponent(id)}`))).json());
}

/** `keepalive` fa arrivare il salvataggio anche se la pagina si sta chiudendo. */
export async function salvaSchema(schema: Schema, keepalive = false): Promise<void> {
  await controlla(
    await fetch(`/api/schemi/${encodeURIComponent(schema.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(schema),
      keepalive,
    }),
  );
}

export async function eliminaSchema(id: string): Promise<void> {
  await controlla(await fetch(`/api/schemi/${encodeURIComponent(id)}`, { method: 'DELETE' }));
}

/** Copia di uno schema con nuovo id, nuovo titolo e date di oggi. */
export function copiaSchema(schema: Schema, titolo: string): Schema {
  const adesso = new Date().toISOString();
  return { ...structuredClone(schema), id: crypto.randomUUID(), titolo, creato: adesso, modificato: adesso };
}

export function nomeFile(titolo: string, estensione: string): string {
  const base = titolo.trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ') || 'schema';
  return `${base}.${estensione}`;
}

export function scaricaFile(contenuto: Blob, nome: string) {
  const url = URL.createObjectURL(contenuto);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function esportaJson(schema: Schema) {
  scaricaFile(new Blob([JSON.stringify(schema, null, 2)], { type: 'application/json' }), nomeFile(schema.titolo, 'json'));
}
