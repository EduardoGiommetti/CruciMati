import { useCallback, useEffect, useState } from 'react';
import type { Schema } from '../../core/modello.ts';
import { copiaSchema, esportaJson, leggiSchema, salvaSchema } from '../api.ts';
import { Testata } from '../componenti/Testata.tsx';
import { Editor } from './Editor.tsx';
import { useSalvataggio, type StatoSalvataggio } from './useSalvataggio.ts';

interface Props {
  id: string;
  onApri: (id: string | null) => void;
}

const TESTI_SALVATAGGIO: Record<StatoSalvataggio, string> = {
  salvato: 'Salvato',
  'in-attesa': 'Modifiche in corso…',
  salvataggio: 'Salvataggio…',
  errore: 'Non salvato: il server non risponde',
};

export function PaginaEditor({ id, onApri }: Props) {
  const [iniziale, setIniziale] = useState<Schema | null>(null);
  const [attuale, setAttuale] = useState<Schema | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [esportazioneAperta, setEsportazioneAperta] = useState(false);
  const salvataggio = useSalvataggio();

  useEffect(() => {
    leggiSchema(id)
      .then((schema) => {
        setIniziale(schema);
        setAttuale(schema);
      })
      .catch((e: Error) => setErrore(e.message));
  }, [id]);

  const { programma } = salvataggio;
  const onCambia = useCallback(
    (schema: Schema) => {
      setAttuale(schema);
      programma(schema);
    },
    [programma],
  );

  // Ctrl+S salva subito (invece di salvare la pagina web), Ctrl+E apre l'esportazione.
  const { salvaOra } = salvataggio;
  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const lettera = e.key.toLowerCase();
      if (lettera === 's') {
        e.preventDefault();
        void salvaOra();
      } else if (lettera === 'e') {
        e.preventDefault();
        setEsportazioneAperta(true);
      }
    };
    window.addEventListener('keydown', tasto);
    return () => window.removeEventListener('keydown', tasto);
  }, [salvaOra]);

  async function salvaConNome() {
    if (!attuale) return;
    const titolo = window.prompt('Nome della copia', `${attuale.titolo} (copia)`);
    if (!titolo) return;
    await salvataggio.salvaOra();
    const copia = copiaSchema(attuale, titolo);
    await salvaSchema(copia);
    onApri(copia.id);
  }

  async function torna() {
    await salvataggio.salvaOra();
    onApri(null);
  }

  return (
    <>
      <Testata>
        <button type="button" onClick={() => void torna()}>
          ← I miei schemi
        </button>
        {attuale && (
          <>
            <span className="titolo-schema">{attuale.titolo || 'Senza titolo'}</span>
            <span className={`stato-salvataggio ${salvataggio.stato}`} role="status">
              {TESTI_SALVATAGGIO[salvataggio.stato]}
            </span>
            <span className="spaziatore" />
            <button type="button" onClick={() => void salvaConNome()}>
              Salva con nome
            </button>
            <button type="button" onClick={() => esportaJson(attuale)}>
              Esporta .json
            </button>
            <button type="button" className="primario" onClick={() => setEsportazioneAperta(true)} title="Ctrl+E">
              Esporta .docx
            </button>
          </>
        )}
      </Testata>
      {errore ? (
        <main className="contenuto">
          <p className="errore" role="alert">
            Non riesco ad aprire lo schema: {errore}
          </p>
          <button type="button" onClick={() => onApri(null)}>
            Torna ai miei schemi
          </button>
        </main>
      ) : iniziale ? (
        <Editor
          schemaIniziale={iniziale}
          onCambia={onCambia}
          esportazioneAperta={esportazioneAperta}
          onChiudiEsportazione={() => setEsportazioneAperta(false)}
        />
      ) : (
        <main className="contenuto">
          <p className="nota">Caricamento…</p>
        </main>
      )}
    </>
  );
}
