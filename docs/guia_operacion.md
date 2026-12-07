# Guía de ejecución y operación del ejemplo

Este sistema representa una panadería ficticia. Los documentos PDF son informativos; el registro de un pago externo es la declaración del operador, no una verificación bancaria ni un comprobante SUNAT. No se han publicado servicios ni credenciales.

## Ejecutar la versión local

Requisitos: Node 24.18.x, npm compatible, acceso a PostgreSQL 18 y al bucket privado existente. Instalar con `npm ci`, ejecutar `npm run build` y `npm run start:prod`. El comando de arranque no instala, migra ni siembra. En desarrollo lee `.env.development.local`, o el archivo privado indicado por `PB_ENV_FILE`. En producción solo utiliza variables proporcionadas explícitamente.

La aplicación local está en `http://localhost:3000`; API bajo `/api/v1`; salud en `/api/health` y preparación en `/api/readiness`. Un 200 de salud no demuestra autorización, archivos ni cierre comercial. Consultar la especificación [OpenAPI](api/openapi.v1.json).

`.env.example` contiene los nombres publicables. Ningún cliente recibe DATABASE_URL, claves S3, SESSION_SECRET o la contraseña de firma. `.development/accesos.json` contiene los accesos ficticios privados generados; consultar ese archivo localmente, no adjuntarlo a informes, capturas o Git. No utilizar las claves del ejemplo en una operación real.

## Preparar datos en una base vacía aislada

Seleccionar expresamente el entorno privado con `PB_ENV_FILE`. Revisar primero el destino sin imprimir su cadena de conexión. Aplicar `npm run db:migrate`; el SQL MySQL original nunca se ejecuta en Neon. `npm run db:seed` exige `APP_EXAMPLE=true` y datos ficticios; no se usa contra una empresa real. Las cuatro migraciones están en `apps/api/prisma/migrations`.

El ejemplo contiene Centro/Norte, catálogo de productos y packs, campañas y 56 días sintéticos. Las identidades comerciales y de acceso están separadas. Las cuentas registradas desde la aplicación requieren verificación Google donde lo establece el flujo. El alta ficticia del script no acredita esa integración.

## Recorridos

1. Cliente: elegir sede/modalidad, buscar o filtrar, añadir, revisar carrito, acceder, cotizar, aceptar cambios y confirmar. Añadir no reserva. Un futuro usa necesidad dedicada, no stock comercial. Cambiar de selección requiere confirmación al añadir y revalidación. El carrito se limpia después de confirmar el resultado durable.
2. Personal: acceder y elegir experiencia Trabajo y sede. Consultar pedidos; preparar, marcar listo, despachar delivery y registrar entrega/cobro en el estado autorizado. Cada acción revalida permisos, versión, aptitud y cantidades.
3. Caja: venta directa sobre unidades libres o cierre de pedido sobre sus asignaciones. Registrar efectivo o pago externo verificado manualmente y sus datos. Venta, pago, consumo, entrega y número de documento se confirman juntos. Descargar o imprimir el PDF protegido después; regenerarlo no repite la venta.
4. Inventario: registrar entrada con lote/caducidad; consultar movimientos; bloquear/reponer o resolver unidades afectadas. El vencimiento se evalúa al leer y escribir. Una anulación financiera no reincorpora automáticamente productos: registrar devolución física y aptitud por lote.
5. Producción: revisar históricos y advertencias, generar, inspeccionar explicación/observaciones, ajustar con motivo y aprobar. Registrar aptas/rechazadas contra el plan. Lo futuro permanece dedicado; solo lo comercial apto genera stock normal. Revisar capacidad ya realizada y pendiente antes de replanificar.
6. Administrador: administrar usuarios/permisos, sedes/cobertura, clientes, catálogo, campañas, parámetros, solicitudes, incidencias y reportes. El administrador en experiencia Cliente tiene alcance propio. El último administrador activo no puede eliminarse bajo concurrencia.

Los reportes financieros solo se muestran al administrador. Los operativos respetan sede y permiso. Reportes acotan 93 días y 10 000 filas; una consulta demasiado grande se rechaza expresamente. No sumar unidades de distintas unidades físicas ni pedido y venta como dos ingresos.

## Recuperar resultados inciertos

Conservar el identificador de operación. Consultar en Estado de operación antes de repetir. El cliente guarda metadatos del intento por actor y contexto, nunca contraseña. La misma clave/cuerpo devuelve el resultado previo; otro cuerpo con esa clave se rechaza.

Conciliar obtiene bloqueo de la intención durable. Solo cuando demuestra ausencia de efectos registrados permite un rechazo definitivo; una intención inexistente se sella para impedir que una petición tardía se ejecute. El registro de efectos y resultado está en la misma transacción. Este mecanismo no demuestra que un cobro físico externo haya ocurrido: el operador debe verificar su hecho antes de registrar otro.

Un 401 elimina el contexto y datos privados del cliente; volver a acceder. Un 503 se muestra como indisponibilidad y conserva el intento. No existe cola de ventas sin conexión.

## Verificación reproducible

`npm test` ejecuta pruebas unitarias y HTTP con dobles explícitos. `npm run test:e2e` comprueba la base en servidor de pruebas degradado. Los scripts siguientes necesitan el entorno privado de ejemplo, servicios reales y autorización de escritura sobre ese entorno:

```text
node scripts/test-commerce.mjs
node scripts/test-processes.mjs
node scripts/test-identity.mjs
node scripts/check-web.mjs
node scripts/check-work.mjs
node scripts/check-android.mjs
python scripts/validar_documentacion.py --require-originals --report docs/plan/validacion_documental.json
```

