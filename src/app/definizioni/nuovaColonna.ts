import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { Node as NodoPm } from '@tiptap/pm/model';
import { eRigaVerticali } from '../../core/definizioni.ts';

/**
 * Paragrafo che parte in cima alla colonna successiva (es. la riga "VERTICALI" quando
 * orizzontali e verticali stanno in due colonne). Nel .docx diventa un salto di colonna.
 */
export const NuovaColonna = Extension.create({
  name: 'nuovaColonna',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          nuovaColonna: {
            default: null,
            // Andando a capo a fine riga, la riga nuova non deve iniziare un'altra colonna.
            keepOnSplit: false,
            parseHTML: (elemento) => (elemento.hasAttribute('data-nuova-colonna') ? true : null),
            renderHTML: (attributi) => (attributi.nuovaColonna ? { 'data-nuova-colonna': '' } : {}),
          },
        },
      },
    ];
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('nuovaColonnaUnica'),
        // Andando a capo a metà riga l'editor copia gli attributi su tutte e due le parti: resta
        // una sola riga che inizia la colonna, quella "VERTICALI" se c'è, altrimenti la prima.
        appendTransaction: (transazioni, _prima, stato) => {
          if (!transazioni.some((t) => t.docChanged)) return null;
          const segnati: { pos: number; nodo: NodoPm }[] = [];
          stato.doc.forEach((nodo, pos) => {
            if (nodo.attrs.nuovaColonna) segnati.push({ pos, nodo });
          });
          if (segnati.length < 2) return null;
          const tenuto = segnati.find((b) => eRigaVerticali(b.nodo.textContent)) ?? segnati[0];
          const tr = stato.tr;
          for (const b of segnati) {
            if (b !== tenuto) tr.setNodeMarkup(b.pos, undefined, { ...b.nodo.attrs, nuovaColonna: null });
          }
          return tr;
        },
      }),
    ];
  },
});
