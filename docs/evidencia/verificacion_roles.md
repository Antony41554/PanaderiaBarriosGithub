# Verificación de administrador y empleados

Fecha local: 2026-12-06 (America/Lima). Entorno: [servicio público de ejemplo](https://panaderiabarrios.onrender.com). Auditoría solicitada por el titular; operaciones ficticias públicas ya autorizadas, sin movimiento de dinero real. No se modificó código de aplicación ni se desplegó otra versión durante esta revisión.

Resultado: los permisos y los procesos de API comprobados funcionan; la interfaz **no queda completamente aprobada**. Se encontró un fallo reproducible al editar clientes comerciales. La lectura de un módulo no acredita todas sus acciones.

## Evidencia y alcance

- [API](staff-api-results.json): 234 comprobaciones aprobadas, 309 solicitudes. Hubo 195 respuestas exitosas y 114 rechazos previstos: 84 HTTP 403, 15 HTTP 409, tres HTTP 401 y 12 HTTP 404. Los rechazos forman parte de las guardas verificadas; no son errores inesperados.
- [Interfaz](staff-web/results.json): 63 comprobaciones aprobadas y dos fallidas, ambas de QA-STAFF-01, en Edge real con Playwright, escritorio, administrador y empleados Centro/Norte. No hubo errores JavaScript; las dos respuestas HTTP inesperadas fueron los 422 de edición. Las pruebas independientes continúan después de ese fallo, usando el cliente ficticio creado con éxito; no se sustituye una edición fallida por un aprobado API.
- [Matriz normativa de permisos](../../contexto/04_usuarios_roles_permisos.md): rol, experiencia, permiso explícito, sede y propiedad se evalúan separadamente.

| Actor / proceso | Resultado comprobado | Límites |
|---|---|---|
| Administrador / trabajo | Lecturas de diez módulos; API de usuarios/permisos, catálogo/categorías/precios, sede/cobertura y parámetros aislados, promociones y sus transiciones, aprobación productiva, finanzas, anulación/devolución. Alta y edición de producto desde web | Se usan entidades ficticias; no se cambian permisos de cuentas reales ni configuración de Centro/Norte. No se certifican todos los editores web |
| Empleados Centro y Norte | API de inventario, clientes/direcciones, pedidos asistidos de recojo y delivery, preparación/listo/despacho, incidencias, cobro/PDF, venta directa, ejecución de plan aprobado y reportes operativos | Cada empleado actúa en su sede y con sus permisos concedidos; no representa concesión comercial universal |
| Recorrido web de empleado | Consulta de seis módulos operativos, entrada de lote, alta de cliente, pedido asistido de recojo, preparación, listo, entrega y cobro ficticio, consulta de venta y cambio de experiencia | Ver detalle y resultado individual en el JSON; edición de cliente falla, descrita debajo |
| Acciones restringidas | Empleado no administra cuentas, catálogo, sedes, campañas, parámetros o aprobación/cancelación de planes; no obtiene reporte comercial ni anula/devuelve ventas | Rechazo API y restricciones visibles auditadas son evidencias distintas |
| Sesión y alcance | Sede ajena, contexto de otra sesión, administrador/empleado en Cliente, cliente común y personal sin contexto no obtienen poderes de trabajo. Permiso mínimo y array vacío no elevan acceso; edición del usuario ficticio revoca sus sesiones | Protección del último administrador no se repite alterando cuentas reales; su suite histórica conserva otro alcance |

## QA-STAFF-01 — edición de cliente comercial bloqueada

Estado: **abierto, fallo funcional confirmado**. Afecta CTX-RF-21, GCL-01/02, PB-13, TST-15 y la aceptación de PB-25. No depende de una cuenta externa, configuración de Render ni aprobación comercial.

Reproducción: iniciar trabajo con permiso `clients.manage`, abrir Clientes comerciales, registrar un contacto sin cuenta, editarlo, cambiar teléfono y guardar. El alta devuelve 201; la edición devuelve 422 `VALIDATION_ERROR` y no guarda el cambio. Se reprodujo con ambos empleados, Centro y Norte.

Causa contrastada entre solicitud real y fuentes: `ClientsPage` en `apps/web/src/operations-pages.tsx` reinicia el formulario con `{ ...c }` y remite `{ ...values }`. Así incorpora campos de lectura (`id`, `userId`, `name`, `siteIds`, `createdAt`) que `clientInput.strict()` en `apps/api/src/clients/clients.service.ts` rechaza correctamente. El contrato API acepta solamente nombres, apellidos, correo, teléfono, notas y estado. El editor es compartido por administrador y empleado; las ejecuciones de navegador identifican los actores efectivamente probados.

Corrección requerida: construir valores iniciales y comando con los campos editables explícitos, conservar validación estricta en servidor y añadir regresión de creación/edición desde la interfaz. Verificar ambos empleados y administrador, ausencia de campos adicionales en el PATCH y persistencia al recargar; después desplegar y repetir sobre la versión corregida. Esta auditoría no presenta la corrección como realizada.

## Intentos conservados y cuidado de los datos

Los dos primeros intentos API ([inicial](staff-api-initial.json), [segundo](staff-api-second-attempt.json)) contienen 204 comprobaciones aprobadas y una fase fallida cada uno: el fixture de Norte usaba un distrito fuera de cobertura. Era un dato incorrecto del ensayo, rechazado correctamente; se seleccionó una zona activa de esa sede sin cambiar su política. La ejecución posterior contiene 234/234. Sus metadatos de cobertura fueron precisados después, sin cambiar fechas, solicitudes ni resultados.

Los dos primeros intentos UI ([inicial](staff-web/initial.json), [segundo](staff-web/second-attempt.json)) fallaron en el selector de sede: el localizador exacto no coincidía con la etiqueta envolvente del `select`, cuyo texto incluye opciones. Se cambió a coincidencia por prefijo y espera de opción, sin modificar la aplicación. El [tercer intento](staff-web/third-attempt.json) avanzó hasta descubrir el 422 real; el informe vigente continúa operaciones independientes conservando ese fallo.

Fixtures `TST-STAFF` y `TST-UI-STAFF`: usuarios, clientes, categorías, productos y sede temporal se desactivan; pedidos/planes pendientes se cierran cuando procede y campañas se cancelan. Ventas, cobros ficticios, movimientos y auditoría permanecen como historia; no se borra evidencia ni se pretende devolver la base a una fotografía previa. Se cierran las sesiones nativas del ensayo. Las cuentas reales registradas y sus roles no se editan. Los diarios de reintento y accesos quedan en `.development/`, excluidos de Git; los informes no contienen contraseñas, tokens ni datos personales de titulares reales.

## Trazabilidad y pendientes

| Alcance parcial | Tarea → prueba → hito | Evidencia |
|---|---|---|
| Identidad, contexto, usuarios, sede y permisos | PB-04/PB-06/PB-22 → subcasos TST-05/16 → H1/H2/H6 | API positiva/negativa y selector/URLs web |
| Catálogo y precio, inventario y movimientos | PB-07/PB-08 → subcasos TST-02/14 → H2 | API y formularios de producto/lote |
| Clientes, inmediato asistido, delivery y cobro/PDF | PB-10/PB-11/PB-12/PB-13 → subcasos TST-01/04/06/15 → H3 | API y recorrido web; QA-STAFF-01 impide aprobar edición |
| Incidencias, promociones, planificación y ejecución | PB-15/PB-16/PB-17/PB-18 → subcasos TST-02/09/16 → H4/H5 | API por ambos empleados y administrador |
| Reportes operativos y comerciales | PB-19 → subcasos TST-05/08 → H5 | Filtros API y exclusión de reporte financiero en UI de empleado |

No se aprueban íntegramente los 40 CTX-RF, 26 RN, ESC o TST por esta batería. No se volvieron a probar todas las variantes futuras, solicitudes, packs, archivos subidos, todas las mutaciones UI, Android, Google interactivo, pérdida de red, concurrencia de último administrador, accesibilidad exhaustiva o rendimiento integral. Hay suites anteriores con alcance propio. Para empleados con permisos parciales, falta una revisión de todas las opciones visibles por permiso individual: la barrera API comprobada no acredita por sí sola esa adaptación visual.

Reproducción manual autorizada: `node scripts/test-staff-public.mjs` y `node scripts/check-staff-web.mjs`, desde el repositorio y con accesos privados ya disponibles. Crean historia ficticia en el servicio público, no son pruebas para ejecutar automáticamente en CI; un código de salida no cero conserva fallos y requiere leer el informe. La auditoría no instala dependencias, cambia servicios externos ni requiere reconfigurar Google.
