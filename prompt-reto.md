Construye orders-web, el frontend de OrderFlow, en orders-web/ siguiendo CLAUDE.md.

  Antes de escribir código, hazme en una sola tanda las preguntas que realmente cambien
  el resultado.
  Las preguntas que hagas dame una opción recomendada en cada una. Lo que tenga una respuesta
  razonable por defecto, decídelo tú y dime qué elegiste.
  Después de mis respuestas, trabaja de forma autónoma hasta terminar. Solo vuelve a
  preguntarme si algo te bloquea.

  Stack: Vite + React + TypeScript, sin librerías de UI pesadas. Dev server en el puerto 3000
  con proxy de /api y /actuator hacia http://localhost:8080.

  Pantallas:
  - Lista de órdenes con filtro por estado y búsqueda por cliente.
  - Detalle /orders/:id, incluido el estado "no encontrada".
  - Nueva orden: validación en cliente igual a las reglas del backend, mostrando
    también el error que devuelva el servidor.
  - Indicador de salud de la API.

  Diseño: usa el skill hallmark para la dirección visual.


  1. Levanta la API y el frontend en background.
  2. Implementa todo.
  3. Lanza el subagente revisor-ui, corrige todos los 🔴 y 🟡 y vuelve a lanzarlo.
     Repite hasta que dé APROBADO (máximo 4 rondas).
  4. Agrega orders-web/README.md y verifica que npm run build pase.
  5. Resume qué hiciste, qué decidiste sin preguntarme, el último reporte del revisor
     y los ⚪ pendientes. No hagas commit.

Answered Claude's questions:
· ¿En qué idioma va la interfaz de orders-web? → Español (Recommended)
· Hallmark repartió 3 temas para una herramienta interna. ¿Cuál quieres como base visual (paleta, tipografía, superficies; el layout sigue siendo de app densa)? → Cobalt (Recommended)
· ¿Cómo se formatea `total`? La API solo da un número sin moneda. → MXN, es-MX (Recommended)
· ¿Dónde vive el formulario de nueva orden? → Ruta /orders/new (Recommended)

Answered Claude's questions:
· Bloqueo: GET /api/orders/{id} responde 500 para TODO id (existente o no). Causa verificada: el pom.xml raíz no compila con -parameters (no hereda de spring-boot-starter-parent) y Spring 6 ya no puede resolver `@PathVariable long id`. CLAUDE.md dice que el frontend no toca orders-api/. ¿Qué hago? → Haz la 1 pero luego no vamos a hacer commit de eso, lo haremos en otra rama