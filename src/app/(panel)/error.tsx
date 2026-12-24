"use client";

export default function Fallo({ reset }: { reset: () => void }) {
  return (
    <div className="bloque">
      <h2>No se han podido cargar los datos</h2>
      <p className="nota">Suele ser un corte momentáneo de la base de datos. No se ha perdido nada de lo guardado.</p>
      <button type="button" className="boton" onClick={reset}>Volver a intentarlo</button>
    </div>
  );
}
