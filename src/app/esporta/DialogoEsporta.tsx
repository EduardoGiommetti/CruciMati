import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { generateHTML } from '@tiptap/core';
import { Packer } from 'docx';
import type { ContenutoExport, Orientamento, Schema, VistaFuori } from '../../core/modello.ts';
import { documentoDocx } from '../../core/docx/documento.ts';
import { misurePagina } from '../../core/docx/pagina.ts';
import { definizioniVuote } from '../../core/definizioni.ts';
import { nomeFile, scaricaFile } from '../api.ts';
import { CampoNumero } from '../componenti/CampoNumero.tsx';
import { estensioniDefinizioni } from '../definizioni/estensioni.ts';
import { SchemaStatico } from './SchemaStatico.tsx';

interface Props {
  schema: Schema;
  onCambia: (m: (s: Schema) => Schema) => void;
  onChiudi: () => void;
}

function Scelta<T extends string>({
  nome,
  valore,
  opzioni,
  onCambia,
}: {
  nome: string;
  valore: T;
  opzioni: { valore: T; etichetta: string }[];
  onCambia: (v: T) => void;
}) {
  return (
    <fieldset className="scelta-gruppo">
      <legend>{nome}</legend>
      {opzioni.map((o) => (
        <label key={o.valore}>
          <input type="radio" name={nome} checked={valore === o.valore} onChange={() => onCambia(o.valore)} />
          {o.etichetta}
        </label>
      ))}
    </fieldset>
  );
}

