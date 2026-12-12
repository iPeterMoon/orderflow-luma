# Arquitectura baseline

- `orders-api`: Spring Boot REST API, almacenamiento in-memory y health endpoint.
- `notifications-lambda`: función AWS Lambda (Java 21) creada con Terraform. `orders-api` la invoca de forma asíncrona cada vez que se crea una orden.

El dominio se mantiene pequeño a propósito. La complejidad evaluada está en el delivery system.
