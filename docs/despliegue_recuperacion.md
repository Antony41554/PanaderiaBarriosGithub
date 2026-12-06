# Despliegue y recuperación

Estado actualizado: código publicado en GitHub y primera CI aprobada. Servicio Render existente Free/Virginia; configuración pública guardada, archivo privado pendiente de carga y operación pública aún no verificada. La rama Neon `dev-application` es el entorno aislado probado; no sustituye la rama original ni es una aprobación para operación comercial.

## Dependencias externas y puertas concretas

| Servicio | Estado comprobado | Preparación disponible | Intervención/verificación pendiente |
|---|---|---|---|
| Google web | ID público incorporado al entorno privado; cliente previamente configurado para localhost | Nonce, prueba de identidad de un uso, registro/vinculación/recuperación y validación backend | Titular confirma registro/ingreso Google local (DEC-19); revalidar origen público y recuperación, sin extrapolar Android |
| Google Android | Credential Manager y verificación de audiencia web implementados | Paquetes definitivos y firma debug local | Registrar clientes Android por [paquete y SHA-1 debug verificados](android_oauth.md); probar ambos APK con cuenta de prueba. Firma release requiere otra huella |
| Neon PostgreSQL | Cuatro migraciones en dev-application; pruebas reales | Migraciones Prisma y validación segura de configuración | Seleccionar destino público explícito y migrarlo con respaldo previo; no ejecutar MySQL original |
| Neon Object Storage | Bucket uploads privado; carga/lectura y restauración real verificadas | Adaptador S3 y rutas públicas limitadas a imágenes referenciadas | Revalidar desde despliegue público, permisos y cuotas; credenciales solo servidor |
| GitHub | Repositorio local sin primer commit/publicación | Fuente, ignore y CI preparada | DEC-20 autoriza publicar; ejecutar revisión de archivos, publicación y enlace Render, registrando resultados |
| Render | render.yaml preparado, no aplicado | Build/start/health y nombres de variables | Crear servicio existente previsto, enlazar GitHub autorizado, incorporar variables privadas y obtener URL HTTPS |
| Firma Android | Debug disponible, release no configurada | Gradle valida origen y propiedades privadas | Titular custodiar keystore/alias/contraseñas y copia independiente; decidir distribución, registrar huella y compilar/probar release |
| Direcciones públicas y páginas | /privacidad y /terminos incluidas en la web | Contenido honesto del caso ficticio | Publicar URL y añadir origen a Google; responsable/contacto/conservación reales solo si deja de ser ejemplo |

Mientras se resuelven estas puertas, fuente, compilación, pruebas propias, manuales, respaldo y APK debug son independientes. No se pide otro proveedor de identidad, base, almacenamiento, mensajería o alojamiento.

## Publicación controlada

1. Revisar `docs/evidencia`, cambios locales, originales y exclusión de secretos. DEC-20 levanta la restricción de GitHub; publicar versión revisada. CI preparada no equivale a una ejecución remota aprobada.
2. Crear/revisar servicio según `render.yaml`: Node fijado, build `npm ci --include=dev && npm run build`, inicio `npm run start:prod`, `HOST=0.0.0.0`, `TRUST_PROXY=1`, health `/api/health`. Despliegue automático desactivado.
3. Configurar APP_ORIGIN HTTPS real, DATABASE_URL, SESSION_SECRET aleatorio, GOOGLE_CLIENT_ID y variables AWS privadas desde `.env.example`. `APP_EXAMPLE=true` mantiene advertencias y sintéticos. Validación de entorno falla al arrancar si falta configuración esencial, sin mostrar valores.
4. Antes de migrar: suspender escrituras del destino según ventana acordada, hacer respaldo, comprobar artefacto y migraciones revisadas. Ejecutar desde equipo de confianza con PB_ENV_FILE privado apuntando expresamente al destino. El arranque no migra ni siembra.
5. Aplicar migraciones con `npm run db:migrate`. En una base vacía de ejemplo, sembrar expresamente. No resembrar una empresa real ni mover automáticamente los fixtures de desarrollo.
6. Desplegar versión revisada. Verificar health/readiness, HTTPS, cookie Secure/HttpOnly, CSP, inexistencia de secretos en JS/respuestas, autorización por sede/propiedad, archivos, Google, venta y cuatro combinaciones de pedido, PDF, Android contra URL pública y reinicio. Registrar versión/URL/fecha/resultados. No declararlo disponible por un formulario o respuesta de salud.

