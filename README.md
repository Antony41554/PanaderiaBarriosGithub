# Panadería Barrios

Sistema del caso ideal de ejemplo: web React/Vite, API NestJS, PostgreSQL 18/Prisma, archivos privados y Android (Capacitor + complemento Kotlin/Compose). Procesos comerciales/productivos persistentes con permisos, versiones e idempotencia. Los datos son ficticios y los documentos informativos, sin validez tributaria.

[Aplicación pública](https://panaderiabarrios.onrender.com) · [Repositorio](https://github.com/Antony41554/PanaderiaBarriosGithub). Render con corrección de imágenes Capacitor en b717a07 (CI 47735309839 aprobada); la versión anterior 44b5b11 conserva sus 41 comprobaciones API y 28 de navegador. La confirmación UI midió 1135 ms en una muestra activa; el arranque frío gratuito se informa por separado.

## Ejecutar

Node 24.18.x; `npm ci --include=dev`, `npm run build`, `npm run start:prod`. Abrir [aplicación local](http://localhost:3000). `npm run dev:web` utiliza Vite 5173 con proxy a API 3000. No se aplican migraciones ni semillas al arrancar.

Configurar variables privadas según `.env.example`. Desarrollo utiliza `.env.development.local`; producción exige variables explícitas y origen HTTPS. Base/archivos solo servidor. Los accesos ficticios locales están en `.development/accesos.json`, ignorado y nunca publicable. No copiar secretos a código, capturas o informes.

[Manual de operación](docs/guia_operacion.md) · [Despliegue/recuperación](docs/despliegue_recuperacion.md) · [Informe técnico WSDM](docs/informe_tecnico.md) · [OpenAPI](docs/api/openapi.v1.json).

## Alcance construido

Identidad propia y flujo Google; experiencias/sedes/permisos; catálogo/categorías/packs, carrito y direcciones; inmediato/futuro y recojo/delivery; pedidos asistidos/seguimiento/solicitudes; inventario FEFO/incidencias; venta/pago registrado/PDF/anulación/devolución; promociones/cupos/resultados; recomendación explicable, aprobación, ejecución comercial/futura, merma/históricos; reportes autorizados. Una interfaz no acredita proceso completo: consultar resultados y límites.

## Verificar

`npm test`, `npm run test:e2e` y `npm run check:docs`. Integración sobre entorno privado ficticio: scripts/test-commerce.mjs, test-processes.mjs, test-identity.mjs, check-web.mjs, check-android.mjs y backup-local.mjs. Ejecutar suites de escritura secuencialmente. El doble de verificador Google está identificado como tal; no acredita OAuth real.

[Estado y evidencia](contexto/00_estado_actual.md) · [Matriz de ejecución](docs/evidencia/cobertura_ejecucion.md) · [Fuente central](contexto/README.md) · [Plan PB-01–25](contexto/27_plan_implementacion.md).

[Auditoría pública de roles](docs/evidencia/verificacion_roles.md): 234 controles API aprobados; 63 web aprobados y dos fallidos por edición de cliente comercial (QA-STAFF-01, abierto). Ambos empleados completaron pedido asistido hasta cobro/entrega; el resultado no certifica todas las acciones administrativas.

[Imágenes del catálogo](docs/imagenes/README.md): 24 productos visibles con fotografías genéricas ya asignadas, según instrucción del titular; fuentes, licencias y evidencia de carga pública. La correspondencia exacta queda para su revisión posterior.

## Android y verificación

APK release principal: apps/mobile/android/app/build/outputs/apk/release/app-release.apk. Complemento: apps/android-native/app/build/outputs/apk/release/app-release.apk. Ambos firmados y construidos contra HTTPS público, sin depuración/backup/HTTP y sin ofuscación (DEC-21, ABI de instrumentación). Clave privada excluida de Git. [Certificados, hashes y controles](docs/evidencia/android-release/build.json); [instrumentación release](docs/evidencia/android-release/results.json): tres pruebas Kotlin y una Capacitor aprobadas contra Render, con capturas recuperadas/revisadas y fallos anteriores conservados. Los APK debug/pruebas locales anteriores siguen separados en docs/evidencia/android.

Código publicado y tres CI aprobadas; Render desplegado con configuración privada y persistencia reales. Google tiene el origen público y dos clientes Android release configurados con autorización del titular; [evidencia de configuración](docs/evidencia/google-public-configuration.json). La prueba interactiva Google por plataforma/recuperación y copia independiente privada de firma requieren al titular; no se infieren de un formulario ni de las pruebas con doble. El alojamiento gratuito puede tardar 50 s o más al reactivarse; no garantiza continuidad comercial ni 10 s en frío. Originales preservados fuera del repositorio.


Actualización posterior del titular (DEC-18/19/20, 2026-12-06): espera máxima aceptada 10 s; registro/ingreso Google confirmados manualmente por el usuario; publicación GitHub y despliegue Render sin pago autorizados. Estas decisiones sustituyen las restricciones/metas anteriores del ejemplo, conservadas como historia. No acreditan por sí solas OAuth Android/recuperación/origen público, firma release, despliegue ni CAL-02 integral. Resultados y pendientes vigentes en contexto/00, 03, 16, 18 y docs/evidencia/acceptance-update.json.


[Imágenes en Capacitor corregidas](docs/evidencia/capacitor-images/README.md): cambio en servidor, comprobado con el mismo APK release distribuido. No necesita instalar otro APK; conserva evidencia y límites de la prueba.
