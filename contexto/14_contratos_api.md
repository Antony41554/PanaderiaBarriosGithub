# Contratos de API e integración

## Contrato vigente — DT implementado

La fuente estructurada es [OpenAPI 3.1](../docs/api/openapi.v1.json), generada por [build-contract.mjs](../scripts/build-contract.mjs) desde controladores compilados Nest y validadores Zod exportados, sin leer credenciales ni conectar servicios. Inventario actual: 96 operaciones, 90 esquemas. Las restricciones cruzadas (aptitud, RUC verificador, permisos, capacidad, precios y estados) siguen siendo autoridad del caso de uso; JSON Schema no expresa todas. La marca PARCIAL en una operación indica que el inventario no certifica todos sus subcasos de prueba.

Base /api/v1. GET /api/health expresa vida; GET /api/readiness comprueba conexión/esquema inicial y responde 503 seguro ante fallo; ninguna acredita por sí sola venta/archivos/Google. Web, Capacitor y Kotlin usan esta misma API. Credenciales PostgreSQL/S3 solo en servidor.

IDs UUID cadena. Dinero cadena de dos decimales; costos hasta cuatro; cantidades hasta tres y paso/unidad validado. Instantes ISO con zona, almacenamiento UTC; agenda/fecha civil America/Lima. Listados autorizan antes de contar/paginar. Catálogo pageSize 1..100, selección hasta 30 productos; filtros calculados/precio final limitan evaluación a 500 candidatos, con rechazo explícito si se excede. Reportes acotan 93 días/10 000 filas, sin truncamiento silencioso.

## Identidad y transporte

Login WEB crea cookie pb_session HttpOnly, SameSite=Lax, Secure en producción. No devuelve bearer. Mutaciones de cookie exigen Origin permitido y X-CSRF-Token obtenido por sesión. Login también valida origen. NATIVE devuelve sesión opaca solo al código nativo; Keystore la cifra y el puente no la expone a JavaScript. No usar bearer dentro de localStorage. X-Context-Id selecciona experiencia y sede ligada a sesión; no permite elevar rol ni leer otra propiedad.

Sesión absoluta 12 h, inactividad 30 min, revocación por logout/cambio de contraseña/accessVersion. Google usa challenge de propósito REGISTER/RECOVER/LINK, nonce y prueba de un uso de diez minutos; servidor verifica firma/audiencia/email_verified/nonce. Cookie pb_identity en web o x-identity-proof nativo. LINK exige identidad y contraseña actual. El doble usado en test-identity solo prueba el flujo posterior a verificación, no OAuth real.

## Cotizar, confirmar y cerrar

POST quotes usa purpose ORDER o DIRECT, siteId, mode INMEDIATO/FUTURO, delivery RECOJO/DELIVERY, items (productId/quantity), contact, receipt y agenda/dirección según variante. No usa lines ni PEDIDO_PROPIO/VENTA_DIRECTA del borrador inicial. Servidor calcula precio, campañas, envío, cantidades agregadas de packs y aptitud. Cotizar no reserva.

Confirmar usa quoteId/acceptedDigest y clave de operación; revalida en la transacción. PRICE_CHANGED devuelve replacementQuote público sin costos/asignaciones para aceptar explícitamente. Una aceptación nueva no debe quedar atrapada en el digest antiguo. Confirmado conserva snapshot y versión de condiciones. Futuro crea necesidades dedicadas; no exige ni descuenta stock comercial. Venta de pedido consume sus asignaciones y precios históricos. Directa usa cotización DIRECT y unidades libres.

Pago EFECTIVO valida recibido/cambio; EXTERNO exige referencia/verified=true como declaración del operador, sin conexión bancaria. Venta, pago, documento, consumo, historial y entrega se confirman atómicamente. PDF protegido regenerable fuera de esa transacción. Anular registra evento/devolución financiera independiente y solo reintegra la parte física apta declarada contra lote original; nunca reabre pedido entregado.

## Versiones y comandos

PATCH y comandos exigen expectedVersion donde la entidad es editable. Cambios de pedido diferencian operationalVersion de conditionsVersion. El servidor expone comandos preparar/listo/despachar/cancelar, no escritura libre de estado. Solicitudes mantienen pedido original hasta conformidad de propuesta vigente y revalidación. Producción conserva original/approved y ejecuciones separadas; consulta de entradas de un producto evita cargar todos los históricos en cada listado.

## Idempotencia y recuperación SIS-05

Idempotency-Key UUID obligatorio en comandos críticos. UNIQUE(actorId,key), huella de tipo/cuerpo/contexto de negocio. Intención durable previa; fila bloqueada durante transacción SERIALIZABLE. Resultado y efectos se confirman juntos. Repetir misma clave devuelve resultado; otro tipo/cuerpo/sede produce IDEMPOTENCY_CONFLICT. Timeout no prueba rollback. Cliente guarda metadatos por actor/experiencia/sede, sin contraseña/cuerpo sensible, y conserva claves ante resultado incierto.

GET operations/{key} proyecta REGISTRADO/NO_REGISTRADO/EN_PROCESO/CONCILIACION y rejected cuando corresponde; exige actor/contexto/permisos vigentes. POST operations/{key}/reconcile obtiene bloqueo; en intención antigua comprueba ausencia de efectos confirmados antes de rechazo definitivo. Si no existe intención, inserta sello único de aborto para impedir ejecución tardía. No declarar inexistencia por un simple 404. No pretende verificar un hecho físico bancario.

## Errores, lectura y compatibilidad

ApiError: code, message, correlationId y operationId/issues cuando corresponda. No SQL, stack, tokens ni datos de terceros. 400 estructura; 401 acceso; 403 permiso; 404 recurso no revelable; 409 versión/estado/precio/stock/clave; 422 semántica; 429 abuso; 503 servicio. Un error guardado de operación conserva code/message; correlationId puede no existir en el payload histórico y se añade al responder HTTP.

No-store en API; TanStack invalida tras mutación sin sustituir revalidación. No hay cola offline ni reintento automático de cobros. Cambios incompatibles requieren versión nueva y actualización coordinada de ambos APK; los clientes no acceden a Prisma ni PostgreSQL. La evidencia efectiva por recorrido está en [18](18_pruebas_criterios_aceptacion.md); no se considera probado todo el inventario por generar OpenAPI.

## Evolución desde PB-02

Se sustituyó el borrador inicial de 21 operaciones y DTO conceptuales por rutas implementadas. Se conserva el alcance normativo de acceso, organización, catálogo, clientes/direcciones/carrito, pedidos/solicitudes, inventario/incidencias, campañas, producción/observaciones, ventas/documentos, archivos, reportes y recuperación. No se retiró un proceso por cambiar el nombre de un DTO.
