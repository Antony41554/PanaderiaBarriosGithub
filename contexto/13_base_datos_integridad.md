# Base de datos e integridad de la información

Fundamento: EX del grafo; AC PostgreSQL/Prisma; EV del análisis estático SRC-SQL.
Este documento es dueño del diseño de persistencia y de sus garantías. El SQL
candidato no se ejecutó ni se migró durante esta tarea.

## Estado y compatibilidad

PanaderiaBarriosDB_v2_1.sql declara MySQL 8.0.16+/8.4, InnoDB y utf8mb4.
Contiene 61 tablas, 19 vistas, 38 AUTO_INCREMENT, 36 declaraciones ENUM,
8 GENERATED ALWAYS y 86 CHECK detectados estáticamente. No contiene CREATE TRIGGER.
Estas cifras describen texto, no validación sintáctica ni prueba funcional.

La elección vigente es PostgreSQL 18 en Neon con Prisma. Se requiere adaptar
CREATE DATABASE/USE, tipos UNSIGNED/identidades, ENUM, collation, ON UPDATE,
funciones de fecha y vistas. Verificar columnas generadas e índices con la
versión efectiva de Prisma; una migración SQL revisada puede expresar
restricciones que el esquema declarativo no cubra. No ejecutar el archivo MySQL
en Neon ni tratarlo como migración de una base existente.

El comentario que delega sesiones a Spring Security es histórico; se necesita
diseño real para NestJS. No hay tablas explícitas de sesiones ni recuperación
en el candidato; se decide su persistencia antes de integrar identidad.

## Modelo conceptual objetivo

| Área | Entidades y relaciones esenciales |
|---|---|
| Organización | Una empresa, sedes, horarios, geografía y zonas sede/distrito |
| Identidad | Usuario, rol, permiso, asignación de sede, identidad Google y sesión/contexto |
| Cliente | Cliente comercial con usuario opcional, direcciones y vínculo histórico de pedidos |
| Catálogo | Categoría, producto, componentes de pack y disponibilidad por sede |
| Inventario | Lote comercial, reserva por componente/lote, movimientos y bloqueos |
| Promoción | Campaña, productos, sedes, lotes elegibles, uso/cupo e historial |
| Pedido | Pedido, versiones, líneas y componentes históricos, solicitudes, incidencias y estados |
| Producción | Configuración, muestra, recomendación, plan/versiones, necesidades futuras, ejecución y merma |
| Venta | Venta/líneas/componentes, pago, anulación, devolución de productos y comprobante |
| Control | Operación idempotente y auditoría; eventos persistentes si una obligación los requiere |

Un cliente comercial no obtiene credenciales automáticamente. El alta de
trabajador y su experiencia cliente no deben duplicar la persona.

## Tipos y restricciones — DT / PV

Conservar dinero decimal, costos con precisión adicional y cantidades con
unidad explícita. El SQL propone importes de 2 decimales, costos de 4 y
cantidades de 3: candidatos razonables, no certificación de suficiencia
para todas las unidades (PEN-07). Definir redondeo por línea y total coherente.
No usar punto flotante binario como autoridad de importes.

Definir normalización y unicidad de correo/códigos; Google sub conserva
identificador exacto y no se sustituye por email. Diseñar claves y representación
JSON de IDs sin pérdida de precisión (PEN-14). FK, UNIQUE, NOT NULL y CHECK
protegen filas; las reglas entre filas requieren servicio transaccional.
Índices según acceso por sede, producto, lote/FEFO, cliente, estado y fecha.

Instantes de auditoría en UTC; agenda comercial con zona America/Lima explícita.
Reemplazar en la adaptación la aritmética fija UTC menos cinco horas por una
política de zona consistente. Conservar distinción fecha civil/franja/instante.

## Inventario y producción

