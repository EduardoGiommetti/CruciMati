import { useEffect, useState } from 'react';

interface Props {
  etichetta: string;
  valore: number;
  min: number;
  max: number;
  passo?: number;
  onCambia: (valore: number) => void;
}

/**
 * Campo numerico che applica il valore solo quando è completo (Invio, uscita dal campo o frecce):
 * così scrivere "15" non passa per un temporaneo "1" che taglierebbe la griglia.
 */
export function CampoNumero({ etichetta, valore, min, max, passo = 1, onCambia }: Props) {
  const [testo, setTesto] = useState(String(valore));

  useEffect(() => setTesto(String(valore)), [valore]);

  function conferma(grezzo: string) {
    const numero = Number(grezzo.replace(',', '.'));
    if (!Number.isFinite(numero) || grezzo.trim() === '') {
      setTesto(String(valore));
      return;
    }
    const limitato = Math.min(max, Math.max(min, numero));
    setTesto(String(limitato));
    if (limitato !== valore) onCambia(limitato);
  }

  return (
    <label className="campo">
      <span>{etichetta}</span>
      <input
        type="number"
        value={testo}
        min={min}
        max={max}
        step={passo}
        onChange={(e) => {
          setTesto(e.target.value);
          // Le frecce del campo (e la rotella) cambiano di un passo: si applica subito.
          const tipo = (e.nativeEvent as InputEvent).inputType ?? '';
          const digitato = tipo.startsWith('insert') || tipo.startsWith('delete');
          if (!digitato || tipo === 'insertReplacementText') conferma(e.target.value);
        }}
        onBlur={(e) => conferma(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') conferma(e.currentTarget.value);
        }}
      />
    </label>
  );
}