Render Free tiene suspensión por inactividad, disco efímero y restricciones; no ofrece comandos predeploy ni trabajos puntuales gratuitos. Por ello las migraciones se ejecutan antes desde entorno de confianza y los archivos permanecen en almacenamiento privado, nunca disco de la instancia. Es una integración de presupuesto cero, no certificación de aptitud comercial ni garantía de continuidad. Revalidar condiciones al publicar: [Free](https://render.com/docs/free), [deploys](https://render.com/docs/deploys), [Blueprint](https://render.com/docs/blueprint-spec), [health](https://render.com/docs/health-checks).

## Respaldo y restauración

`node scripts/backup-local.mjs create` produce un archivo cifrado AES-256-GCM en `.development/backups`; la clave privada separada no se incluye en el archivo ni Git. El respaldo captura las 43 tablas y los objetos referenciados; guarda versiones/huellas de migraciones y cifras exactas mediante JSON textual. Se obtiene snapshot consistente de base; ante modificaciones concurrentes de objetos o fallos, no declarar el respaldo válido. La operación real necesita pausa coordinada o revisión de archivos antes de aceptar el snapshot.

`node scripts/backup-local.mjs verify RUTA_PRIVADA` exige entorno ficticio. Restaura en esquema temporal con nombre validado, aplica migraciones archivadas, respeta orden de claves foráneas, compara hashes de todas las filas, prueba corrupción y restaura/lee un objeto con prefijo temporal. Después elimina únicamente ese esquema/prefijo verificados. No reemplaza datos activos. [Resultado ejecutado](evidencia/restore-results.json): 96 comprobaciones, 43 tablas y un objeto; no se generaliza a restauración completa de otra cuenta/proveedor.

Antes de operación real, el titular define frecuencia, retención, responsable, copia fuera del equipo/cuenta, RPO/RTO y ensayo de pérdida de instancia. El archivo local cifrado no es por sí solo una política de respaldo ni protege si se pierden archivo y clave juntos. No publicar claves ni nombres privados completos en evidencia.

## Fallo y reversión

Si falla salud tras publicar, detener despliegue, conservar errores seguros y volver al código previo compatible con esquema. No ejecutar migraciones inversas destructivas automáticamente. Preferir corrección hacia delante revisada; cambios incompatibles requieren plan explícito de respaldo/restauración y parada de escrituras. No restaurar sobre actividad nueva sin reconciliarla.

Tras restauración real: verificar tablas/restricciones/conteos/objetos, usuarios/contextos, pendientes e idempotencia, saldo/reservas/necesidades, pedidos/ventas y PDF. Revocar sesiones/rotar credenciales solo cuando el incidente lo requiera; documentar acciones sin secretos. Un resultado incierto se consulta con su clave y bloqueo durable, no se resuelve repitiendo el cobro.


Actualización posterior del titular (DEC-18/19/20, 2026-12-06): espera máxima aceptada 10 s; registro/ingreso Google confirmados manualmente por el usuario; publicación GitHub y despliegue Render sin pago autorizados. Estas decisiones sustituyen las restricciones/metas anteriores del ejemplo, conservadas como historia. No acreditan por sí solas OAuth Android/recuperación/origen público, firma release, despliegue ni CAL-02 integral. Resultados y pendientes vigentes en contexto/00, 03, 16, 18 y docs/evidencia/acceptance-update.json.


La configuración privada se carga como Secret File barrios.env y PB_ENV_FILE=/etc/secrets/barrios.env, conservando credenciales fuera del repositorio. [Instrucciones del titular](configuracion_render_titular.md). NODE_VERSION público garantiza selección de Node durante build; NODE_ENV/TZ guardados. No iniciar Manual Deploy antes de confirmar la carga.
