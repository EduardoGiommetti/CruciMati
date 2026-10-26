import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Schema } from '../src/core/modello.ts';
import { ID_VALIDO, validaSchema } from '../src/core/validazione.ts';

export const CARTELLA_PREDEFINITA = join(homedir(), 'Documents', 'CruciMati', 'schemi');

/** Riassunto di uno schema per la libreria, con la sagoma della griglia per l'anteprima. */
export interface VoceLibreria {
  id: string;
  titolo: string;
  tipo: Schema['tipo'];
  creato: string;
  modificato: string;
  righe: number;
  colonne: number;
  /** Una stringa per riga: `#` nera, `.` fuori schema, `_` bianca. */
  sagoma: string[];
}

export class SchemaNonTrovato extends Error {}

function controllaId(id: string) {
  if (!ID_VALIDO.test(id)) throw new SchemaNonTrovato(id);
}

export function creaArchivio(cartella: string) {
  const percorso = (id: string) => join(cartella, `${id}.json`);

  async function leggi(id: string): Promise<Schema> {
    controllaId(id);
    try {
      return validaSchema(JSON.parse(await readFile(percorso(id), 'utf8')));
    } catch (errore) {
      if ((errore as NodeJS.ErrnoException).code === 'ENOENT') throw new SchemaNonTrovato(id);
      throw errore;
    }
  }

  return {
    cartella,

    async elenca(): Promise<VoceLibreria[]> {
      await mkdir(cartella, { recursive: true });
      const file = (await readdir(cartella)).filter((f) => f.endsWith('.json'));
      const voci: VoceLibreria[] = [];
      for (const nome of file) {
        try {
          const s = await leggi(nome.slice(0, -'.json'.length));
          voci.push({
            id: s.id,
            titolo: s.titolo,
            tipo: s.tipo,
            creato: s.creato,
            modificato: s.modificato,
            righe: s.righe,
            colonne: s.colonne,
            sagoma: s.celle.map((riga) => riga.map((c) => (c.stato === 'nera' ? '#' : c.stato === 'fuori' ? '.' : '_')).join('')),
          });
        } catch {
          // Un file rovinato o estraneo non deve bloccare la libreria.
        }
      }
      return voci.sort((a, b) => b.modificato.localeCompare(a.modificato));
    },

    leggi,

    /** Scrive su un file temporaneo e poi lo rinomina, così un'interruzione non lascia un file a metà. */
    async salva(schema: Schema): Promise<void> {
      controllaId(schema.id);
      await mkdir(cartella, { recursive: true });
      const temporaneo = `${percorso(schema.id)}.tmp`;
      await writeFile(temporaneo, JSON.stringify(schema, null, 2), 'utf8');
      await rename(temporaneo, percorso(schema.id));
    },

    /** Sposta lo schema nella sottocartella "cestino": si può sempre recuperare a mano. */
    async elimina(id: string): Promise<void> {
      controllaId(id);
      const cestino = join(cartella, 'cestino');
      await mkdir(cestino, { recursive: true });
      try {
        await rename(percorso(id), join(cestino, `${id}-${Date.now()}.json`));
      } catch (errore) {
        if ((errore as NodeJS.ErrnoException).code === 'ENOENT') throw new SchemaNonTrovato(id);
        throw errore;
      }
    },
  };
}

export type Archivio = ReturnType<typeof creaArchivio>;
