# Diseño del panel

Parte del manual de marca v1.1. Los valores están en las variables de `src/app/estilos.css`.

- **Escena**: dos socios que miran las cuentas en el portátil y apuntan un gasto desde el móvil. Oscuro porque la marca vive siempre sobre gris pista.
- **Color**: grises, y el naranja `--acento` solo para el dato que importa, la acción principal y lo que está seleccionado u hoy. Nunca más de una serie en naranja por gráfico. Verde, ámbar y rojo solo para estados, siempre con texto.
- **Marcador**: la firma del panel. Dos lados y la diferencia en el centro, en Facturación (facturado, gastado, beneficio) y en Caja (Samu, Fabián, quién debe). No se usa para cifras que no se enfrenten; para eso está `.cifras`, sin caja.
- **Tipografía**: Inter para leer, JetBrains Mono para cifras. Tamaños fijos.
- **Personas**: Samu en claro, Fabián en oscuro con borde. Ambos, las dos juntas.
- **Estado de una pieza**: se llena según avanza. Borde discontinuo, borde, gris, claro.
- **Editar**: siempre en el panel lateral, con dirección propia (`?nuevo`, `?gasto=`). Los campos que no hacen falta no se ven. Los errores dicen cómo arreglarlo y no borran lo escrito.
- **Móvil** (hasta 48rem): navegación abajo, el mes pasa a lista de días y las tablas a fichas.
- **Movimiento**: solo cambios de estado, de 150 a 220 ms. Respeta la preferencia de menos movimiento.
