// Genera .docx di esempio con il codice dell'app, per controllarli in OpenOffice e Google Docs:
//   node strumenti/esempi-docx.ts [cartella]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Packer } from 'docx';
import type { ContenutoExport, Orientamento, Schema } from '../src/core/modello.ts';
import { definizioniPrecompilate } from '../src/core/definizioni.ts';
import { documentoDocx } from '../src/core/docx/documento.ts';
import { schemaDa } from '../src/core/test-utili.ts';

const cartella = process.argv[2] ?? 'dati-sviluppo/esempi';
mkdirSync(cartella, { recursive: true });

const crucintarsio = schemaDa('crucintarsio', [
  '............',
  'PANNA.......',
  'E...........',
  'R......M..P.',
  'CRUCINTARSIO',
  'H......T..Ù.',
  'É......I....',
  '.......T....',
  '......FAÇADE',
  '..........É.',
  '..........J.',
  '..........À.',
]);
crucintarsio.titolo = 'Crucintarsio di prova';

const cruciverba = schemaDa('cruciverba', ['CANTO', 'A#O#L', 'RATTI', 'T#T#V', 'ARENA']);
cruciverba.titolo = 'Cruciverba di prova';
cruciverba.stile.latoMm = 15;

function conDefinizioni(schema: Schema, testi: string[]): Schema {
  const doc = definizioniPrecompilate(schema);
  let i = 0;
  for (const p of doc.content ?? []) {
    const corse = p.content ?? [];
    if (corse.length === 2) corse[1] = { type: 'text', text: ` ${testi[i++] ?? ''}` };
  }
  return { ...schema, definizioni: { contenuto: doc, colonne: 2 } };
}

const esempi: { nome: string; schema: Schema; contenuto: ContenutoExport; orientamento: Orientamento }[] = [
  {
    nome: 'crucintarsio-entrambi-verticale',
    schema: conDefinizioni(crucintarsio, [
      'Si monta sulle torte',
      'Chiede il motivo',
      'Si tempera',
      "Il segno dell'addizione",
      'Questo gioco',
      'Facciata, in francese',
      '___ vu, già visto',
    ]),
    contenuto: 'entrambi',
    orientamento: 'verticale',
  },
  {
    nome: 'cruciverba-vuoto-orizzontale',
    schema: conDefinizioni(cruciverba, [
      "Lo fa l'usignolo",
      'Grossi roditori',
      'Ci combattevano i gladiatori',
      'Si piega per fare gli origami',
      'Segue il giorno',
      'Si mette nel Martini',
    ]),
    contenuto: 'vuoto',
    orientamento: 'orizzontale',
  },
];

for (const esempio of esempi) {
  const schema: Schema = {
    ...esempio.schema,
    esportazione: { ...esempio.schema.esportazione, contenuto: esempio.contenuto },
    pagina: { ...esempio.schema.pagina, orientamento: esempio.orientamento },
  };
  const percorso = join(cartella, `${esempio.nome}.docx`);
  writeFileSync(percorso, await Packer.toBuffer(documentoDocx(schema)));
  console.log(percorso);
}
