import { memo, useRef } from 'react';
import type { Direzione, Schema } from '../../core/modello.ts';
import type { Posizione, Rettangolo } from '../../core/operazioni.ts';
import { celleDellaParola, numeriVisibili, paroleAContatto } from '../../core/numerazione.ts';

export const PX_PER_MM = 96 / 25.4;
const MM_PER_PT = 25.4 / 72;

interface Props {
  schema: Schema;
  zoom: number;
  cursore: Posizione;
  selezione: Rettangolo;
  direzione: Direzione;
  conLettere?: boolean;
  onSeleziona: (p: Posizione, estendi: boolean) => void;
  onDoppioClic: (p: Posizione) => void;
}

function GrigliaBase({ schema, zoom, cursore, selezione, direzione, conLettere = true, onSeleziona, onDoppioClic }: Props) {
  const { stile } = schema;
  const lato = stile.latoMm * PX_PER_MM * zoom;
  const tratto = Math.max(1, stile.bordoPt * MM_PER_PT * PX_PER_MM * zoom);
  const numeroPx = stile.numeroPt * MM_PER_PT * PX_PER_MM * zoom;
  const letteraPx = stile.letteraPt * MM_PER_PT * PX_PER_MM * zoom;
  const larghezza = schema.colonne * lato + tratto;
  const altezza = schema.righe * lato + tratto;
  const numeri = stile.numerini ? numeriVisibili(schema) : null;
  const parola = new Set(celleDellaParola(schema, cursore, direzione).map((p) => `${p.riga},${p.colonna}`));
  const contatti = paroleAContatto(schema);
  const trascinando = useRef(false);

  function posizioneDa(evento: React.PointerEvent<SVGSVGElement>): Posizione {
    const box = evento.currentTarget.getBoundingClientRect();
    return {
      riga: Math.floor((evento.clientY - box.top - tratto / 2) / lato),
      colonna: Math.floor((evento.clientX - box.left - tratto / 2) / lato),
    };
  }

  const inSelezione = (r: number, c: number) =>
    r >= selezione.riga && r < selezione.riga + selezione.righe && c >= selezione.colonna && c < selezione.colonna + selezione.colonne;
  const selezioneMultipla = selezione.righe > 1 || selezione.colonne > 1;

  return (
    <svg
      className="griglia"
      width={larghezza}
      height={altezza}
      viewBox={`${-tratto / 2} ${-tratto / 2} ${larghezza} ${altezza}`}
      fontFamily={stile.font}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        trascinando.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        onSeleziona(posizioneDa(e), e.shiftKey);
      }}
      onPointerMove={(e) => {
        if (trascinando.current) onSeleziona(posizioneDa(e), true);
      }}
      onPointerUp={() => {
        trascinando.current = false;
      }}
      onDoubleClick={(e) => onDoppioClic(posizioneDa(e as unknown as React.PointerEvent<SVGSVGElement>))}
    >
      {schema.celle.map((riga, r) =>
        riga.map((cella, c) => {
          const x = c * lato;
          const y = r * lato;
          const nascosta = cella.stato === 'fuori' && schema.vista.fuoriNascoste;
          const riempimento =
            cella.stato === 'nera' ? stile.coloreNere : cella.stato === 'fuori' ? stile.coloreFuori : (cella.sfondo ?? '#fff');
          return (
            <g key={`${r},${c}`}>
              {nascosta ? (
                <rect x={x} y={y} width={lato} height={lato} fill="transparent" />
              ) : (
                <rect x={x} y={y} width={lato} height={lato} fill={riempimento} stroke={stile.coloreLinee} strokeWidth={tratto} />
              )}
              {parola.has(`${r},${c}`) && !selezioneMultipla && (
                <rect x={x} y={y} width={lato} height={lato} className="evidenzia-parola" />
              )}
              {inSelezione(r, c) && selezioneMultipla && (
                <rect x={x} y={y} width={lato} height={lato} className="evidenzia-selezione" />
              )}
              {numeri?.[r][c] != null && (
                <text
                  x={x + lato * 0.07}
                  y={y + lato * 0.06 + numeroPx}
                  fontSize={numeroPx}
                  fill={stile.coloreNumerini}
                  className="numerino"
                >
                  {numeri[r][c]}
                </text>
              )}
              {conLettere && cella.stato === 'bianca' && cella.carattere && (
                <text
                  x={x + lato / 2}
                  y={y + lato * 0.56 + letteraPx * 0.36}
                  fontSize={letteraPx}
                  textAnchor="middle"
                  fill={cella.coloreLettera ?? stile.coloreLettere}
                  className="lettera"
                >
                  {cella.carattere}
                </text>
              )}
            </g>
          );
        }),
      )}
      {contatti.map((p) => (
        <rect
          key={`contatto-${p.riga},${p.colonna}`}
          x={p.colonna * lato}
          y={p.riga * lato}
          width={lato * 2}
          height={lato * 2}
          className="avviso-contatto"
        />
      ))}
      <rect
        x={cursore.colonna * lato}
        y={cursore.riga * lato}
        width={lato}
        height={lato}
        className="cursore"
        strokeWidth={Math.max(2, tratto * 2)}
      />
    </svg>
  );
}

export const Griglia = memo(GrigliaBase);
