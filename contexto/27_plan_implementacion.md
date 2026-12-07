# Plan integral de implementación de Panadería Barrios

Versión documental: 1.2.0. Fecha: 2026-12-06. Clasificación: AC para alcance/stack existentes y orden de trabajo autorizado; DT para criterios técnicos registrados; PV para políticas abiertas. PEN-17 resuelto por aclaración del usuario: caso ideal de ejemplo, desarrollo directo sin aprobación docente. No constituye evidencia de software implementado.

Este archivo organiza ejecución, dependencias y cobertura. Las definiciones normativas siguen en sus [documentos responsables](README.md); no se duplican como reglas alternativas. La instrucción posterior de continuar autoriza la etapa documental y el avance dentro de las puertas del plan, sin cerrar por sí sola las políticas comerciales. DEC-17 elimina expresamente la puerta académica.

## A. Diagnóstico inicial y brecha

### Comprobación del estado local

Inspección repetida el 2026-12-06, sin consultar cuentas remotas: repositorio Git independiente, main sin primer commit y cero archivos registrados; referencia origin/main ausente localmente. No certifica el estado remoto actual. package.json solo declara @neon/config y @neon/env, instalados 1.14.17 y 2.1.20; lockfile v3. Node local 24.18.0. No hay scripts, código de aplicación, Prisma, migraciones, pruebas ni proyectos Android.

neon.ts declara auth:false y uploads privado. Existen archivos privados excluidos de Git y configuración MCP Neon; su existencia no demuestra conectividad. No se imprimen valores de entorno. Java/javac están en PATH; adb/Gradle no fueron encontrados allí; no se certificó SDK/emulador.

El SQL original tiene 61 tablas y 19 vistas MySQL, sin validación ejecutada. El HTML conserva una simulación en memoria: el análisis estático no detectó fetch/XMLHttpRequest/WebSocket/localStorage/sessionStorage/IndexedDB. Las huellas de los doce materiales originales y cuatro archivos publicables comparados coinciden con el registro de fuentes. El contador histórico de 83 del prototipo no se traslada al producto: son 82 referencias vigentes.

Estado histórico al planificar: no iniciado. El estado actualizado está en 00. Las integraciones previas de [00](00_estado_actual.md) son evidencia histórica, no una nueva certificación. No existen resultados de pruebas de la aplicación nueva.

### Objetivo y límites

Construir web React/TypeScript, API Node/NestJS, PostgreSQL 18/Prisma, archivos Neon privados, identidad propia/Google, procesos comerciales/productivos, reportes, Capacitor y complemento Kotlin sobre la misma API. Mantener el stack completo de [09](09_stack_dependencias.md), incluidos React Router, React Hook Form, Zod, TanStack Query, CSS propio, ECharts, PDFKit y las herramientas de pruebas.

Conservar 40 CTX-RF, 15 CTX-RNF, RN-01 a RN-26, PROM-1 a PROM-7 y producción 7.1 a 7.9; 81 referencias de producto y DEM-01 solo pruebas. MOD-01 retirado. Cubrir ESC-01 a ESC-45 y TST-01 a TST-16.

Preservar originales y experiencia del prototipo, sustituyendo simulaciones por servicios/persistencia. No adoptar el repositorio anterior como norma. Sin SUNAT, pasarelas, contabilidad, recetas/insumos detallados, GPS, optimización industrial, multiempresa ni otras ampliaciones excluidas. Los comprobantes son informativos; pagos externos se registran tras verificación manual.

## B. Decisiones y políticas

### Arquitectura y criterios técnicos

Monolito modular, una base PostgreSQL y clientes compartidos; frontend compilado servido por NestJS. Workspace npm previsto: apps/api, apps/web, packages/contracts, proyecto Capacitor y app Kotlin, más pruebas/documentación. Rutas de código son previsiones, todavía no carpetas implementadas.

| Estrategia | Adopción y límite |
|---|---|
| Hexagonal | Puertos concretos de persistencia/transacción, Google, archivos, PDF y reloj; no interfaz por cada clase |
| Clean Architecture | Dominio/casos de uso hacia dentro; adaptadores/composición fuera; sin duplicar capas para dos etiquetas |
| DDD | Lenguaje, agregados e invariantes en pedidos, inventario, ventas, promociones y producción; CRUD sencillo proporcional |
| CQRS | Comandos y consultas/reportes separados sobre la misma base; sin event sourcing ni almacenes duplicados |
| Repository Pattern | Repositorios específicos donde expresen agregados/bloqueos; no envoltorio genérico de Prisma |
| Inyección | NestJS compone dependencias y adaptadores sustituibles |
| Eventos | Reacciones secundarias postcommit; integridad crítica en PostgreSQL; outbox solo si se justifica obligación durable |
| SOLID | Responsabilidades/contratos explícitos sin multiplicar interfaces |
| DRY | Reglas y contratos comunes centralizados; no unificar conceptos distintos a la fuerza |
| KISS | Una API, una base y despliegue conjunto inicial |
| YAGNI | Sin microservicios, Redis, broker, funciones/realtime externos ni infraestructura preventiva |

Clientes es dueño de personas/contactos comerciales y direcciones; Identidad de cuentas, credenciales, sesiones y permisos. El comprobante se registra dentro del cierre y el PDF se genera/regenera bajo demanda: no requiere una cola. Los avisos al cliente se conservan en historial/consulta; no se agrega correo/push sin requisito.

DT inicial: UUID nuevos como cadenas y códigos comerciales separados; decimales exactos transportados como cadenas; UTC para instantes y America/Lima para agenda; snapshots/versiones; bloqueo ordenado de recursos compartidos; contexto validado por servidor; sesiones opacas revocables. Web con cookie HttpOnly y CSRF; nativo con almacenamiento protegido y sin token expuesto a JavaScript. Parámetros y políticas aún abiertos se resuelven en sus puertas.

Google usa sub verificado, no fusión por email. Android propone Credential Manager y puente Capacitor acotado, sin peticiones arbitrarias ni credenciales en WebView. Primer administrador mediante procedimiento operativo restringido sobre cuenta verificada, solo cuando no hay administrador activo; no endpoint público de elevación.

### Puertas de decisión

Las recomendaciones de política son PV. El negocio decide políticas; equipo técnico decide criterios compatibles; titular configura cuentas; docente confirma aspectos académicos. Aprobar el orden del plan no implica aceptar valores o reglas comerciales pendientes.

| Pendiente | Recomendación / alternativa | Tareas y momento |
|---|---|---|
| PEN-01 | Matriz estado/actor/consecuencia; cambios excepcionales operativos motivados frente a restricción adicional de estados | PB-15, antes de habilitar transición |
| PEN-02 | Permisos enumerados; ajustes sensibles admin hasta delegación aceptada; resolver mínimo en caja | PB-06, PB-08, PB-10, antes de habilitar empleado |
| PEN-03 | Propuestas versionadas; conformidad para cambios materiales; vigencia configurable | PB-15, antes de aplicar solicitud |
| PEN-04 | Argon2id calibrado, alta restringida, recuperación Google; excepcional manual documentada | PB-04, antes de identidad utilizable |
| PEN-05 | Sesión opaca web/native revocable; duración/renovación configurables y contexto aislado | PB-04, PB-05, antes de integrar transportes |
| PEN-06 | Horarios, anticipación, franjas/capacidad reales; fixtures solo pruebas | PB-06, PB-14, antes de futuros reales |
| PEN-07 | Proponer escalas 2 importes/4 costos/3 cantidades; paso por unidad y redondeo explícito | PB-02, PB-07, antes de esquema/cálculo operativo |
| PEN-08 | Sin generar como ausencia; Modificado como revisión que conserva aprobado/ejecutado | PB-14, PB-18, antes de máquina del plan |
| PEN-09 | Datos con procedencia; referencia manual provisional y baja confianza si insuficientes | PB-17, PB-19, antes de afirmar validez empresarial |
| PEN-10 | Protocolo congelado antes de medir y límites de cálculo medidos | PB-02, PB-17, PB-22 |
| PEN-11 | Copia independiente cifrada y custodio; conservación/RPO/RTO definidos por responsable | PB-23, PB-24, antes de datos operativos |
| PEN-12 | Capacitor principal/Kotlin complementario; APK firmado inicial; comprobar dispositivos/funcionamiento, sin aprobación académica bloqueante por DEC-17 | PB-05, PB-20, PB-21, PB-25 |
| PEN-13 | Invitado local sin privados/autenticado persistido; elección explícita entre carritos; no liberar reservas por temporizador inventado | PB-09, PB-15 |
| PEN-14 | /api/v1, IDs/decimales cadena, errores estables y transiciones explícitas | PB-02, PB-03, PB-05 |
| PEN-15 | Integración gratuita/dominio proveedor; publicación Google y aptitud comercial separadas | PB-24, antes de público general |
| PEN-16 | Migraciones PostgreSQL auditadas; SQL original solo antecedente | PB-02, PB-03, PB-23 |
| PEN-17 | Resuelto AC/DEC-17: caso ideal, sin aprobación previa necesaria | PB-03 habilitada; referencias académicas conservadas |

