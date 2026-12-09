# orders-web

Frontend interno de operaciones de OrderFlow: consulta y registro de órdenes contra `orders-api`.

Vite + React 19 + TypeScript + React Router. Sin librerías de UI: estilos propios con tokens CSS (tema Cobalt de Hallmark) y fuentes autoalojadas con `@fontsource`.

## Requisitos

- Node 20 o superior (probado con Node 24 y npm 11).
- `orders-api` corriendo en `http://localhost:8080`.

## Uso

```bash
# 1. API (desde la raíz del repo; bloquea la terminal)
mvn -pl orders-api spring-boot:run

# 2. Frontend
cd orders-web
npm install
npm run dev        # http://localhost:3000
```

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Dev server en el puerto 3000 con proxy hacia la API. |
| `npm run build` | Chequeo de tipos (`tsc -b`) y build de producción en `dist/`. |
| `npm run preview` | Sirve `dist/` en el puerto 3000, con el mismo proxy. |

La API no tiene CORS, así que el navegador nunca le habla directo: el dev server de Vite reenvía `/api` y `/actuator` a `http://localhost:8080`. Para apuntar a otra instancia: `API_TARGET=http://otra-api:8080 npm run dev`.

## Pantallas

| Ruta | Contenido |
| --- | --- |
| `/orders` | Lista de órdenes, la más reciente primero. Búsqueda por cliente y filtro por estado, guardados en la URL (`?q=CUST&estado=CREATED`). |
| `/orders/new` | Formulario de nueva orden. |
| `/orders/:id` | Detalle de una orden, con la respuesta JSON cruda de la API. Ids que no existen (404) o no numéricos muestran "Orden no encontrada". |
| otra ruta | Página no encontrada. |

En la barra superior: el indicador de salud de la API (consulta `/actuator/health` cada 15 s, al volver a la pestaña y al pulsarlo) y el botón de modo claro/oscuro (sin elección guardada sigue al sistema).

Cada región con datos tiene estado de cargando (esqueleto), vacío, error (con "Reintentar") y éxito.

## Contrato con la API

- `GET /api/orders` y `GET /api/orders/{id}` devuelven JSON; un 404 en el detalle es "no encontrada".
- `POST /api/orders` devuelve **texto plano**, no JSON: `201 Order[id=1001, ...]` o `400 customerId required` / `400 total must be positive`. El cliente lo lee con `res.text()`, saca el id con una expresión regular y vuelve a pedir la lista.
- La validación en el cliente replica `OrderService`: `customerId` no vacío (se recorta antes de enviarlo) y `total > 0`. Cada error muestra además el mensaje literal de la regla del backend. Si el servidor rechaza la orden igualmente, se muestra su respuesta tal cual y se marca el campo.
- No hay endpoints para cambiar el estado: el estado solo se muestra.
- Los datos viven en memoria: al reiniciar la API la lista queda vacía.

## Estructura

```
src/
  main.tsx              entrada, fuentes y estilos
  App.tsx               rutas
  lib/api.ts            cliente de la API (único lugar que hace fetch)
  lib/format.ts         moneda MXN, etiquetas de estado, traducción de errores del servidor
  lib/useResource.ts    carga con cancelación y reintento
  components/           barra superior, indicador de salud, modo, estados, iconos
  pages/                lista, detalle, nueva orden, 404
  styles/tokens.css     tokens de color, tipo y espacio (claro y oscuro)
  styles/base.css       reglas base
  styles/app.css        estilos de la app
```
