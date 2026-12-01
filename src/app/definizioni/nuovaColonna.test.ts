import { Editor } from '@tiptap/core';
import { afterEach, expect, test } from 'vitest';
import type { NodoRich } from '../../core/modello.ts';
import { estensioniDefinizioni } from './estensioni.ts';

const contenuto: NodoRich = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'ORIZZONTALI' }] },
    { type: 'paragraph', content: [{ type: 'text', text: '1. Mare' }] },
    { type: 'paragraph', attrs: { nuovaColonna: true }, content: [{ type: 'text', text: 'VERTICALI' }] },
    { type: 'paragraph', content: [{ type: 'text', text: '1. Fiume' }] },
  ],
};

let editor: Editor | undefined;
afterEach(() => editor?.destroy());

/** Testo dei paragrafi, con * su quelli che iniziano una nuova colonna. */
function righe(e: Editor): string[] {
  const blocchi: string[] = [];
  e.state.doc.forEach((b) => blocchi.push(`${b.attrs.nuovaColonna ? '*' : ''}${b.textContent}`));
  return blocchi;
}

/** Posizione nel documento del carattere `indice` del paragrafo `paragrafo`. */
function posizione(e: Editor, paragrafo: number, indice: number): number {
  let pos = 0;
  e.state.doc.forEach((_nodo, inizio, i) => {
    if (i === paragrafo) pos = inizio + 1 + indice;
  });
  return pos;
}

test("l'html conserva l'inizio di colonna", () => {
  editor = new Editor({ extensions: estensioniDefinizioni, content: contenuto });
  expect(editor.getHTML()).toContain('<p data-nuova-colonna="">VERTICALI</p>');
});

test('andando a capo a fine riga la riga nuova non inizia una colonna', () => {
  editor = new Editor({ extensions: estensioniDefinizioni, content: contenuto });
  editor.chain().setTextSelection(posizione(editor, 2, 9)).splitBlock().run();
  expect(righe(editor)).toEqual(['ORIZZONTALI', '1. Mare', '*VERTICALI', '', '1. Fiume']);
});

test('andando a capo prima di VERTICALI la colonna parte ancora da VERTICALI', () => {
  editor = new Editor({ extensions: estensioniDefinizioni, content: contenuto });
  editor.chain().setTextSelection(posizione(editor, 2, 0)).splitBlock().run();
  expect(righe(editor)).toEqual(['ORIZZONTALI', '1. Mare', '', '*VERTICALI', '1. Fiume']);
});

test('spezzando la riga a metà resta un solo inizio di colonna', () => {
  editor = new Editor({ extensions: estensioniDefinizioni, content: contenuto });
  editor.chain().setTextSelection(posizione(editor, 2, 5)).splitBlock().run();
  expect(righe(editor)).toEqual(['ORIZZONTALI', '1. Mare', '*VERTI', 'CALI', '1. Fiume']);
});
