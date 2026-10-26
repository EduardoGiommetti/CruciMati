import { caratteriDi, normalizzaCarattere, type Direzione, type Schema, type StatoCella } from '../../core/modello.ts';
import {
  alternaStato,
  cancellaCarattere,
  dentro,
  impostaCarattere,
  impostaStato,
  posizioniIn,
  rettangoloTra,
  type Posizione,
  type Rettangolo,
} from '../../core/operazioni.ts';

const LIMITE_CRONOLOGIA = 300;

export interface StatoEditor {
  schema: Schema;
  passato: Schema[];
  futuro: Schema[];
  /** Chiave dell'ultima modifica: modifiche consecutive con la stessa chiave diventano un solo passo. */
  ultimaChiave: string | null;
  cursore: Posizione;
  /** Altro angolo della selezione rettangolare; null = selezionata solo la cella del cursore. */
  ancora: Posizione | null;
  direzione: Direzione;
}

export type AzioneEditor =
  | { tipo: 'carica'; schema: Schema }
  | { tipo: 'seleziona'; p: Posizione; estendi?: boolean }
  | { tipo: 'muovi'; dr: number; dc: number; estendi?: boolean }
  | { tipo: 'selezionaTutto' }
  | { tipo: 'scrivi'; testo: string }
  | { tipo: 'cancellaIndietro' }
  | { tipo: 'cancellaSelezione' }
  | { tipo: 'spazio' }
  | { tipo: 'alternaDirezione' }
  | { tipo: 'alternaStato'; p: Posizione }
  | { tipo: 'impostaStato'; stato: StatoCella }
  | { tipo: 'modifica'; modifica: (schema: Schema) => Schema; chiave?: string; cursore?: Posizione }
  /** Cambia lo schema senza registrare un passo di annulla (le definizioni hanno il loro annulla). */
  | { tipo: 'modificaFuoriCronologia'; modifica: (schema: Schema) => Schema }
  | { tipo: 'annulla' }
  | { tipo: 'ripeti' };

export function statoIniziale(schema: Schema): StatoEditor {
  return {
    schema,
    passato: [],
    futuro: [],
    ultimaChiave: null,
    cursore: { riga: 0, colonna: 0 },
    ancora: null,
    direzione: 'orizzontale',
  };
}

export function selezione(stato: StatoEditor): Rettangolo {
  return rettangoloTra(stato.cursore, stato.ancora ?? stato.cursore);
}

function limitaPosizione(schema: Schema, p: Posizione): Posizione {
  return {
    riga: Math.min(schema.righe - 1, Math.max(0, p.riga)),
    colonna: Math.min(schema.colonne - 1, Math.max(0, p.colonna)),
  };
}

/** Registra un nuovo schema nella cronologia; con `chiave` uguale alla precedente unisce i passi. */
function conModifica(stato: StatoEditor, schema: Schema, chiave: string | null = null): StatoEditor {
  if (schema === stato.schema) return stato;
  const unisci = chiave !== null && chiave === stato.ultimaChiave;
  const passato = unisci ? stato.passato : [...stato.passato, stato.schema].slice(-LIMITE_CRONOLOGIA);
  const cursore = limitaPosizione(schema, stato.cursore);
  const ancora = stato.ancora ? limitaPosizione(schema, stato.ancora) : null;
  return { ...stato, schema, passato, futuro: [], ultimaChiave: chiave, cursore, ancora };
}

function passo(stato: StatoEditor): Posizione {
  return stato.direzione === 'orizzontale' ? { riga: 0, colonna: 1 } : { riga: 1, colonna: 0 };
}

function avanza(stato: StatoEditor, p: Posizione, verso: 1 | -1): Posizione {
  const d = passo(stato);
  const prossima = { riga: p.riga + d.riga * verso, colonna: p.colonna + d.colonna * verso };
  return dentro(stato.schema, prossima) ? prossima : p;
}

