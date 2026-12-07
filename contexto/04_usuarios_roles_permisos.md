# Usuarios, roles y permisos

Fundamento: EX, grafo §4 y nodos; DT para la implementación de políticas.
Esta es la definición normativa de autorización. El catálogo describe sus
interacciones; las consultas deben respetar el mismo alcance que las escrituras.

## Conceptos separados

- Visitante: contexto público sin cuenta autenticada; no es un rol persistente necesario.
- Cliente: accede a recursos propios y presenta solicitudes según estado.
- Empleado: opera solamente funciones autorizadas en sedes asignadas.
- Administrador: gestiona el alcance previsto, respetando estados e invariantes.
- Experiencia: pública/cliente o trabajo. No modifica el rol asignado.
- Sede activa: contexto seleccionado dentro de las autorizadas. No traslada operaciones.
- Cliente comercial: persona y contacto, con cuenta vinculada opcional; su registro no crea acceso.

Para personal, MOD-02 exige elegir experiencia tras autenticar. Cancelar esa
selección inicial no habilita acceso al sistema protegido. Cambio voluntario
gestiona borradores y revalida destino; una operación incierta no es un borrador.

## Matriz base

Las columnas de personal corresponden a experiencia de trabajo. Al entrar como
cliente usan exclusivamente el alcance de cliente, incluso si el rol es administrador.

| Operación | Visitante | Cliente | Empleado/trabajo | Administrador/trabajo |
|---|---|---|---|---|
| Catálogo público y carrito | Sí | Sí | Mediante experiencia comercial | Mediante experiencia comercial |
| Confirmar pedido propio | No | Sí, con validación | Experiencia cliente | Experiencia cliente |
| Perfil, direcciones, pedidos, constancias y comprobantes propios | No | Propios | Experiencia cliente | Experiencia cliente |
| Solicitar cambio/cancelación | No | Pedido propio compatible | Experiencia cliente | Experiencia cliente |
| Cuentas, roles y asignaciones | No | No | No | Sí; conservar administrador activo |
| Sedes y cobertura | Consulta pública pertinente | Consulta pertinente | Consulta autorizada | Gestión |
| Catálogo, categorías, precios y packs | Consulta pública | Consulta pública | Consulta interna | Gestión |
| Promociones | Consulta pública pertinente | Consulta pertinente | Lectura autorizada | Crear y operar |
| Inventario | Disponibilidad pública | Disponibilidad pública | Consulta y movimientos permitidos | Gestión y ajustes autorizados |
| Recomendación y parámetros | No | No | Lectura autorizada | Generar, ajustar y aprobar |
| Ejecutar producción | No | No | Plan aprobado y sede asignada | Sí |
| Pedidos asistidos/operativos | No | No | Con permiso, sede y estado | Sí |
| Clientes comerciales | No | Datos propios | Operación autorizada | Gestión |
| Registrar venta y cobro | No | No | Con permiso, sede y estado | Sí |
| Anular venta/devolución reservada | No | No | No | Sí |
| Reportes operativos | No | Seguimiento propio previsto | Solo autorizados y sedes asignadas | Completos |
| Reportes comerciales REP-02 | No | No | No | Sí |
| DEM-01/reset de datos | No en producción | No en producción | No en producción | No en producción |

## Política de evaluación — DT

Identidad y sesión válidas, cuenta activa, experiencia habilitada, permiso de la
operación, sede autorizada, propiedad o alcance operativo, estado y condiciones.
Denegación por defecto. Resolver permisos en servidor y evitar que una excepción
individual convierta a un empleado en administrador por accidente.

No aceptar rol, usuario propietario o permiso enviado por el cliente como prueba
de autorización. Seleccionar sede no concede acceso. Restringir listados,
contadores, búsquedas, exportaciones, archivos e identificadores directos.
Desactivación/revocación afecta sesiones vigentes conforme al mecanismo de
[seguridad](15_seguridad_privacidad.md). Está implementada mediante versión de acceso y revocación de sesiones; la [auditoría pública](../docs/evidencia/verificacion_roles.md) lo comprobó con un usuario ficticio, sin modificar cuentas reales.

La asignación fina de movimientos/gestión de incidencias a empleados debe
cerrarse en PEN-02; esta matriz no concede facultades implícitas. El administrador
tampoco puede violar aptitud, histórico ni reglas de cierre.

## Matriz de operaciones del primer recorrido — PB-02, DT

