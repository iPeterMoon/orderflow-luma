# Métricas DORA · orderflow-luma

Datos al 9 de diciembre de 2026, tomados de GitHub (Pull Requests y GitHub Actions del repositorio `iPeterMoon/orderflow-luma`).

**Despliegue:** Un Pull Request mergeado a `develop` o `main`. 

Periodo: del 16 de septiembre al 9 de diciembre de 2026 (12 semanas). 

## 5 métricas

| # | Métrica | Valor | Fuente |
|---|---|---|---|
| 1 | Deployment frequency | **9 despliegues en 12 semanas (0.75 por semana)**, concentrados en solo 4 días: 16 sep, 19 oct, 4 dic y 9 dic | [PRs mergeados](https://github.com/iPeterMoon/orderflow-luma/pulls?q=is%3Apr+is%3Amerged) #1, #2, #3, #6, #7, #8, #9, #10, #11 |
| 2 | Change lead time | **Mediana de 1.4 horas** desde el primer commit hasta el merge. Máximo: 50 días (#9) | Fecha del primer commit de cada PR contra su fecha de merge (tabla de abajo) |
| 3 | Change fail rate | **22 % (2 de 9)**: el merge del #9 dejó en rojo el CI en `develop` (falla "Iniciar sesión en Nexus Docker") y el merge del #10 dejó en rojo el workflow de Terraform (falla "Credenciales AWS por OIDC") | [Run 47371391073](https://github.com/iPeterMoon/orderflow-luma/actions/runs/47371391073) (intentos 1 y 2) y [run 48407281371](https://github.com/iPeterMoon/orderflow-luma/actions/runs/48407281371) (intento 1) |
| 4 | Failed deployment recovery time | **#10: 1 h 12 min** (falló el 9 dic a las 14:18, verde a las 15:30). **#9: 5 días 1.6 h** (falló el 4 dic a las 09:02, verde el 9 dic a las 10:41) | Mismos runs: hora en que terminó el intento fallido contra la hora en que terminó el intento en verde |
| 5 | Deployment rework rate | **11 % (1 de 9)**: despliegues no planeados para corregir un fallo real | [PR #11](https://github.com/iPeterMoon/orderflow-luma/pull/11): `GET /api/orders/{id}` respondía 500 |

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

## Mejora: revisar cada PR en máximo 24 horas

**Problema:** En 2 de las 4 entregas, un PR se quedó esperando más de las 24 horas que pide nuestro [working agreement](../working-agreement.md): el #8 estuvo abierto 3 días y el #9, 44 días. Son los únicos dos que suben el lead time: los otros 7 PRs entraron en menos de 14 horas.

**Mejora:** Cumplir la regla de revisar en 24 horas. Al abrir un PR se avisa en el grupo de WhatsApp.

**Por qué:** Es un patrón que se repitió en dos avances y depende solo del equipo. Con la regla cumplida, el #9 habría quedado en la rama después de su merge en unos 7 días en lugar de 50, y el lead time máximo del equipo bajaría de 50 días a unos 7.
