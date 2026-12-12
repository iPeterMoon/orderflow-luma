# Avance final · orderflow de punta a punta

DevOps 2026 · Repositorio `iPeterMoon/orderflow-luma` · Tag de entrega: `avance-final`

Este documento junta la evidencia de los 5 entregables. Las capturas nuevas van en [`avance-final/capturas/`](avance-final/capturas/).
Las capturas de observabilidad ya existen y se enlazan desde [`observability/capturas/`](../observability/capturas/).

| # | Entregable | Dónde vive | Estado |
| --- | --- | --- | --- |
| 1 | notifications-lambda con Terraform y estado en S3 | [`infra/`](../infra/) | Completo |
| 2 | Pipeline: plan en PR y apply en merge, con OIDC | [`.github/workflows/infra.yml`](../.github/workflows/infra.yml) | Completo |
| 3 | orders-api en Minikube (Kompose corregido) | [`docker-compose.yml`](../docker-compose.yml) y [`k8s/`](../k8s/) | Completo |
| 4 | Alarma de errores y 3 consultas de Logs Insights | [`infra/observability.tf`](../infra/observability.tf) y [`observability/`](../observability/) | Completo |
| 5 | Métricas DORA y una mejora | [`observability/dora.md`](../observability/dora.md) | Completo |

---

## 1. notifications-lambda con Terraform

**Código:** [`infra/main.tf`](../infra/main.tf), [`variables.tf`](../infra/variables.tf), [`outputs.tf`](../infra/outputs.tf), [`observability.tf`](../infra/observability.tf).

- **Estado remoto en S3:** el bucket es `tfstate-orderflow-720238108007` con la key `orderflow/notifications.tfstate`. Tiene bloqueo nativo de S3 (`use_lockfile = true`, sin DynamoDB) y va cifrado.
- **Un workspace por ambiente:** `dev` (rama `develop`) y `prod` (rama `main`). Los recursos se llaman `orderflow-notifications-<workspace>`.
- **Variables:** `region`, `prefijo`, `jar`, `memoria` (validada entre 128 y 1024 MB), `timeout`, `alarma_email` (sensible) y `alarma_umbral_errores`.
- **Outputs:** `function_name`, `function_arn`, `cuenta`, `alarma_errores`, `sns_alarmas_arn` y `log_group`.
- **Recursos:** el rol IAM con `AWSLambdaBasicExecutionRole` y la Lambda `java21` (handler `mx.edu.orderflow.notifications.Handler::handleRequest`).

### Estado en S3

Consultado el 12 de diciembre de 2026 con la cuenta `720238108007`, región `us-east-2`:

```text
Bucket:      tfstate-orderflow-720238108007
Versionado:  Enabled
Cifrado:     SSE-S3 (AES256)

Objetos:
  env:/dev/orderflow/notifications.tfstate    19836 bytes   2026-12-12 00:21:31 UTC
  env:/prod/orderflow/notifications.tfstate   19804 bytes   2026-12-12 02:30:57 UTC
```

Hay un estado por workspace en el mismo bucket. El de `dev` lo escribió el apply del merge del PR #19. El de `prod` lo escribió el apply de la release a `main` (PR #21, ver la sección 2).

### Formato, validación y outputs

```bash
cd infra
terraform fmt -check -recursive
terraform validate
terraform output
```

El pipeline corre `fmt -check` y `validate` en cada ejecución. Esto es del run del apply [48705103434](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48705103434):

```text
Run terraform fmt -check -recursive         (sin diferencias, paso en verde)
Switched to workspace "dev".
Success! The configuration is valid.
Plan: 6 to add, 1 to change, 0 to destroy.
Apply complete! Resources: 6 added, 1 changed, 0 destroyed.
```

En local, con Terraform v1.17.3 (`terraform init -backend=false` para validar sin tocar el estado):

```text
$ terraform fmt -check -recursive
(sin diferencias, exit 0)

$ terraform validate
Success! The configuration is valid.
```