Una puerta parcial no bloquea diseño, fixtures ni módulos independientes. No se habilita la operación dependiente mientras su política siga abierta. Las resoluciones y cierres pertenecen a [21](21_decisiones_restricciones_pendientes.md).

## C. Fases e hitos

| Hito | Tareas | Demostración exigida |
|---|---|---|
| H0 | PB-01, PB-02 | Plan trazado, diseño mínimo, decisiones/pendientes y evidencia académica identificados |
| H1 | PB-03, PB-04, PB-05 | Plataforma reproducible, identidad persistente y prueba web/Android inicial |
| H2 | PB-06, PB-07, PB-08, PB-09 | Sede/productos configurados, entrada modifica disponibilidad y visitante cotiza |
| H3 | PB-10, PB-11, PB-12, PB-13 | Directa e inmediato recojo/delivery, cobro, documento y pedido asistido |
| H4 | PB-14, PB-15 | Futuro preparado/entregado sin stock comercial; cambios/cancelaciones trazables |
| H5 | PB-16, PB-17, PB-18, PB-19 | Promociones, recomendación explicable, producción completa y reportes conciliados |
| H6 | PB-20, PB-21, PB-22, PB-23 | Ambos APK integrados, regresión/calidad y restauración comprobadas |
| H7 | PB-24, PB-25 | Integración pública recuperable e informe/evidencias coherentes |

Secuencia principal H0 → H1 → H2 → H3 → H4 → H5 → H6 → H7. Móvil empieza en PB-05; cada recorrido incorpora Capacitor y contratos Kotlin progresivamente. PB-23 puede avanzar junto a PB-20–22. Seguridad, accesibilidad, pruebas y WSDM son progresivos.

Las dependencias siguientes exigen artefactos internos necesarios. Una integración externa pendiente admite avanzar trabajo independiente con dobles identificados, pero no cerrar la integración ni su hito como verificado.

## D. Tareas

Cada ficha hereda requisitos/reglas/nodos/pruebas de E. Las matrices son parte de su definición, no cobertura opcional.

Terminado funcional: interfaz → API → datos/archivos → consulta posterior, autorización servidor, transacción/estados correctos, recuperación, pruebas aplicables ejecutadas y documentos/evidencia actualizados. Terminado documental: contenido y referencias válidos, decisiones clasificadas y revisión registrada; no implica software. Evidencia: caso, versión/huella, fecha, entorno, fixture, esperado/obtenido/estado e incidencias. Un ESC/TST se mantiene parcial hasta ejecutar todas sus variantes.

### PB-01. Incorporar plan y línea base

- **Hito:** H0.
- **Objetivo y resultado:** Guardar este plan; actualizar índice/historial y evidencia local, preservando originales y cambios existentes.
- **Alcance:** Documentación central, diagnóstico y trazabilidad.
- **Dependencias:** Ninguna.
- **Decisiones/configuración previas:** Escritura habilitada; PEN-17 resuelto por DEC-17, sin aprobación previa necesaria.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-01; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** VPL-01; diferencias revisables, índice/historial actualizados y límites de evidencia explícitos.
- **Condición de terminado y riesgos:** condición común más No atribuir aprobación docente ni publicar secretos. Cierre documental tras validación.

### PB-02. Diseñar la base común y primer recorrido

- **Hito:** H0.
- **Objetivo y resultado:** ER/diccionario inicial; auditoría de 61 tablas y 19 vistas; matrices y OpenAPI del recorrido catálogo → stock → cotización → pedido inmediato → cobro.
- **Alcance:** Datos, permisos, estados, arquitectura, seguridad y contratos.
- **Dependencias:** PB-01.
- **Decisiones/configuración previas:** PEN-07/14/16; PEN-04/05 antes de identidad utilizable; PEN-10 antes de medir.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-02; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** VPL-01 y revisión cruzada; decisiones técnicas registradas, políticas PV conservadas y contratos con errores/recuperación.
- **Condición de terminado y riesgos:** condición común más Trasladar supuestos MySQL o exigir diseño exhaustivo de todo el sistema. Cierre de base técnica; políticas abiertas mantienen sus puertas.

### PB-03. Inicializar plataforma reproducible

- **Hito:** H1.
- **Objetivo y resultado:** Estructura modular, scripts de desarrollo/build/comprobación/pruebas/start:prod, salud y primera migración aislada.
- **Alcance:** Workspace npm, API NestJS, web React/Vite, Prisma, PostgreSQL aislado y CI.
- **Dependencias:** PB-02.
- **Decisiones/configuración previas:** Versiones compatibles y lockfiles; PEN-16; PEN-17 resuelto, inicio autorizado.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-03; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** Build/tipos/análisis estático, arranque, configuración validada y TST-12/13 iniciales.
- **Condición de terminado y riesgos:** condición común más No ejecutar el SQL MySQL ni tocar Neon operativo. Cierre con instalación reproducible; DEM-01 solo fixtures.

### PB-04. Implementar identidad y recuperación web

- **Hito:** H1.
- **Objetivo y resultado:** Registro, login/logout, revocación, recuperación de un uso, asociación Google y elección obligatoria de experiencia laboral.
- **Alcance:** Identidad, cuentas, sesiones, perfil, Google y experiencias.
- **Dependencias:** PB-03.
- **Decisiones/configuración previas:** PEN-04/05 y Google web; privacidad de borradores.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-04; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-01/02/28/29; TST-05/07 aplicables; registro y recuperación reales, sesión revocada, destino autorizado.
- **Condición de terminado y riesgos:** condición común más No fusionar por correo ni confundir contacto con identidad. Dobles de proveedor no cierran integración Google.

### PB-05. Probar temprano identidad Android

- **Hito:** H1.
- **Objetivo y resultado:** Instalación debug y acceso a la misma API; selección de experiencia, logout/revocación y red interrumpida.
- **Alcance:** Proyectos Capacitor/Kotlin, sesión nativa y puente seguro.
- **Dependencias:** PB-04.
- **Decisiones/configuración previas:** PEN-05/12; SDK/emulador, paquetes, clientes OAuth y huellas debug.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-05; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** TST-07/10 iniciales; APK instalado, transporte protegido e identidad real verificable.
- **Condición de terminado y riesgos:** condición común más Firma debug distinta de release; viewport responsive no prueba APK. Cierre con informe de compatibilidad.

### PB-06. Administrar usuarios, sedes y cobertura

- **Hito:** H2.
- **Objetivo y resultado:** Usuarios/permisos/sedes, horarios, geografía, canales y zonas; panel laboral autorizado.
- **Alcance:** Organización e Identidad.
- **Dependencias:** PB-04.
- **Decisiones/configuración previas:** PEN-02/06; valores reales antes de uso operativo.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-06; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** TST-05/14; último administrador protegido, denegación por defecto y alcance por sede/experiencia.
- **Condición de terminado y riesgos:** condición común más Desactivación con compromisos y elevación accidental. Cierre con matriz efectiva para lecturas y escrituras.

### PB-07. Gestionar catálogo, packs y archivos

- **Hito:** H2.
- **Objetivo y resultado:** Categorías/productos/precios/unidades, imágenes y composición histórica de packs.
- **Alcance:** Catálogo y Archivos.
- **Dependencias:** PB-06.
- **Decisiones/configuración previas:** PEN-07; Object Storage para cerrar archivos.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-07; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** TST-03/14; alta stock cero, sin ciclos/anidamiento, carga/lectura controlada, históricos preservados.
- **Condición de terminado y riesgos:** condición común más Archivo/metadato desalineados. Cierre funcional de catálogo y evidencia externa de archivos; simulación identificada no cierra storage.

### PB-08. Operar inventario por lote

- **Hito:** H2.
- **Objetivo y resultado:** Entradas/salidas/ajustes, FEFO, bloqueos, reservas afectadas e historial, con saldos y movimientos coordinados.
- **Alcance:** Inventario.
- **Dependencias:** PB-07.
- **Decisiones/configuración previas:** PEN-02/07; permisos de ajuste explícitos.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-08; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** TST-02; ESC-33 aplicable; saldos no negativos, operación única e incidencia con pedidos afectados.
- **Condición de terminado y riesgos:** condición común más Concurrencia, doble ingreso de producción o solapamiento reserva/bloqueo. Cierre con conciliación y reintentos.

### PB-09. Publicar catálogo y carrito cotizado

