# Conectar el bot de soporte

El bot vive en la app de Clutch. Cada vez que abre, escala o resuelve una incidencia, su **servidor** avisa al panel. La clave no puede ir nunca en el código que llega al navegador o al móvil.

```http
POST https://<dominio del panel>/api/incidencias
Authorization: Bearer <CLAVE_SOPORTE>
Content-Type: application/json
```

```json
{
  "referencia": "conv_8f31",
  "momento": "2027-01-15T09:30:00Z",
  "estado": "escalada",
  "gravedad": "alta",
  "categoria": "datos",
  "titulo": "El CSV del GPS no se importa",
  "resumen": "Aparece «Formato no reconocido» con dos archivos distintos.",
  "solucion": "Se propuso guardarlo en UTF-8 y no funcionó.",
  "apartado": "GPS",
  "correo": "cliente@ejemplo.invalid",
  "dispositivo": "Chrome en Windows",
  "version": "1.4.1"
}
```

| Campo | Valores |
| --- | --- |
| `referencia` | Obligatorio. Fija para cada incidencia: si se repite, se actualiza la misma. |
| `momento` | Obligatorio. Cuándo ocurrió este cambio, con zona horaria. |
| `abierta` | Opcional. Cuándo empezó la conversación. Sin él cuenta el primer aviso, así que hace falta si solo avisáis al final. |
| `estado` | Obligatorio. `abierta` (la lleva el bot), `escalada` (necesita a una persona), `resuelta`. |
| `gravedad` | Obligatorio. `alta` (no puede trabajar o hay dinero de por medio), `media`, `baja`. |
| `categoria` | Obligatorio. `acceso`, `pagos`, `datos`, `error`, `duda`, `sugerencia`, `otra`. |
| `titulo` | Obligatorio. Máximo 160 caracteres. |
| `resumen`, `solucion` | Máximo 1000 caracteres. |
| `apartado`, `correo`, `dispositivo`, `version` | Opcionales. Con el correo, el panel enlaza la incidencia con su cliente. |

Cada aviso lleva todos los datos, no solo los que cambian.

## Datos de salud

Las conversaciones pueden incluir datos de atletas. Al panel solo llega un resumen del problema técnico: **ni la conversación, ni nombres de atletas, ni lesiones, dolor o resultados**. El bot debe quitarlos antes de enviar. El panel rechaza cualquier campo que no esté en la tabla, pero no puede saber qué hay escrito dentro del resumen.

## Respuestas

| Código | Qué significa |
| --- | --- |
| 200 | Recibida. `registrada: false` si era un aviso repetido o más antiguo que el último. |
| 400, 413, 422 | Hay que corregir el envío. En el 422, `campos` dice cuáles. No sirve reintentar. |
| 401 | Clave incorrecta. |
| 500, 503 | Reintentar más tarde con el mismo contenido. Es seguro. |

Las notas y quién lleva cada incidencia se deciden en el panel, y el bot no las cambia. Si una ya resuelta vuelve a llegar como `abierta` o `escalada`, se reabre.
