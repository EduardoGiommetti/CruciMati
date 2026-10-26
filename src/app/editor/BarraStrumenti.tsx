import type { StatoCella } from '../../core/modello.ts';
import type { AzioneEditor, StatoEditor } from './statoEditor.ts';

interface Props {
  stato: StatoEditor;
  zoom: number;
  onZoom: (zoom: number) => void;
  invia: (azione: AzioneEditor) => void;
}

const ZOOM = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2];

export function BarraStrumenti({ stato, zoom, onZoom, invia }: Props) {
  const { schema } = stato;
  const cruciverba = schema.tipo === 'cruciverba';
  const statoCursore = schema.celle[stato.cursore.riga]?.[stato.cursore.colonna]?.stato;
  const indiceZoom = ZOOM.indexOf(zoom);

  const pulsanteStato = (valore: StatoCella, etichetta: string, titolo: string) => (
    <button
      type="button"
      className={statoCursore === valore ? 'attivo' : undefined}
      title={titolo}
      onClick={() => invia({ tipo: 'impostaStato', stato: valore })}
    >
      <span className={`campione campione-${valore}`} style={valore === 'fuori' ? { background: schema.stile.coloreFuori } : undefined} />
      {etichetta}
    </button>
  );

  return (
    <div className="barra-strumenti" role="toolbar" aria-label="Strumenti della griglia">
      <div className="gruppo">
        <button type="button" disabled={stato.passato.length === 0} onClick={() => invia({ tipo: 'annulla' })} title="Annulla (Ctrl+Z)">
          ↶ Annulla
        </button>
        <button type="button" disabled={stato.futuro.length === 0} onClick={() => invia({ tipo: 'ripeti' })} title="Ripeti (Ctrl+Y)">
          ↷ Ripeti
        </button>
      </div>
      <div className="gruppo">
        {pulsanteStato('bianca', 'Bianca', 'Rende bianche le celle selezionate')}
        {pulsanteStato('fuori', 'Fuori schema', 'Toglie le celle selezionate dallo schema')}
        {cruciverba && pulsanteStato('nera', 'Nera', 'Annerisce le celle selezionate (Spazio)')}
      </div>
      <div className="gruppo">
        <button
          type="button"
          onClick={() => invia({ tipo: 'alternaDirezione' })}
          title="Direzione di scrittura (Tab)"
          aria-label={`Direzione di scrittura: ${stato.direzione}`}
        >
          {stato.direzione === 'orizzontale' ? '→ Orizzontale' : '↓ Verticale'}
        </button>
        {cruciverba && (
          <label className="interruttore" title="Annerisce anche la cella simmetrica rispetto al centro">
            <input
              type="checkbox"
              checked={schema.vista.simmetria}
              onChange={(e) =>
                invia({
                  tipo: 'modifica',
                  modifica: (s) => ({ ...s, vista: { ...s.vista, simmetria: e.target.checked } }),
                })
              }
            />
            Simmetria
          </label>
        )}
      </div>
      <div className="gruppo">
        <button type="button" disabled={indiceZoom <= 0} onClick={() => onZoom(ZOOM[indiceZoom - 1])} aria-label="Riduci">
          −
        </button>
        <span className="valore-zoom">{Math.round(zoom * 100)}%</span>
        <button type="button" disabled={indiceZoom >= ZOOM.length - 1} onClick={() => onZoom(ZOOM[indiceZoom + 1])} aria-label="Ingrandisci">
          +
        </button>
      </div>
    </div>
  );
}