Disponible comercial = físico − reservado − bloqueado, sin solapar categorías.
La suma de lotes y reservas vigentes determina saldos; no crear otra copia
autónoma por pantalla. Saldo de lote y movimiento se actualizan juntos.
FEFO considera aptitud para el momento de atención, no solo para el clic actual.
Una reserva afectada deja de representar unidades aptas y genera incidencia;
bloqueo/retiro de sus unidades debe ocurrir sin doble descuento.

No hay lotes comerciales de packs. Expandir y sumar componentes compartidos.
Las cantidades futuras tienen producción/asignación y movimientos dedicados,
aptitud y límite comercial; sus saldos no se mezclan con existencias comerciales.
Las vistas candidatas calculan saldos, pero reconocen que la aptitud futura
debe validarse por producción: un acumulado por pedido no basta.

## Transacciones obligatorias

| Caso | Unidad de consistencia |
|---|---|
| Inmediato | Autorizar, revalidar, bloquear componentes/lotes/cupos, crear pedido y snapshots, reservar, historial, idempotencia |
| Futuro | Autorizar y validar agenda/capacidad, pedido y necesidades/cupos; sin reserva comercial |
| Producción | Plan válido, cantidades aptas/rechazadas, lote o asignación, movimiento, historial |
| Venta | Precio histórico, pago verificado, consumo correcto, entrega, venta y comprobante registrado |
| Cancelación | Motivo/historial, liberar reserva/cupo elegible o gestionar necesidades y elaborado |
| Modificación | Revalidar versión, obtener conformidad requerida, cambiar asignaciones sin perder original |
| Anulación | Reversión por importe real y reintegro solo apto/autorizado, manteniendo venta original |

Usar bloqueo/versiones de forma consistente y orden estable para reducir
deadlocks; resolver conflictos sin sobreventa. La idempotencia vincula actor,
operación, huella y resultado; misma clave con otra solicitud es conflicto.
Las sumas entre detalle y cabecera, cupos, estados y permisos no quedan
garantizados solo con las FK/CHECK del candidato.

La atomicidad de PostgreSQL cubre sus registros, no la entrega física, el
intercambio de efectivo ni un pago ejecutado fuera del sistema. Si uno de esos
hechos ocurre y su registro queda incierto, usar SIS-05 y conciliación; no
afirmar que un rollback revierte automáticamente dinero o productos entregados.

## Historial, migraciones y respaldo

Guardar precios, descuentos, composición, dirección y tarifa confirmados.
No sobrescribir versiones previas al modificar. Bajas referenciadas son
desactivaciones; movimientos se corrigen con trazabilidad. Archivos fuera de
PostgreSQL, con referencia y metadatos apropiados.

Migraciones incrementales, prueba de instalación desde cero y actualización,
datos sintéticos aislados e importación controlada. No hay aprobación de importar
el SQL actual ni de crear historiales comerciales ficticios. Pruebas de
concurrencia y restauración antes de operación real.

## Inventario del SQL candidato — EV

Tablas:

empresa, departamento, provincia, distrito, sede, sede_horario, zona_envio, rol, permiso, rol_permiso, usuario, usuario_sede, usuario_permiso, identidad_google, cliente, direccion, categoria, producto, pack_producto, inventario, lote, promocion, promocion_producto, promocion_sede, promocion_lote, promocion_historial, carrito, carrito_producto, pedido, pedido_version, pedido_producto, pedido_componente, pedido_estado_historial, pedido_solicitud, pedido_incidencia, reserva_stock, necesidad_futura, modelo_produccion_config, modelo_producto_parametro, demanda_no_atendida, demanda_diaria, recomendacion_produccion, recomendacion_detalle, recomendacion_muestra, plan_produccion, plan_produccion_detalle, produccion, merma, venta, venta_producto, venta_componente, pago, anulacion_venta, devolucion_producto, comprobante, promocion_uso, promocion_uso_lote, operacion, movimiento_inventario, movimiento_produccion_futura, auditoria

Vistas:

