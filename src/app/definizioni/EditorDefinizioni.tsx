import { useEffect, useRef } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor as EditorTiptap } from '@tiptap/react';
import { FONT_DISPONIBILI, type NodoRich, type Schema } from '../../core/modello.ts';
import {
  definizioniPrecompilate,
  definizioniVuote,
  dividiOrizzontaliVerticali,
  divisoInColonne,
  togliDivisione,
} from '../../core/definizioni.ts';
import { estensioniDefinizioni } from './estensioni.ts';
import { usePreferenza } from '../componenti/usePreferenza.ts';

interface Props {
  schema: Schema;
  /** Cambia le definizioni senza passare dalla cronologia della griglia: il testo ha il suo annulla. */
  onCambia: (m: (s: Schema) => Schema) => void;
}

const DIMENSIONI = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24];
const INTERLINEE = ['1', '1.15', '1.5', '2'];
const ALLINEAMENTI = [
  { valore: 'left', etichetta: '⯇', titolo: 'Allinea a sinistra' },
  { valore: 'center', etichetta: '≡', titolo: 'Centra' },
  { valore: 'right', etichetta: '⯈', titolo: 'Allinea a destra' },
  { valore: 'justify', etichetta: '☰', titolo: 'Giustifica' },
];

export function EditorDefinizioni({ schema, onCambia }: Props) {
  const contenuto = schema.definizioni.contenuto;
  const ultimoEmesso = useRef<NodoRich | null>(contenuto);
  const [compresso, setCompresso] = usePreferenza('crucimati.definizioniCompresse', false);

  const editor = useEditor({
    extensions: estensioniDefinizioni,
    content: contenuto ?? '',
    editorProps: { attributes: { class: 'testo-definizioni', 'aria-label': 'Definizioni' } },
    onUpdate: ({ editor }) => {
      const json = editor.getJSON() as NodoRich;
      ultimoEmesso.current = json;
      onCambia((s) => ({ ...s, definizioni: { ...s.definizioni, contenuto: json } }));
    },
  });

  // Se le definizioni cambiano da fuori (precompilazione, apertura di un altro schema) si aggiorna l'editor.
  useEffect(() => {
    if (!editor || contenuto === ultimoEmesso.current) return;
    ultimoEmesso.current = contenuto;
    editor.commands.setContent(contenuto ?? '', { emitUpdate: false });
  }, [editor, contenuto]);

  const diviso = divisoInColonne(contenuto);

  function precompila() {
    if (!definizioniVuote(contenuto) && !window.confirm('Sostituire le definizioni scritte con un elenco nuovo preso dai numerini?')) {
      return;
    }
    const nuovo = definizioniPrecompilate(schema);
    // Se orizzontali e verticali erano divise in due colonne, l'elenco nuovo resta diviso.
    editor?.commands.setContent((diviso && dividiOrizzontaliVerticali(nuovo)) || nuovo);
  }

  function dividiColonne() {
    if (!editor) return;
    const attuale = editor.getJSON() as NodoRich;
    if (diviso) {
      editor.commands.setContent(togliDivisione(attuale));
      return;
    }
    const nuovo = dividiOrizzontaliVerticali(attuale);
    if (!nuovo) {
      window.alert('Nelle definizioni manca la riga "VERTICALI". Usa prima "Precompila dai numerini" o scrivila a mano.');
      return;
    }
    if (schema.definizioni.colonne !== 2) onCambia((s) => ({ ...s, definizioni: { ...s.definizioni, colonne: 2 } }));
    editor.commands.setContent(nuovo);
  }

  return (
    <section className="definizioni" aria-label="Editor delle definizioni">
      <div className="definizioni-testata">
        <h2>
          <button
            type="button"
            className="comprimi"
            aria-expanded={!compresso}
            aria-controls="corpo-definizioni"
            title={compresso ? 'Mostra le definizioni' : 'Riduci le definizioni a una riga'}
            onClick={() => setCompresso(!compresso)}
          >
            <span className="freccia" aria-hidden="true">
              {compresso ? '▸' : '▾'}
            </span>
            Definizioni
          </button>
        </h2>
        <div className="definizioni-azioni" hidden={compresso}>
          {schema.tipo === 'crucintarsio' && (
            <button
              type="button"
              className={diviso ? 'attivo' : undefined}
              aria-pressed={diviso}
              onClick={dividiColonne}
              title={
                diviso
                  ? 'Il testo torna a scorrere da una colonna all\'altra'
                  : 'Due colonne: le orizzontali nella prima, le verticali nella seconda'
              }
            >
              Orizzontali | Verticali
            </button>
          )}
          <button type="button" onClick={precompila} title="Crea l'elenco dei numeri presi dalla griglia">
            Precompila dai numerini
          </button>
        </div>
      </div>
      {/* Da compresso l'editor resta montato: testo, cursore e annulla non si perdono. */}
      <div id="corpo-definizioni" hidden={compresso}>
        {editor && <BarraTesto editor={editor} schema={schema} onCambia={onCambia} />}
        <div className={`foglio colonne-${schema.definizioni.colonne}`}>
          <EditorContent editor={editor} />
        </div>
      </div>
    </section>
  );
}

