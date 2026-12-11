# Observabilidad · notifications-lambda

Evidencia de la alarma de errores y de las 3 consultas de Logs Insights de `orderflow-notifications-dev`.
La alarma y las consultas se crean con Terraform en [`infra/observability.tf`](../infra/observability.tf).

## Cómo se provocó el error

Se invocó la Lambda desde la consola con dos eventos:

| Hora | Evento | Resultado |
|---|---|---|
| 03:38 | `{"orderId": "123", "customerId": "c-1"}` | Correcto: `"message": "Order 123 confirmed"` |
| 03:42 | `{}` | Error: `java.lang.IllegalArgumentException: orderId required` |

![Invocación correcta](capturas/01-lambda-ok.png)
![Invocación con error](capturas/02-lambda-error.png)

## Alarma

- **Nombre:** `orderflow-notifications-dev-errores`
- **Regla:** métrica `AWS/Lambda` → `Errors`, `Sum >= 1` en 1 minuto.

**En ALARM:** a las 03:43, un minuto después del error.

![Alarma en ALARM](capturas/03-alarma-en-alarma.png)

**De vuelta en OK:** sin más errores, regresó a OK unos minutos después.

![Alarma en OK](capturas/04-alarma-ok.png)

## Consultas de Logs Insights

Grupo de logs: `/aws/lambda/orderflow-notifications-dev`. Rango: última hora.

### 1. errores

```
fields @timestamp, @message
| filter @message like /Exception/
| sort @timestamp desc
```

**Resultado:** 1 registro a las 03:42:25: `orderId required: java.lang.IllegalArgumentException`, lanzado en `NotificationService.java:5`. Es la consulta que dice qué pasó: la Lambda recibió un evento sin `orderId`.

![Consulta errores](capturas/05-consulta-errores.png)

### 2. duracion

```
filter @type = "REPORT"
| stats avg(@duration), max(@duration)
```

**Resultado:** promedio de 53.1 ms y máximo de 89.7 ms (la invocación con error).

![Consulta duracion](capturas/06-consulta-duracion.png)

### 3. invocaciones

```
filter @type = "REPORT"
| stats count(*) by bin(1m)
```

**Resultado:** 2 invocaciones, una a las 03:38 y otra a las 03:42.

![Consulta invocaciones](capturas/07-consulta-invocaciones.png)
