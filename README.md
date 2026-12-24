# Panel Clutch

Panel de negocio interno de Clutch: clientes, ingresos recurrentes y demos.

> **Ahora mismo todos los datos son inventados** y el panel no tiene inicio de sesión.
> Antes de conectar datos reales hay que añadir el acceso privado. No subas nunca datos de clientes a este repositorio.

## Arrancar

Necesitas Node 20.9 o posterior.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # cálculos de negocio
npm run typecheck
npm run build
```

## Dónde se cambia cada cosa

| Qué | Dónde |
| --- | --- |
| Origen de los datos | `src/datos/origen.ts` (interfaz `OrigenDatos`) |
| Datos de ejemplo | `src/datos/ejemplo.ts` |
| Áreas de la navegación | `src/config/areas.ts` |
| Tarifas | `src/config/tarifas.ts` |
| Cuándo salta un aviso | `src/config/avisos.ts` |
| Colores y tipografía | variables al inicio de `src/app/estilos.css` |

## Cómo se calculan los ingresos

- **Ingresos al mes**: suma de lo que paga cada suscripción activa dividido entre los meses que cubre. Un Básico anual de 600 € cuenta como 50 € al mes. Siempre sin IVA. No es lo cobrado en caja.
- Cada suscripción guarda su propio importe, así que cambiar una tarifa no altera a los clientes actuales ni el histórico.
- Los meses cerrados se miden en su último día; el mes en curso, a día de hoy.
- Un cliente con un cobro fallido sigue contando como activo hasta que tenga fecha de baja.

Los importes se guardan en céntimos y las fechas como `AAAA-MM-DD`.
