# Métricas DORA

Datos al 11 de diciembre de 2026 (hora de México, UTC−7), tomados de GitHub (Pull Requests y GitHub Actions del repositorio `iPeterMoon/orderflow-luma`).

**Despliegue:** Un Pull Request mergeado a `develop` o `main`. 

Periodo: del 16 de septiembre al 11 de diciembre de 2026 (12 semanas). Incluye hasta la release a `main` (#21). El hotfix con esta actualización no se cuenta.

## 5 métricas

| # | Métrica | Valor | Fuente |
|---|---|---|---|
| 1 | Deployment frequency | **19 despliegues en 12 semanas (1.6 por semana)**, concentrados en solo 6 días: 16 sep, 19 oct, 4 dic, 9 dic, 10 dic y 11 dic. Solo 2 llegaron a `main` (#1 y la release #21) | [PRs mergeados](https://github.com/iPeterMoon/orderflow-luma/pulls?q=is%3Apr+is%3Amerged) #1, #2, #3 y #6 a #21 |
| 2 | Change lead time | **Mediana de 1.5 horas** desde el primer commit hasta el merge. Máximo: 86 días (#21): los cambios de `develop` esperaron desde el 16 de septiembre para llegar a `main` | Fecha del primer commit de cada PR contra su fecha de merge (tabla de abajo) |
| 3 | Change fail rate | **11 % (2 de 19)**: el merge del #9 dejó en rojo el CI en `develop` (falla "Iniciar sesión en Nexus Docker") y el merge del #10 dejó en rojo el workflow de Terraform (falla "Credenciales AWS por OIDC"). Del #11 al #21, todos los runs de `push` a `develop` y `main` quedaron en verde | [Run 47371391073](https://github.com/iPeterMoon/orderflow-luma/actions/runs/47371391073) (intentos 1 y 2) y [run 48407281371](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48407281371) (intento 1) |
| 4 | Failed deployment recovery time | **#9: 5 días 1.6 h** (falló el 4 dic a las 09:02, verde el 9 dic a las 10:41). **#10: 1 h 12 min** (falló el 9 dic a las 14:18, verde a las 15:30) | Mismos runs: hora en que terminó el intento fallido contra la hora en que terminó el intento en verde |
| 5 | Deployment rework rate | **5 % (1 de 19)**: despliegues no planeados para corregir un fallo real | [PR #11](https://github.com/iPeterMoon/orderflow-luma/pull/11): `GET /api/orders/{id}` respondía 500 |

### Datos por despliegue

| PR | Rama destino | Primer commit | Merge | Lead time |
|---|---|---|---|---|
| [#1](https://github.com/iPeterMoon/orderflow-luma/pull/1) | main | 16 sep 13:48 | 16 sep 15:17 | 1.5 h |
| [#2](https://github.com/iPeterMoon/orderflow-luma/pull/2) | develop | 16 sep 16:03 | 16 sep 16:27 | 25 min |
| [#3](https://github.com/iPeterMoon/orderflow-luma/pull/3) | develop | 16 sep 16:17 | 16 sep 16:31 | 14 min |
| [#6](https://github.com/iPeterMoon/orderflow-luma/pull/6) | develop | 16 sep 16:56 | 16 sep 17:04 | 8 min |
| [#7](https://github.com/iPeterMoon/orderflow-luma/pull/7) | develop | 16 sep 16:43 | 16 sep 17:31 | 49 min |
| [#8](https://github.com/iPeterMoon/orderflow-luma/pull/8) | develop | 15 oct 22:02 | 19 oct 17:35 | 3.8 días |
| [#9](https://github.com/iPeterMoon/orderflow-luma/pull/9) | develop | 15 oct 09:39 | 4 dic 09:01 | 50 días |
| [#10](https://github.com/iPeterMoon/orderflow-luma/pull/10) | develop | 9 dic 00:56 | 9 dic 14:16 | 13.3 h |
| [#11](https://github.com/iPeterMoon/orderflow-luma/pull/11) | develop | 9 dic 11:08 | 9 dic 12:32 | 1.4 h |
| [#12](https://github.com/iPeterMoon/orderflow-luma/pull/12) | develop | 9 dic 12:37 | 9 dic 16:27 | 3.8 h |
| [#13](https://github.com/iPeterMoon/orderflow-luma/pull/13) | develop | 4 dic 09:21 | 9 dic 16:52 | 5.3 días |
| [#14](https://github.com/iPeterMoon/orderflow-luma/pull/14) | develop | 9 dic 14:18 | 10 dic 20:20 | 30 h |
| [#15](https://github.com/iPeterMoon/orderflow-luma/pull/15) | develop | 9 dic 17:16 | 9 dic 17:20 | 3 min |
| [#16](https://github.com/iPeterMoon/orderflow-luma/pull/16) | develop | 10 dic 21:37 | 11 dic 11:58 | 14.4 h |
| [#17](https://github.com/iPeterMoon/orderflow-luma/pull/17) | develop | 9 dic 16:02 | 11 dic 14:24 | 46.4 h |
| [#18](https://github.com/iPeterMoon/orderflow-luma/pull/18) | develop | 11 dic 16:25 | 11 dic 16:40 | 15 min |
| [#19](https://github.com/iPeterMoon/orderflow-luma/pull/19) | develop | 11 dic 16:43 | 11 dic 17:20 | 37 min |
| [#20](https://github.com/iPeterMoon/orderflow-luma/pull/20) | develop | 11 dic 17:27 | 11 dic 17:53 | 26 min |
| [#21](https://github.com/iPeterMoon/orderflow-luma/pull/21) | main | 16 sep 16:03 | 11 dic 19:29 | 86 días |

## Mejora: revisar cada PR en máximo 24 horas

**Problema:** En 3 de las 4 entregas, un PR se quedó esperando revisión más de las 24 horas que pide nuestro [working agreement](../working-agreement.md): el #8 estuvo abierto 3 días, el #9 44 días y el #14 29 horas. Los otros 16 PRs se revisaron en menos de 15 horas desde que se abrieron.

**Mejora:** Cumplir la regla de revisar en 24 horas. Al abrir un PR se avisa en el grupo de WhatsApp.

**Por qué:** Es un patrón que se repitió en tres avances y depende solo del equipo. Con la regla cumplida, el #9 habría quedado en la rama después de su merge en unos 7 días en lugar de 50, y el lead time máximo del equipo bajaría de 50 días a unos 7.
