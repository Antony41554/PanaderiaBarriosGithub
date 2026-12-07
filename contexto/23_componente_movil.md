# Componente móvil

Actualización 1.4.7: [corrección de carga de imágenes](../docs/evidencia/capacitor-images/README.md). El APK original resolvía bien la URL, pero CORP same-origin del servidor impedía incrustar imágenes desde https://localhost. Corrección desplegada solo para imágenes públicas referenciadas; un test JUnit de catálogo paginado/detalle pasa con el mismo release firmado c4357c4d, sin reconstruir la aplicación. No requiere instalar otro APK; la captura actual recuperada está revisada y se conserva el ANR del laboratorio. La instrumentación anterior y esta regresión son ejecuciones diferentes.

Fundamento EX del curso/grafo y AC: Capacitor principal y complemento Kotlin. DEC-17 permite desarrollo directo del caso ideal, sin aprobación docente previa; no se inventa esa aprobación.

## Proyectos implementados

| Cliente | Proyecto/paquete | Responsabilidad |
|---|---|---|
| Principal | apps/mobile/android; pe.barrios.panaderia | Web React empaquetada con Capacitor 9.1.0, experiencias cliente/trabajo y navegación responsive |
| Complemento | apps/android-native; pe.barrios.operaciones | Compose/Retrofit: acceso, contexto, pedidos/lista/detalle/transiciones/nuevo, catálogo y clientes |
| Compartido | apps/android-shared | ApiClient Retrofit, SessionVault Keystore, Credential Manager Google, impresión PDF |

Misma autoridad NestJS/PostgreSQL; ningún inventario independiente. SDK mínimo 26, target 37, compilación 37.2; Java 21, AGP 9.4.1, Gradle 9.8.2 y Compose 2.2.10. Ambos APK debug compilados. SDK/AVD y claves debug privados en .development; no son dependencias de ejecución del servidor.

## Identidad y red

Sesiones opacas nativas cifradas AES-GCM mediante Android Keystore. El puente restringe origen/rutas, usa IO, no registra methodData ni devuelve bearer a JavaScript. Credential Manager obtiene ID Google fuera del WebView, validado por backend con audiencia web y nonce. Clientes Android por paquete/huella aún requieren registro y prueba Google real. No capturar contraseña Google dentro de WebView.

Debug permite HTTP solo bucle local y adb reverse. MainActivity permite contenido mixto únicamente en debug para imágenes del servidor local. Release exige HTTPS y NEVER_ALLOW/cleartext=false. Gradle bloquea release sin PB_SIGNING_PROPERTIES privado y origen público válido. No existen garantía ni firma release por tener debug.

No cola de escrituras offline ni reintento automático; resultado incierto conserva clave/cuerpo/contexto cifrado en nativo y consulta/conciliación antes de repetir. Un éxito de escritura seguido de fallo al refrescar no se convierte en cobro incierto. Logout revoca servidor y borra sesión local. PDF descarga autenticada y usa gestor de impresión Android.

## Evidencia y límites

[Runner instrumentado](../scripts/check-android.mjs): solo emulador, instala app/tests, suministra credenciales por stdin y conserva informe público sin ellas. [Resultados](../docs/evidencia/android/results.json) incluyen versión/huella APK, pruebas y errores reales. Native: salud/catálogo, identidad/cotización/pedido/cierre/PDF/idempotencia/almacenamiento y UI ViewModel/Compose. Capacitor: recursos empaquetados, login puente sin bearer JS, cuenta y logout.

La prueba responsive Playwright no reemplaza estas pruebas APK. Una prueba de puente no certifica Google real, impresora/dispositivo físico, distribución ni todas las pantallas. Firma release, URL pública y smoke contra despliegue son puertas externas en [runbook](../docs/despliegue_recuperacion.md). La prueba con cantidad menor al mínimo se conserva como caso rechazado esperado; después se utiliza mínimo válido.

## Construcción y entrega

