import type { Parola } from './schema.ts';

/** Crucintarsio di prova: lettere accentate e straniere, parole che condividono la cella iniziale. */
export const paroleCrucintarsio: Parola[] = [
  { riga: 1, colonna: 0, direzione: 'orizzontale', testo: 'panna', definizione: 'Si monta sulle torte' },
  { riga: 1, colonna: 0, direzione: 'verticale', testo: 'perché', definizione: 'Chiede il motivo' },
  { riga: 3, colonna: 7, direzione: 'verticale', testo: 'matita', definizione: 'Si tempera' },
  { riga: 3, colonna: 10, direzione: 'verticale', testo: 'più', definizione: "Il segno dell'addizione" },
  { riga: 4, colonna: 0, direzione: 'orizzontale', testo: 'crucintarsio', definizione: 'Questo gioco' },
  { riga: 8, colonna: 6, direzione: 'orizzontale', testo: 'façade', definizione: 'Facciata, in francese' },
  { riga: 8, colonna: 10, direzione: 'verticale', testo: 'déjà', definizione: '___ vu, già visto' },
];

/** Cruciverba di prova 5x5 con quattro caselle nere. */
export const paroleCruciverba: Parola[] = [
  { riga: 0, colonna: 0, direzione: 'orizzontale', testo: 'canto', definizione: "Lo fa l'usignolo" },
  { riga: 0, colonna: 0, direzione: 'verticale', testo: 'carta', definizione: 'Si piega per fare gli origami' },
  { riga: 0, colonna: 2, direzione: 'verticale', testo: 'notte', definizione: 'Segue il giorno' },
  { riga: 0, colonna: 4, direzione: 'verticale', testo: 'oliva', definizione: 'Si mette nel Martini' },
  { riga: 2, colonna: 0, direzione: 'orizzontale', testo: 'ratti', definizione: 'Grossi roditori' },
  { riga: 4, colonna: 0, direzione: 'orizzontale', testo: 'arena', definizione: 'Ci combattevano i gladiatori' },
];
