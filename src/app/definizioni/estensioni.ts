import StarterKit from '@tiptap/starter-kit';
import { Color, FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style';
import TextAlign from '@tiptap/extension-text-align';
import { Interlinea } from './interlinea.ts';
import { NuovaColonna } from './nuovaColonna.ts';

/** Estensioni dell'editor delle definizioni, usate anche per l'anteprima di stampa. */
export const estensioniDefinizioni = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    blockquote: false,
    horizontalRule: false,
    link: false,
  }),
  TextStyle,
  Color,
  FontFamily,
  FontSize,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  Interlinea,
  NuovaColonna,
];