Outputs y recursos del estado remoto `env:/dev/orderflow/notifications.tfstate`, leídos de S3 (serial 4, escrito por Terraform 1.11.4 en el pipeline):

```text
alarma_errores  = "orderflow-notifications-dev-errores"
cuenta          = "720238108007"
function_arn    = "arn:aws:lambda:us-east-2:720238108007:function:orderflow-notifications-dev"
function_name   = "orderflow-notifications-dev"
log_group       = "/aws/lambda/orderflow-notifications-dev"
sns_alarmas_arn = "arn:aws:sns:us-east-2:720238108007:orderflow-notifications-dev-alarmas"

Recursos administrados:
  aws_iam_role.lambda
  aws_iam_role_policy_attachment.logs
  aws_lambda_function.notifications
  aws_sns_topic.alarmas
  aws_sns_topic_subscription.correo
  aws_cloudwatch_metric_alarm.errores
  aws_cloudwatch_query_definition.errores
  aws_cloudwatch_query_definition.duracion
  aws_cloudwatch_query_definition.invocaciones
```

### La Lambda en AWS

```text
FunctionName:  orderflow-notifications-dev
State:         Active
Runtime:       java21
Handler:       mx.edu.orderflow.notifications.Handler::handleRequest
MemorySize:    1024 MB     (var.memoria)
Timeout:       10 s        (var.timeout)
Role:          arn:aws:iam::720238108007:role/orderflow-notifications-dev-role
LastModified:  2026-12-11T03:21:31Z   (apply del PR #14)
Tags:          proyecto=orderflow, servicio=notifications-lambda, curso=devops-2026, ambiente=dev
```

Las tags salen de `default_tags` en el provider. `ambiente` toma el valor de `terraform.workspace`.

### Invocación respondiendo

```bash
aws lambda invoke --function-name orderflow-notifications-dev \
  --cli-binary-format raw-in-base64-out \
  --payload '{"orderId": "123", "customerId": "c-1"}' respuesta.json && cat respuesta.json
```

Resultado del 11 de diciembre de 2026:

```text
StatusCode:      200
ExecutedVersion: $LATEST
Payload:         {"orderId":"123","customerId":"c-1","message":"Order 123 confirmed"}
```

Captura de la consola: ![Invocación correcta en dev](../observability/capturas/01-lambda-ok.png)

### En producción (`prod`)

Terraform creó los mismos recursos con otro nombre al hacer la release a `main`. Consultado el 12 de diciembre de 2026 a las 03:08 UTC.

```text
FunctionName:  orderflow-notifications-prod
State:         Active
Runtime:       java21
Handler:       mx.edu.orderflow.notifications.Handler::handleRequest
MemorySize:    1024 MB
Timeout:       10 s
Role:          arn:aws:iam::720238108007:role/orderflow-notifications-prod-role
LastModified:  2026-12-12T02:30:50Z   (apply del PR #21)
Tags:          proyecto=orderflow, servicio=notifications-lambda, curso=devops-2026, ambiente=prod
```

Outputs del estado `env:/prod/orderflow/notifications.tfstate`:

```text
alarma_errores  = "orderflow-notifications-prod-errores"
cuenta          = "720238108007"
function_arn    = "arn:aws:lambda:us-east-2:720238108007:function:orderflow-notifications-prod"
function_name   = "orderflow-notifications-prod"
log_group       = "/aws/lambda/orderflow-notifications-prod"
orders_api_user = "orderflow-notifications-prod-orders-api"
sns_alarmas_arn = "arn:aws:sns:us-east-2:720238108007:orderflow-notifications-prod-alarmas"
```

Alarma `orderflow-notifications-prod-errores` en `OK`. Consultas guardadas `orderflow/prod/errores`, `duracion` e `invocaciones`.

**Invocación en `prod`:**

```bash
aws lambda invoke --function-name orderflow-notifications-prod \
  --cli-binary-format raw-in-base64-out \
  --payload '{"orderId": "123", "customerId": "c-1"}' respuesta.json && cat respuesta.json
```