Ejecutar las suites comerciales secuencialmente. El test de identidad sustituye expresamente el verificador Google en el proceso de prueba; no demuestra OAuth real. Los scripts crean fixtures TST y hechos históricos. `node scripts/close-test-fixtures.mjs` cancela/desactiva exclusivamente fixtures identificables mediante API, conserva historial y exige empresa de ejemplo. No usarlo como borrado de actividad real.

Los informes en `docs/evidencia` contienen fecha, alcance y resultado real, incluidos fallos. Un caso no ejecutado continúa pendiente aunque tenga código o un escenario parecido aprobado. La cobertura normativa completa se conserva en contexto/27; el estado vigente, en contexto/00 y contexto/18.

## Android

Principal Capacitor: `apps/mobile/android`, paquete `pe.barrios.panaderia`. Complemento Compose/Retrofit: `apps/android-native`, paquete `pe.barrios.operaciones`. SDK mínimo 26; compilación API 37.2, destino 37; Java 21. SDK/Gradle/AVD de esta máquina están en `.development`, fuera de Git.

Compilar web y sincronizar con `npm run sync -w @panaderia/mobile`. En cada proyecto Android ejecutar `gradlew.bat :app:assembleDebug :app:assembleDebugAndroidTest`. Los APK están en `app/build/outputs/apk/debug/app-debug.apk`. Debug utiliza API de bucle local mediante `adb reverse tcp:3000 tcp:3000`; los recursos web están empaquetados. Release exige origen HTTPS y firma privada. El puente transporta sesiones nativas cifradas con Android Keystore sin devolver bearer a JavaScript; los logs Capacitor están desactivados.

`check-android.mjs` solo admite emulador, instala APK y tests y suministra fixtures privados por stdin. Puede reemplazar estos paquetes debug del emulador ante una firma incompatible. No instala automáticamente en teléfonos personales. Google interactivo, impresora física, dispositivo físico y firma release requieren comprobaciones independientes.


Actualización posterior del titular (DEC-18/19/20, 2026-12-06): espera máxima aceptada 10 s; registro/ingreso Google confirmados manualmente por el usuario; publicación GitHub y despliegue Render sin pago autorizados. Estas decisiones sustituyen las restricciones/metas anteriores del ejemplo, conservadas como historia. No acreditan por sí solas OAuth Android/recuperación/origen público, firma release, despliegue ni CAL-02 integral. Resultados y pendientes vigentes en contexto/00, 03, 16, 18 y docs/evidencia/acceptance-update.json.

## Versiones firmadas contra Render

La web publicada es https://panaderiabarrios.onrender.com. No se debe usar localhost como servidor de una entrega Android. Para cada proyecto Android, establecer JAVA_HOME/ANDROID_HOME/GRADLE_USER_HOME válidos y PB_SIGNING_PROPERTIES apuntando al archivo privado existente. Ejecutar:

```text
gradlew.bat :app:assembleRelease :app:assembleReleaseAndroidTest -PPB_API_URL=https://panaderiabarrios.onrender.com -PPB_TEST_BUILD_TYPE=release --no-daemon
```

Los APK distribuibles son app/build/outputs/apk/release/app-release.apk; los de androidTest son exclusivos de pruebas. Ambos productos se entregan sin ofuscación (DEC-21) para preservar ABI del test separado; conservan depuración desactivada, backup desactivado y tráfico HTTP desactivado. scripts/inspect-android-release.py comprueba firma, paquete, origen compilado y flags; scripts/check-artifacts.py compara secretos conocidos en los bytes descomprimidos.

Para instrumentar los APK release establecer PB_ANDROID_VARIANT=release y ejecutar node scripts/check-android.mjs. El ejecutor solo acepta serial emulator-; en el AVD Google APIs userdebug usa adb root únicamente para suministrar por stdin fixtures en el directorio privado de la aplicación bajo prueba, con el UID del proceso instrumentado, con UID/permisos correctos, y revoca root al terminar. No hace depurable el producto ni se ejecuta en teléfonos. Esas credenciales no se empaquetan, no se pasan como argumentos y se eliminan al finalizar conservando historial de negocio. El emulador debe detenerse antes de Gradle en este equipo de 8 GB.

La firma local está en .development/signing y requiere copia independiente privada del titular. No regenerarla si ya existe. [Paquetes/huellas y pendientes Google](android_oauth.md). Publicar/instalar un APK no demuestra registro Google de su paquete/certificado ni funcionamiento del proveedor real.

Si el AVD no resuelve dominios aunque el equipo tenga red, iniciarlo con -dns-server y resolutores IPv4 válidos para esa red (máscara limitada al emulador, sin editar Windows/hosts ni desactivar TLS). [Documentación oficial DNS](https://developer.android.com/studio/run/emulator-networking-dns). El runner verifica resolución y readiness de ejemplo antes de crear fixtures; esa precondición no es una métrica de UI ni keepalive. La instrumentación se ejecuta con UID de la aplicación objetivo: los fixtures temporales requieren ese propietario, aunque sus clases estén en el APK test. Cada fallo y reintento conserva evidencia separada.

Resultado firmado actual: Kotlin tres pruebas y Capacitor una contra Render; informes originales y recuperación visual separados, consolidados por hashes en docs/evidencia/android-release/results.json. capture-android-release.mjs solo arranca/captura pantallas del mismo APK; no repite operaciones. El laboratorio presentó un aviso ANR de System UI, se cerró su botón observado Close app en el emulador aislado y después se revisaron las dos capturas. No ocultar ese incidente ni tratar su recuperación como otra prueba de cobro. Google interactivo sigue siendo comprobación propia con cuenta de prueba del titular.
