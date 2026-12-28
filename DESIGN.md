# Diseño del panel

Parte del manual de marca v1.1. Los valores están en las variables de `src/app/estilos.css`.

- **Escena**: dos socios que miran las cuentas en el portátil y apuntan un gasto desde el móvil. Oscuro porque la marca vive siempre sobre gris pista.
- **Color**: grises, y el naranja `--acento` solo para el dato que importa, la acción principal y lo que está seleccionado u hoy. Nunca más de una serie en naranja por gráfico. Verde, ámbar y rojo solo para estados, siempre con texto.
- **Forma**: cuadro de mando, no página web. Secciones en una barra a la izquierda, contenido a todo el ancho, títulos pequeños y tablas compactas. Samu y Fabián prefieren el detalle y las métricas claras.
- **Tablero** (`Tablero`): las cifras clave en una sola pieza, cada una con su cambio y el valor anterior. Una sola en naranja. Flecha y signo dicen el sentido; verde o rojo solo si subir es claramente bueno o malo.
- **Marcador**: dos lados y la diferencia en el centro. Solo en Caja (Samu, Fabián, quién debe). Las cifras de apoyo sueltas van en `.cifras`.
- **Tipografía**: Inter para leer, JetBrains Mono para cifras. Tamaños fijos.
- **Personas**: Samu en claro, Fabián en oscuro con borde. Ambos, las dos juntas.
- **Estado de una pieza** (`.etapa`): un cuadro que se llena según avanza, siempre con su nombre. Borde discontinuo, borde, medio lleno, lleno.
- **Editar**: siempre en el panel lateral, con dirección propia (`?nuevo`, `?gasto=`). Los campos que no hacen falta no se ven. Los errores dicen cómo arreglarlo y no borran lo escrito.
- **Tableta** (hasta 68rem): la barra se queda en iconos con el nombre debajo.
- **Móvil** (hasta 48rem): navegación abajo, el mes pasa a lista de días, las tablas a fichas o a sus columnas esenciales (`.solo-ancho` esconde el resto).
- **Movimiento**: solo cambios de estado, de 150 a 220 ms. Respeta la preferencia de menos movimiento.
