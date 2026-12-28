# Panel Clutch

Panel interno de negocio de Clutch, para dos usuarios: Samu y Fabián.

| Sección | Qué hace |
| --- | --- |
| Facturación | Cifras clave contra el periodo anterior, cuenta de resultados, ingreso recurrente, captación, próximos 30 días, mes a mes y movimientos. |
| Clientes | Plan, periodo pagado, alta, tamaño y LTV. Ficha con datos y suscripciones. |
| Marketing | Instagram y LinkedIn: lista de contenido por fecha e histórico con visitas, clics y conversión de cada pieza. |
| Calendario | Tareas, plazos y reuniones, para Samu, Fabián o ambos. |
| Caja | Gastos que adelanta cada uno, reparto y quién debe a quién. |
| Soporte | Incidencias que registra el bot de la app: qué pasa, a quién, quién la lleva y cómo se resolvió. |

> No subas nunca a este repositorio datos reales, claves ni correos.

## Arrancar en local

Necesitas Node 22.

```bash
npm install
npm run dev        # http://localhost:3000, con datos inventados en memoria
npm test           # cálculos
npm run typecheck
```

Sin `DATABASE_URL`, en local se usan los datos inventados de `src/datos/ejemplo.ts`. La contraseña de los dos es `clutch-ejemplo`. En producción ese modo no existe: sin base de datos, el panel solo lo avisa.

## Desplegar en Vercel

1. Importa el repositorio en Vercel.
2. En **Storage**, crea una base Postgres (Neon) en Frankfurt y conéctala al proyecto solo en **Production**. Eso añade `DATABASE_URL`.
3. En **Settings, Environment Variables**, añade `CODIGO_ACTIVACION`, con 12 caracteres o más.
   Para el bot de soporte, añade también `CLAVE_SOPORTE`, con 32 o más ([cómo conectarlo](docs/bot-soporte.md)).
4. Despliega. Las tablas se crean solas (`npm run vercel-build` aplica lo que falte de `db/`).
5. Cada uno entra en «Es mi primera vez», escribe el código y elige su contraseña.

Para cambiar las tablas, añade un archivo nuevo a `db/`. No edites uno ya aplicado.

## Cómo se calcula

- **Facturado**: cada pago de una suscripción cuenta entero el día en que toca, más los ingresos sueltos. Sin IVA. Un cobro fallido sigue contando hasta que se apunta la baja.
- **Gastado**: total pagado menos el IVA. Un gasto que se repite cuenta cada vez.
- **Beneficio**: facturado menos gastado. No es el beneficio fiscal.
- **ROAS**: facturado a clientes que llegaron por un anuncio entre el gasto en Publicidad, en el mismo periodo.
- **Ingreso recurrente al mes**: los pagos semestrales y anuales repartidos entre sus meses.
- **Coste por cliente de anuncio**: gasto en Publicidad entre los clientes dados de alta en el periodo que llegaron por un anuncio.
- **Próximos 30 días**: cobros de suscripciones activas y gastos que se repiten o ya están apuntados. No adivina gastos nuevos.
- **Visitas** (Marketing): «Visualizaciones» en Instagram, «Impresiones» en LinkedIn. **CTR**: clics entre visitas. **Conversión**: contactos entre clics.
- **LTV** de un cliente: lo que se le ha facturado hasta hoy. **LTV estimado**: cuota media por lo que dura un cliente (meses servidos entre bajas). Con pocas bajas es solo orientativo.
- **Caja**: con IVA, porque es lo que ha salido del bolsillo. 50/50 salvo que se cambie en el gasto.
- Un periodo a medias se compara con el mismo punto del anterior.

Los importes se guardan en céntimos y las fechas como `AAAA-MM-DD`, en día de España.

## Dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Tablas | `db/` |
| Cálculos, con sus pruebas | `src/negocio/` |
| Leer y guardar (comprueban siempre la sesión) | `src/datos/consultas.ts`, `src/acciones/guardar.ts` |
| Usuarios y sesiones | `src/acceso/` |
| Categorías, estados y nombres | `src/config/nombres.ts` (y su `check` en `db/`) |
| Tarifas | `src/config/tarifas.ts` |
| Diseño | `DESIGN.md`, `src/app/estilos.css` |
