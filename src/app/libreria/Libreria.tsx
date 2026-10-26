import { useCallback, useEffect, useRef, useState } from 'react';
import { nuovoSchema, type Schema, type TipoSchema } from '../../core/modello.ts';
import { validaSchema } from '../../core/validazione.ts';
import { copiaSchema, elencaSchemi, eliminaSchema, esportaJson, leggiSchema, salvaSchema, type VoceLibreria } from '../api.ts';
import { Anteprima } from './Anteprima.tsx';
import { DialogoNuovo } from './DialogoNuovo.tsx';

interface Props {
  onApri: (id: string) => void;
}

const formatoData = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium', timeStyle: 'short' });

export function Libreria({ onApri }: Props) {
  const [voci, setVoci] = useState<VoceLibreria[] | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [nuovo, setNuovo] = useState<TipoSchema | null>(null);
  const importa = useRef<HTMLInputElement>(null);

  const aggiorna = useCallback(async () => {
    try {
      setVoci(await elencaSchemi());
      setErrore(null);
    } catch (e) {
      setErrore(`Non riesco a leggere gli schemi: ${(e as Error).message}`);
    }
  }, []);

  useEffect(() => {
    void aggiorna();
  }, [aggiorna]);

  async function esegui(azione: () => Promise<void>) {
    try {
      await azione();
      setErrore(null);
    } catch (e) {
      setErrore((e as Error).message);
    }
  }

  const crea = (tipo: TipoSchema, opzioni: { titolo: string; righe: number; colonne: number }) =>
    esegui(async () => {
      const schema = nuovoSchema(tipo, opzioni);
      await salvaSchema(schema);
      onApri(schema.id);
    });

  const duplica = (voce: VoceLibreria) =>
    esegui(async () => {
      await salvaSchema(copiaSchema(await leggiSchema(voce.id), `${voce.titolo} (copia)`));
      await aggiorna();
    });

  const elimina = (voce: VoceLibreria) =>
    esegui(async () => {
      if (!window.confirm(`Eliminare "${voce.titolo}"? Il file viene spostato nella cartella cestino.`)) return;
      await eliminaSchema(voce.id);
      await aggiorna();
    });

  const importaFile = (file: File) =>
    esegui(async () => {
      let schema: Schema;
      try {
        schema = validaSchema(JSON.parse(await file.text()));
      } catch (e) {
        throw new Error(`Il file "${file.name}" non è uno schema di CruciMati (${(e as Error).message}).`);
      }
      // Se esiste già uno schema con lo stesso id si importa come copia, senza sovrascriverlo.
      if (voci?.some((v) => v.id === schema.id)) schema = copiaSchema(schema, `${schema.titolo} (importato)`);
      await salvaSchema(schema);
      await aggiorna();
    });

  return (
    <main className="contenuto libreria">
      <div className="libreria-testata">
        <h2>I miei schemi</h2>
        <div className="azioni">
          <button type="button" onClick={() => setNuovo('cruciverba')}>
            + Nuovo cruciverba
          </button>
          <button type="button" onClick={() => setNuovo('crucintarsio')}>
            + Nuovo crucintarsio
          </button>
          <button type="button" onClick={() => importa.current?.click()}>
            Importa .json
          </button>
          <input
            ref={importa}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void importaFile(file);
            }}
          />
        </div>
      </div>
      {nuovo && (
        <DialogoNuovo
          tipo={nuovo}
          onCrea={(opzioni) => {
            setNuovo(null);
            void crea(nuovo, opzioni);
          }}
          onChiudi={() => setNuovo(null)}
        />
      )}
      {errore && (
        <p className="errore" role="alert">
          {errore}
        </p>
      )}
      {voci === null ? (
        !errore && <p className="nota">Caricamento…</p>
      ) : voci.length === 0 ? (
        <p className="nota">Non ci sono ancora schemi. Creane uno con i pulsanti qui sopra.</p>
      ) : (
        <ul className="schede">
          {voci.map((voce) => (
            <li key={voce.id} className="scheda">
              <button type="button" className="scheda-apri" onClick={() => onApri(voce.id)} aria-label={`Apri ${voce.titolo}`}>
                <Anteprima sagoma={voce.sagoma} />
              </button>
              <div className="scheda-testo">
                <strong>{voce.titolo || 'Senza titolo'}</strong>
                <span>
                  {voce.tipo === 'cruciverba' ? 'Cruciverba' : 'Crucintarsio'} · {voce.righe}×{voce.colonne}
                </span>
                <span>Modificato {formatoData.format(new Date(voce.modificato))}</span>
              </div>
              <div className="scheda-azioni">
                <button type="button" onClick={() => onApri(voce.id)}>
                  Apri
                </button>
                <button type="button" onClick={() => void duplica(voce)}>
                  Duplica
                </button>
                <button type="button" onClick={() => void esegui(async () => esportaJson(await leggiSchema(voce.id)))}>
                  .json
                </button>
                <button type="button" className="pericolo" onClick={() => void elimina(voce)}>
                  Elimina
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