- **Hito:** H2.
- **Objetivo y resultado:** Catálogo, filtros, detalle y carrito compartido; cotización servidor, errores de filas y cambios de precio.
- **Alcance:** Experiencia pública/cliente y cotización.
- **Dependencias:** PB-04, PB-08.
- **Decisiones/configuración previas:** PEN-13 para persistencia/fusión; reglas aceptadas de unidades.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-09; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-07/09/35–44; TST-16 aplicable; RN-23–26 exactas, aviso 4500 ms, colores y MOD-08 conservados.
- **Condición de terminado y riesgos:** condición común más Caché obsoleta y cambio de modalidad. Cierre sin reservas anticipadas ni MOD-01.

### PB-10. Completar venta directa, cobro y comprobante

- **Hito:** H3.
- **Objetivo y resultado:** Borrador, cierre atómico, historial, anulación/devolución administrada y PDF informativo regenerable.
- **Alcance:** Ventas, Pagos y Documentos.
- **Dependencias:** PB-09.
- **Decisiones/configuración previas:** PEN-02/07; pago externo verificado; política de reintegro apto.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-10; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** TST-04/06; ESC-16/17/30 y anulación directa; efectivo/vuelto y recuperación sin duplicación.
- **Condición de terminado y riesgos:** condición común más Efectivo físico incierto y fallo PDF. Cierre de directa; variantes futura/promocional se repiten al agregarlas.

### PB-11. Completar pedido inmediato con recojo

- **Hito:** H3.
- **Objetivo y resultado:** Confirmación automática, snapshots, reserva conjunta, seguimiento, preparación/listo, entrega y cobro.
- **Alcance:** Pedidos, Inventario y Ventas.
- **Dependencias:** PB-10.
- **Decisiones/configuración previas:** Guardas del recorrido normal; permisos explícitos.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-11; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-03/10/45; TST-01/03/04 aplicables; últimas unidades concurrentes y respuesta perdida tras commit.
- **Condición de terminado y riesgos:** condición común más Sobreventa de componentes compartidos. Cierre con consumo correcto y carrito limpio solo tras éxito.

### PB-12. Completar direcciones y delivery inmediato

- **Hito:** H3.
- **Objetivo y resultado:** Direcciones propias, cobertura, envío histórico, despacho, seguimiento y cierre delivery.
- **Alcance:** Clientes, Organización y Pedidos.
- **Dependencias:** PB-11, PB-06.
- **Decisiones/configuración previas:** Horarios/cobertura configurados y autorización sobre direcciones.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-12; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-04/08; TST-05 aplicable; guardar fuera cobertura sin permitir delivery incompatible.
- **Condición de terminado y riesgos:** condición común más Datos privados o cambio de tarifa/dirección que altere historia. Cierre con despacho previo y entrega/cobro coherentes.

### PB-13. Completar cliente comercial y pedido asistido

- **Hito:** H3.
- **Objetivo y resultado:** Registro/selección comercial, vinculación de cuenta comprobada, historial y pedido asistido inmediato.
- **Alcance:** Clientes y Pedidos.
- **Dependencias:** PB-12.
- **Decisiones/configuración previas:** PEN-02; no crear acceso automáticamente.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-13; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** TST-15; mismas reglas del pedido propio y retorno al formulario invocante.
- **Condición de terminado y riesgos:** condición común más Duplicación de persona o acceso automático. Cierre inmediato asistido; futuro asistido se completa en PB-14.

### PB-14. Completar futuros de recojo y delivery

- **Hito:** H4.
- **Objetivo y resultado:** Agenda/capacidad, necesidades dedicadas, aprobación básica, apto/rechazado, merma futura y entrega sin stock comercial.
- **Alcance:** Pedidos y Producción.
- **Dependencias:** PB-13.
- **Decisiones/configuración previas:** PEN-06/08; referencias manuales provisionales identificadas cuando falte historia.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-14; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-05/06/23/24/34; TST-01/02/04/15 pertinentes; dos entregas y agotado habilitado futuro.
- **Condición de terminado y riesgos:** condición común más Mezclar stock/futuro o exceder capacidad. Cierre con aptitud temporal, producción suficiente y consumo dedicado.

### PB-15. Resolver solicitudes, cancelaciones e incidencias

- **Hito:** H4.
- **Objetivo y resultado:** Solicitud separada, propuesta/conformidad, aplicación/rechazo, cancelación motivada y conciliación.
- **Alcance:** Pedidos, Inventario, Producción y Ventas.
- **Dependencias:** PB-14.
- **Decisiones/configuración previas:** PEN-01/03/13 antes de habilitar transiciones dependientes.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-15; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-25/26; matriz de casos por estado, versiones y consecuencias; motivo visible al cliente.
- **Condición de terminado y riesgos:** condición común más Original alterado antes de aceptar o elaborado sin destino. Cierre con revalidación y consecuencias completas; ninguna puerta pendiente se habilita por omisión.

### PB-16. Integrar promociones completas

- **Hito:** H5.
- **Objetivo y resultado:** PROM-1–7; campañas, programación, pausa/reactivación, lotes/cupos y descuento automático.
- **Alcance:** Promociones, cotización, reservas y ventas.
- **Dependencias:** PB-15.
- **Decisiones/configuración previas:** Políticas comerciales compatibles; composición/unidades conocidas.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-16; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-11–15/27/33; TST-01/04; no acumulación, conflictos bloqueados y precio histórico preservado.
- **Condición de terminado y riesgos:** condición común más Cupos concurrentes y lotes no aptos. Cierre de aplicación/consulta; métricas se reconcilian en PB-19.

### PB-17. Implementar recomendación explicable

- **Hito:** H5.
- **Objetivo y resultado:** Muestra, Newsvendor, ajustes, capacidad, escenarios y aprobación versionada, sin escribir inventario.
- **Alcance:** Producción y parámetros.
- **Dependencias:** PB-16.
- **Decisiones/configuración previas:** PEN-09/10; datos con procedencia y límites de cálculo.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-17; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-18/19/21/22; TST-09; ejemplos conocidos, fallback y corte reproducibles, sin doble demanda.
- **Condición de terminado y riesgos:** condición común más Historia insuficiente/censurada y costos inválidos. Cierre técnico; no afirmar validación empresarial sin datos reales.

### PB-18. Completar planes, ejecución y correcciones

- **Hito:** H5.
- **Objetivo y resultado:** Revisiones, ejecución parcial, pendientes, rechazo, merma y conservación de lo elaborado.
- **Alcance:** Producción e Inventario.
- **Dependencias:** PB-17.
- **Decisiones/configuración previas:** PEN-08 antes de fijar semántica; aprobación no sustituida por regeneración.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-18; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-23/24; TST-02; total=apto+rechazado, comercial una entrada, futuro dedicado y corrección única.
- **Condición de terminado y riesgos:** condición común más Doble merma o pérdida de ejecución al cancelar. Cierre con versiones y recuperación comprobadas.

### PB-19. Completar análisis y reportes

- **Hito:** H5.
- **Objetivo y resultado:** REP-01–04, seis gráficos, tabla accesible y backtest sin información futura.
- **Alcance:** Reportes y Producción.
- **Dependencias:** PB-18.
- **Decisiones/configuración previas:** PEN-09; definiciones temporales y unidades claras.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-19; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-20; TST-08/09; conciliación de ventas/anulaciones, pedidos sin cobrar excluidos y error distinto de cero.
- **Condición de terminado y riesgos:** condición común más Doble ingreso, unidades sumadas indebidamente o fuga temporal. Cierre por comparación con operaciones fuente.

### PB-20. Cerrar Capacitor funcional

- **Hito:** H6.
- **Objetivo y resultado:** Todas las capacidades de la experiencia web; recursos compilados, API configurable, Atrás/ciclo de vida/archivos.
- **Alcance:** Android principal y API compartida.
- **Dependencias:** PB-05, PB-19.
- **Decisiones/configuración previas:** PEN-12; firma release, Google Android y HTTPS antes de cierre público.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-20; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** TST-10/16; recorridos críticos en APK, expiración/reanudación y consistencia entre clientes.
- **Condición de terminado y riesgos:** condición común más Credenciales expuestas o escrituras offline repetidas. Cierre con APK instalado y sin transacciones comerciales offline.

### PB-21. Cerrar complemento Kotlin

- **Hito:** H6.
- **Objetivo y resultado:** Acceso, panel, pedidos/lista/detalle/estados, nuevo pedido, productos y clientes; documentos del recorrido.
- **Alcance:** Android Kotlin/Compose/Retrofit.
- **Dependencias:** PB-05, PB-19.
- **Decisiones/configuración previas:** PEN-12 y mismos permisos/contratos; firma/URL para release.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-21; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** TST-10/16; APK contra misma API, autorización, red y conflictos de versión.
- **Condición de terminado y riesgos:** condición común más Duplicar motor de negocio o ampliar a app por rol. Cierre con datos comunes y flujo laboral completo.