v_reserva_lote, v_lote_stock, v_inventario_sede, v_pack_disponibilidad, v_catalogo_sede, v_pedido_actual, v_promocion_cupos, v_promocion_vigente, v_futura_producida, v_futura_salidas, v_futura_reasignada, v_produccion_futura_pendiente, v_estado_pago_pedido, v_evento_comercial, v_reporte_ventas_diario, v_reporte_pedidos_diario, v_reporte_produccion_diario, v_demanda_historica, v_reporte_promocion_diario

Este inventario preserva el antecedente para revisar cobertura. No obliga a
reproducir exactamente 61 tablas ni a mantener vistas MySQL; el objetivo es
satisfacer las invariantes con un diseño PostgreSQL justificado.

## Diseño mínimo del primer recorrido — PB-02, DT

Estado: diseño documental, no esquema Prisma ni migración ejecutada. El
recorrido es catálogo/sede → entrada por lote → cotización → pedido inmediato
de recojo → preparación/listo → cobro/venta/documento. Futuro, promociones,
delivery y solicitudes mantienen el modelo conceptual y se concretan en sus
tareas; no se reducen a columnas improvisadas en el primer recorrido.

### Representación y restricciones compartidas

- UUID para entidades nuevas y cadenas JSON; códigos geográficos textuales
  conservan su estructura, códigos comerciales son únicos y distintos de PK.
- Dinero/costo/cantidad usan numeric/Decimal, nunca float. Escalas 2/4/3 y
  redondeo por línea son propuesta PEN-07; no se fija política operativa por
  copiar el SQL. El contrato de prueba identifica esa condición.
- Correo normalizado con índice único; sub Google exacto único. Código producto
  normalizado único; no aplicar equivalencias Unicode o acentos silenciosas.
- timestamptz para hechos/UTC; date y franja comercial con America/Lima.
  La zona del servidor no redefine la agenda.
- FK RESTRICT y desactivación de entidades referenciadas. UNIQUE/NOT NULL/CHECK
  para filas; sumas de detalles y reglas entre recursos en casos de uso.
- Índices: cliente/fecha pedido; sede/estado/agenda; sede/producto/límite/id de
  lote FEFO; operación/actor/tipo/clave; movimientos por sede/producto/fecha.
- Versión operativa de pedido/venta/lote para concurrencia; versión histórica
  de condiciones inmutable separada de esa versión operativa.

### ER conceptual inicial

El diagrama expresa cardinalidades, no nombres obligatorios de tablas finales.

```mermaid
erDiagram
    USUARIO o|--o| CLIENTE : vinculo_opcional
    USUARIO ||--o{ SESION : autentica
    SESION ||--o{ CONTEXTO : delimita
    USUARIO ||--o{ USUARIO_SEDE : asigna
    SEDE ||--o{ USUARIO_SEDE : autoriza
    CATEGORIA ||--o{ PRODUCTO : agrupa
    PRODUCTO ||--o{ COMPONENTE_PACK : compone
    PRODUCTO ||--o{ INVENTARIO : configura
    SEDE ||--o{ INVENTARIO : separa
    INVENTARIO ||--o{ LOTE : contiene
    CLIENTE ||--o{ PEDIDO : solicita
    PEDIDO ||--|{ PEDIDO_VERSION : conserva
    PEDIDO_VERSION ||--|{ PEDIDO_LINEA : detalla
    PEDIDO_LINEA ||--|{ COMPONENTE_HISTORICO : congela
    COMPONENTE_HISTORICO ||--o{ RESERVA : compromete
    LOTE ||--o{ RESERVA : asigna
    PEDIDO o|--o| VENTA : cierra
    VENTA ||--|{ VENTA_LINEA : detalla
    VENTA ||--|| PAGO : registra
    VENTA ||--|| COMPROBANTE : documenta
    OPERACION ||--o{ MOVIMIENTO : origina
    LOTE ||--o{ MOVIMIENTO : registra
```

