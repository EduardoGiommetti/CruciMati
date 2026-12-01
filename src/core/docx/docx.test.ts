// @vitest-environment node
import { Packer } from 'docx';
import JSZip from 'jszip';
import { describe, expect, test } from 'vitest';
import type { NodoRich, Schema } from '../modello.ts';
import { definizioniPrecompilate, dividiOrizzontaliVerticali } from '../definizioni.ts';
import { schemaDa } from '../test-utili.ts';
import { documentoDocx } from './documento.ts';
import { misurePagina } from './pagina.ts';

async function xmlDi(schema: Schema): Promise<string> {
  const zip = await JSZip.loadAsync(await Packer.toBuffer(documentoDocx(schema)));
  return zip.file('word/document.xml')!.async('string');
}

function testi(xml: string): string[] {
  return Array.from(xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g), (m) => m[1]);
}

const crucintarsio = () => {
  const schema = schemaDa('crucintarsio', ['PANNA', 'E....', 'R....', 'C....', 'H....', 'É....']);
  schema.titolo = 'Prova';
  return schema;
};

describe('documento .docx', () => {
  test('lo schema vuoto ha i numerini ma non le lettere', async () => {
    const schema = { ...crucintarsio(), esportazione: { contenuto: 'vuoto' as const, fuori: 'nascoste' as const, titoli: true } };
    const parole = testi(await xmlDi(schema));
    expect(parole).toContain('Prova');
    expect(parole).toContain('1');
    expect(parole).not.toContain('P');
  });

  test('senza numerini lo schema esportato non ha numeri', async () => {
    const base = crucintarsio();
    const schema: Schema = {
      ...base,
      stile: { ...base.stile, numerini: false },
      esportazione: { contenuto: 'vuoto', fuori: 'nascoste', titoli: true },
    };
    expect(testi(await xmlDi(schema))).not.toContain('1');
  });

  test('lettere, numerini e linee usano i colori scelti', async () => {
    const base = crucintarsio();
    const schema: Schema = {
      ...base,
      stile: { ...base.stile, coloreLettere: '#C00000', coloreNumerini: '#0070C0', coloreLinee: '#00B050' },
      esportazione: { contenuto: 'soluzione', fuori: 'nascoste', titoli: true },
    };
    const xml = await xmlDi(schema);
    expect(xml).toMatch(/<w:color w:val="C00000"\/>.*<w:t[^>]*>P<\/w:t>/s);
    expect(xml).toMatch(/<w:color w:val="0070C0"\/>.*<w:t[^>]*>1<\/w:t>/s);
    expect(xml).toContain('w:color="00B050"');
    expect(xml).not.toContain('w:color="000000"');
  });

  test('una lettera con il suo colore lo tiene, le altre usano quello dello schema', async () => {
    const base = crucintarsio();
    base.celle[0][1] = { ...base.celle[0][1], coloreLettera: '#ED7D31' };
    const schema: Schema = {
      ...base,
      stile: { ...base.stile, coloreLettere: '#0070C0' },
      esportazione: { contenuto: 'soluzione', fuori: 'nascoste', titoli: true },
    };
    const xml = await xmlDi(schema);
    expect(xml).toMatch(/<w:color w:val="ED7D31"\/>(?:(?!<w:t[ >]).)*<w:t[^>]*>A<\/w:t>/s);
    expect(xml).toMatch(/<w:color w:val="0070C0"\/>(?:(?!<w:t[ >]).)*<w:t[^>]*>P<\/w:t>/s);
  });

  test('con "entrambi" ci sono schema vuoto, soluzione e definizioni su pagine diverse', async () => {
    const schema: Schema = {
      ...crucintarsio(),
      esportazione: { contenuto: 'entrambi', fuori: 'nascoste', titoli: true },
      definizioni: {
        colonne: 3,
        contenuto: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Si monta sulle torte' }] }] },
      },
    };
    const xml = await xmlDi(schema);
    const parole = testi(xml);
    expect(parole).toEqual(expect.arrayContaining(['Prova', 'Prova – soluzione', 'É', 'Si monta sulle torte']));
    expect(xml).toContain('<w:pageBreakBefore/>');
    expect(xml).toMatch(/<w:type w:val="nextPage"\/>.*<w:cols w:space="567" w:num="3"\/>/);
  });

  test('senza titoli le pagine non hanno il nome dello schema ma la soluzione resta su una pagina nuova', async () => {
    const schema: Schema = { ...crucintarsio(), esportazione: { contenuto: 'entrambi', fuori: 'nascoste', titoli: false } };
    const xml = await xmlDi(schema);
    const parole = testi(xml);
    expect(parole).not.toContain('Prova');
    expect(parole).not.toContain('Prova – soluzione');
    expect(xml).toContain('<w:pageBreakBefore/>');
  });

  test('senza titoli lo spazio del titolo va allo schema', () => {
    // 60 righe non entrano in A4 a 10 mm: l'altezza disponibile decide il lato della cella.
    const grande = { ...crucintarsio(), righe: 60 };
    const conTitoli = misurePagina({ ...grande, esportazione: { ...grande.esportazione, titoli: true } });
    const senzaTitoli = misurePagina({ ...grande, esportazione: { ...grande.esportazione, titoli: false } });
    expect(senzaTitoli.latoMm).toBeGreaterThan(conTitoli.latoMm);
  });

  test('le celle fuori schema nascoste non hanno bordi, quelle grigie sì', async () => {
    const nascoste = await xmlDi({ ...crucintarsio(), esportazione: { contenuto: 'vuoto', fuori: 'nascoste', titoli: true } });
    const grigie = await xmlDi({ ...crucintarsio(), esportazione: { contenuto: 'vuoto', fuori: 'grigie', titoli: true } });
    expect(nascoste).toContain('w:val="nil"');
    expect(nascoste).not.toContain('w:fill="D9D9D9"');
    expect(grigie).toContain('w:fill="D9D9D9"');
  });

  test('la fine della sezione dello schema sta in un paragrafo vuoto, non nella tabella', async () => {
    const xml = await xmlDi(crucintarsio());
    const primaSezione = xml.slice(0, xml.indexOf('<w:sectPr'));
    expect(primaSezione.lastIndexOf('</w:tbl>')).toBeLessThan(primaSezione.lastIndexOf('<w:p>'));
  });

  test('i margini del numerino sono anche sulla tabella, per Google Docs', async () => {
    const xml = await xmlDi(crucintarsio());
    expect(xml).toMatch(/<w:tblCellMar><w:top w:type="dxa" w:w="70"\/>/);
  });

  test('converte grassetto, colore, dimensione ed elenchi numerati', async () => {
    const contenuto: NodoRich = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          attrs: { textAlign: 'center', interlinea: '1.5' },
          content: [
            { type: 'text', text: 'ORIZZONTALI', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' rosso', marks: [{ type: 'textStyle', attrs: { color: '#cc0000', fontSize: '14pt' } }] },
          ],
        },
        {
          type: 'orderedList',
          content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'primo' }] }] }],
        },
      ],
    };
    const xml = await xmlDi({ ...crucintarsio(), definizioni: { contenuto, colonne: 1 } });
    expect(xml).toContain('<w:jc w:val="center"/>');
    expect(xml).toContain('w:line="360"');
    expect(xml).toMatch(/<w:b\/>.*ORIZZONTALI/);
    expect(xml).toMatch(/<w:color w:val="CC0000"\/>.*<w:sz w:val="28"\/>.* rosso/);
    expect(xml).toMatch(/<w:numPr><w:ilvl w:val="0"\/><w:numId w:val="\d+"\/><\/w:numPr>.*primo/);
  });

  test('le definizioni precompilate del crucintarsio escono come elenchi puntati', async () => {
    const schema = crucintarsio();
    const xml = await xmlDi({ ...schema, definizioni: { contenuto: definizioniPrecompilate(schema), colonne: 1 } });
    const zip = await JSZip.loadAsync(await Packer.toBuffer(documentoDocx(schema)));
    const numerazioni = await zip.file('word/numbering.xml')!.async('string');
    expect(numerazioni).toContain('<w:lvlText w:val="•"/>');
    expect(testi(xml)).toEqual(expect.arrayContaining(['ORIZZONTALI', 'VERTICALI', '1.']));
    // Le due voci "1." (PANNA e PERCHÉ) sono punti di un elenco.
    const paragrafi = xml.match(/<w:p>.*?<\/w:p>/g) ?? [];
    const voci = paragrafi.filter((p) => p.includes('<w:numPr>') && testi(p).includes('1.'));
    expect(voci).toHaveLength(2);
  });

  test('le verticali divise iniziano la seconda colonna con un salto di colonna', async () => {
    const schema = crucintarsio();
    const contenuto = dividiOrizzontaliVerticali(definizioniPrecompilate(schema));
    const xml = await xmlDi({ ...schema, definizioni: { contenuto, colonne: 2 } });
    expect(xml).toContain('<w:cols w:space="567" w:num="2"');
    expect(xml.match(/<w:br w:type="column"\/>/g)).toHaveLength(1);
    expect(xml).toMatch(/<w:br w:type="column"\/>(?:(?!<\/w:p>).)*VERTICALI/);
  });

  test('con una sola colonna il salto di colonna non viene scritto', async () => {
    const schema = crucintarsio();
    const contenuto = dividiOrizzontaliVerticali(definizioniPrecompilate(schema));
    const xml = await xmlDi({ ...schema, definizioni: { contenuto, colonne: 1 } });
    expect(xml).not.toContain('w:type="column"');
  });
});

describe('misure della pagina', () => {
  test('uno schema che entra nella pagina resta alle dimensioni scelte', () => {
    expect(misurePagina(crucintarsio()).scala).toBe(1);
  });

  test('uno schema troppo largo viene rimpicciolito', () => {
    const schema = schemaDa('cruciverba', [Array(30).fill('_').join(''), Array(30).fill('_').join('')]);
    const misure = misurePagina(schema);
    expect(misure.latoMm * 30).toBeLessThanOrEqual(misure.utileLarghezzaMm);
    expect(misure.scala).toBeLessThan(1);
  });

  test('in orizzontale la pagina è più larga che alta', () => {
    const schema = crucintarsio();
    schema.pagina.orientamento = 'orizzontale';
    expect(misurePagina(schema).paginaLarghezzaMm).toBe(297);
  });
});
