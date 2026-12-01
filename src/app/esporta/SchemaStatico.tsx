import type { Schema, VistaFuori } from '../../core/modello.ts';
import { numeriVisibili } from '../../core/numerazione.ts';

interface Props {
  schema: Schema;
  latoMm: number;
  scala: number;
  conLettere: boolean;
  fuori: VistaFuori;
}

const MM_PER_PT = 25.4 / 72;

/** Lo schema come verrà stampato, in millimetri reali (per l'anteprima di pagina). */
export function SchemaStatico({ schema, latoMm, scala, conLettere, fuori }: Props) {
  const { stile } = schema;
  const tratto = stile.bordoPt * scala * MM_PER_PT;
  const numeroMm = stile.numeroPt * scala * MM_PER_PT;
  const letteraMm = stile.letteraPt * scala * MM_PER_PT;
  const larghezza = schema.colonne * latoMm + tratto;
  const altezza = schema.righe * latoMm + tratto;
  const numeri = stile.numerini ? numeriVisibili(schema) : null;

  return (
    <svg
      width={`${larghezza}mm`}
      height={`${altezza}mm`}
      viewBox={`${-tratto / 2} ${-tratto / 2} ${larghezza} ${altezza}`}
      fontFamily={stile.font}
      role="img"
      aria-label={conLettere ? 'Schema con la soluzione' : 'Schema vuoto'}
    >
      {schema.celle.flatMap((riga, r) =>
        riga.map((cella, c) => {
          if (cella.stato === 'fuori' && fuori === 'nascoste') return null;
          const x = c * latoMm;
          const y = r * latoMm;
          const fill =
            cella.stato === 'nera'
              ? stile.coloreNere
              : cella.stato === 'fuori'
                ? fuori === 'grigie'
                  ? stile.coloreFuori
                  : '#fff'
                : (cella.sfondo ?? '#fff');
          return (
            <g key={`${r},${c}`}>
              <rect x={x} y={y} width={latoMm} height={latoMm} fill={fill} stroke={stile.coloreLinee} strokeWidth={tratto} />
              {cella.stato === 'bianca' && numeri?.[r][c] != null && (
                <text x={x + 1.05} y={y + 1.2 + numeroMm * 0.8} fontSize={numeroMm} fill={stile.coloreNumerini}>
                  {numeri[r][c]}
                </text>
              )}
              {conLettere && cella.stato === 'bianca' && cella.carattere && (
                <text x={x + latoMm / 2} y={y + latoMm * 0.58 + letteraMm * 0.33} fontSize={letteraMm} textAnchor="middle" fill={cella.coloreLettera ?? stile.coloreLettere}>
                  {cella.carattere}
                </text>
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}
