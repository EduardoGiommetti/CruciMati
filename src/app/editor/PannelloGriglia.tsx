import { FONT_DISPONIBILI, LIMITI, type Schema } from '../../core/modello.ts';
import {
  aggiornaStile,
  eliminaColonna,
  eliminaRiga,
  impostaNumeroManuale,
  impostaSfondo,
  inserisciColonna,
  inserisciRiga,
  posizioniIn,
  ridimensiona,
} from '../../core/operazioni.ts';
import { numeriAutomatici } from '../../core/numerazione.ts';
import { CampoNumero } from '../componenti/CampoNumero.tsx';
import { usePreferenza } from '../componenti/usePreferenza.ts';
import { PannelloCrucintarsio } from './PannelloCrucintarsio.tsx';
import { selezione, type AzioneEditor, type StatoEditor } from './statoEditor.ts';

interface Props {
  stato: StatoEditor;
  modifica: (m: (s: Schema) => Schema, chiave?: string) => void;
  invia: (azione: AzioneEditor) => void;
}

const SFONDI = [
  { nome: 'Bianco', colore: null },
  { nome: 'Giallo', colore: '#FFF2CC' },
  { nome: 'Azzurro', colore: '#DDEBF7' },
  { nome: 'Verde', colore: '#E2EFDA' },
  { nome: 'Rosa', colore: '#FCE4EC' },
  { nome: 'Grigio', colore: '#EDEDED' },
];