### PB-22. Consolidar seguridad y calidad

- **Hito:** H6.
- **Objetivo y resultado:** Regresión de permisos/propiedad, CSRF/XSS/entradas/abuso, secretos, accesibilidad, responsive y rendimiento.
- **Alcance:** Todos los clientes, API y datos.
- **Dependencias:** PB-20, PB-21.
- **Decisiones/configuración previas:** PEN-10/12; controles progresivos desde tareas anteriores.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-22; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** ESC-31/32/44; TST-05/13/16; CAL-01/02/03 con correcciones y resultados reales.
- **Condición de terminado y riesgos:** condición común más Puntuación automática presentada como certificación. Cierre con análisis manual/automático y fallos declarados.

### PB-23. Certificar migraciones y recuperación

- **Hito:** H6.
- **Objetivo y resultado:** Instalación limpia, actualización con datos, backup independiente y restauración aislada.
- **Alcance:** Datos, archivos y operación.
- **Dependencias:** PB-19.
- **Decisiones/configuración previas:** PEN-11/16; custodio y ubicación disponibles.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-23; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** TST-11/12; restricciones/historia preservadas y muestras/objetos conciliados.
- **Condición de terminado y riesgos:** condición común más Copia única/incompleta o rollback incompatible. Cierre con runbook, pérdida/tiempo observados y restauración ensayada.

### PB-24. Desplegar integración pública recuperable

- **Hito:** H7.
- **Objetivo y resultado:** Versión revisada, configuración segura, migración controlada, HTTPS, salud, OAuth/archivos y comprobaciones posteriores.
- **Alcance:** GitHub, Render, Neon, Google y páginas públicas.
- **Dependencias:** PB-22, PB-23.
- **Decisiones/configuración previas:** PEN-15; PB-22/23 y autorización explícita de publicación externa en esa etapa.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-24; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** OPS-01; TST-13; smoke venta/cuatro combinaciones, reinicio y recuperación.
- **Condición de terminado y riesgos:** condición común más Cuotas gratuitas, arranque frío o configuración insuficiente. Cierre de integración; aptitud comercial se evalúa aparte.

### PB-25. Cerrar entrega académica y trazabilidad

- **Hito:** H7.
- **Objetivo y resultado:** Fuente/URL/APK, casos y métricas reales, correspondencia WSDM y demostración completa.
- **Alcance:** Informe, modelos, manuales, evidencias y entregables.
- **Dependencias:** PB-24.
- **Decisiones/configuración previas:** PEN-12/17; pendientes y responsabilidades documentados.
- **Requisitos, reglas y nodos:** asignaciones de E1–E4 para PB-25; comportamiento completo de los documentos dueños.
- **Aceptación, pruebas y evidencia:** DOC-01; VPL-01; todos los inventarios trazados y conclusiones por objetivo.
- **Condición de terminado y riesgos:** condición común más Evidencia ficticia o capacidad bloqueada presentada como terminada. Cierre con resultados verificables y limitaciones explícitas.

## E. Matrices de cobertura

Estado de todas las asignaciones: planificación; no prueba ejecutada. Las filas con varios responsables requieren sus efectos integrados. Los hitos múltiples indican incorporación/regresión progresiva; el cierre total es H7.

### E1. Requisitos funcionales

| Requisito | Tareas | Pruebas | Hitos |
|---|---|---|---|
| CTX-RF-01 | PB-04 | ESC-01, ESC-28, TST-07 | H1 |
| CTX-RF-02 | PB-04 | ESC-29, TST-07 | H1 |
| CTX-RF-03 | PB-04, PB-05 | ESC-02, ESC-32, TST-05, TST-10 | H1 |
| CTX-RF-04 | PB-06 | TST-05 | H2 |
| CTX-RF-05 | PB-06 | TST-05, TST-14 | H2 |
| CTX-RF-06 | PB-06, PB-12 | ESC-08, TST-14 | H2, H3 |
| CTX-RF-07 | PB-07 | TST-14 | H2 |
| CTX-RF-08 | PB-07 | TST-14 | H2 |
| CTX-RF-09 | PB-07, PB-08 | ESC-10, TST-03 | H2 |
| CTX-RF-10 | PB-09 | ESC-09, ESC-34, TST-16 | H2 |
| CTX-RF-11 | PB-09 | ESC-35, ESC-36, ESC-37, ESC-38, ESC-39, ESC-40, ESC-41, ESC-42, ESC-43, ESC-44, ESC-45 | H2 |
| CTX-RF-12 | PB-09 | ESC-35, ESC-36, ESC-37, ESC-38, ESC-39, ESC-40, ESC-41, ESC-42, ESC-43, ESC-44 | H2 |
| CTX-RF-13 | PB-09, PB-11, PB-16 | ESC-07, ESC-09, ESC-14, TST-16 | H2, H3, H5 |
| CTX-RF-14 | PB-12 | ESC-08, TST-05 | H3 |
| CTX-RF-15 | PB-11, PB-12 | ESC-03, ESC-04, TST-01 | H3 |
| CTX-RF-16 | PB-14 | ESC-05, ESC-06, ESC-34, TST-01 | H4 |
| CTX-RF-17 | PB-11, PB-12, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, TST-05 | H3, H4 |
| CTX-RF-18 | PB-13, PB-14 | TST-15 | H3, H4 |
| CTX-RF-19 | PB-15 | ESC-26 | H4 |
| CTX-RF-20 | PB-15 | ESC-25 | H4 |
| CTX-RF-21 | PB-13 | TST-15 | H3 |
| CTX-RF-22 | PB-08 | ESC-23, ESC-33, TST-02 | H2 |
| CTX-RF-23 | PB-08 | TST-02 | H2 |
| CTX-RF-24 | PB-08, PB-15 | ESC-33, TST-02 | H2, H4 |
| CTX-RF-25 | PB-08 | TST-02 | H2 |
| CTX-RF-26 | PB-16 | ESC-11, ESC-12, ESC-13, ESC-14, ESC-15, ESC-33, TST-01, TST-04 | H5 |
| CTX-RF-27 | PB-14, PB-18 | ESC-18, ESC-19, ESC-22, ESC-23 | H4, H5 |
| CTX-RF-28 | PB-17 | ESC-18, ESC-19, ESC-20, ESC-21, ESC-22, TST-09 | H5 |
| CTX-RF-29 | PB-14, PB-18 | ESC-23, TST-02 | H4, H5 |
| CTX-RF-30 | PB-14, PB-18 | ESC-24, TST-02 | H4, H5 |
| CTX-RF-31 | PB-19 | ESC-20, TST-09 | H5 |
| CTX-RF-32 | PB-10 | TST-04 | H3 |
| CTX-RF-33 | PB-11, PB-12, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-30, TST-04 | H3, H4 |
| CTX-RF-34 | PB-10 | TST-04 | H3 |
| CTX-RF-35 | PB-10 | ESC-16, ESC-17, TST-06 | H3 |
| CTX-RF-36 | PB-10, PB-15, PB-16 | ESC-27, TST-04 | H3, H4, H5 |
| CTX-RF-37 | PB-19 | TST-08 | H5 |
| CTX-RF-38 | PB-03, PB-04, PB-10, PB-15 | ESC-29, ESC-30, TST-01, TST-05 | H1, H3, H4 |
| CTX-RF-39 | PB-03, PB-09, PB-22 | ESC-31, ESC-32, ESC-44, CAL-01 | H1, H2, H6 |
| CTX-RF-40 | PB-05, PB-20, PB-21 | TST-10, TST-16 | H1, H6 |

### E2. Reglas y submodelos

