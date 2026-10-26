import { useEffect, useRef, useState } from 'react';
import { LIMITI, type TipoSchema } from '../../core/modello.ts';
import { CampoNumero } from '../componenti/CampoNumero.tsx';

interface Props {
  tipo: TipoSchema;
  onCrea: (opzioni: { titolo: string; righe: number; colonne: number }) => void;
  onChiudi: () => void;
}

const MODELLI: Record<TipoSchema, { righe: number; colonne: number }[]> = {
  cruciverba: [
    { righe: 9, colonne: 9 },
    { righe: 13, colonne: 13 },
    { righe: 15, colonne: 15 },
    { righe: 13, colonne: 21 },
  ],
  crucintarsio: [
    { righe: 15, colonne: 15 },
    { righe: 20, colonne: 20 },
    { righe: 20, colonne: 30 },
    { righe: 25, colonne: 35 },
  ],
};

export function DialogoNuovo({ tipo, onCrea, onChiudi }: Props) {
  const nome = tipo === 'cruciverba' ? 'cruciverba' : 'crucintarsio';
  const [titolo, setTitolo] = useState('');
  const [dimensioni, setDimensioni] = useState(MODELLI[tipo][tipo === 'cruciverba' ? 1 : 0]);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => dialogo.current?.showModal(), []);

  return (
    <dialog ref={dialogo} className="dialogo-nuovo" onClose={onChiudi} aria-label={`Nuovo ${nome}`}>
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          onCrea({ titolo: titolo.trim() || `Nuovo ${nome}`, ...dimensioni });
        }}
      >
        <h2>Nuovo {nome}</h2>
        <label className="campo campo-largo">
          <span>Titolo</span>
          <input type="text" value={titolo} placeholder={`Nuovo ${nome}`} autoFocus onChange={(e) => setTitolo(e.target.value)} />
        </label>
        <div className="campo campo-largo">
          <span>Dimensioni</span>
          <div className="modelli">
            {MODELLI[tipo].map((m) => (
              <button
                key={`${m.righe}x${m.colonne}`}
                type="button"
                className={m.righe === dimensioni.righe && m.colonne === dimensioni.colonne ? 'attivo' : undefined}
                onClick={() => setDimensioni(m)}
              >
                {m.colonne} × {m.righe}
              </button>
            ))}
          </div>
        </div>
        <div className="campi-affiancati">
          <CampoNumero
            etichetta="Colonne"
            valore={dimensioni.colonne}
            min={LIMITI.colonneMin}
            max={LIMITI.colonneMax}
            onCambia={(colonne) => setDimensioni((d) => ({ ...d, colonne }))}
          />
          <CampoNumero
            etichetta="Righe"
            valore={dimensioni.righe}
            min={LIMITI.righeMin}
            max={LIMITI.righeMax}
            onCambia={(righe) => setDimensioni((d) => ({ ...d, righe }))}
          />
        </div>
        <p className="nota">Righe e colonne si possono cambiare anche dopo.</p>
        <div className="esporta-pulsanti">
          <button type="submit" className="primario">
            Crea
          </button>
          <button type="button" onClick={() => dialogo.current?.close()}>
            Annulla
          </button>
        </div>
      </form>
    </dialog>
  );
}