export function PannelloGriglia({ stato, modifica, invia }: Props) {
  const { schema, cursore } = stato;
  const { stile } = schema;
  const cella = schema.celle[cursore.riga][cursore.colonna];
  const automatico = numeriAutomatici(schema)[cursore.riga][cursore.colonna];
  const [compresso, setCompresso] = usePreferenza('crucimati.impostazioniCompresse', false);

  if (compresso) {
    return (
      <aside className="pannello pannello-compresso" aria-label="Impostazioni">
        <button
          type="button"
          className="comprimi"
          aria-expanded={false}
          title="Mostra le impostazioni"
          onClick={() => setCompresso(false)}
        >
          <span className="freccia" aria-hidden="true">
            «
          </span>
          <span className="etichetta-verticale">Impostazioni</span>
        </button>
      </aside>
    );
  }

  return (
    <aside className="pannello" aria-label="Impostazioni">
      <button
        type="button"
        className="comprimi chiudi-pannello"
        aria-expanded={true}
        title="Riduci le impostazioni a una colonna"
        onClick={() => setCompresso(true)}
      >
        Riduci <span aria-hidden="true">»</span>
      </button>
      <section>
        <h2>Schema</h2>
        <label className="campo campo-largo">
          <span>Titolo</span>
          <input
            type="text"
            value={schema.titolo}
            onChange={(e) => modifica((s) => ({ ...s, titolo: e.target.value }), 'titolo')}
          />
        </label>
        <p className="nota">{schema.tipo === 'cruciverba' ? 'Cruciverba' : 'Crucintarsio'}</p>
      </section>

      {schema.tipo === 'crucintarsio' && (
        <PannelloCrucintarsio schema={schema} modifica={modifica} onVai={(p) => invia({ tipo: 'seleziona', p })} />
      )}

      <section>
        <h2>Griglia</h2>
        <div className="campi-affiancati">
          <CampoNumero
            etichetta="Righe"
            valore={schema.righe}
            min={LIMITI.righeMin}
            max={LIMITI.righeMax}
            onCambia={(righe) => modifica((s) => ridimensiona(s, righe, s.colonne))}
          />
          <CampoNumero
            etichetta="Colonne"
            valore={schema.colonne}
            min={LIMITI.colonneMin}
            max={LIMITI.colonneMax}
            onCambia={(colonne) => modifica((s) => ridimensiona(s, s.righe, colonne))}
          />
          <CampoNumero
            etichetta="Lato cella (mm)"
            valore={stile.latoMm}
            min={4}
            max={30}
            passo={0.5}
            onCambia={(latoMm) => modifica((s) => aggiornaStile(s, { latoMm }), 'latoMm')}
          />
          <CampoNumero
            etichetta="Spessore linee (pt)"
            valore={stile.bordoPt}
            min={0.25}
            max={4}
            passo={0.25}
            onCambia={(bordoPt) => modifica((s) => aggiornaStile(s, { bordoPt }), 'bordoPt')}
          />
          <CampoNumero
            etichetta="Lettere (pt)"
            valore={stile.letteraPt}
            min={6}
            max={48}
            onCambia={(letteraPt) => modifica((s) => aggiornaStile(s, { letteraPt }), 'letteraPt')}
          />
          <CampoNumero
            etichetta="Numerini (pt)"
            valore={stile.numeroPt}
            min={4}
            max={16}
            passo={0.5}
            onCambia={(numeroPt) => modifica((s) => aggiornaStile(s, { numeroPt }), 'numeroPt')}
          />
        </div>
        <div className="campi-affiancati">
          <label className="campo">
            <span>Font</span>
            <select value={stile.font} onChange={(e) => modifica((s) => aggiornaStile(s, { font: e.target.value }))}>
              {FONT_DISPONIBILI.map((font) => (
                <option key={font} value={font}>
                  {font}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Colore fuori schema</span>
            <input
              type="color"
              value={stile.coloreFuori}
              onChange={(e) => modifica((s) => aggiornaStile(s, { coloreFuori: e.target.value.toUpperCase() }), 'coloreFuori')}
            />
          </label>
        </div>
      </section>

      <section>
        <h2>Righe e colonne</h2>
        <p className="nota">
          Riga {cursore.riga + 1}, colonna {cursore.colonna + 1}
        </p>
        <div className="pulsanti-griglia">
          <button type="button" onClick={() => modifica((s) => inserisciRiga(s, cursore.riga))}>
            + Riga sopra
          </button>
          <button type="button" onClick={() => modifica((s) => inserisciRiga(s, cursore.riga + 1))}>
            + Riga sotto
          </button>
          <button type="button" onClick={() => modifica((s) => eliminaRiga(s, cursore.riga))}>
            − Elimina riga
          </button>
          <button type="button" onClick={() => modifica((s) => inserisciColonna(s, cursore.colonna))}>
            + Colonna a sinistra
          </button>
          <button type="button" onClick={() => modifica((s) => inserisciColonna(s, cursore.colonna + 1))}>
            + Colonna a destra
          </button>
          <button type="button" onClick={() => modifica((s) => eliminaColonna(s, cursore.colonna))}>
            − Elimina colonna
          </button>
        </div>
      </section>

      <section>
        <h2>Cella selezionata</h2>
        {cella.stato === 'bianca' ? (
          <>
            <div className="campi-affiancati">
              <label className="campo">
                <span>Numerino</span>
                <input
                  type="number"
                  min={0}
                  placeholder={automatico ? `${automatico} (auto)` : 'nessuno'}
                  value={cella.numeroManuale ?? ''}
                  onChange={(e) => {
                    const valore = e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value)));
                    modifica((s) => impostaNumeroManuale(s, cursore, valore), `numero-${cursore.riga}-${cursore.colonna}`);
                  }}
                />
              </label>
              <div className="campo">
                <span>&nbsp;</span>
                <button
                  type="button"
                  disabled={cella.numeroManuale === null}
                  onClick={() => modifica((s) => impostaNumeroManuale(s, cursore, null))}
                >
                  Automatico
                </button>
              </div>
            </div>
            <p className="nota">Vuoto = numero automatico, 0 = nessun numero.</p>
            <div className="campo campo-largo">
              <span>Sfondo</span>
              <div className="sfondi">
                {SFONDI.map((s) => (
                  <button
                    key={s.nome}
                    type="button"
                    title={s.nome}
                    aria-label={`Sfondo ${s.nome.toLowerCase()}`}
                    className={`sfondo ${cella.sfondo === s.colore ? 'attivo' : ''}`}
                    style={{ background: s.colore ?? '#fff' }}
                    onClick={() => modifica((sc) => impostaSfondo(sc, posizioniIn(selezione(stato)), s.colore))}
                  />
                ))}
              </div>
            </div>
          </>
        ) : (
          <p className="nota">
            {cella.stato === 'nera' ? 'Casella nera.' : 'Fuori schema.'}{' '}
            <button type="button" className="link" onClick={() => invia({ tipo: 'impostaStato', stato: 'bianca' })}>
              Rendila bianca
            </button>
          </p>
        )}
      </section>

      <section className="aiuto">
        <h2>Tastiera</h2>
        <ul>
          <li>Lettere, cifre e simboli: scrivono e avanzano</li>
          <li>Frecce: spostano e cambiano direzione</li>
          <li>Tab o clic sulla cella: cambia direzione</li>
          <li>
            Spazio o doppio clic: {schema.tipo === 'cruciverba' ? 'casella nera' : 'cella bianca / fuori schema'}
          </li>
          <li>Maiusc + frecce o trascinamento: selezione</li>
          <li>Ctrl+C, Ctrl+X, Ctrl+V: copia, taglia, incolla</li>
          <li>Ctrl+Z, Ctrl+Y: annulla, ripeti</li>
          <li>Ctrl+S: salva subito (salva comunque da solo)</li>
          <li>Ctrl+E: esporta in .docx o PDF</li>
        </ul>
      </section>
    </aside>
  );
}