| Regla | Tareas | Pruebas | Hitos |
|---|---|---|---|
| RN-01 | PB-06 | TST-05, TST-14 | H2 |
| RN-02 | PB-08, PB-11 | TST-01, TST-02 | H2, H3 |
| RN-03 | PB-08, PB-15, PB-16 | ESC-33, TST-02, TST-04 | H2, H4, H5 |
| RN-04 | PB-07, PB-09 | ESC-34, TST-14 | H2 |
| RN-05 | PB-07, PB-09, PB-10, PB-13 | ESC-09, TST-04, TST-15 | H2, H3 |
| RN-06 | PB-07, PB-08, PB-11, PB-14 | ESC-10, TST-03 | H2, H3, H4 |
| RN-07 | PB-11 | ESC-03, ESC-04, TST-01 | H3 |
| RN-08 | PB-14 | ESC-05, ESC-06, ESC-23, ESC-24, ESC-34 | H4 |
| RN-09 | PB-09, PB-12, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-41, ESC-42 | H2, H3, H4 |
| RN-10 | PB-11, PB-13, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, TST-15 | H3, H4 |
| RN-11 | PB-11, PB-12, PB-14, PB-15 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-25, ESC-26 | H3, H4 |
| RN-12 | PB-09, PB-11, PB-16 | ESC-07, ESC-09, ESC-14 | H2, H3, H5 |
| RN-13 | PB-12 | ESC-08, TST-05 | H3 |
| RN-14 | PB-06, PB-12 | ESC-08 | H2, H3 |
| RN-15 | PB-10, PB-11, PB-15, PB-16 | ESC-14, ESC-26, TST-03, TST-14 | H3, H4, H5 |
| RN-16 | PB-16 | ESC-11, ESC-12, ESC-13, ESC-14, ESC-15, TST-04 | H5 |
| RN-17 | PB-10 | ESC-16, ESC-17, TST-06 | H3 |
| RN-18 | PB-10 | TST-04 | H3 |
| RN-19 | PB-15 | ESC-25, TST-02 | H4 |
| RN-20 | PB-10, PB-11, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-30, TST-04 | H3, H4 |
| RN-21 | PB-07, PB-10, PB-15, PB-18 | ESC-26, ESC-27, TST-03, TST-04, TST-14 | H2, H3, H4, H5 |
| RN-22 | PB-03, PB-10, PB-11, PB-14, PB-22 | ESC-30, TST-01, TST-02, TST-03, TST-04 | H1, H3, H4, H6 |
| RN-23 | PB-09 | ESC-35, ESC-36, ESC-37, ESC-38, ESC-39, ESC-40, ESC-43, ESC-44, ESC-45 | H2 |
| RN-24 | PB-09 | ESC-35, ESC-36, ESC-37, ESC-41, ESC-42, ESC-43, ESC-44 | H2 |
| RN-25 | PB-09 | ESC-09, ESC-34, ESC-37, ESC-41 | H2 |
| RN-26 | PB-09 | ESC-41, ESC-42 | H2 |
| PROM-1, PROM-2, PROM-3, PROM-4, PROM-5, PROM-6 | PB-16 | ESC-11, ESC-12, ESC-13, ESC-14, ESC-15, ESC-33, TST-01, TST-04 | H5 |
| PROM-7 | PB-16, PB-19 | TST-08 | H5 |
| Producción 7.1, 7.2, 7.3, 7.4, 7.5 | PB-17 | ESC-18, ESC-21, ESC-22, TST-09 | H5 |
| Producción 7.6, 7.7 | PB-14, PB-17, PB-18 | ESC-19, ESC-23, ESC-24, TST-02, TST-09 | H4, H5 |
| Producción 7.8, 7.9 | PB-19 | ESC-20, TST-09 | H5 |

Incluye insuficiencia de muestra/costos, agotamientos, promoción sin antecedentes, exceso, capacidad insuficiente, futuros cancelados y merma: no solo camino normal.

### E3. Referencias del grafo

Una fila por referencia, incluidas herramientas exclusivamente de prueba. Cada implementación conserva contenido, conexiones, retornos y efectos A de [20](20_catalogo_interfaces.md).

| Nodo | Tareas | Pruebas | Hitos |
|---|---|---|---|
| PUB-01 | PB-09 | TST-03, TST-16, ESC-35, ESC-37 | H2 |
| PUB-02 | PB-09 | ESC-02, ESC-03, ESC-11, ESC-35, ESC-36, ESC-37, ESC-38, ESC-39, ESC-40, ESC-41, ESC-42, ESC-43, ESC-44, ESC-45 | H2 |
| PUB-03 | PB-09 | ESC-09, ESC-10, ESC-34, ESC-43 | H2 |
| AUT-01 | PB-04 | ESC-01, ESC-02, ESC-28, ESC-29, ESC-32 | H1 |
| AUT-02 | PB-04 | ESC-01 | H1 |
| AUT-03 | PB-04 | ESC-28 | H1 |
| AUT-04 | PB-04 | ESC-28 | H1 |
| CLI-01 | PB-09 | ESC-01, ESC-02 | H2 |
| CLI-02 | PB-09 | ESC-03, ESC-04, ESC-05, ESC-07, ESC-09, ESC-10, ESC-11, ESC-14, ESC-34, ESC-38, ESC-39, ESC-40, ESC-43, ESC-45 | H2 |
| CLI-03 | PB-11, PB-12, PB-14, PB-15 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-07, ESC-08, ESC-10, ESC-16, ESC-17, ESC-34, ESC-45 | H3, H4 |
| CLI-04 | PB-11, PB-12, PB-14, PB-15 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-10, ESC-16, ESC-17, ESC-34, ESC-45 | H3, H4 |
| CLI-05 | PB-11, PB-12, PB-14, PB-15 | TST-05, TST-07 | H3, H4 |
| CLI-06 | PB-11, PB-12, PB-14, PB-15 | ESC-25, ESC-26 | H3, H4 |
| CLI-07 | PB-04 | TST-05, TST-07 | H1 |
| CLI-08 | PB-15 | ESC-26 | H4 |
| CLI-09 | PB-12 | ESC-04 | H3 |
| CLI-10 | PB-12 | TST-05, TST-07 | H3 |
| CLI-11 | PB-10 | TST-05, TST-07, TST-06 | H3 |
| ADM-01 | PB-06 | TST-05 | H2 |
| ADM-02 | PB-06 | TST-05 | H2 |
| ADM-03 | PB-06 | TST-05 | H2 |
| CAT-01 | PB-07 | TST-14 | H2 |
| CAT-02 | PB-07 | TST-14 | H2 |
| CAT-03 | PB-07 | TST-14 | H2 |
| CAT-04 | PB-07 | TST-14 | H2 |
| CAT-05 | PB-07 | TST-14 | H2 |
| CAT-06 | PB-16 | ESC-11 | H5 |
| CAT-07 | PB-16 | ESC-11, ESC-12, ESC-13, ESC-15 | H5 |
| CAT-08 | PB-16 | ESC-11, ESC-12, ESC-13, ESC-33 | H5 |
| SED-01 | PB-06 | TST-05, TST-14 | H2 |
| SED-02 | PB-06 | TST-05, TST-14 | H2 |
| SED-03 | PB-06 | TST-05, TST-14 | H2 |
| INV-01 | PB-08 | ESC-23 | H2 |
| INV-02 | PB-08 | ESC-12, ESC-33 | H2 |
| INV-03 | PB-08 | TST-02 | H2 |
| INV-04 | PB-08 | ESC-33 | H2 |
| INV-05 | PB-08 | TST-02 | H2 |
| PRO-01 | PB-14, PB-18 | ESC-05, ESC-06, ESC-13, ESC-18, ESC-19, ESC-20, ESC-23 | H4, H5 |
| PRO-02 | PB-17 | ESC-18, ESC-19, ESC-21, ESC-22 | H5 |
| PRO-03 | PB-14, PB-18 | ESC-05, ESC-06, ESC-23, ESC-24 | H4, H5 |
| PRO-04 | PB-14, PB-18 | TST-09 | H4, H5 |
| PRO-05 | PB-14, PB-18 | ESC-24 | H4, H5 |
| PRO-06 | PB-17 | TST-09 | H5 |
| PRO-07 | PB-19 | ESC-20 | H5 |
| GCL-01 | PB-13 | TST-15 | H3 |
| GCL-02 | PB-13 | TST-15 | H3 |
| GCL-03 | PB-13 | TST-15 | H3 |
| PED-01 | PB-11, PB-14, PB-15 | ESC-03 | H3, H4 |
| PED-02 | PB-11, PB-14, PB-15 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-23, ESC-24, ESC-25 | H3, H4 |
| PED-03 | PB-13, PB-14 | TST-01, TST-15 | H3, H4 |
| PED-04 | PB-15 | ESC-26 | H4 |
| VEN-01 | PB-10 | ESC-12 | H3 |
| VEN-02 | PB-10 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-12, ESC-16, ESC-17, ESC-30 | H3 |
| VEN-03 | PB-10 | ESC-27 | H3 |
| VEN-04 | PB-10 | ESC-03, ESC-27, ESC-30, TST-06 | H3 |
| VEN-05 | PB-10 | ESC-27 | H3 |
| REP-01 | PB-19 | TST-08 | H5 |
| REP-02 | PB-19 | ESC-27 | H5 |
| REP-03 | PB-19 | TST-08 | H5 |
| REP-04 | PB-19 | TST-08 | H5 |
| MOD-02 | PB-04 | ESC-02, ESC-32 | H1 |
| MOD-03 | PB-04 | TST-05, TST-14 | H1 |
| MOD-04 | PB-04 | ESC-01, ESC-28 | H1 |
| MOD-05 | PB-09, PB-16 | ESC-14 | H2, H5 |
| MOD-06 | PB-15 | TST-05, TST-14 | H4 |
| MOD-07 | PB-04 | TST-05, TST-14, TST-07 | H1 |
| MOD-08 | PB-03, PB-09, PB-25 | ESC-11, ESC-18, ESC-27, ESC-40, ESC-41, ESC-42, DOC-01 | H1, H2, H7 |
| MOD-09 | PB-07 | TST-05, TST-14 | H2 |
| MOD-10 | PB-08, PB-15 | TST-05, TST-14 | H2, H4 |
| MOD-11 | PB-08, PB-18 | TST-05, TST-14 | H2, H5 |
| MOD-12 | PB-15 | ESC-25 | H4 |
| MOD-13 | PB-03, PB-09 | TST-05, TST-14 | H1, H2 |
| MOD-14 | PB-06 | TST-05, TST-14 | H2 |
| MOD-15 | PB-06 | TST-05, TST-14 | H2 |
| MOD-16 | PB-10 | ESC-16, ESC-17, TST-06 | H3 |
| MOD-17 | PB-15 | ESC-26 | H4 |
| SIS-01 | PB-03, PB-10, PB-22 | ESC-35 | H1, H3, H6 |
| SIS-02 | PB-03, PB-10, PB-22 | TST-01, TST-05 | H1, H3, H6 |
| SIS-03 | PB-03, PB-10, PB-22 | ESC-29 | H1, H3, H6 |
| SIS-04 | PB-03, PB-10, PB-22 | ESC-37 | H1, H3, H6 |
| SIS-05 | PB-03, PB-10, PB-22 | ESC-30 | H1, H3, H6 |
| DEM-01 | PB-03, PB-22 | TST-13, VPL-01 | H1, H6 |

