# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Dos personas, los socios de Clutch: Samu y Fabián. Nadie más tiene acceso. Lo usan en el ordenador para revisar el negocio y en el móvil para apuntar un gasto o una tarea sobre la marcha (uso móvil: inferido).

## Product Purpose
Panel interno de negocio de Clutch, la app para fisios, readaptadores y preparadores físicos. Reúne en un sitio las cuentas, los clientes, el contenido de redes, el calendario de la empresa y los gastos que cada socio adelanta. Funciona si los dos saben cómo va el negocio y quién debe qué sin abrir una hoja de cálculo.

## Operating Context
Seis secciones, fijadas por Samu:
1. Facturación: números del negocio, facturación frente a gasto, ROAS, % de beneficio, gasto en % y € por categoría (mantenimiento, proveedores de servicios, subcontrataciones). Densa y detallada, como un cuadro de mando y no como una web.
2. Clientes: activos con sus datos, periodo de suscripción, fecha de alta, LTV y tamaño del servicio.
3. Marketing: Instagram y LinkedIn por separado, cada una con una lista vertical de contenido por fecha (no un calendario) y un histórico del que sacar métricas: visitas, clics y conversión.
4. Calendario: plazos y tareas de la empresa, asignados a Samu, a Fabián o a ambos.
5. Caja interna: cada uno apunta sus gastos y el panel calcula cuánto le toca a cada uno.
6. Soporte: incidencias que registra el bot de soporte de la app, con su información importante. El bot vive en la app, no aquí.

## Capabilities and Constraints
- Se despliega en Vercel. Next.js y Postgres.
- Los datos se apuntan a mano. Conexiones con Stripe, Instagram o LinkedIn: sin decidir.
- Importes en céntimos, sin IVA en Facturación y Clientes; con IVA en Caja interna, porque es lo que cada uno ha pagado.
- El reparto por defecto es 50/50 y se puede cambiar gasto a gasto (inferido, sin validar).
- Los usuarios de la app manejan datos de salud: en Soporte solo entra un resumen técnico, nunca la conversación.
- El repositorio es público: nunca datos reales, claves ni correos.

## Brand Commitments
Manual de marca v1.1 (borrador). Gris pista #222222, degradado #FF3734 a #FF8F4C, acento #FF6049 escaso, semáforo solo para datos. El dato que importa, en naranja; el resto, en gris. Inter y JetBrains Mono (propuesta sin validar). Español de España, de tú, frases cortas, cifras como 1.164 €.

## Evidence on Hand
Tarifas del manual. Todos los datos del modo de ejemplo son inventados y se avisan en pantalla.

## Product Principles
- Un gasto se apunta una sola vez y aparece donde haga falta.
- Cada ratio dice de dónde sale; si faltan datos, se dice en lugar de mostrar un cero.
- Apuntar algo cuesta segundos, también desde el móvil.
- Misma estructura en todas las secciones.