USUARIO puede existir sin cliente hasta habilitar su experiencia comercial;
CLIENTE puede existir sin usuario. La representación del vínculo es 0..1 a
0..1 en ambos extremos, no una obligación de duplicar persona por rol. La
relación VENTA/PAGO/COMPROBANTE 1:1 describe cierre confirmado, no borrador.
El borrador no crea una venta incompleta. Toda reserva referencia una línea
histórica y el producto componente de un lote de la misma sede.

### Diccionario inicial para implementar PB-03 a PB-11

Tipos genéricos son diseño: precisar longitudes/límites finales con DTO y migración.

| Entidad | Campos esenciales | Restricciones/autoridad |
|---|---|---|
| Usuario/identidad | id, emailNormalizado, hash, activo, rol, versionAcceso; usuarioId/sub/verificadoEn | Email y sub únicos; cuenta no cambia rol al seleccionar experiencia |
| Sesion | id, usuarioId, hashSecreto, transporte, creada/expira/revocada, versionAcceso | Hash no secreto en claro; revocación servidor; duraciones PEN-05 |
| Contexto | id, sesionId, experiencia, sedeId, version | Contexto pertenece a sesión; sede/experiencia verificadas en cada operación |
| AutorizacionRecuperacion | id, usuarioId, hashSecreto, propósito, expira/consumida, identidad/nonce | Una vez, fin limitado; vinculación real; PEN-04/05 |
| IntentoAcceso | clave limitada, ventana, contador, bloqueoHasta | Persistencia frente a reinicio; sin guardar contraseñas ni tokens |
| Empresa/sede | singleton, id/código, horarios/canales, activa | Una empresa; compromisos antes de desactivar |
| Cliente | id, usuarioId opcional, nombres/contacto, activo | UsuarioId único opcional; vincular exige prueba, no email coincidente |
| Producto/unidad | id/código, categoría, tipo, precio/costo, mínimos, paso, futuro, activo | Precio positivo, mínimo positivo, stock mínimo no negativo; unidad PEN-07 |
| ComponentePack | packId, componenteId, cantidadPorUnidad | Pareja única, cantidad positiva, componente no pack; snapshot posterior |
| Inventario | sedeId, productoId, habilitado, mínimo local | Pareja única; ancla de bloqueo, no saldo autónomo |
| Lote | id, sede/producto, código, ingreso/elaboración/límite, físico, bloqueado, version | Código único en sede/producto; 0<=bloqueado<=físico; saldo/movimiento juntos |
| Cotizacion | id, propietario o sesión invitada, revisión, sede/modo/entrega, selección y condiciones calculadas | No reserva; aceptación ligada a dueño; revalidar siempre; plazo no inventado |
| Pedido | id/código, cliente, origen, estado, versionOperativa, versionCondicionesActual | Código único; estado inicial CONFIRMADO; actualización condicionada a versión |
| PedidoVersion | pedidoId/version, sede, modo/entrega, agenda/contacto/documento, dirección/tarifa, totales | Única pedido/version, snapshot inmutable; cabecera=detalle y envío |
| PedidoLinea/componente | producto/nombre/unidad, cantidad, precio/promoción/final/subtotal; componente/cantidad | Precio acordado congelado, cantidad positiva; expandir simple/pack una vez |
| Reserva | id, pedido/línea/versión, componente, lote/sede, cantidad, estado | Solo inmediato; suma activa apta no excede libre bajo bloqueo |
| Venta/linea | id/código, origen, pedido/versión opcional, sede/responsable, totales, instante; snapshot líneas | Una venta por pedido y por operación; no venta por borrador |
| Pago | ventaId, medio, monto, recibido/vuelto o verificación, actor/fecha | VentaId único; monto=total; recibido suficiente; externo verificado |
| Comprobante/archivo | ventaId, número/tipo/documento, instante, informativo, archivoId opcional | Único por venta; PDF falla sin deshacer venta; lectura autorizada |
| Operacion | UUID interno, actor, tipo, clave pública UUID, huella, estado, resultado seguro, fechas | UNIQUE(actor,clave) y UNIQUE(actor,tipo,clave); resultado enlazado a efectos; no PII indiscriminada |
| Movimiento/auditoria | operación/secuencia, lote/producto/sede, deltas, origen, actor/instante/motivo | Secuencia/origen únicos; append/corrección trazable; sin secretos |

