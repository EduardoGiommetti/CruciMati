import { useEffect, useReducer, useRef, useState } from 'react';
import type { Cella, Schema } from '../../core/modello.ts';
import { copiaBlocco, incollaBlocco, svuotaBlocco } from '../../core/operazioni.ts';
import { Griglia } from './Griglia.tsx';
import { BarraStrumenti } from './BarraStrumenti.tsx';
import { PannelloGriglia } from './PannelloGriglia.tsx';
import { riduttoreEditor, selezione, statoIniziale } from './statoEditor.ts';
import { EditorDefinizioni } from '../definizioni/EditorDefinizioni.tsx';
import { DialogoEsporta } from '../esporta/DialogoEsporta.tsx';

interface Props {
  schemaIniziale: Schema;
  onCambia?: (schema: Schema) => void;
  esportazioneAperta?: boolean;
  onChiudiEsportazione?: () => void;
}

interface Appunti {
  blocco: Cella[][];
  testo: string;
}

const FRECCE: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

export function Editor({ schemaIniziale, onCambia, esportazioneAperta, onChiudiEsportazione }: Props) {
  const [stato, invia] = useReducer(riduttoreEditor, schemaIniziale, statoIniziale);
  const [zoom, setZoom] = useState(1);
  const tastiera = useRef<HTMLInputElement>(null);
  const appunti = useRef<Appunti | null>(null);
  const sel = selezione(stato);

  useEffect(() => {
    if (stato.schema !== schemaIniziale) onCambia?.(stato.schema);
  }, [stato.schema, schemaIniziale, onCambia]);

  useEffect(() => tastiera.current?.focus(), []);

  const modifica = (m: (s: Schema) => Schema, chiave?: string) => invia({ tipo: 'modifica', modifica: m, chiave });
  const focalizza = () => tastiera.current?.focus({ preventScroll: true });

  function copia(evento: React.ClipboardEvent, taglia: boolean) {
    evento.preventDefault();
    const blocco = copiaBlocco(stato.schema, sel);
    const testo = blocco.map((riga) => riga.map((c) => c.carattere || ' ').join('')).join('\n');
    appunti.current = { blocco, testo };
    evento.clipboardData.setData('text/plain', testo);
    if (taglia) modifica((s) => svuotaBlocco(s, sel));
  }

  function incolla(evento: React.ClipboardEvent) {
    evento.preventDefault();
    const testo = evento.clipboardData.getData('text/plain');
    if (appunti.current && testo === appunti.current.testo) {
      const blocco = appunti.current.blocco;
      modifica((s) => incollaBlocco(s, stato.cursore, blocco));
    } else if (testo) {
      invia({ tipo: 'scrivi', testo });
    }
  }

  function tasto(e: React.KeyboardEvent<HTMLInputElement>) {
    const ctrl = e.ctrlKey || e.metaKey;
    const tastoMinuscolo = e.key.toLowerCase();
    if (ctrl && tastoMinuscolo === 'z' && !e.shiftKey) invia({ tipo: 'annulla' });
    else if (ctrl && (tastoMinuscolo === 'y' || (tastoMinuscolo === 'z' && e.shiftKey))) invia({ tipo: 'ripeti' });
    else if (ctrl && tastoMinuscolo === 'a') invia({ tipo: 'selezionaTutto' });
    else if (ctrl) return; // copia, taglia e incolla passano dagli eventi degli appunti
    else if (FRECCE[e.key]) invia({ tipo: 'muovi', dr: FRECCE[e.key][0], dc: FRECCE[e.key][1], estendi: e.shiftKey });
    else if (e.key === 'Backspace') invia({ tipo: sel.righe * sel.colonne > 1 ? 'cancellaSelezione' : 'cancellaIndietro' });
    else if (e.key === 'Delete') invia({ tipo: 'cancellaSelezione' });
    else if (e.key === 'Tab' || e.key === 'Enter') invia({ tipo: 'alternaDirezione' });
    else if (e.key === ' ') invia({ tipo: 'spazio' });
    else if (e.key === 'Escape') invia({ tipo: 'seleziona', p: stato.cursore });
    else return;
    e.preventDefault();
  }

  return (
    <div className="editor">
      <div className="editor-centro">
        <BarraStrumenti
          stato={stato}
          zoom={zoom}
          onZoom={setZoom}
          invia={(azione) => {
            invia(azione);
            focalizza();
          }}
        />
        <div className="area-griglia" onPointerDown={() => setTimeout(focalizza)}>
          <input
            ref={tastiera}
            className="tastiera-nascosta"
            aria-label="Scrivi nella griglia"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onKeyDown={tasto}
            onChange={(e) => {
              if ((e.nativeEvent as InputEvent).isComposing) return;
              const testo = e.target.value;
              e.target.value = '';
              if (testo) invia({ tipo: 'scrivi', testo });
            }}
            onCompositionEnd={(e) => {
              const testo = e.currentTarget.value;
              e.currentTarget.value = '';
              if (testo) invia({ tipo: 'scrivi', testo });
            }}
            onCopy={(e) => copia(e, false)}
            onCut={(e) => copia(e, true)}
            onPaste={incolla}
          />
          <Griglia
            schema={stato.schema}
            zoom={zoom}
            cursore={stato.cursore}
            selezione={sel}
            direzione={stato.direzione}
            onSeleziona={(p, estendi) => {
              const sulCursore = p.riga === stato.cursore.riga && p.colonna === stato.cursore.colonna;
              if (estendi && sulCursore) return;
              if (sulCursore && !stato.ancora) invia({ tipo: 'alternaDirezione' });
              else invia({ tipo: 'seleziona', p, estendi });
            }}
            onDoppioClic={(p) => invia({ tipo: 'alternaStato', p })}
          />
        </div>
        <EditorDefinizioni
          schema={stato.schema}
          onCambia={(m) => invia({ tipo: 'modificaFuoriCronologia', modifica: m })}
        />
      </div>
      <PannelloGriglia stato={stato} modifica={modifica} invia={invia} />
      {esportazioneAperta && (
        <DialogoEsporta
          schema={stato.schema}
          onCambia={(m) => invia({ tipo: 'modificaFuoriCronologia', modifica: m })}
          onChiudi={() => {
            onChiudiEsportazione?.();
            focalizza();
          }}
        />
      )}
    </div>
  );
}
