import { guardarGasto } from "@/acciones/guardar";
import { CATEGORIAS, PAGADORES, REPETICIONES } from "@/config/nombres";
import { paraCampo } from "@/negocio/formato";
import type { Fecha, Gasto, Pagador } from "@/negocio/tipos";
import { Entrada, Formulario, Opciones, Selector } from "./formulario";

const IVA = { "21": "21 %", "10": "10 %", "4": "4 %", "0": "Sin IVA" };

/** El mismo gasto sirve para Facturación y para Caja: se apunta una sola vez. */
export function FormGasto({ gasto: g, hoy, paga }: { gasto?: Gasto; hoy: Fecha; paga: Pagador }) {
  return (
    <Formulario
      accion={guardarGasto}
      boton={g ? "Guardar cambios" : "Añadir gasto"}
      borra={g && { tabla: "gastos", id: g.id, aviso: g.repite === "no" ? undefined : "Se borran también los pagos anteriores. Para cortarlo sin perderlos, pon una fecha en «Se repite hasta»." }}
    >
      <input type="hidden" name="id" value={g?.id ?? ""} />
      <Entrada nombre="concepto" etiqueta="Concepto" defaultValue={g?.concepto} placeholder="Servidores" />
      <div className="campos">
        <Entrada nombre="total" etiqueta="Total pagado, con IVA" sufijo="€" inputMode="decimal" defaultValue={g && paraCampo(g.total)} />
        <Selector nombre="iva" etiqueta="IVA incluido" opciones={IVA} valor={String(g?.iva ?? 21)} />
      </div>
      <Entrada nombre="fecha" etiqueta="Fecha de pago" type="date" defaultValue={g?.fecha ?? hoy} />
      <Selector nombre="categoria" etiqueta="Categoría" opciones={CATEGORIAS} valor={g?.categoria ?? "mantenimiento"} />
      <Entrada nombre="proveedor" etiqueta="Proveedor (opcional)" defaultValue={g?.proveedor} />
      <Opciones
        nombre="pagado_por"
        etiqueta="Quién lo ha pagado"
        opciones={PAGADORES}
        valor={g?.pagado_por ?? paga}
        ayuda="Lo que pague Samu o Fabián de su bolsillo entra en Caja."
      />
      <div className="si-paga-socio">
        <Entrada
          nombre="parte_samu"
          etiqueta="Parte que asume Samu"
          ayuda="El resto le toca a Fabián."
          sufijo="%"
          inputMode="numeric"
          defaultValue={g?.parte_samu ?? 50}
        />
      </div>
      <Opciones nombre="repite" etiqueta="Se repite" opciones={REPETICIONES} valor={g?.repite ?? "no"} />
      <div className="si-repite">
        <Entrada
          nombre="repite_hasta"
          etiqueta="Se repite hasta (opcional)"
          type="date"
          defaultValue={g?.repite_hasta ?? ""}
          ayuda="Si cambia el precio, pon aquí el último día y crea un gasto nuevo."
        />
      </div>
    </Formulario>
  );
}