```text
StatusCode:      200
ExecutedVersion: $LATEST
Payload:         {"orderId":"123","customerId":"c-1","message":"Order 123 confirmed"}
```

---

## 2. Pipeline de infraestructura

**Workflow:** [`.github/workflows/infra.yml`](../.github/workflows/infra.yml). Se dispara con cambios en `infra/**`, `notifications-lambda/**`, `pom.xml` o el propio workflow.

| Evento | Workspace | Qué hace |
| --- | --- | --- |
| PR a `develop` | `dev` | `fmt -check`, `validate` y `plan`. El plan se publica en el resumen del job |
| Merge a `develop` | `dev` | `plan` y `apply` |
| PR a `main` | `prod` | `fmt -check`, `validate` y `plan` |
| Merge a `main` | `prod` | `plan` y `apply` |

- **OIDC, sin access keys:** `aws-actions/configure-aws-credentials` asume el rol que está en `vars.AWS_TERRAFORM_ROLE_ARN`. No hay secretos de AWS en el repositorio.
- **Concurrencia:** cada PR tiene su propio grupo para el plan, y un commit nuevo cancela el plan anterior. Cada ambiente tiene su grupo para el apply, que nunca se cancela. Si un plan y un apply coinciden, el lock de S3 los ordena (`-lock-timeout=10m`).

### Plan visible en el PR

