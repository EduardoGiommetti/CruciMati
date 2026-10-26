import { Extension } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    interlinea: {
      /** Imposta l'interlinea dei paragrafi selezionati (es. "1.5"); null la riporta al valore normale. */
      impostaInterlinea: (valore: string | null) => ReturnType;
    };
  }
}

const TIPI = ['paragraph', 'heading'];

/** Interlinea come attributo del paragrafo, così nel .docx diventa la spaziatura del paragrafo. */
export const Interlinea = Extension.create({
  name: 'interlinea',

  addGlobalAttributes() {
    return [
      {
        types: TIPI,
        attributes: {
          interlinea: {
            default: null,
            parseHTML: (elemento) => elemento.style.lineHeight || null,
            renderHTML: (attributi) => (attributi.interlinea ? { style: `line-height: ${attributi.interlinea}` } : {}),
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      impostaInterlinea:
        (valore) =>
        ({ commands }) =>
          TIPI.map((tipo) => commands.updateAttributes(tipo, { interlinea: valore })).some(Boolean),
    };
  },
});
