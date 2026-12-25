"use client";

import {
  createContext, startTransition, useActionState, useContext, useEffect, useId, useRef, useState, useTransition,
  type ComponentProps, type ReactNode,
} from "react";
import { borrar } from "@/acciones/guardar";
import type { Resultado } from "@/negocio/formularios";
import { useCerrar } from "./panel";

const Errores = createContext<Record<string, string>>({});

type Accion = (previo: Resultado, datos: FormData) => Promise<Resultado>;

export function Formulario({ accion, boton, children, borra, hecho = "Guardado." }: {
  accion: Accion;
  boton: string;
  children: ReactNode;
  /** Qué se puede eliminar desde este formulario. */
  borra?: { tabla: Parameters<typeof borrar>[0]; id: string; aviso?: string };
  hecho?: string;
}) {
  const [resultado, enviar, enviando] = useActionState(accion, {});
  const cerrar = useCerrar();
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resultado.ok) {
      if (cerrar) cerrar();
      else form.current?.reset();
    }
    if (resultado.errores) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [resultado, cerrar]);

  return (
    <Errores value={resultado.errores ?? {}}>
      <form
        ref={form}
        className="formulario"
        noValidate
        onSubmit={(e) => {
          // Enviar a mano evita que React vacíe los campos cuando hay un error.
          e.preventDefault();
          const datos = new FormData(e.currentTarget);
          if (!enviando) startTransition(() => enviar(datos));
        }}
      >
        {children}
        <div role="status" className="formulario-aviso" data-tono={resultado.ok ? "bien" : "alerta"}>
          {resultado.aviso ?? (resultado.ok && !cerrar ? hecho : null)}
        </div>
        <div className="formulario-pie">
          <button type="submit" className="boton" aria-disabled={enviando || undefined}>
            {enviando ? "Guardando…" : boton}
          </button>
          {borra && <Eliminar {...borra} />}
        </div>
      </form>
    </Errores>
  );
}

function Eliminar({ tabla, id, aviso }: { tabla: Parameters<typeof borrar>[0]; id: string; aviso?: string }) {
  const [preguntando, setPreguntando] = useState(false);
  const [fallo, setFallo] = useState<string>();
  const [borrando, empezar] = useTransition();
  const cerrar = useCerrar();

  if (!preguntando) {
    return <button type="button" className="boton-texto" onClick={() => setPreguntando(true)}>Eliminar</button>;
  }
  return (
    <div className="confirmar" role="group" aria-label="Confirmar">
      <p>{fallo ?? aviso ?? "No se puede deshacer."}</p>
      <button
        type="button"
        className="boton-peligro"
        autoFocus
        aria-disabled={borrando || undefined}
        onClick={() =>
          !borrando &&
          empezar(async () => {
            const r = await borrar(tabla, id);
            if (r.ok) cerrar?.();
            else setFallo(r.aviso);
          })
        }
      >
        {borrando ? "Eliminando…" : "Sí, eliminar"}
      </button>
      <button type="button" className="boton-texto" onClick={() => setPreguntando(false)}>No</button>
    </div>
  );
}

interface CampoProps {
  nombre: string;
  etiqueta: string;
  ayuda?: ReactNode;
}

function useCampo({ nombre, ayuda }: CampoProps) {
  const id = useId();
  const error = useContext(Errores)[nombre];
  return {
    error,
    control: {
      id,
      name: nombre,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error || ayuda ? `${id}-nota` : undefined,
    },
  };
}

function Marco({ id, etiqueta, ayuda, error, children }: {
  id: string; etiqueta: string; ayuda?: ReactNode; error?: string; children: ReactNode;
}) {
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      {children}
      {(error || ayuda) && <p id={`${id}-nota`} className={error ? "campo-error" : "campo-ayuda"}>{error ?? ayuda}</p>}
    </div>
  );
}

export function Entrada({ nombre, etiqueta, ayuda, sufijo, ...resto }: CampoProps & { sufijo?: string } & Omit<ComponentProps<"input">, "name" | "id">) {
  const { error, control } = useCampo({ nombre, etiqueta, ayuda });
  const entrada = <input autoComplete="off" {...resto} {...control} />;
  return (
    <Marco id={control.id} etiqueta={etiqueta} ayuda={ayuda} error={error}>
      {sufijo ? <div className="con-sufijo">{entrada}<span aria-hidden="true">{sufijo}</span></div> : entrada}
    </Marco>
  );
}

export function AreaTexto({ nombre, etiqueta, ayuda, ...resto }: CampoProps & Omit<ComponentProps<"textarea">, "name" | "id">) {
  const { error, control } = useCampo({ nombre, etiqueta, ayuda });
  return (
    <Marco id={control.id} etiqueta={etiqueta} ayuda={ayuda} error={error}>
      <textarea rows={4} {...resto} {...control} />
    </Marco>
  );
}

export function Selector({ nombre, etiqueta, ayuda, opciones, valor }: CampoProps & { opciones: Record<string, string>; valor: string }) {
  const { error, control } = useCampo({ nombre, etiqueta, ayuda });
  return (
    <Marco id={control.id} etiqueta={etiqueta} ayuda={ayuda} error={error}>
      <select defaultValue={valor} {...control}>
        {Object.entries(opciones).map(([v, texto]) => <option key={v} value={v}>{texto}</option>)}
      </select>
    </Marco>
  );
}

/** Pocas opciones, todas a la vista. */
export function Opciones({ nombre, etiqueta, ayuda, opciones, valor }: CampoProps & { opciones: Record<string, string>; valor?: string }) {
  const { error, control } = useCampo({ nombre, etiqueta, ayuda });
  return (
    <fieldset className="campo" aria-describedby={control["aria-describedby"]}>
      <legend>{etiqueta}</legend>
      <div className="opciones">
        {Object.entries(opciones).map(([v, texto]) => (
          <label key={v}>
            <input type="radio" name={nombre} value={v} defaultChecked={v === valor} />
            <span>{texto}</span>
          </label>
        ))}
      </div>
      {(error || ayuda) && <p id={`${control.id}-nota`} className={error ? "campo-error" : "campo-ayuda"}>{error ?? ayuda}</p>}
    </fieldset>
  );
}

export function Casilla({ nombre, etiqueta, marcada }: { nombre: string; etiqueta: string; marcada: boolean }) {
  return (
    <label className="casilla">
      <input type="checkbox" name={nombre} defaultChecked={marcada} />
      {etiqueta}
    </label>
  );
}
