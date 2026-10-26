import type { Schema } from '../../core/modello.ts';
import { ritaglia, type Posizione } from '../../core/operazioni.ts';
import { paroleAContatto } from '../../core/numerazione.ts';

interface Props {
  schema: Schema;
  modifica: (m: (s: Schema) => Schema, chiave?: string) => void;
  onVai: (p: Posizione) => void;
}

export function PannelloCrucintarsio({ schema, modifica, onVai }: Props) {
  const contatti = paroleAContatto(schema);
  const nascoste = schema.vista.fuoriNascoste;

  return (
    <section>
      <h2>Crucintarsio</h2>
      <div className="pulsanti-griglia">
        <button
          type="button"
          className={nascoste ? 'attivo' : undefined}
          onClick={() => modifica((s) => ({ ...s, vista: { ...s.vista, fuoriNascoste: !s.vista.fuoriNascoste } }))}
        >
          {nascoste ? 'Mostra celle fuori schema' : 'Rimuovi celle fuori schema'}
        </button>
        <button type="button" onClick={() => modifica(ritaglia)} title="Toglie righe e colonne vuote ai bordi">
          Ritaglia
        </button>
      </div>
      {contatti.length === 0 ? (
        <p className="nota">Nessuna parola a contatto.</p>
      ) : (
        <div className="avvisi" role="alert">
          <p>
            {contatti.length === 1 ? 'Due parole parallele si toccano' : `${contatti.length} punti in cui parole parallele si toccano`}{' '}
            e formano sequenze di lettere non volute:
          </p>
          <ul>
            {contatti.slice(0, 8).map((p) => (
              <li key={`${p.riga},${p.colonna}`}>
                <button type="button" className="link" onClick={() => onVai(p)}>
                  riga {p.riga + 1}, colonna {p.colonna + 1}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