Comandos y ubicación APK en [manual](../docs/guia_operacion.md). Compilar web, sincronizar Capacitor, construir ambos proyectos y registrar hashes. Cambios de código/recursos después de una prueba requieren reconstrucción y comprobación afectada. Custodiar firma y copia independiente fuera de Git; Play Store no es requisito previo ni se añade un servicio de pago.


Actualización posterior del titular (DEC-18/19/20, 2026-12-06): espera máxima aceptada 10 s; registro/ingreso Google confirmados manualmente por el usuario; publicación GitHub y despliegue Render sin pago autorizados. Estas decisiones sustituyen las restricciones/metas anteriores del ejemplo, conservadas como historia. No acreditan por sí solas OAuth Android/recuperación/origen público, firma release, despliegue ni CAL-02 integral. Resultados y pendientes vigentes en contexto/00, 03, 16, 18 y docs/evidencia/acceptance-update.json.

## Release firmado y configuración Google — ejecución 1.4.4

Primera iteración de ambos productos y APK test release: firma RSA 3072/PKCS12 común, R8 y API https://panaderiabarrios.onrender.com. scripts/inspect-android-release.py comprueba certificado/paquete/no depuración y, en producto, backup/HTTP desactivados y origen compilado; build.json conserva hashes. La clave queda privada en .development/signing y requiere copia independiente del titular. testBuildType puede seleccionarse con PB_TEST_BUILD_TYPE=release, sin alterar los flags de depuración del producto.

R8 test Capacitor necesitó una regla acotada para metadatos Error Prone. Primer intento instrumentado Kotlin se cerró antes de ejecutar casos por Trace eliminada: first-instrumentation-attempt.json conserva el fallo; consumer-rules.pro retiene esa clase en el APK distribuible, recompilación aprobada y repetición en curso. No se rebajó a debug ni se desactivó R8.

Google Cloud ya tiene los dos clientes Android release y el origen web público, configurados con autorización específica. [Evidencia](../docs/evidencia/google-public-configuration.json) y [huellas](../docs/android_oauth.md). No se confunde configuración persistida con prueba interactiva Google ni se extiende a certificado debug, teléfono físico o recuperación. Queda vigente la restricción a usuarios de prueba y el plazo de propagación informado por Google, sin garantía.

DEC-21 sustituye la selección de ofuscación para esta entrega: minifyEnabled=false, misma firma/HTTPS/no depuración/backup desactivado/Keystore. Los fallos del ejecutor y su relación con la ABI de clases compartidas quedan registrados en incidents.json. Se retiraron las reglas experimentales Trace/Lambda y la supresión de anotación de test; no se mantienen ajustes innecesarios. La entrega admite tamaño mayor para comprobar exactamente el APK firmado que se distribuirá. Pruebas debug y release se distinguen por variantes/hashes.

## Resultado release consolidado — 1.4.4

[Resultado actual](../docs/evidencia/android-release/results.json): tres pruebas Kotlin y una Capacitor aprobadas contra Render sobre los APK firmados sin ofuscación de build.json. Kotlin comprueba salud/catálogo, identidad propia/Keystore/contexto, cotización/pedido/idempotencia/entrega/cobro/PDF y UI de operaciones; Capacitor comprueba recursos web, puente sin bearer JS, cuenta y logout. Se conservaron los fallos de R8, los tres casos fallidos por red/UID del laboratorio y los avisos ANR de System UI. Los dos informes instrumentados y la recuperación visual tienen fechas/hashes propios; la consolidación no fabrica una sola ejecución limpia.

Ambas pantallas iniciales actuales fueron capturadas y revisadas sin ANR después de cerrar solo el aviso observado del emulador. No se repitieron cobros para recuperar imágenes. adb root revocado (uid 2000), fixtures retirados, emulador detenido. Google web público y dos clientes Android están configurados; proveedor interactivo/recuperación y dispositivo/impresora físicos conservan sus pruebas propias pendientes. No se aprueban todos los ESC/TST ni CAL-02 por estas cuatro pruebas.
