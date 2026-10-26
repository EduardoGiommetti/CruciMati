import { useEffect, useState } from 'react';
import { Libreria } from './libreria/Libreria.tsx';
import { PaginaEditor } from './editor/PaginaEditor.tsx';
import { Testata } from './componenti/Testata.tsx';

/** "#/schema/<id>" apre l'editor, tutto il resto la libreria: così ricaricare la pagina riapre lo stesso schema. */
function idDaIndirizzo(): string | null {
  const corrispondenza = window.location.hash.match(/^#\/schema\/([A-Za-z0-9-]+)$/);
  return corrispondenza ? corrispondenza[1] : null;
}

export function App() {
  const [id, setId] = useState(idDaIndirizzo);

  useEffect(() => {
    const aggiorna = () => setId(idDaIndirizzo());
    window.addEventListener('hashchange', aggiorna);
    return () => window.removeEventListener('hashchange', aggiorna);
  }, []);

  const apri = (nuovo: string | null) => {
    window.location.hash = nuovo ? `/schema/${nuovo}` : '/';
  };

  return (
    <div className="app">
      {id ? (
        <PaginaEditor key={id} id={id} onApri={apri} />
      ) : (
        <>
          <Testata />
          <Libreria onApri={apri} />
        </>
      )}
    </div>
  );
}
