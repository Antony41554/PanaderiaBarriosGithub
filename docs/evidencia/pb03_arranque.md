# PB-03: primera base ejecutable local

Fecha: 2026-12-06. Versión de aplicación: 0.1.0. Alcance: arranque web/API,
diagnóstico de datos y navegación; no es el sistema comercial completo.

## Implementación y comprobación

| Elemento | Resultado observado | Límite |
|---|---|---|
| npm run build | Aprobado: contratos, Prisma generado, API TypeScript, frontend Vite | No aplica migraciones ni demuestra reglas comerciales |
| npm run prisma:validate -w @panaderia/api | Esquema inicial válido | Cuatro modelos iniciales, no adaptación completa del SQL |
| npm ci --dry-run --offline --ignore-scripts --no-audit --no-fund | Aprobado, lockfile consistente | Dry-run con caché local; no equivale a instalación en máquina vacía |
| GET / | 200 HTML | Interfaz inicial responsive |
| GET /api/health | 200, status=ok | Proceso API vivo, independiente de base |
| GET /api/readiness | 503, database=connected, schema=pending | Lectura real a PostgreSQL; tablas iniciales no instaladas |
| GET /api/v1/public/catalog | 503 explícito, SERVICE_UNAVAILABLE | No catálogo ficticio ni confirmación de pedidos |
| GET /api/no-existe | 404 JSON, NOT_FOUND | No devuelve HTML de SPA para API desconocida |
| npm test | 7 API + 4 cliente aprobadas | Base de datos simulada explícitamente en pruebas HTTP; no TST de negocio aprobados |
| npm run test:e2e | 8 aprobadas con Edge/Playwright | Aplicación compilada local con DATABASE_URL vacío, sin cambios de base |

El servidor de comprobación principal se dejó en http://localhost:3000.
El puerto es temporal: un proceso detenido requiere volver a arrancar según
[README](../../README.md). El ensayo E2E usa otro proceso aislado en 3137 que
Playwright cierra al terminar; no sustituye el proceso principal.

Se comprobaron 320, 360, 390, 768, 1024, 1366 y 1440 px, navegación
Inicio→Productos→Estado, ruta directa, foco por teclado y ausencia de pageerror.
Capturas de inicio 390/1440 inspeccionadas visualmente; salidas locales en
test-results, excluidas de Git. No se afirma conformidad WCAG completa ni metas
de rendimiento del negocio a partir de estas pruebas básicas.

## Configuración y seguridad

El backend carga .env.local sin copiar valores al cliente. Prisma usa adaptador
pg y pooling pequeño; se hizo SELECT de comprobación, sin DDL/seed/importación.
Prisma generate/validate solo producen/verifican artefactos locales. No se
modificaron neon.ts, bucket, OAuth, Render ni repositorio remoto.

No se exponen errores del driver, SQL, URLs de conexión o secretos en respuestas.
Se comprobó filtro seguro ante excepción interna y que el catálogo pendiente
no se transforme en lista vacía exitosa. Helmet protege respuestas del servidor.

Se fijaron dependencias y lockfile. Override effect=3.22.6 corrige la alerta
alta recibida transitivamente desde Prisma; generate/validate/build/pruebas
pasaron después. npm audit --omit=dev informó cero vulnerabilidades. Auditoría
total mantiene 19 moderadas de herramientas de desarrollo por glob legado;
no se aplicó un cambio mayor forzado que alterara la cadena de pruebas.
Solo se habilitaron scripts de instalación fijados de Prisma/engines/esbuild.

## Estado y siguiente recorrido

PEN-17 resuelto por DEC-17: no hay aprobación académica previa que bloquee.
PB-03 parcial: base ejecutable verificada; migraciones aisladas y comprobación
completa de instalación/actualización aún pendientes. PB-04 y procesos comerciales
continúan según el plan. El esquema inicial no ofrece stock, reservas ni sesiones.
No se declara completado ningún CTX-RF comercial por tener una pantalla inicial.
