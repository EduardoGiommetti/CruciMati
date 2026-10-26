interface Props {
  sagoma: string[];
  dimensione?: number;
}

/** Righe e colonne occupate da celle bianche o nere; tutta la griglia se è vuota. */
function areaOccupata(sagoma: string[]) {
  let alto = Infinity;
  let basso = -1;
  let sinistra = Infinity;
  let destra = -1;
  sagoma.forEach((riga, r) =>
    Array.from(riga).forEach((segno, c) => {
      if (segno === '.') return;
      alto = Math.min(alto, r);
      basso = Math.max(basso, r);
      sinistra = Math.min(sinistra, c);
      destra = Math.max(destra, c);
    }),
  );
  if (basso < 0) return null;
  return { alto, sinistra, righe: basso - alto + 1, colonne: destra - sinistra + 1 };
}

/** Miniatura della griglia ritagliata sulla parte occupata: bianche con bordo, nere piene, fuori schema assenti. */
export function Anteprima({ sagoma, dimensione = 120 }: Props) {
  const area = areaOccupata(sagoma);
  if (!area) {
    return (
      <svg className="anteprima" width={dimensione} height={dimensione} aria-hidden="true">
        <rect x={1} y={1} width={dimensione - 2} height={dimensione - 2} fill="none" stroke="#bbb" strokeDasharray="4 4" />
      </svg>
    );
  }
  const lato = dimensione / Math.max(area.righe, area.colonne, 5);
  const scostamentoX = (dimensione - area.colonne * lato) / 2;
  const scostamentoY = (dimensione - area.righe * lato) / 2;
  return (
    <svg className="anteprima" width={dimensione} height={dimensione} aria-hidden="true">
      <g transform={`translate(${scostamentoX} ${scostamentoY})`}>
        {sagoma.slice(area.alto, area.alto + area.righe).flatMap((riga, r) =>
          Array.from(riga)
            .slice(area.sinistra, area.sinistra + area.colonne)
            .map((segno, c) =>
              segno === '.' ? null : (
                <rect
                  key={`${r},${c}`}
                  x={c * lato}
                  y={r * lato}
                  width={lato}
                  height={lato}
                  fill={segno === '#' ? '#000' : '#fff'}
                  stroke="#555"
                  strokeWidth={Math.min(1, lato / 8)}
                />
              ),
            ),
        )}
      </g>
    </svg>
  );
}