MOD-01 no es referencia activa: PB-09/PB-22 comprobarán su ausencia de destinos y componentes. Compartir un modal/estado no completa todos sus usos; DOC-01 revisa cada invocación/retorno/contexto.

### E4. Requisitos no funcionales

| Requisito | Tareas | Pruebas | Hitos |
|---|---|---|---|
| CTX-RNF-01 | PB-08, PB-10, PB-11, PB-14, PB-16, PB-23 | TST-01, TST-02, TST-03, TST-04, TST-12 | H2, H3, H4, H5, H6 |
| CTX-RNF-02 | PB-04, PB-06, PB-22 | TST-05 | H1, H2, H6 |
| CTX-RNF-03 | PB-04, PB-05, PB-22, PB-24 | TST-07, TST-13 | H1, H6, H7 |
| CTX-RNF-04 | PB-03, PB-10, PB-11 | ESC-30, TST-01 | H1, H3 |
| CTX-RNF-05 | PB-03, PB-22 | CAL-01 | H1, H6 |
| CTX-RNF-06 | PB-09, PB-20, PB-21, PB-22 | ESC-31, ESC-32, ESC-44, CAL-01 | H2, H6 |
| CTX-RNF-07 | PB-17, PB-22, PB-24 | CAL-02 | H5, H6, H7 |
| CTX-RNF-08 | PB-02, PB-03, PB-22 | VPL-01, CI/tipos/revisión modular | H0, H1, H6 |
| CTX-RNF-09 | PB-05, PB-20, PB-21 | TST-10 | H1, H6 |
| CTX-RNF-10 | PB-02, PB-08, PB-10, PB-15, PB-18 | TST-02, TST-03, TST-04, TST-14 | H0, H2, H3, H4, H5 |
| CTX-RNF-11 | PB-23 | TST-11 | H6 |
| CTX-RNF-12 | PB-03, PB-24 | OPS-01 | H1, H7 |
| CTX-RNF-13 | PB-09, PB-20, PB-21, PB-22 | TST-16 | H2, H6 |
| CTX-RNF-14 | PB-23, PB-24 | TST-11, OPS-01 | H6, H7 |
| CTX-RNF-15 | PB-01, PB-25 | VPL-01, DOC-01 | H0, H7 |

### E5. Escenarios

| Prueba | Tareas | Hitos |
|---|---|---|
| ESC-01 | PB-04 | H1 |
| ESC-02 | PB-04 | H1 |
| ESC-03 | PB-11 | H3 |
| ESC-04 | PB-12 | H3 |
| ESC-05 | PB-14 | H4 |
| ESC-06 | PB-14 | H4 |
| ESC-07 | PB-09 | H2 |
| ESC-08 | PB-12 | H3 |
| ESC-09 | PB-09 | H2 |
| ESC-10 | PB-11 | H3 |
| ESC-11 | PB-16 | H5 |
| ESC-12 | PB-16 | H5 |
| ESC-13 | PB-16, PB-17 | H5 |
| ESC-14 | PB-16 | H5 |
| ESC-15 | PB-16 | H5 |
| ESC-16 | PB-10, PB-11 | H3 |
| ESC-17 | PB-10, PB-11 | H3 |
| ESC-18 | PB-17 | H5 |
| ESC-19 | PB-17 | H5 |
| ESC-20 | PB-19 | H5 |
| ESC-21 | PB-17 | H5 |
| ESC-22 | PB-17 | H5 |
| ESC-23 | PB-14, PB-18 | H4, H5 |
| ESC-24 | PB-14, PB-18 | H4, H5 |
| ESC-25 | PB-15 | H4 |
| ESC-26 | PB-15 | H4 |
| ESC-27 | PB-10, PB-16 | H3, H5 |
| ESC-28 | PB-04 | H1 |
| ESC-29 | PB-04 | H1 |
| ESC-30 | PB-10 | H3 |
| ESC-31 | PB-22 | H6 |
| ESC-32 | PB-05, PB-22 | H1, H6 |
| ESC-33 | PB-08, PB-16 | H2, H5 |
| ESC-34 | PB-14 | H4 |
| ESC-35 | PB-09 | H2 |
| ESC-36 | PB-09 | H2 |
| ESC-37 | PB-09 | H2 |
| ESC-38 | PB-09 | H2 |
| ESC-39 | PB-09 | H2 |
| ESC-40 | PB-09 | H2 |
| ESC-41 | PB-09 | H2 |
| ESC-42 | PB-09 | H2 |
| ESC-43 | PB-09 | H2 |
| ESC-44 | PB-09, PB-22 | H2, H6 |
| ESC-45 | PB-11 | H3 |

### E6. Pruebas adicionales

| Prueba | Tareas | Hitos |
|---|---|---|
| TST-01 | PB-11, PB-14, PB-16 | H3, H4, H5 |
| TST-02 | PB-08, PB-14, PB-18 | H2, H4, H5 |
| TST-03 | PB-07, PB-11 | H2, H3 |
| TST-04 | PB-10, PB-11, PB-14, PB-16 | H3, H4, H5 |
| TST-05 | PB-04, PB-06, PB-22 | H1, H2, H6 |
| TST-06 | PB-10 | H3 |
| TST-07 | PB-04, PB-05 | H1 |
| TST-08 | PB-19 | H5 |
| TST-09 | PB-17, PB-19 | H5 |
| TST-10 | PB-05, PB-20, PB-21 | H1, H6 |
| TST-11 | PB-23 | H6 |
| TST-12 | PB-03, PB-23 | H1, H6 |
| TST-13 | PB-03, PB-22, PB-24 | H1, H6, H7 |
| TST-14 | PB-06, PB-07 | H2 |
| TST-15 | PB-13, PB-14 | H3, H4 |
| TST-16 | PB-09, PB-20, PB-21, PB-22 | H2, H6 |

### E7. Comprobaciones complementarias

| ID | Propósito | Tareas / evidencia |
|---|---|---|
| VPL-01 | Enlaces, IDs, referencias, cobertura, dependencias y contrato documental | PB-01, PB-02 y cambios posteriores; verificador reproducible |
| CAL-01 | Accesibilidad, responsive y navegación | PB-03, PB-09, PB-20, PB-21, PB-22; manual/automatizada |
| CAL-02 | Rendimiento y límites del cálculo | PB-17, PB-22, PB-24; protocolo y muestras |
| CAL-03 | Usabilidad/navegabilidad por tareas | PB-22; participantes y resultados identificados |
| OPS-01 | Smoke posterior a despliegue, reinicio y recuperación | PB-24 |
| DOC-01 | Correspondencia académica, catálogo completo y entrega | PB-25 |

Elementos sin cobertura planificada: ninguno de los inventarios enumerados. Todos los resultados funcionales nuevos siguen pendientes. Los casos bloqueados se conservan y no se marcan aprobados.

## F. Configuración externa

