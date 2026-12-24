import { guardarCliente } from "@/acciones/guardar";
import { ORIGENES, PERFILES } from "@/config/nombres";
import type { Cliente, Fecha } from "@/negocio/tipos";
import { CamposSuscripcion } from "./form-suscripcion";
import { AreaTexto, Casilla, Entrada, Formulario, Selector } from "./formulario";

export function FormCliente({ cliente: c, hoy }: { cliente?: Cliente; hoy: Fecha }) {
  return (
    <Formulario accion={guardarCliente} boton={c ? "Guardar cambios" : "Añadir cliente"}>
      <input type="hidden" name="id" value={c?.id ?? ""} />
      <Entrada nombre="nombre" etiqueta="Cliente" defaultValue={c?.nombre} placeholder="Nombre de la persona o del centro" />
      <Selector nombre="perfil" etiqueta="Perfil" opciones={PERFILES} valor={c?.perfil ?? "fisio"} />
      {!c && <CamposSuscripcion inicio={hoy} etiquetaInicio="Fecha de alta" />}
      <Selector
        nombre="origen"
        etiqueta="Cómo llegó"
        opciones={ORIGENES}
        valor={c?.origen ?? "organico"}
        ayuda="Con esto se calcula el ROAS."
      />
      <div className="campos">
        <Entrada nombre="profesionales" etiqueta="Profesionales" inputMode="numeric" defaultValue={c?.profesionales ?? ""} />
        <Entrada nombre="atletas" etiqueta="Atletas" inputMode="numeric" defaultValue={c?.atletas ?? ""} />
      </div>
      <Entrada nombre="contacto" etiqueta="Persona de contacto" defaultValue={c?.contacto} />
      <div className="campos">
        <Entrada nombre="correo" etiqueta="Correo" type="email" defaultValue={c?.correo} />
        <Entrada nombre="telefono" etiqueta="Teléfono" type="tel" defaultValue={c?.telefono} />
      </div>
      <Entrada nombre="ciudad" etiqueta="Ciudad" defaultValue={c?.ciudad} />
      <AreaTexto nombre="notas" etiqueta="Notas" defaultValue={c?.notas} />
      {c && <Casilla nombre="cobro_fallido" etiqueta="El último cobro ha fallado" marcada={c.cobro_fallido} />}
    </Formulario>
  );
}
