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

/** La sagoma del crucintarsio dell'immagine di esempio: [riga, colonna, direzione, lunghezza]. */
const SAGOMA_ESEMPIO: [number, number, 'o' | 'v', number][] = [
  [3, 2, 'v', 8], [5, 1, 'o', 10], [7, 0, 'o', 8], [5, 10, 'v', 8], [7, 10, 'o', 6], [4, 12, 'o', 7],
  [2, 14, 'v', 6], [0, 17, 'v', 5], [6, 21, 'o', 8], [5, 26, 'v', 6], [5, 28, 'v', 5], [10, 5, 'o', 23],
  [10, 5, 'v', 8], [9, 14, 'v', 4], [7, 18, 'v', 8], [9, 24, 'v', 4], [12, 1, 'o', 6], [15, 3, 'o', 5],
  [14, 7, 'v', 3], [16, 7, 'o', 5], [14, 11, 'v', 6], [18, 8, 'o', 6], [13, 13, 'o', 15], [13, 21, 'v', 6],
  [13, 27, 'v', 7], [12, 29, 'v', 6], [9, 31, 'v', 8], [15, 26, 'o', 6], [18, 20, 'o', 6],
];

function grande(): Schema {
  const righe = Array.from({ length: 20 }, () => Array(33).fill('.'));
  for (const [r, c, direzione, lunghezza] of SAGOMA_ESEMPIO) {
    for (let i = 0; i < lunghezza; i++) righe[direzione === 'v' ? r + i : r][direzione === 'o' ? c + i : c] = 'A';
  }
  const schema = schemaDa('crucintarsio', righe.map((r) => r.join('')));
  schema.titolo = 'Crucintarsio grande';
  return { ...schema, definizioni: { contenuto: definizioniPrecompilate(schema), colonne: 3 } };
}

const esempi: { nome: string; schema: Schema; contenuto: ContenutoExport; orientamento: Orientamento }[] = [
  { nome: 'grande-entrambi-orizzontale', schema: grande(), contenuto: 'entrambi', orientamento: 'orizzontale' },
  { nome: 'grande-vuoto-verticale', schema: grande(), contenuto: 'vuoto', orientamento: 'verticale' },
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
