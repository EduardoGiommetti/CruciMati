import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { creaArchivio, CARTELLA_PREDEFINITA } from './archivio.ts';
import { creaServer } from './app.ts';
import { PORTA } from './porta.ts';

const cartellaDist = fileURLToPath(new URL('../dist/', import.meta.url));
// In sviluppo (`npm run dev`) gli schemi di prova restano nel progetto, lontano da quelli veri.
const cartellaSchemi =
  process.env.CRUCIMATI_DATI ??
  (process.argv.includes('--sviluppo') ? fileURLToPath(new URL('../dati-sviluppo/', import.meta.url)) : CARTELLA_PREDEFINITA);
const indirizzo = `http://localhost:${PORTA}`;
const apriBrowser = process.argv.includes('--apri');

function apri(url: string) {
  exec(`start "" "${url}"`);
}

const server = await creaServer(creaArchivio(cartellaSchemi), cartellaDist);

try {
  await server.listen({ port: PORTA, host: '127.0.0.1' });
  console.log(`CruciMati è attivo su ${indirizzo}`);
  console.log(`Gli schemi sono salvati in ${cartellaSchemi}`);
  if (apriBrowser) apri(indirizzo);
} catch (errore) {
  if ((errore as NodeJS.ErrnoException).code === 'EADDRINUSE') {
    // CruciMati è già aperto: basta riaprire la pagina.
    console.log(`CruciMati è già attivo su ${indirizzo}`);
    if (apriBrowser) apri(indirizzo);
    process.exit(0);
  }
  throw errore;
}
