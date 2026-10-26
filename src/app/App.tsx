import { useState } from 'react';
import { nuovoSchema, type Schema, type TipoSchema } from '../core/modello.ts';
import { Editor } from './editor/Editor.tsx';

export function App() {
  const [schema, setSchema] = useState<Schema | null>(null);

  const crea = (tipo: TipoSchema) => setSchema(nuovoSchema(tipo));

  return (
    <div className="app">
      <header className="testata">
        <h1>CruciMati</h1>
        {schema && (
          <button type="button" onClick={() => setSchema(null)}>
            ← Indietro
          </button>
        )}
      </header>
      {schema ? (
        <Editor key={schema.id} schemaIniziale={schema} />
      ) : (
        <main className="contenuto inizio">
          <h2>Nuovo schema</h2>
          <div className="scelte">
            <button type="button" className="scelta" onClick={() => crea('cruciverba')}>
              <strong>Cruciverba</strong>
              <span>Griglia piena con caselle nere</span>
            </button>
            <button type="button" className="scelta" onClick={() => crea('crucintarsio')}>
              <strong>Crucintarsio</strong>
              <span>Parole incrociate su scacchiera libera</span>
            </button>
          </div>
        </main>
      )}
    </div>
  );
}