| Servicio/finalidad | Estado conocido y revalidación | Momento | Agente / intervención titular | Prueba y trabajo independiente |
|---|---|---|---|---|
| Google web | Cliente local preparado históricamente; revalidar proyecto/clientes/orígenes/audiencia/usuarios | PB-04 | Preparar flujo; titular autoriza consola | Asociación/recuperación reales y tokens rechazados; continuar sesiones/dominio con dobles |
| Google Android | Sin integración nueva comprobada | PB-05; release PB-20/PB-21 | Proyectos/huellas; titular registra paquetes/firmas | APK debug/release y verificación backend; resto de API continúa |
| Neon PostgreSQL | Lectura previa correcta; conexión/esquema no revalidados aquí | PB-03 aislado, PB-24 público | Esquema/migraciones; titular autoriza destino/privilegios | Conexión app, concurrencia, rollback/reinicio; PostgreSQL local permite independencia |
| Neon Object Storage | uploads privado declarado/observado previamente | PB-07, PB-10 | Adaptador/límites; titular configura acceso | Objeto sintético, privado denegado, recuperación y limpieza; adaptador prueba mientras tanto |
| GitHub | Creado/vacío históricamente; local sin commits | Línea base/PB-24 | Revisión/CI; titular autoriza publicación/conexión | Versión y CI reales; todo trabajo local puede continuar |
| Render | Formulario histórico, no servicio acreditado | PB-24 | Build/runbook; titular autoriza creación/despliegue | HTTPS/salud/base/archivos/OAuth/reinicio; desarrollo local independiente |
| Firma Android | Sin claves/proyectos release nuevos comprobados | PB-05; PB-20/PB-21 | Firma parametrizada; titular custodia claves/respaldo | Release instalado/actualizable; secretos fuera de Git |
| URLs/privacidad/términos | Direcciones/páginas finales pendientes | Antes de OAuth público/PB-24 | Redacción; titular aporta identidad/contacto y valida | Páginas HTTPS y requisitos Google; integración de prueba continúa si público bloqueado |
| Backup independiente | No acreditado | PB-23 | Runbook; titular identifica custodio/ubicación disponible | Restauración de base y archivos sin depender de copia única |

Reutilizar servicios acordados. No añadir Firebase, correo, almacenamiento alternativo, tienda Android ni cuentas adicionales por defecto. Solo backend accede a credenciales PostgreSQL/S3; clientes reciben únicamente configuración pública necesaria.

