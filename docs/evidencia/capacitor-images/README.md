# Corrección de imágenes en Capacitor

Fecha local: 2026-12-06. El titular informó que las imágenes recién asignadas se veían en la web pero no en el APK Capacitor.

Causa: Helmet enviaba `Cross-Origin-Resource-Policy: same-origin` también en las imágenes públicas. La web usa el dominio del servidor; el APK empaquetado usa `https://localhost` y resuelve sus imágenes al dominio HTTPS público. El APK distribuido ya contenía esa resolución correcta. El [ensayo previo de navegador](browser-baseline.json), con el mismo origen local y una imagen real, reprodujo `net::ERR_BLOCKED_BY_RESPONSE.NotSameOrigin` y ancho natural cero.

Corrección: `FilesService.image` permite `cross-origin` únicamente después de comprobar que el archivo es una imagen lista y está referenciada por un producto/categoría activos publicados. La vista previa autenticada conserva `same-origin` y `private, no-store`; las demás rutas conservan su política. No se abre el bucket, modifica CORS global, deshabilita HTTPS ni cambia credenciales. Commit publicado `b717a0700cf19335fad1ffefa8a527b88eda97e5`; [CI 47735309839](https://github.com/Antony41554/PanaderiaBarriosGithub/actions/runs/47735309839) aprobada. Se solicitó Manual Deploy → Deploy latest commit en el servicio existente. La respuesta del control de navegador se perdió tras el clic; no se repitió el despliegue a ciegas. El comportamiento corregido quedó verificado directamente en el servicio público.

## Verificación efectiva

- Tres regresiones HTTP nuevas, con dobles de almacenamiento/base: imagen pública desde origen local, vista previa autenticada/aislada y rechazo de imagen no publicada. Suite completa: **24 API y nueve web aprobadas**, build API aprobado.
- [Cabeceras públicas posteriores](public-headers.json): las 18 imágenes entregan 200 y `cross-origin`; las vistas previas/usuarios sin sesión e imagen inexistente se rechazan con 401/404 y conservan `same-origin`; salud 200.
- [APK instrumentado](corrected.json): **un test JUnit aprobado** sobre el APK release distribuido, sin modificar ni reinstalar una versión nueva de la aplicación. Comprueba una imagen desde el origen real del WebView, fotografías de todas las tarjetas paginadas, URL remota HTTPS, decodificación, detalle y ausencia de desborde. El test exige que el número recorrido coincida con el catálogo obtenido por el puente nativo; la entrega contiene 24 productos públicos. El `println` con el contador no llegó al stream de JUnit: el informe no inventa un contador extraído y conserva el original en instrumentation-original.json.
- SHA-256 del mismo APK antes/después: `c4357c4dcfef062e100c42763c4099aeb7e084b151d414b33774148f0ce66fbc`. Solo se recompiló el APK de pruebas; el usuario **no necesita instalar otro APK** para esta corrección del servidor.
- [Captura recuperada y revisada](catalog-recovered.png): catálogo en el APK original con fotografía visible. No es una captura de navegador responsive. adb permaneció en uid 2000, sin root, y se detuvo el emulador al terminar.

## Incidencias conservadas y límites

[Primer intento](initial-instrumentation.json) y baseline.json: el ensayo Android inicial falló al consultar un elemento DOM que ya no estaba disponible; no acredita por sí solo la causa del defecto. Se añadió una sonda de imagen independiente y espera de elemento antes de recorrer tarjetas; no se cambió la aplicación para ajustar el test. La reproducción concluyente anterior al despliegue es browser-baseline.json.

El laboratorio mostró [ANR de System UI](initial-system-ui-anr.png), independiente de la decodificación aprobada. Se cerró únicamente el botón observado «Close app» de ese aviso, se volvió a abrir el catálogo y se recuperó la captura con lectura/navegación, sin repetir pedidos ni cobros. catalog-release.png conserva la captura instrumentada inicial; la evidencia visual vigente es catalog-recovered.png. La versión original del informe tampoco se reemplaza por una ejecución ficticia sin incidencias.

No se repitieron Google, recuperación, ventas, impresora, Kotlin ni teléfono físico: no forman parte de este fallo. QA-STAFF-01 de edición de clientes permanece abierto. CTX-RF-08/10/39/40 → PB-07/PB-20/PB-22/PB-24 → regresión de entrega HTTP y `CatalogImagesTest` → subcasos H2/H6/H7; no se aprueban todos los escenarios móviles por un caso.

Para el usuario: cerrar y volver a abrir la app y entrar a Productos. Las imágenes y el APK conservan sus identificadores; no se requiere borrar datos ni desinstalar.
