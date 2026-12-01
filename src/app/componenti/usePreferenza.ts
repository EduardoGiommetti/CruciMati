import { useState } from 'react';

/** Un vero/falso ricordato nel browser, per scelte d'interfaccia che devono restare da una sessione all'altra. */
export function usePreferenza(chiave: string, iniziale: boolean): [boolean, (valore: boolean) => void] {
  const [valore, setValore] = useState(() => {
    try {
      const salvato = localStorage.getItem(chiave);
      return salvato === null ? iniziale : salvato === '1';
    } catch {
      return iniziale;
    }
  });

  function imposta(nuovo: boolean) {
    setValore(nuovo);
    try {
      localStorage.setItem(chiave, nuovo ? '1' : '0');
    } catch {
      // Senza localStorage la scelta vale solo finché la pagina resta aperta.
    }
  }

  return [valore, imposta];
}