Sesiones, recuperación, intentos de acceso, contexto y metadatos de archivos
faltan como diseño concreto en el candidato y se incorporan explícitamente.
Cotización es evidencia de condiciones aceptadas, no autoridad de disponibilidad.
El ID consultable de operación es la clave pública dentro del actor; las FK
internas pueden usar el UUID interno. Reutilizar clave con otro tipo por el
mismo actor es conflicto, no una segunda operación oculta al resultado incierto.
Tras login de invitado se vuelve a cotizar con propietario autenticado y se
comunican diferencias; no reutilizar cotización ajena por conocer su UUID.

### Límite transaccional y concurrencia — DT

Base propuesta para comandos críticos: transacciones SERIALIZABLE cortas,
más bloqueos de anclas/filas cuando ordenan la asignación. Reintentar únicamente
errores de serialización/deadlock con la misma clave, hasta tres intentos
internos; después devolver conflicto recuperable. No reintentar cobros físicos
ni llamadas externas como consecuencia de ese bucle.

Orden de bloqueo compartido: operación → pedidos/ventas existentes ordenados
por ID → campañas por ID → anclas inventario sede/producto → lotes FEFO
(límite con nulos al final, fecha ingreso, ID). Si una salida afecta reservas,
descubrir pedidos involucrados antes, adquirir en ese orden y revalidar conjunto;
si cambió, abortar/reintentar en lugar de invertir el orden. El objetivo es
reducir deadlocks; no se afirma eliminarlos.

Todos los escritores del stock libre/reserva/cupo usan el mismo protocolo.
La entrada de un nuevo lote y la edición de composición/precio no quedan
fuera del análisis de serialización. No usar SKIP LOCKED para declarar stock
agotado silenciosamente. Prisma/SQL deben compartir el mismo cliente de
transacción y hacer solo I/O de base en el tramo crítico.

Confirmar: autorizar y bloquear → expandir componentes/sumar → revalidar
condiciones/FEFO/cupos → pedido/snapshots/reservas/historial/resultado →
commit. Cobrar pedido: versión/estado → reservas o asignaciones futuras aptas →
pago/venta/consumo/Entregado/documento/resultado → commit. Ningún PDF, Google
o almacenamiento externo dentro de la transacción.

Prueba TST-01 fuerza operaciones simultáneas sobre la última unidad y verifica
DB/movimientos, además del HTTP. TST-12 verifica instalación/actualización;
ninguna de estas garantías está ejecutada todavía.