Evidencia principal: el [PR #14](https://github.com/iPeterMoon/orderflow-luma/pull/14), que agregó la alarma y las consultas a `infra/`.

**Plan en el PR:** run [48426701497](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48426701497) (`pull_request`, en verde). El plan completo está en el resumen del job.

```text
Assuming role with OIDC
Authenticated as assumedRoleId AROA2PMMJLVTUJRWFDIAA:GitHubActions
Run terraform fmt -check -recursive
Switched to workspace "dev".
Plan: 5 to add, 1 to change, 0 to destroy.
```

### Apply después del merge

**Apply en el merge a `develop`:** run [48705103434](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48705103434) (`push`, en verde).

```text
Assuming role with OIDC
Plan: 6 to add, 1 to change, 0 to destroy.
Apply complete! Resources: 6 added, 1 changed, 0 destroyed.
```

El PR #10 tiene la misma pareja: el plan en [48404374887](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48404374887) y el apply en [48407281371](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48407281371).

### Release a `main`: plan y apply en `prod`

El [PR #21](https://github.com/iPeterMoon/orderflow-luma/pull/21) (`develop → main`) lo abrió Pedro Luna y lo aprobó Norma Beltrán.

**Plan en el PR:** run [48915632632](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48915632632) (`pull_request`, en verde). Como `prod` no existía, se crea todo:

```text
Assuming role with OIDC
Success! The configuration is valid.
Plan: 11 to add, 0 to change, 0 to destroy.
```

**Apply después del merge:** run [48919523987](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48919523987) (`push` a `main`, en verde):

```text
Assuming role with OIDC
Switched to workspace "prod".
Success! The configuration is valid.
Plan: 11 to add, 0 to change, 0 to destroy.
aws_iam_user.orders_api: Creation complete after 0s [id=orderflow-notifications-prod-orders-api]
aws_iam_role.lambda: Creation complete after 0s [id=orderflow-notifications-prod-role]
aws_sns_topic.alarmas: Creation complete after 0s [id=arn:aws:sns:us-east-2:720238108007:orderflow-notifications-prod-alarmas]
aws_iam_role_policy_attachment.logs: Creation complete after 1s
aws_sns_topic_subscription.correo[0]: Creation complete after 1s
aws_lambda_function.notifications: Creation complete after 14s [id=orderflow-notifications-prod]
aws_iam_user_policy.orders_api_invoke: Creation complete after 1s
aws_cloudwatch_query_definition.errores: Creation complete after 1s
aws_cloudwatch_query_definition.duracion: Creation complete after 1s
aws_cloudwatch_query_definition.invocaciones: Creation complete after 1s
aws_cloudwatch_metric_alarm.errores: Creation complete after 1s [id=orderflow-notifications-prod-errores]
Apply complete! Resources: 11 added, 0 changed, 0 destroyed.
```

En el mismo `push` a `main` también pasaron CI ([48919523921](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48919523921)) y Calidad con el quality gate de Sonar ([48919523951](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48919523951)).

### Aprobado por otro integrante

El [PR #12](https://github.com/iPeterMoon/orderflow-luma/pull/12) (Minikube) y la release [PR #21](https://github.com/iPeterMoon/orderflow-luma/pull/21) (`develop → main`) tienen la aprobación de Norma Beltrán.

### OIDC

El workflow asume `arn:aws:iam::720238108007:role/gha-terraform-orderflow` (variable `AWS_TERRAFORM_ROLE_ARN`). En el log se ve `Assuming role with OIDC`.

Secretos y variables del repositorio (`gh secret list` y `gh variable list`). No hay ninguna llave de AWS:

```text
Variables:  AWS_REGION, AWS_TERRAFORM_ROLE_ARN
Secretos:   ALARMA_EMAIL, NEXUS_DOCKER_PASSWORD, NEXUS_DOCKER_REGISTRY,
            NEXUS_DOCKER_USERNAME, SONAR_HOST_URL, SONAR_TOKEN
```

**Proveedor OIDC de GitHub registrado en la cuenta:**

![Identity provider token.actions.githubusercontent.com](avance-final/capturas/oidc-identity-provider.png)

**Trust policy del rol `gha-terraform-orderflow`:**

![Trust policy del rol gha-terraform-orderflow](avance-final/capturas/oidc-trust-policy.png)

Qué se lee en la trust policy:

| Parte | Valor | Qué significa |
| --- | --- | --- |
| `Principal.Federated` | `oidc-provider/token.actions.githubusercontent.com` | Solo pueden asumir el rol tokens que emite GitHub Actions |
| `Action` | `sts:AssumeRoleWithWebIdentity` | Credenciales temporales a cambio del token OIDC, sin access keys |
| `aud` | `sts.amazonaws.com` | El token tiene que haberse pedido para AWS STS |
| `sub` | `repo:iPeterMoon@*/orderflow-luma@*:ref:refs/heads/main`, `...:ref:refs/heads/develop` y `...:pull_request` | Solo este repositorio, y solo desde `main`, `develop` o un Pull Request. Coincide con los eventos del workflow: apply en `main` y `develop`, plan en PRs |

---

## 3. orders-api en Minikube

**Archivos:** [`docker-compose.yml`](../docker-compose.yml) con las etiquetas de Kompose, y [`k8s/`](../k8s/) generado con `kompose convert -f docker-compose.yml -o k8s/` (Kompose 1.38.0).

### Qué corregimos de lo que generó Kompose

Se compara el commit `da784cf` (salida de Kompose) contra `4610f6f` (corregido).

| Campo | Kompose generó | Quedó | Por qué |
| --- | --- | --- | --- |
| `spec.replicas` | `1` | `2` | Lo pide el entregable. Con 2 réplicas el Service sigue respondiendo si un pod se reinicia |
| `readinessProbe` | `tcpSocket` al puerto 8080 | `httpGet /actuator/health`, `initialDelaySeconds: 10`, `periodSeconds: 5` | El puerto abierto no significa que Spring haya terminado de arrancar. El health de Actuator responde `UP` solo cuando la app está lista |
| `livenessProbe` | No existía | `httpGet /actuator/health`, `initialDelaySeconds: 30` | Kubernetes reinicia el pod si la app se cuelga |
| `imagePullPolicy` | `IfNotPresent` (con la etiqueta `kompose.image-pull-policy`) | Igual | La imagen `orders-api:1.0.0` es local y se carga a Minikube; no existe en ningún registro |
| Service `type` | `NodePort` (con la etiqueta `kompose.service.type`) | Igual | Para llegar desde fuera con `minikube service` |
| `env` y `envFrom` | Solo `APP_VERSION` | Más `NOTIFICATIONS_LAMBDA_FUNCTION_NAME`, `AWS_REGION` y las credenciales desde el Secret `orders-api-aws` (`optional: true`) | Para que `orders-api` invoque la Lambda (ver la sección 3.1). Kompose habría escrito las llaves en texto plano en el manifiesto |

### Cómo se levanta

```bash
minikube start
docker build -t orders-api:1.0.0 .
minikube image load orders-api:1.0.0
kubectl apply -f k8s/
kubectl get pods -o wide
curl "$(minikube service orders-api --url)/actuator/health"
```

Resultado del 11 de diciembre de 2026 (Minikube con driver Docker):

```text
$ kubectl get deploy,pods,svc -o wide
NAME                         READY   UP-TO-DATE   AVAILABLE   IMAGES
deployment.apps/orders-api   2/2     2            2           orders-api:1.0.0

NAME                             READY   STATUS    RESTARTS   IP
pod/orders-api-8554df9df-jzc5g   1/1     Running   0          10.244.0.4
pod/orders-api-8554df9df-rmqqg   1/1     Running   0          10.244.0.3

NAME                 TYPE       CLUSTER-IP     PORT(S)
service/orders-api   NodePort   10.107.18.20   8080:32658/TCP
```

```text
$ kubectl describe pod orders-api-8554df9df-jzc5g
    Liveness:   http-get http://:8080/actuator/health delay=30s timeout=1s period=10s #success=1 #failure=3
    Readiness:  http-get http://:8080/actuator/health delay=10s timeout=1s period=5s #success=1 #failure=3
Conditions:
  Ready              True
  ContainersReady    True
Events:
  Warning  Unhealthy  kubelet  Readiness probe failed: Get "http://10.244.0.4:8080/actuator/health": connect: connection refused
```

El evento `Readiness probe failed` muestra el readiness funcionando. Mientras Spring arrancaba, el pod no estaba `Ready` y el Service no le mandaba tráfico. Con el `tcpSocket` que generó Kompose, el pod se habría marcado listo en cuanto abriera el puerto.

```text
$ kubectl port-forward svc/orders-api 18080:8080

$ curl -s localhost:18080/actuator/health
{"status":"UP","groups":["liveness","readiness"]}

$ curl -s -X POST localhost:18080/api/orders -H "Content-Type: application/json" -d '{"customerId":"c-1","total":250}'
Order[id=1001, customerId=c-1, total=250, status=CREATED]   [HTTP 201]

$ curl -s localhost:18080/api/orders
[{"id":1001,"customerId":"c-1","total":250,"status":"CREATED"}]
```

### 3.1 orders-api invoca notifications-lambda al crear una orden

Cada `POST /api/orders` válido crea la orden y después invoca `notifications-lambda` con el evento que espera su handler: `{"orderId": "1001", "customerId": "c-1"}`.

```text
Cliente ──POST /api/orders──▶ orders-api (Minikube) ──lambda:InvokeFunction (Event)──▶ orderflow-notifications-dev
         ◀── 201 Order[...] ──                                                          └─▶ logs en CloudWatch
```

**Decisiones:**

| Decisión | Por qué |
| --- | --- |
| Invocación asíncrona (`InvocationType.EVENT`) | El `POST` no espera a la Lambda ni a su arranque en frío. AWS responde `202` en cuanto acepta el evento |
| Si AWS falla, la orden se crea igual | Notificar es secundario. Una falla solo deja un `WARN` en el log y el `POST` sigue respondiendo `201`. El contrato de la API no cambia |
| Notificación fuera del bloque `synchronized` | Llamar a AWS no frena las demás peticiones |
| Sin `NOTIFICATIONS_LAMBDA_FUNCTION_NAME` no se notifica | Las pruebas y `mvn spring-boot:run` en local funcionan sin AWS |
| Usuario IAM `orderflow-notifications-<workspace>-orders-api` creado con Terraform, con permiso solo para `lambda:InvokeFunction` sobre esta función | Mínimo privilegio. Minikube no tiene identidad de AWS como EKS, así que hace falta una access key |
| La access key no se crea con Terraform | Así el secreto no queda en el estado de S3. Se genera en la consola de IAM y vive solo en el Secret de Kubernetes, nunca en el repositorio |

**Código:** [`OrderNotifier`](../orders-api/src/main/java/mx/edu/orderflow/orders/OrderNotifier.java), [`LambdaOrderNotifier`](../orders-api/src/main/java/mx/edu/orderflow/orders/LambdaOrderNotifier.java), [`NotificationsConfig`](../orders-api/src/main/java/mx/edu/orderflow/orders/NotificationsConfig.java) e [`infra/orders-api.tf`](../infra/orders-api.tf).

**Pruebas:** 8 pruebas nuevas, con 24 en total en verde (`mvn clean test`). Revisan que:
- se invoque la Lambda en modo `EVENT`, con el nombre de función y el evento correctos;
- una falla de AWS no rompa la creación de la orden;
- una orden inválida no se notifique;
- sin nombre de función, las notificaciones queden apagadas.

**Cargar las credenciales en Minikube** (una vez, con la access key del usuario `orderflow-notifications-dev-orders-api`):

```bash
kubectl create secret generic orders-api-aws \
  --from-literal=AWS_ACCESS_KEY_ID=<access key> \
  --from-literal=AWS_SECRET_ACCESS_KEY=<secret key>
kubectl rollout restart deploy/orders-api
```

**Sin credenciales** (11 de diciembre de 2026). La orden se crea y el log avisa que no pudo notificar:

```text
$ curl -s -X POST localhost:18080/api/orders -H "Content-Type: application/json" -d '{"customerId":"c-sin-credenciales","total":99}'
Order[id=1001, customerId=c-sin-credenciales, total=99, status=CREATED]  [HTTP 201]

$ kubectl logs <pod>
INFO  NotificationsConfig   : Las órdenes nuevas se notifican a la Lambda orderflow-notifications-dev en us-east-2
WARN  LambdaOrderNotifier   : No se pudo notificar la orden 1001 a orderflow-notifications-dev: Unable to load credentials from any of the providers in the chain ...
```

**El usuario IAM se creó con el pipeline** al mergear el [PR #19](https://github.com/iPeterMoon/orderflow-luma/pull/19). Es el run [48905032558](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48905032558):

```text
Assuming role with OIDC
Plan: 2 to add, 1 to change, 0 to destroy.
aws_iam_user.orders_api: Creation complete after 0s [id=orderflow-notifications-dev-orders-api]
aws_iam_user_policy.orders_api_invoke: Creation complete after 0s [id=orderflow-notifications-dev-orders-api:invocar-notifications-lambda]
Apply complete! Resources: 2 added, 1 changed, 0 destroyed.
```

**De punta a punta, con credenciales** (12 de diciembre de 2026, horas en UTC). Se creó el Secret `orders-api-aws` con la access key del usuario y se reinició el deployment.

1. Se crea la orden en `orders-api`, que corre en Minikube:

```text
$ curl -s -X POST localhost:18080/api/orders -H "Content-Type: application/json" -d '{"customerId":"c-demo","total":350}'
Order[id=1001, customerId=c-demo, total=350, status=CREATED]  [HTTP 201]
```

2. `orders-api` invoca la Lambda y AWS acepta el evento (`202`):

```text
$ kubectl logs <pod>
00:26:35  INFO  NotificationsConfig   : Las órdenes nuevas se notifican a la Lambda orderflow-notifications-dev en us-east-2
00:26:50  INFO  LambdaOrderNotifier   : Notificación de la orden 1001 enviada a orderflow-notifications-dev (status 202)
```

3. La Lambda se ejecuta en el mismo segundo. Grupo de logs `/aws/lambda/orderflow-notifications-dev`:

```text
00:26:49  INIT_START Runtime Version: java:21.mainline.v136
00:26:50  START RequestId: a7b49fae-12b6-4a0b-8133-3903881609a1 Version: $LATEST
00:26:50  END RequestId: a7b49fae-12b6-4a0b-8133-3903881609a1
00:26:50  REPORT RequestId: a7b49fae-12b6-4a0b-8133-3903881609a1  Duration: 16.86 ms  Billed Duration: 369 ms  Memory Size: 1024 MB  Max Memory Used: 102 MB  Init Duration: 351.76 ms
```

El `INIT_START` es un arranque en frío de 352 ms. Como la invocación es asíncrona, el `POST` no lo esperó.

---

## 4. Observabilidad

La evidencia completa está en [`observability/logs-insights.md`](../observability/logs-insights.md). La alarma y las consultas se crean con Terraform en [`infra/observability.tf`](../infra/observability.tf).

- **Alarma:** `orderflow-notifications-<workspace>-errores`. Usa `AWS/Lambda` → `Errors`, con `Sum >= 1` en 1 minuto y `treat_missing_data = notBreaching`. Avisa por SNS al entrar en ALARM y al volver a OK.
- **Consultas guardadas:** `orderflow/<workspace>/errores`, `duracion` e `invocaciones`.

| Captura | |
| --- | --- |
| Error provocado (evento `{}`) | ![Error](../observability/capturas/02-lambda-error.png) |
| Alarma en ALARM | ![ALARM](../observability/capturas/03-alarma-en-alarma.png) |
| Alarma de vuelta en OK | ![OK](../observability/capturas/04-alarma-ok.png) |
| Consulta 1: errores | ![errores](../observability/capturas/05-consulta-errores.png) |
| Consulta 2: duración | ![duracion](../observability/capturas/06-consulta-duracion.png) |
| Consulta 3: invocaciones | ![invocaciones](../observability/capturas/07-consulta-invocaciones.png) |

---

## 5. Métricas DORA

Los números, sus fuentes y la mejora propuesta están en [`observability/dora.md`](../observability/dora.md).

---

## Quién hizo qué

Sacado de los Pull Requests mergeados.

| Integrante | Usuario de GitHub | Aportes en este avance |
| --- | --- | --- |
| Pedro Luna | `iPeterMoon` | Orquestación en Minikube: `docker-compose.yml`, manifiestos con Kompose y correcciones (2 réplicas, readiness y liveness) (#12) y release a `main` (#21) |
| Denise García | `DeniseGarc` | notifications-lambda con Terraform, estado en S3 y pipeline OIDC (#10) |
| Juan Olivarría | `Juamp-i5` | Alarma de errores y consultas de Logs Insights en Terraform (#14), ajuste de memoria de la Lambda (#15), `orders-api` invoca la Lambda al crear una orden (#19), fix de `GET /api/orders/{id}` (#11), frontend `orders-web` (#13) y este documento de evidencia (#18, #20 y el hotfix con la evidencia de `prod`) |
| Norma Beltrán | `normabeltraan` | Evidencia de la alarma y de las consultas (#16), métricas DORA y mejora propuesta (#17), revisión y aprobación de la release a `main` (#21) |

## Cómo se entregó

- Todo entra a `main` por Pull Request, y cada PR lo mergea un integrante distinto al autor. La release a `main` ([#21](https://github.com/iPeterMoon/orderflow-luma/pull/21)) la abrió Pedro Luna, y Norma Beltrán la aprobó y la mergeó.
- La evidencia de `prod` y la actualización de DORA entraron con un hotfix desde `main`, porque solo existen después de la release.
- Tag sobre `main` al corte:
  ```bash
  git switch main && git pull
  git tag avance-final && git push origin avance-final
  ```