function BarraTesto({ editor, schema, onCambia }: Props & { editor: EditorTiptap }) {
  const attivi = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      grassetto: e.isActive('bold'),
      corsivo: e.isActive('italic'),
      sottolineato: e.isActive('underline'),
      puntato: e.isActive('bulletList'),
      numerato: e.isActive('orderedList'),
      font: (e.getAttributes('textStyle').fontFamily as string | undefined) ?? '',
      dimensione: (e.getAttributes('textStyle').fontSize as string | undefined) ?? '',
      colore: (e.getAttributes('textStyle').color as string | undefined) ?? '#000000',
      allineamento: ALLINEAMENTI.find((a) => e.isActive({ textAlign: a.valore }))?.valore ?? 'left',
      interlinea: (e.getAttributes('paragraph').interlinea as string | null) ?? '',
      stile: e.isActive('heading', { level: 2 }) ? 'h2' : e.isActive('heading', { level: 3 }) ? 'h3' : 'p',
    }),
  });
  const catena = () => editor.chain().focus();

  return (
    <div className="barra-testo" role="toolbar" aria-label="Formattazione delle definizioni">
      <select
        aria-label="Stile paragrafo"
        value={attivi.stile}
        onChange={(e) => {
          const v = e.target.value;
          if (v === 'p') catena().setParagraph().run();
          else catena().setHeading({ level: v === 'h2' ? 2 : 3 }).run();
        }}
      >
        <option value="p">Testo</option>
        <option value="h2">Titolo</option>
        <option value="h3">Sottotitolo</option>
      </select>
      <select
        aria-label="Font"
        value={attivi.font}
        onChange={(e) => (e.target.value ? catena().setFontFamily(e.target.value).run() : catena().unsetFontFamily().run())}
      >
        <option value="">Font predefinito</option>
        {FONT_DISPONIBILI.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>
      <select
        aria-label="Dimensione"
        value={attivi.dimensione}
        onChange={(e) => (e.target.value ? catena().setFontSize(e.target.value).run() : catena().unsetFontSize().run())}
      >
        <option value="">11 pt</option>
        {DIMENSIONI.filter((d) => d !== 11).map((d) => (
          <option key={d} value={`${d}pt`}>
            {d} pt
          </option>
        ))}
      </select>
      <span className="separatore" />
      <button type="button" className={attivi.grassetto ? 'attivo' : undefined} onClick={() => catena().toggleBold().run()} title="Grassetto (Ctrl+B)">
        <b>G</b>
      </button>
      <button type="button" className={attivi.corsivo ? 'attivo' : undefined} onClick={() => catena().toggleItalic().run()} title="Corsivo (Ctrl+I)">
        <i>C</i>
      </button>
      <button
        type="button"
        className={attivi.sottolineato ? 'attivo' : undefined}
        onClick={() => catena().toggleUnderline().run()}
        title="Sottolineato (Ctrl+U)"
      >
        <u>S</u>
      </button>
      <input
        type="color"
        aria-label="Colore del testo"
        value={attivi.colore.startsWith('#') ? attivi.colore : '#000000'}
        onChange={(e) => catena().setColor(e.target.value).run()}
      />
      <span className="separatore" />
      <button type="button" className={attivi.puntato ? 'attivo' : undefined} onClick={() => catena().toggleBulletList().run()} title="Elenco puntato">
        • Elenco
      </button>
      <button type="button" className={attivi.numerato ? 'attivo' : undefined} onClick={() => catena().toggleOrderedList().run()} title="Elenco numerato">
        1. Elenco
      </button>
      <span className="separatore" />
      {ALLINEAMENTI.map((a) => (
        <button
          key={a.valore}
          type="button"
          className={attivi.allineamento === a.valore ? 'attivo' : undefined}
          onClick={() => catena().setTextAlign(a.valore).run()}
          title={a.titolo}
          aria-label={a.titolo}
        >
          {a.etichetta}
        </button>
      ))}
      <select
        aria-label="Interlinea"
        value={attivi.interlinea}
        onChange={(e) => catena().impostaInterlinea(e.target.value || null).run()}
      >
        <option value="">Interlinea</option>
        {INTERLINEE.map((i) => (
          <option key={i} value={i}>
            {i.replace('.', ',')}
          </option>
        ))}
      </select>
      <span className="separatore" />
      <label className="colonne">
        Colonne
        <select
          value={schema.definizioni.colonne}
          onChange={(e) => {
            const colonne = Number(e.target.value) as 1 | 2 | 3;
            onCambia((s) => ({ ...s, definizioni: { ...s.definizioni, colonne } }));
          }}
        >
          <option value={1}>1</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
        </select>
      </label>
    </div>
  );
}
