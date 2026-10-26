import { Resvg } from '@resvg/resvg-js';
import type { Schema } from './schema.ts';
import { eVisibile, riempimento, type StileGriglia } from './stile.ts';

const MM_PER_PT = 25.4 / 72;

export interface ImmagineSchema {
  svg: string;
  larghezzaMm: number;
  altezzaMm: number;
}

function escapeXml(testo: string): string {
  return testo.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Schema come SVG in millimetri, con un margine pari a un bordo per non tagliare le linee esterne. */
export function svgSchema(schema: Schema, stile: StileGriglia): ImmagineSchema {
  const l = stile.latoMm;
  const tratto = stile.bordoPt * MM_PER_PT;
  const numeroMm = stile.numeroPt * MM_PER_PT;
  const letteraMm = stile.letteraPt * MM_PER_PT;
  const larghezzaMm = schema.colonne * l + 2 * tratto;
  const altezzaMm = schema.righe * l + 2 * tratto;
  const parti: string[] = [];

  schema.celle.forEach((riga, r) =>
    riga.forEach((cella, c) => {
      if (!eVisibile(cella, stile)) return;
      const x = c * l;
      const y = r * l;
      const fill = riempimento(cella, stile);
      parti.push(
        `<rect x="${x}" y="${y}" width="${l}" height="${l}" fill="${fill ? `#${fill}` : '#FFFFFF'}" stroke="#000000" stroke-width="${tratto}"/>`,
      );
      if (cella.stato !== 'bianca') return;
      if (cella.numero) {
        parti.push(
          `<text x="${x + 0.7}" y="${y + 0.5 + numeroMm}" font-size="${numeroMm}">${cella.numero}</text>`,
        );
      }
      if (stile.conLettere && cella.carattere) {
        parti.push(
          `<text x="${x + l / 2}" y="${y + l * 0.55 + letteraMm * 0.36}" font-size="${letteraMm}" text-anchor="middle">${escapeXml(cella.carattere)}</text>`,
        );
      }
    }),
  );

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${larghezzaMm}mm" height="${altezzaMm}mm"`,
    ` viewBox="${-tratto} ${-tratto} ${larghezzaMm} ${altezzaMm}" font-family="${stile.font}">`,
    ...parti,
    '</svg>',
  ].join('');
  return { svg, larghezzaMm, altezzaMm };
}

export function pngDaSvg(immagine: ImmagineSchema, dpi: number): Buffer {
  const resvg = new Resvg(immagine.svg, {
    fitTo: { mode: 'width', value: Math.round((immagine.larghezzaMm / 25.4) * dpi) },
    font: { loadSystemFonts: true, defaultFontFamily: 'Arial' },
    background: '#FFFFFF00',
  });
  return resvg.render().asPng();
}