export function riduttoreEditor(stato: StatoEditor, azione: AzioneEditor): StatoEditor {
  switch (azione.tipo) {
    case 'carica':
      return statoIniziale(azione.schema);

    case 'seleziona': {
      const p = limitaPosizione(stato.schema, azione.p);
      if (azione.estendi) return { ...stato, ancora: stato.ancora ?? stato.cursore, cursore: p, ultimaChiave: null };
      return { ...stato, cursore: p, ancora: null, ultimaChiave: null };
    }

    case 'muovi': {
      const cursore = limitaPosizione(stato.schema, {
        riga: stato.cursore.riga + azione.dr,
        colonna: stato.cursore.colonna + azione.dc,
      });
      // Una freccia nella direzione perpendicolare cambia anche la direzione di scrittura.
      const direzione: Direzione = azione.estendi ? stato.direzione : azione.dr !== 0 ? 'verticale' : 'orizzontale';
      const ancora = azione.estendi ? (stato.ancora ?? stato.cursore) : null;
      return { ...stato, cursore, ancora, direzione, ultimaChiave: null };
    }

    case 'selezionaTutto':
      return {
        ...stato,
        ancora: { riga: 0, colonna: 0 },
        cursore: { riga: stato.schema.righe - 1, colonna: stato.schema.colonne - 1 },
      };

    case 'scrivi': {
      let schema = stato.schema;
      let cursore = stato.cursore;
      for (const segno of caratteriDi(azione.testo)) {
        const carattere = normalizzaCarattere(segno);
        if (!carattere) continue;
        schema = impostaCarattere(schema, cursore, carattere);
        cursore = avanza({ ...stato, schema }, cursore, 1);
      }
      return { ...conModifica(stato, schema), cursore, ancora: null };
    }

    case 'cancellaIndietro': {
      const cella = stato.schema.celle[stato.cursore.riga][stato.cursore.colonna];
      const daCancellare =
        cella.carattere || (stato.schema.tipo === 'crucintarsio' && cella.stato === 'bianca')
          ? stato.cursore
          : avanza(stato, stato.cursore, -1);
      return { ...conModifica(stato, cancellaCarattere(stato.schema, daCancellare)), cursore: daCancellare, ancora: null };
    }

    case 'cancellaSelezione': {
      let schema = stato.schema;
      for (const p of posizioniIn(selezione(stato))) schema = cancellaCarattere(schema, p);
      return conModifica(stato, schema);
    }

    case 'spazio': {
      const schema = alternaStato(stato.schema, stato.cursore);
      return { ...conModifica(stato, schema), cursore: avanza(stato, stato.cursore, 1), ancora: null };
    }

    case 'alternaDirezione':
      return { ...stato, direzione: stato.direzione === 'orizzontale' ? 'verticale' : 'orizzontale' };

    case 'alternaStato':
      return { ...conModifica(stato, alternaStato(stato.schema, azione.p)), cursore: azione.p, ancora: null };

    case 'impostaStato':
      return conModifica(stato, impostaStato(stato.schema, posizioniIn(selezione(stato)), azione.stato));

    case 'modifica': {
      const nuovo = conModifica(stato, azione.modifica(stato.schema), azione.chiave ?? null);
      return azione.cursore ? { ...nuovo, cursore: limitaPosizione(nuovo.schema, azione.cursore), ancora: null } : nuovo;
    }

    case 'modificaFuoriCronologia':
      return { ...stato, schema: azione.modifica(stato.schema) };

    // Annulla e ripeti riguardano la griglia: le definizioni restano quelle attuali.
    case 'annulla': {
      const precedente = stato.passato.at(-1);
      if (!precedente) return stato;
      return {
        ...stato,
        schema: { ...precedente, definizioni: stato.schema.definizioni },
        passato: stato.passato.slice(0, -1),
        futuro: [stato.schema, ...stato.futuro],
        ultimaChiave: null,
        cursore: limitaPosizione(precedente, stato.cursore),
        ancora: null,
      };
    }

    case 'ripeti': {
      const [successivo, ...futuro] = stato.futuro;
      if (!successivo) return stato;
      return {
        ...stato,
        schema: { ...successivo, definizioni: stato.schema.definizioni },
        passato: [...stato.passato, stato.schema],
        futuro,
        ultimaChiave: null,
        cursore: limitaPosizione(successivo, stato.cursore),
        ancora: null,
      };
    }
  }
}