export function DialogoEsporta({ schema, onCambia, onChiudi }: Props) {
  const [errore, setErrore] = useState<string | null>(null);
  const [inCorso, setInCorso] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const misure = misurePagina(schema);
  const { contenuto, fuori } = schema.esportazione;
  const haFuori = schema.celle.some((riga) => riga.some((c) => c.stato === 'fuori'));
  const conDefinizioni = !definizioniVuote(schema.definizioni.contenuto);

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);

  const htmlDefinizioni = useMemo(
    () => (schema.definizioni.contenuto ? generateHTML(schema.definizioni.contenuto, estensioniDefinizioni) : ''),
    [schema.definizioni.contenuto],
  );

  const esportazione = (parziale: Partial<Schema['esportazione']>) =>
    onCambia((s) => ({ ...s, esportazione: { ...s.esportazione, ...parziale } }));
  const pagina = (parziale: Partial<Schema['pagina']>) => onCambia((s) => ({ ...s, pagina: { ...s.pagina, ...parziale } }));

  const suffisso = contenuto === 'vuoto' ? '' : contenuto === 'soluzione' ? ' - soluzione' : ' - con soluzione';
  const nome = (estensione: string) => nomeFile(`${schema.titolo || 'schema'}${suffisso}`, estensione);

  async function scarica() {
    setInCorso(true);
    try {
      const blob = await Packer.toBlob(documentoDocx(schema));
      scaricaFile(blob, nome('docx'));
      setErrore(null);
    } catch (e) {
      setErrore(`Non sono riuscito a creare il file: ${(e as Error).message}`);
    } finally {
      setInCorso(false);
    }
  }

  /**
   * Stampa le pagine dell'anteprima: per avere il PDF si sceglie "Salva come PDF" come stampante.
   * Il browser propone come nome del file il titolo della pagina, quindi per la stampa diventa
   * il nome dello schema. window.print() aspetta che la finestra di stampa si chiuda.
   */
  function stampa() {
    const titoloPagina = document.title;
    document.title = nome('pdf').replace(/.pdf$/, '');
    try {
      window.print();
    } finally {
      document.title = titoloPagina;
    }
  }

  const conTitoli = schema.esportazione.titoli;
  const titolo = conTitoli ? schema.titolo.trim() : '';
  const griglia = (conLettere: boolean) => (
    <SchemaStatico schema={schema} latoMm={misure.latoMm} scala={misure.scala} conLettere={conLettere} fuori={fuori} />
  );
  const definizioni = conDefinizioni && (
    <div className={`anteprima-definizioni colonne-${schema.definizioni.colonne}`} dangerouslySetInnerHTML={{ __html: htmlDefinizioni }} />
  );
  const stilePagina = {
    width: `${misure.paginaLarghezzaMm}mm`,
    height: `${misure.paginaAltezzaMm}mm`,
    padding: `${schema.pagina.margineMm}mm`,
  };

  const pagine =
    contenuto === 'entrambi'
      ? [
          <>
            {titolo && <h3>{titolo}</h3>}
            {griglia(false)}
          </>,
          <>
            {conTitoli && <h3>{titolo || 'Schema'} – soluzione</h3>}
            {griglia(true)}
          </>,
          ...(conDefinizioni ? [definizioni] : []),
        ]
      : [
          <>
            {titolo && <h3>{titolo}</h3>}
            {griglia(contenuto === 'soluzione')}
            {definizioni && <div className="spazio-definizioni">{definizioni}</div>}
          </>,
        ];

  return (
    <dialog ref={dialogo} className="dialogo-esporta" onClose={onChiudi} aria-label="Esporta">
      <div className="esporta-opzioni">
        <h2>Esporta</h2>
        <Scelta<ContenutoExport>
          nome="Contenuto"
          valore={contenuto}
          onCambia={(v) => esportazione({ contenuto: v })}
          opzioni={[
            { valore: 'vuoto', etichetta: 'Schema vuoto' },
            { valore: 'soluzione', etichetta: 'Soluzione' },
            { valore: 'entrambi', etichetta: 'Vuoto + soluzione' },
          ]}
        />
        <Scelta<Orientamento>
          nome="Pagina A4"
          valore={schema.pagina.orientamento}
          onCambia={(v) => pagina({ orientamento: v })}
          opzioni={[
            { valore: 'verticale', etichetta: 'Verticale' },
            { valore: 'orizzontale', etichetta: 'Orizzontale' },
          ]}
        />
        {haFuori && (
          <Scelta<VistaFuori>
            nome="Celle fuori schema"
            valore={fuori}
            onCambia={(v) => esportazione({ fuori: v })}
            opzioni={[
              { valore: 'nascoste', etichetta: 'Nascoste' },
              { valore: 'grigie', etichetta: 'Grigie' },
              { valore: 'bianche', etichetta: 'Bianche' },
            ]}
          />
        )}
        <label className="spunta">
          <input
            type="checkbox"
            checked={conTitoli}
            onChange={(e) => esportazione({ titoli: e.target.checked })}
          />
          Titolo in cima alle pagine
        </label>
        <CampoNumero
          etichetta="Margini (mm)"
          valore={schema.pagina.margineMm}
          min={5}
          max={40}
          onCambia={(margineMm) => pagina({ margineMm })}
        />
        {misure.scala < 1 && (
          <p className="avviso">
            Lo schema non entra nella pagina alle dimensioni scelte: nel file le celle saranno di {misure.latoMm.toFixed(1)} mm (
            {Math.round(misure.scala * 100)}%).
          </p>
        )}
        {!conDefinizioni && <p className="nota">Non ci sono definizioni: il file conterrà solo lo schema.</p>}
        {errore && (
          <p className="errore" role="alert">
            {errore}
          </p>
        )}
        <div className="esporta-pulsanti">
          <button type="button" className="primario" disabled={inCorso} onClick={() => void scarica()}>
            {inCorso ? 'Creazione…' : 'Scarica .docx'}
          </button>
          <button type="button" onClick={stampa} title="Per il PDF scegli «Salva come PDF» nella finestra di stampa">
            Stampa / PDF
          </button>
          <button type="button" onClick={() => dialogo.current?.close()}>
            Chiudi
          </button>
        </div>
        <p className="nota">
          Per il PDF premi «Stampa / PDF» e scegli «Salva come PDF» come stampante. L'anteprima è indicativa: il .docx può
          andare a capo in modo leggermente diverso.
        </p>
      </div>
      <div className="esporta-anteprima" aria-label="Anteprima di stampa">
        {pagine.map((contenutoPagina, i) => (
          <div key={i} className="pagina-anteprima" style={stilePagina}>
            {contenutoPagina}
          </div>
        ))}
      </div>
      {createPortal(
        // Copia delle pagine a grandezza reale, visibile solo in stampa (vedi @media print in stile.css).
        <div className="area-stampa" aria-hidden="true">
          <style>{`@page { size: A4 ${schema.pagina.orientamento === 'orizzontale' ? 'landscape' : 'portrait'}; margin: 0; }`}</style>
          {pagine.map((contenutoPagina, i) => (
            <div key={i} className="pagina-anteprima" style={{ padding: stilePagina.padding }}>
              {contenutoPagina}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </dialog>
  );
}
