import { useCallback, useEffect, useRef, useState } from 'react';
import type { Schema } from '../../core/modello.ts';
import { salvaSchema } from '../api.ts';

export type StatoSalvataggio = 'salvato' | 'in-attesa' | 'salvataggio' | 'errore';

const ATTESA_MS = 700;

/**
 * Salva lo schema poco dopo ogni modifica. Prima di chiudere la pagina o lasciare l'editor
 * salva subito quello che è ancora in attesa.
 */
export function useSalvataggio() {
  const [stato, setStato] = useState<StatoSalvataggio>('salvato');
  const daSalvare = useRef<Schema | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const salvaOra = useCallback(async (keepalive = false) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const schema = daSalvare.current;
    if (!schema) return;
    daSalvare.current = null;
    setStato('salvataggio');
    try {
      await salvaSchema(schema, keepalive);
      setStato(daSalvare.current ? 'in-attesa' : 'salvato');
    } catch {
      // Riprova al prossimo cambiamento o alla prossima chiamata.
      daSalvare.current ??= schema;
      setStato('errore');
    }
  }, []);

  const programma = useCallback(
    (schema: Schema) => {
      daSalvare.current = { ...schema, modificato: new Date().toISOString() };
      setStato('in-attesa');
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void salvaOra(), ATTESA_MS);
    },
    [salvaOra],
  );

  useEffect(() => {
    const primaDiChiudere = () => void salvaOra(true);
    window.addEventListener('pagehide', primaDiChiudere);
    return () => {
      window.removeEventListener('pagehide', primaDiChiudere);
      void salvaOra();
    };
  }, [salvaOra]);

  return { stato, programma, salvaOra };
}