Fuentes de mecanismo: [aislamiento PostgreSQL 18](https://www.postgresql.org/docs/18/transaction-iso.html)
y [bloqueos](https://www.postgresql.org/docs/18/explicit-locking.html).
Mantener PostgreSQL 18 del stack; consultar documentación de otra versión no
autoriza una actualización.

## Auditoría de adaptación por objeto — PB-02, EV estática / DT de destino

Cada objeto del candidato está enumerado. Adaptar conserva intención, no el
DDL MySQL. Sustituir significa implementar la responsabilidad con diseño
PostgreSQL/Prisma revisado. No hay obligación de conservar nombres o cantidad
de tablas/vistas. La selección vista SQL vs consulta de Reportes se materializa
en la migración del recorrido correspondiente y debe conservar sus pruebas.

### Tablas

| Objeto original | Tratamiento | Motivo y condición |
|---|---|---|
| empresa | Adaptar | Una empresa; clave única de singleton y bloqueo al proteger último administrador |
| departamento | Conservar concepto/adaptar SQL | Código geográfico texto; no UUID para códigos oficiales |
| provincia | Conservar concepto/adaptar SQL | FK departamento y unicidad dentro de padre |
| distrito | Conservar concepto/adaptar SQL | FK provincia; código texto estable y fuente geográfica pendiente de documentar |
| sede | Adaptar | UUID, horarios/canales y compromisos; anticipación no hereda valor demo |
| sede_horario | Adaptar | Fecha civil/franja local y validación de solapamiento; no asumir operación nocturna |
| zona_envio | Adaptar | Unicidad sede/distrito, tarifas decimales y condiciones históricas en pedido |
| rol | Conservar concepto/adaptar SQL | Códigos cliente/empleado/admin; visitante no persistido |
| permiso | Conservar concepto/adaptar SQL | Códigos de operación, sin conceder privilegio por menú |
| rol_permiso | Adaptar | Asignaciones explícitas, denegación por defecto; PEN-02 |
| usuario | Adaptar | UUID, email normalizado único, hash; versión de acceso y revocación |
| usuario_sede | Adaptar | Unicidad usuario/sede y estado; seleccionar sede no concede acceso |
| usuario_permiso | Adaptar | Grant/deny con actor/motivo; jamás elevar a admin por excepción |
| identidad_google | Adaptar | sub exacto único y vínculo verificado; email no es identificador de enlace |
| cliente | Adaptar | Usuario opcional único; no crear acceso ni duplicar persona por rol |
| direccion | Adaptar | Índice parcial de predeterminada activa por cliente; snapshot en pedido |
| categoria | Adaptar | Normalización/unicidad y dependencias activas antes de desactivar |
| producto | Adaptar | Estados/habilitación independientes; unidad/paso; precio/costo; alta stock cero |
| pack_producto | Adaptar | Componentes positivos no pack; validar conjunto/ciclos y congelar composición |
| inventario | Adaptar | Ancla única sede/producto y configuración local; no otro saldo autónomo |
| lote | Adaptar | Saldo físico/bloqueado, aptitud temporal/FEFO y versión; movimientos atómicos |
| promocion | Adaptar | Vigencia/canal/tipo/cupo; elegibilidad por reloj, no timer como autoridad |
| promocion_producto | Adaptar | Vínculo explícito y no acumulación por unidad; versión histórica |
| promocion_sede | Adaptar | Alcance de sede; conservar referencias usadas |
| promocion_lote | Adaptar | Lotes aptos de misma sede/producto; cupo concurrente |
| promocion_historial | Adaptar | Actor/motivo/transición; registrar aceptación bajo costo |
| carrito | Adaptar, condicionado PEN-13 | Borrador por propietario y contexto; sin reserva ni PII en invitado local |
| carrito_producto | Adaptar, condicionado PEN-13 | Cantidad/unidad; color derivado, no columna visual |
| pedido | Adaptar | UUID/código, estado, versión operativa y puntero a condiciones históricas separados |
| pedido_version | Adaptar | Snapshot inmutable y FK compuestas; UTC/agenda explícita, sin generadas MySQL |
| pedido_producto | Adaptar | Precio/promoción/cantidad históricos, división elegible y redondeo PEN-07 |
| pedido_componente | Adaptar | Descomposición congelada simple/pack, cantidades agregables |
| pedido_estado_historial | Adaptar | Transición/actor/motivo/operación y versión, solo append |
| pedido_solicitud | Adaptar, condicionado PEN-03 | Versión base/conformidad y vencimiento configurado; no aplicar al aceptar sin revalidar |
| pedido_incidencia | Adaptar | Causa/resolución/consecuencias y visibilidad al cliente sin internos |
| reserva_stock | Adaptar | Solo inmediato; lote/componente/sede coherentes; AFECTADA no apta |
| necesidad_futura | Adaptar | Solo futuro y versión del pedido; pendiente separado de producción comprometida |
| modelo_produccion_config | Adaptar | Método/corte/parametrización versionados; no defaults operativos demo |
| modelo_producto_parametro | Adaptar | Costo/recuperable/tiempo con procedencia y unidades compatibles |
| demanda_no_atendida | Adaptar | Hechos observados y corte, no demanda inventada |
| demanda_diaria | Sustituir autoridad por proyección reproducible | Derivar de hechos; registrar fuente/corte/censura, excluir futuro y anuladas |
| recomendacion_produccion | Adaptar | Versión de método, fecha/corte/sede y procedencia |
| recomendacion_detalle | Adaptar | Original/comercial/futuro/capacidad/confianza/explicación separados |
| recomendacion_muestra | Adaptar | Observaciones y exclusiones reproducibles, sin fuga temporal |
| plan_produccion | Adaptar, condicionado PEN-08 | Versión aprobada separada de revisión; preservar ejecución |
| plan_produccion_detalle | Adaptar | Recomendado/aprobado/pendiente y motivo; compromiso único |
| produccion | Adaptar | Total=apto+rechazado; lote comercial o asignación futura exclusiva con vencimiento |
| merma | Adaptar | Origen/operación únicos; comercial/futura no se mezclan |
| venta | Adaptar | Una por pedido y operación; totales históricos/entrega/cobro coordinados |
| venta_producto | Adaptar | Snapshots y origen pedido sin duplicar línea; descuentos ya acordados |
| venta_componente | Adaptar | Consumo por producto real, sin lote de pack |
| pago | Adaptar | Un cobro completo por venta; efectivo/vuelto o externo verificado; sin crédito/anticipos |
| anulacion_venta | Adaptar | Única por venta; importe efectivamente pagado y devolución documentada |
| devolucion_producto | Adaptar | Apta/no apta y reincorporada limitadas, material presente y trazable |
| comprobante | Adaptar | Documento informativo, único por venta; metadatos/PDF regenerable, no SUNAT |
| promocion_uso | Adaptar | Reserva→consumo del mismo uso; no duplicar cupo al vender pedido |
| promocion_uso_lote | Adaptar | Asignación por lote elegible; cantidades controladas |
| operacion | Sustituir diseño de control | UUID, actor/tipo/clave/huella; intención durable y resultado/effectos únicos |
| movimiento_inventario | Adaptar | Delta por operación/secuencia y origen único; no máscara de saldo negativo |
| movimiento_produccion_futura | Adaptar | Producción concreta y aptitud; reasignación/traslado solo explícito autorizado |
| auditoria | Adaptar | Actor/contexto/instante/motivo mínimos; excluir tokens y datos privados innecesarios |

### Vistas

| Objeto original | Tratamiento | Motivo y condición |
|---|---|---|
| v_reserva_lote | Adaptar | Sumar únicamente reservas aptas activas; comprobar afectadas aparte |
| v_lote_stock | Sustituir consulta | Aptitud a fecha de atención, UTC; no GREATEST que oculte inconsistencia |
| v_inventario_sede | Adaptar | Agregado de autoridad por lote, sin tabla de stock paralela |
| v_pack_disponibilidad | Adaptar | Cocientes enteros/aptitud; carrito agrega demanda compartida fuera de esta consulta |
| v_catalogo_sede | Adaptar | Activo/disponibilidad inmediata/futuro independientes; proyección pública sin costos |
| v_pedido_actual | Adaptar | Condiciones vigentes e historial; permisos en consulta servidor |
| v_promocion_cupos | Adaptar | Reservado/consumido/no reutilizable sin doble uso; bloqueo de campaña al mutar |
| v_promocion_vigente | Sustituir consulta | Reloj explícito y elegibilidad completa; lista candidata no autoridad de precio |
| v_futura_producida | Adaptar | Por producción/asignación, conservar aptitud y procedencia |
| v_futura_salidas | Adaptar | Salidas dedicadas por producción; operación única |
| v_futura_reasignada | Adaptar | Solo evento autorizado; no transferencia implícita |
| v_produccion_futura_pendiente | Sustituir consulta | Saldo apto temporal + plan pendiente; acumulado contable no basta |
| v_estado_pago_pedido | Adaptar | Estado separado; pago/devolución efectivos, no inferencia por pedido entregado |
| v_evento_comercial | Adaptar | Venta y anulación en sus propias fechas; nunca reescribir venta original |
| v_reporte_ventas_diario | Adaptar | Agregación por evento/fecha Lima con conciliación |
| v_reporte_pedidos_diario | Adaptar | Definir fecha registro vs agenda explícita; filtros consistentes |
| v_reporte_produccion_diario | Adaptar | Comercial/futuro, apto/rechazo/merma separados |
| v_demanda_historica | Sustituir consulta | Fecha de corte, censura/duplicados, packs y exclusión de futuro/anuladas |
| v_reporte_promocion_diario | Sustituir consulta | El filtro CONFIRMADA reescribiría historia al anular; reportar eventos/anulaciones por fecha |

Todos los DDL específicos MySQL (CREATE DATABASE/USE/ENGINE/UNSIGNED/
AUTO_INCREMENT/collation/ON UPDATE/funciones/GENERATED) se sustituyen por
migraciones PostgreSQL compatibles y revisadas. No se importa data real ni
se ejecuta el original. Las semillas geográficas/roles se auditan por
procedencia; sedes, horarios, costos y usuarios demo no son configuración real.
Cambios de precisión/PV requieren decisión y ejemplos antes de uso operativo.

## Implementación inicial PB-03 — EV local

Existe apps/api/prisma/schema.prisma con Company/Site/Category/Product y cliente
Prisma generado. Es una base estructural de cuatro modelos, no el diseño
comercial completo: aún no contiene precios, lotes, reservas, sesiones ni toda
la integridad descrita arriba. prisma validate y build fueron correctos.
No hay migración aplicada ni importación de SQL original.

/api/readiness ejecutó una consulta de lectura a la conexión existente:
database=connected, schema=pending. Solo comprueba presencia de cuatro tablas;
incluso si todas existieran no certifica columnas/restricciones/negocio. No usa
credenciales en frontend ni devuelve metadatos privados. TST-12 de migraciones
continúa pendiente; generar cliente o validar schema no la aprueba.

## Implementación PostgreSQL actual — sustituye la base PB-03

apps/api/prisma/schema.prisma define 43 modelos; cuatro migraciones versionadas aplicadas solo en dev-application. Incluyen relaciones/restricciones/checks, identidad/sesiones/contextos, clientes/direcciones/carrito, catálogo/packs, lotes/movimientos/reservas, cotizaciones/versiones de pedido, necesidades/asignaciones futuras, campañas/cupos, producción/observaciones, ventas/pagos/documentos/anulaciones/devoluciones, incidencias/auditoría/operaciones. Migración 002 incorpora nombres estructurados/carrito; 003 admite ejecución totalmente rechazada sin lote; 004 versiona observaciones.

Los 61 objetos-tabla/19 vistas MySQL auditados arriba son antecedentes de responsabilidad, no obligación de reproducir igual número de tablas. Versiones/snapshots/entradas/condiciones se agregan en JSONB inmutable cuando pertenecen al mismo agregado; reservas, movimientos, pagos y relaciones de integridad tienen filas dedicadas. Consultas autorizadas sustituyen las vistas MySQL. No se ejecutó ni transformó ciegamente el original.

Dinero NUMERIC exacto escala 2, costo 4, cantidad 3; backend Prisma Decimal, sin float para cierres. UUID, UTC y fecha comercial Lima. Operaciones críticas SERIALIZABLE, bloqueo durable por intento, reintento P2034 hasta tres; efectos/resultado atómicos. Lotes FEFO/aptitud y demanda agregada de packs; futuro separado. No borrar historia para desactivar un recurso.

Respaldo AES-GCM y restauración real en esquema temporal con migraciones, claves foráneas/checks y hashes de todas las filas: 96 comprobaciones/43 tablas/un objeto en [informe](../docs/evidencia/restore-results.json). La prueba no reemplaza retención/copia independiente ni recuperación de otra cuenta. Procedimiento en [runbook](../docs/despliegue_recuperacion.md). La sección Implementación inicial PB-03 anterior se conserva solo como antecedente histórico.
