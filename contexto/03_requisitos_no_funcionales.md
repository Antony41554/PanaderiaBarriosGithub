# Requisitos no funcionales

Estado: objetivo EX / AC / DT; mediciones y alcance de verificación en 16/18.
Fundamento: SRC-CURSO, SRC-PLANTILLA, SRC-SKILL, grafo RN-22 y §§8,31.

| ID | Exigencia | Criterio de aceptación | Evidencia / dueño |
|---|---|---|---|
| CTX-RNF-01 | Integridad transaccional | Sin reservas excesivas, inventario negativo, duplicación comercial ni cambios parciales en pruebas críticas | Pruebas TST-01–04; documento 13 |
| CTX-RNF-02 | Autorización efectiva | Operaciones y consultas verifican rol, experiencia, sede, propiedad y estado en servidor | TST-05; documento 04 |
| CTX-RNF-03 | Protección de identidad y secretos | Hash seguro, sesiones revocables, recuperación vinculada, secretos fuera de clientes y Git | TST-07, TST-13; documento 15 |
| CTX-RNF-04 | Recuperabilidad | Resultado incierto consultable por identificador; reintento sin duplicación | ESC-30, TST-01; documento 14 |
| CTX-RNF-05 | Accesibilidad | Meta WCAG 2.2 AA aplicable; teclado, foco, nombres, contraste y reflujo revisados | Pruebas manuales + analizador; documento 12 |
| CTX-RNF-06 | Adaptación | 320, 360, 390, 768, 1024, 1366 y 1440 px sin pérdida de acciones ni contexto | ESC-31–32, ESC-44; SRC-WEB RNF-01 |
| CTX-RNF-07 | Rendimiento medible | Catálogo y confirmación de pedido en un máximo de 10 segundos (≤10 000 ms), según DEC-18 del usuario; registrar distribución y arranque frío | DEC-18; SRC-WEB RNF-02/03 como antecedente; documento 16; protocolo PEN-10 |
| CTX-RNF-08 | Mantenibilidad | Límites modulares, dependencias explícitas, formato y tipos comprobados; cambios trazados | Documento 10–11, revisión y CI |
| CTX-RNF-09 | Compatibilidad web/móvil | Contrato común y pruebas en navegadores/Android definidos antes de publicar | Documento 23; versiones mínimas PEN-12 |
| CTX-RNF-10 | Historial y auditoría | Actor, fecha, motivo, origen y consecuencias de cambios sensibles; históricos preservados | Documentos 06,13,15 |
| CTX-RNF-11 | Respaldo y restauración | Copia independiente y restauración comprobada antes de datos operativos | TST-11; política PEN-11 |
| CTX-RNF-12 | Observabilidad | Salud, errores estructurados e identificador de operación sin secretos ni datos personales innecesarios | Documentos 14–17 |
| CTX-RNF-13 | Consistencia entre clientes | Revalidar al operar y actualizar consultas; ninguna caché autoriza venta o permisos | TST-16 |
| CTX-RNF-14 | Presupuesto y portabilidad | Servicios elegidos gratuitos y cuotas conocidas; poder recuperar datos y cambiar alojamiento | Documento 17 |
| CTX-RNF-15 | Documentación verificable | Contexto, código, API, migraciones y pruebas coinciden; sin declarar pruebas ficticias | Documentos 19,24,26 |

Los ejemplos de plantilla no crean por sí solos obligaciones. SRC-WEB RNF-02/03 fijaba catálogo <3 s y confirmación <5 s. DEC-18, instrucción explícita posterior del usuario, sustituye esos umbrales para este ejemplo por un máximo de 10 s en catálogo y confirmación. Los originales y las mediciones previas se preservan; esta es una modificación aceptada del criterio, no otra ejecución ni una aprobación docente.

Definir método, carga, muestras y entorno e informar arranque frío y activo por separado. Reexaminar muestras conservadas contra el nuevo criterio sin cambiar sus valores ni sus fechas. No interpretar 10 s como garantía bajo suspensión del proveedor gratuito ni como motivo para cambiar los límites transaccionales/reintentar cobros. Otros porcentajes/puntuaciones orientativos no son umbrales aceptados. No prometer disponibilidad continua ni funcionamiento comercial sin conexión.
