# OrderFlow

Proyecto escolar de DevOps: un backend Java (Spring Boot) de pedidos y su frontend `orders-web`.

## Estructura
- `orders-api/` — API REST Spring Boot 3.5, Java 21 (Maven multi-módulo desde la raíz).
- `notifications-lambda/` — componente de notificaciones (futura AWS Lambda).
- `orders-web/` — frontend (Vite + React + TypeScript).
- `docs/evidence/sprint-XX.md` — evidencia por Sprint. Nunca sobrescribas la de Sprints anteriores.

## Comandos
- Tests backend: `mvn clean test`
- API: `mvn -pl orders-api spring-boot:run` → http://localhost:8080 (déjala corriendo en background, bloquea la terminal)
- Frontend: `cd orders-web && npm run dev` → http://localhost:3000
- Build frontend: `cd orders-web && npm run build`
- Playwright (Python): usa siempre `python -m playwright`, el ejecutable no está en el PATH.

## Contrato real de la API (no inventes endpoints)
- `GET /api/orders` → `Order[]` con `{ id: number, customerId: string, total: number, status: "CREATED" | "CONFIRMED" | "CANCELLED" }`
- `GET /api/orders/{id}` → `Order`, o `404` sin cuerpo.
- `POST /api/orders` con `{ customerId, total }`:
  - `201` con **texto plano** tipo `Order[id=1001, customerId=..., total=..., status=CREATED]`, **no es JSON**. Después de crear, vuelve a pedir la lista.
  - `400` con texto plano: `customerId required` o `total must be positive` (total > 0). Léelo con `res.text()`.
- `GET /actuator/health` → `{ "status": "UP" }`
- No hay endpoints para cambiar el estado de una orden: el estado solo se muestra.
- Los datos viven en memoria: al reiniciar la API la lista queda vacía.
- La API **no tiene CORS**: el frontend usa el proxy del dev server de Vite (`/api` y `/actuator` → `http://localhost:8080`).

## Reglas
- No implementes por adelantado `.github/workflows`, `delivery`, `infra`, `k8s` ni `observability`: se construyen por Sprint como evidencia.
- El trabajo de frontend no modifica `orders-api/`.
- Commits en Conventional Commits (`feat:`, `fix:`, `ci:`, `chore:`...). No hagas commit sin que te lo pidan.

## Frontend
- Es una herramienta interna de operaciones, no una landing: prioriza densidad, legibilidad y estados claros.
- Cada pantalla con datos tiene estados de cargando, vacío, error y éxito.
- Responsivo de 375px a 1440px, modo claro y oscuro, accesible por teclado.
- Después de cada iteración, revisa con el subagente `revisor-ui`.