Fuentes técnicas consultadas el 2026-12-06, que se revalidarán al usar:
- [Google ID token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token): firma/audiencia/emisor/vigencia y sub.
- [Credential Manager](https://developer.android.com/identity/sign-in/credential-manager-siwg): integración nativa Google.
- [Capacitor entorno](https://capacitorjs.com/docs/getting-started/environment-setup) y [Android](https://capacitorjs.com/docs/android): la documentación v9 indica Node 24+ y API 26+; contrastar dispositivos antes de congelar PEN-12.
- [Render Free](https://render.com/docs/free): suspensión/disco efímero/restricciones; no prometer aptitud comercial.
- [Neon planes](https://neon.com/docs/introduction/plans): cuotas/recuperación limitada; revisar consumo real.
- [Neon Storage](https://neon.com/docs/storage/overview): probar operaciones concretas del subconjunto S3.
- [Google marca](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification): revisar requisitos de publicación/dominios aplicables; no comprar dominio ni prometer aprobación.

## G. Diseño incremental y estrategia de pruebas

Antes de cada recorrido cerrar en sus documentos dueños: datos/restricciones/históricos/transacción; permisos por operación/contexto; estados/guardas/efectos/recuperación; API/validaciones/errores/versiones/idempotencia. Reutilizar el mínimo compartido sin diseño exhaustivo inmutable.

### Datos y contratos

Adaptar identidades/UNSIGNED/enums/collation/fechas/generadas/índices/vistas; Prisma más SQL versionado para restricciones adicionales. No ejecutar MySQL en Neon ni copiar exactamente 61 tablas por obligación.

| Operación | Unidad atómica |
|---|---|
| Inmediato | Pedido/versiones/componentes históricos + reservas/cupos + historial/resultado operación |
| Futuro | Pedido/versiones + capacidad/necesidades dedicadas/cupos; sin reserva comercial |
| Producción | Apto/rechazado + lote comercial o asignación futura + movimiento/pendientes |
| Venta/entrega | Venta/pago registrado + consumo correcto + Entregado + registro comprobante |
| Modificación | Conformidad/versiones + reemplazo de compromisos + original preservado |
| Cancelación | Motivo/historial + liberaciones + destino explícito de elaborado |
| Anulación | Importe real + evidencia/reintegro apto autorizado + historia |

La transacción no revierte efectivo ni productos físicos. Hechos ocurridos con registro incierto requieren SIS-05/conciliación.

REST/OpenAPI /api/v1; salud /api/health. Comandos explícitos, nunca PATCH libre de estado. IDs/decimales cadena; fechas civiles e instantes diferenciados. Servidor decide precios/promociones/envío/disponibilidad. Errores 400/401/403/404/409/422/503 con código seguro, campos/artículos y correlación.

Idempotencia por actor/tipo/clave/huella canónica; mismo intento recupera resultado, distinta petición con misma clave es conflicto. Intención y efectos se enlazan de forma durable/única. Ausencia de registro no permite nueva clave: reintentar conserva original. En curso o conciliación permanecen en SIS-05. Contratos aditivos; cambio incompatible exige nueva versión y coordinación de ambos APK.

### Datos y capas de prueba

Fixtures aislados: administrador, dos empleados, tres clientes y desactivado; dos sedes; 12–20 productos, tres packs, seis promociones; lotes aptos/reservados/bloqueados/próximos a vencer; cuatro combinaciones de pedido, solicitudes/incidencias, ventas/anulaciones/pagos e historia sintética identificada de 56 días. Credenciales generadas para pruebas; sin contraseña del prototipo ni demanda ficticia presentada como real.

Unitarias de reglas/importes/estados/recomendación; integración con PostgreSQL real aislado (no SQLite/mocks del ORM para integridad); API con permisos/contratos; E2E Playwright; pruebas Android unitarias/instrumentadas; operación/migración/restauración.

Concurrencia/fallos: últimos componentes y cupos, venta contra reserva, capacidad futura, dos versiones, doble clic, timeout/respuesta perdida tras commit, reinicio, movimientos/mermas repetidos, fallo PDF/storage/base, sesión revocada y otro dispositivo obsoleto. Forzar ventanas de carrera, comprobar saldos/historial además de respuestas HTTP.

CAL-01: analizador + teclado/foco/lector en recorridos críticos, contraste, mensajes, texto 200% y reflujo; 320/360/390/768/1024/1366/1440 px; no certificar WCAG solo por puntuación.

PEN-10/CAL-02 propone fixture documentado, una y cinco sesiones concurrentes como laboratorio, al menos 30 observaciones por condición; tiempo acción→contenido/confirmación usable, API/SQL, p50/p95/máximo/errores/red/dispositivo. Aplicar máximo 10 s por DEC-18; conservar <3/<5 s como antecedente; reportar incumplimientos, arranque frío separado del activo. Congelar protocolo antes de medir; acotar muestra/productos/minutos discretizados del cálculo.

CAL-03 mide finalización, errores, tiempo y pasos en catálogo/pedido/caja/producción; participantes y evidencia reales, sin inventar SUS ni entrevistas.

## H. Despliegue y recuperación

1. Revisar versión/build/configuración/secretos/pruebas y autorización externa de la etapa.
2. Revalidar cuotas/accesos y respaldo si hay datos existentes.
3. Migración controlada, única y con privilegios adecuados desde paso operativo separado.
4. Publicar frontend/API, PORT e interfaz accesible; no Vite preview productivo.
5. Comprobar HTTPS/salud/versión/rutas, Google, stock, archivos/PDF.
6. Smoke venta y cuatro combinaciones con datos identificados.
7. Reinicio: persistencia/sesiones/operaciones inciertas.
8. Registrar evidencia y recuperación.

No migrar dentro de npm run build. Paso manual controlado inicial, con conexión directa/administrativa adecuada; no depender de pre-deploy pagado. Render automático Off inicialmente; [despliegues](https://render.com/docs/deploys).

Salud mínima sin datos sensibles, validación de variables, HTTPS/CORS/CSRF, logs correlacionados y redactados, conexiones limitadas y apagado ordenado. Sin archivos durables en disco efímero ni sondeos artificiales para evitar suspensión.

Migraciones incrementales compatibles. Rollback de código no revierte datos/ventas: comprobar compatibilidad, corregir hacia delante o restaurar con evaluación. TST-11 restaura base y copia/inventario de objetos en aislamiento y concilia operaciones. PEN-11 define custodio/frecuencia/conservación/RPO/RTO; resultados observados no son garantías.

Operación comercial tiene puerta propia: políticas cerradas, privacidad, respaldo probado, soporte y límites gratuitos evaluados. Integración gratuita no implica continuidad comercial.

## I. Entregables académicos

El usuario define un caso ideal de ejemplo y autoriza desarrollar directamente: PEN-17 no bloquea. Las exigencias históricas del curso orientan metodología/entregables; no se afirma aprobación, entrevistas ni equipo reales. Originales y huellas en [22](22_fuentes_precedencia.md).

| Momento | Evidencia / correspondencia WSDM |
|---|---|
| H0 | Caso ideal, actores/requisitos/reglas y responsabilidades de referencia; misión y usuarios |
| H0–H2 | Clases, ER/diccionario, módulos/invariantes; conceptual y contenido |
| Cada recorrido | Contenido por nodo, enlaces/contextos/retornos y wireframes web/móvil; navegación/presentación |
| H1–H6 | Código/contratos/migraciones/versiones/capturas reales; implementación |
| Cada hito | Esperado/obtenido/fallos/correcciones; validación |
| H6 | Calidad medida, APK y restauración |
| H7 | URL/fuente/scripts/manuales/APK, demo y conclusiones por objetivo |

Informe: problema/evidencia, justificación, objetivos, alcance, actores/requisitos/casos/reglas, metodología, conceptual/contenido/arquitectura/navegación/interfaces, tecnología efectiva, implementación/datos/seguridad, pruebas/calidad/despliegue, conclusiones/recomendaciones/APA7. Sustituir stack histórico por real; conservar límites de datos/mocks. Credenciales demo por medio controlado, nunca repositorio público.

CON-12: rúbrica declara 20, criterios numéricos suman 19; consultar docente sin redistribuir por cuenta propia.

## J. Primera etapa y verificación

Primera etapa: PB-01 y PB-02; guardar plan/índice/historial, registrar inspección, diseñar primer recorrido y trasladar decisiones técnicas a dueños. PEN-17 resuelto por DEC-17; comenzar PB-03 sin aprobación académica previa. No requiere instalar dependencias, migrar ni publicar.

### Verificación de enlaces

VPL-01 comprueba destinos/anclajes locales e índice. Fuentes externas consultadas no prueban cuentas ni integración.

### Verificación de identificadores

Inventarios exactos: 82 nodos únicos, 40 CTX-RF, 15 CTX-RNF, 26 RN, 45 ESC y 16 TST. Comparar catálogo/grafo; MOD-01 no activo.

### Verificación de dependencias

VPL-01 valida 25 tareas, referencias existentes y grafo acíclico. Dependencias/PV/configuración se revisan antes de iniciar cada recorrido.

### Verificación de cobertura

E1–E6 asignan todo el inventario. DOC-01 añade cada acción/retorno/excepción de catálogo, no solo existencia de pantalla. Una función no termina por tener UI.

### Estado de ejecución

PB-01/PB-02 se registran con evidencia en [00](00_estado_actual.md) y [26](26_mantenimiento_contexto.md). PB-03 inicia la base ejecutable; el estado y evidencia se mantienen en 00. PB-04 a PB-25 conservan su seguimiento por tarea. El estado de una tarea no se infiere de su descripción o presencia en una matriz.

Entrega documental 2026-12-06: PB-01 verificado documentalmente por VPL-01;
PB-02 cuenta con base de diseño y OpenAPI inicial, pero conserva puertas de
política/contratos pendientes descritas en 21 (estado parcial). H0 no acredita
aprobación docente ni cierra esas políticas. [Informe de comprobación](../docs/plan/validacion_documental.json).

PEN-17 no es bloqueo. Las políticas y configuraciones externas se gestionan en sus procesos; el desarrollo local está autorizado directamente. Continuar diseño/pruebas aisladas y trabajo independiente, sin inventar autorizaciones ni garantías.

Cierre final: procesos integrados y probados en web/Android, persistencia y autorización reales, recuperación, evidencia académica y despliegue comprobado.

Actualización de ejecución 1.2.0: PB-03 tiene base local React/NestJS/Prisma,
salud/diagnóstico y navegación verificados. Conexión PostgreSQL de lectura real;
schema pendiente. Build/Prisma validate y 19 comprobaciones base aprobadas.
Sigue parcial por migraciones aisladas e instalación completa, y no completa
los procesos comerciales ni Android. [Evidencia](../docs/evidencia/pb03_arranque.md).



## Registro de ejecución posterior al plan — 2026-12-06

El diagnóstico inicial se conserva como histórico. Existe implementación local de PB-03–21 con pruebas por proceso y dos APK debug; cuatro migraciones/43 tablas, API y archivos reales. La matriz [cobertura de ejecución](../docs/evidencia/cobertura_ejecucion.md) enlaza todos los inventarios con tareas, suites e hitos y mantiene límites. No se cierra una tarea solo por compilar o mostrar interfaz.

PB-22/23 tienen controles de laboratorio, manual/informe y evidencias; accesibilidad manual completa, participantes y protocolo público permanecen explícitos. PB-24 tiene respaldo/restauración verificados y render.yaml/runbook preparados; falta publicación real. PB-25/H7 no cerrados: requieren Google interactivo, URL pública, firma release y comprobaciones posteriores. Las políticas de ejemplo y puertas acotadas están en 21; PEN-17 no bloquea.

No se publicaron commits GitHub ni creó Render. [00](00_estado_actual.md) y [18](18_pruebas_criterios_aceptacion.md) describen resultados reales, incluidos fallos; las matrices E1–E6 son cobertura de diseño y no afirmación de pruebas ejecutadas.


DEC-18/19/20 posteriores: máximo de espera 10 s, Google registro/ingreso confirmado por el titular y autorización de publicar GitHub/desplegar Render sin pago. Se levanta la restricción de publicación previa; no se dan por ejecutados despliegue, OAuth Android/público, firma o sus pruebas. Continuar PB-24/PB-25 sobre resultados efectivos.

### Publicación y pruebas efectivas posteriores — 1.4.3

PB-24: Render Live, configuración privada cargada por titular y smoke público 41/41; GitHub y CI reales registrados en 00/17. PB-07/PB-23: corregida carrera de consulta pública detectada en navegador; nueve unitarias cliente pasan, falta desplegar/repetir. PB-22: firma privada preparada y Kotlin release compilado, ejecución release pendiente. PB-25 sigue parcial hasta comprobar cliente corregido, APK/OAuth y registrar límites de calidad. La autorización de pruebas ficticias públicas no equivale a cierre de todos los escenarios.

### Seguimiento posterior — 1.4.4

PB-07/PB-23: corrección de carrera publicada en 44b5b11, CI aprobada; PB-24: Render Live con 41 comprobaciones API y 28 de navegador, no solo salud. PB-22: APK release firmados/minificados y comprobados estáticamente; primer fallo del ejecutor conservado y repetición requerida tras regla de conservación de Trace. PB-04/PB-05: origen Google público y clientes Android todavía requieren configuración guardada y prueba del proveedor, aunque el titular ya autorizó esos cambios concretos. PB-25 sigue parcial por esas puertas y límites de CAL-02; no se infiere cierre por tener APK o URL.

Actualización del mismo seguimiento: Google web público y dos clientes Android release ya guardados y comprobados (google-public-configuration.json); la configuración no es prueba del proveedor. PB-22 adopta DEC-21, release firmada sin ofuscación para preservar ABI entre aplicación/test y verificar el APK entregado. Los intentos R8 permanecen históricos; no se añaden servicios ni dependencias para resolverlos. Repetición instrumentada pendiente de informe efectivo.

Resultado efectivo posterior de PB-22/PB-23: release Kotlin 3 y Capacitor 1 aprobadas contra Render, inspección SDK/secretos y capturas actuales revisadas; consolidación con hashes y fallos originales preservados en android-release/results.json. PB-24 tiene URL y recorridos públicos reales. PB-25 conserva prueba Google interactiva por plataforma/recuperación, custodia independiente, dispositivo/impresora físicos y límites de calidad integral; configuración Google ya guardada y sin autorización adicional pendiente para ese alcance.


### Auditoría de roles posterior — 1.4.5

PB-06/PB-08/PB-10–13/PB-15–19/PB-22: la [auditoría pública](../docs/evidencia/verificacion_roles.md) registra 234 comprobaciones API aprobadas y 63 UI aprobadas, con dos fallos del mismo defecto QA-STAFF-01. PB-13 mantiene pendiente corregir el comando de edición de cliente comercial, añadir regresión UI, desplegar y repetir; PB-25 no debe cerrar esa capacidad por tener alta/listado funcionales. No hay bloqueo externo para corregirla. Esta revisión verifica y documenta; no modifica código de aplicación ni publica un despliegue.