Claves: P=público; O=propio; S=sedes asignadas y permiso explícito;
A=administrador en experiencia trabajo y sede de gestión autorizada;
—=denegado. El personal en experiencia cliente solo usa la columna Cliente.
Los códigos son nombres internos de permiso, no nuevos requisitos.

| Operación | Visitante | Cliente | Empleado/trabajo | Administrador/trabajo | Guarda y alcance adicional |
|---|---|---|---|---|---|
| catalog.read.public | P | P | Mediante cliente | Mediante cliente | Sedes/productos/categorías activos; sin costos o datos privados |
| quote.create | P | O | Mediante cliente | Mediante cliente | Selección cotizada, sin reserva; cotización ligada a identidad o sesión invitada |
| account.read/update.self | — | O | O | O | Identidad de sesión; rol/permisos no editables por este permiso |
| context.select | — | O | S | A | Sesión válida; trabajo solo personal, sede autorizada; no mover compromisos |
| user.manage | — | — | — | A | Proteger último administrador bajo concurrencia y revocar acceso afectado |
| site.manage / coverage.manage | — | — | — | A | Compromisos resueltos antes de desactivar |
| catalog.manage | — | — | — | A | Categoría/pack válidos; conservar snapshots y no ingresar stock al crear |
| catalog.read.internal | — | — | S | A | Datos de productos autorizados, nunca secretos |
| inventory.read | — | — | S | A | Filtros/contadores/lotes/historial del mismo alcance |
| inventory.entry | — | — | PV PEN-02 | A | Cantidad positiva, lote y origen único; empleado sin concesión implícita |
| inventory.withdraw / adjust | — | — | PV PEN-02 | A | Motivo, saldo y tratamiento de reservas; ajuste sensible no delegado |
| order.create.self / read.self | — | O | Mediante cliente | Mediante cliente | Propietario obtenido de cuenta; no aceptar clienteId ajeno |
| order.read.operational | — | — | S | A | Pedido de sede asignada; búsquedas y relaciones igual de restringidas |
| order.create.assisted | — | — | S | A | Cliente comercial explícito; no crea credenciales |
| order.prepare / ready / dispatch | — | — | S | A | Versión, estado, aptitud y cantidades; dispatch solo delivery |
| sale.close | — | — | S | A | Estado y cobro; pedido por sede; directa usa solo stock libre |
| sale.read.operational | — | — | S | A | Constancia laboral; cliente usa proyección propia sin datos internos |
| receipt.read.self | — | O | Mediante cliente | Mediante cliente | Venta vinculada al cliente; UUID no concede propiedad |
| receipt.read.operational | — | — | S | A | Misma autorización en metadatos, PDF, impresión y regeneración |
| sale.annul / refund | — | — | — | A | Importe real, motivo, evidencia y aptitud de eventual reintegro |
| operation.read | — | O | O y alcance S | O y alcance A | Solo operación del actor; conciliación operativa ajena requiere caso separado |

La columna S expresa facultad condicionada, no asignación automática. PEN-02
permanece abierto para el conjunto de permisos concedidos a cada empleado y
la política de mínimos en venta directa. Recursos fuera del alcance se filtran
antes de paginar/contar y se responden sin revelar existencia cuando corresponda.

Pruebas de diseño: cada fila exige caso permitido y denegado; repetir sobre
listado, ID directo, relación, contador y archivo; experiencia cliente de admin;
revocación entre lectura y comando; sede enviada distinta a contexto (TST-05/16).
Los controladores no son la única barrera: el caso de uso revalida alcance en
su transacción antes de escribir. Esta matriz no certifica guardas implementadas.

## Aplicación de permisos actual — DT del ejemplo

IdentityService.require/allow y los casos de uso aplican rol, experiencia, sede, propiedad, operación y versión de acceso vigente; los empleados no heredan permisos por un array vacío. knownPermissions en código enumera lectura interna, inventario.read/entry/withdraw/adjust, order.read.operational/create.assisted/prepare/ready/dispatch, sale.close/read.operational, clients.manage, production.read/execute, reports.operational e incident.manage. Administración de catálogo/usuarios/sedes/campañas/aprobación, finanzas, anulación y devolución exige administrador en trabajo. Un admin en Cliente no conserva alcance de trabajo.

Asignaciones de la semilla son ficticias y explícitas; no políticas aceptadas de empresa. Guardas se aplican a listas, recurso directo, archivos, operaciones e historial. Cambios sensibles incrementan accessVersion y revocan sesiones; último administrador se protege con serialización. Tests de identidad/procesos/comercio registran positivos/negativos concretos, sin certificar todas las combinaciones por existir la matriz.
