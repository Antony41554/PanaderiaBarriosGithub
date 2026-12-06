# Requisitos funcionales consolidados

Estado: inventario normativo EX / AC. Implementación y evidencia actual en 00/18; esta tabla no certifica pruebas.
Fundamento: SRC-GRAFO §§4–31 y decisión de sistema real SRC-CHAT.
Cada requisito es obligatorio dentro del alcance. Las condiciones detalladas
pertenecen a sus documentos especializados; esta tabla es el inventario y enlace.
Los códigos CTX-RF evitan colisionar con RF de los informes históricos.

| ID | Capacidad | Referencias del grafo | Resultado exigido | Verificación |
|---|---|---|---|---|
| CTX-RF-01 | Identidad y registro | AUT-01–04, MOD-04, MOD-07 | Registrar cuenta cliente y validar identidad, unicidad, contraseña y recuperación Google vinculada. | ESC-01, ESC-28 |
| CTX-RF-02 | Sesiones | AUT-01, SIS-03, MOD-03 | Iniciar/cerrar sesión, revocar acceso, recuperar ruta autorizada y proteger borradores privados. | ESC-29 |
| CTX-RF-03 | Experiencias | MOD-02, MOD-03 | Elegir trabajo/cliente al autenticar personal y cambiar contexto sin alterar el rol. | ESC-02, ESC-32 |
| CTX-RF-04 | Usuarios y permisos | ADM-02–03 | Administrar cuentas, permisos y sedes; impedir quedarse sin administrador activo. | TST-05 |
| CTX-RF-05 | Sedes | SED-01–02, MOD-14 | Gestionar sedes, horarios, canales y contexto; resolver compromisos antes de desactivar. | TST-05 |
| CTX-RF-06 | Cobertura | SED-03, MOD-15 | Configurar distrito por sede, tarifa, envío gratuito y estimación; preservar condiciones confirmadas. | ESC-08 |
| CTX-RF-07 | Categorías | CAT-03, MOD-09 | Gestionar categorías y dependencias con productos activos. | TST-14 |
| CTX-RF-08 | Productos | CAT-01–04 | Gestionar código, unidad, precios, mínimos, aptitud temporal y futuro; alta sin entrada automática de stock. | TST-14 |
| CTX-RF-09 | Packs | CAT-05, PUB-03 | Gestionar componentes positivos sin ciclos/anidamiento y conservar composición histórica. | ESC-10, TST-03 |
| CTX-RF-10 | Catálogo público | PUB-01–03 | Mostrar activos, precios, promociones y disponibilidad por sede y modalidad; búsqueda y filtros. | ESC-09, ESC-34 |
| CTX-RF-11 | Carrito | CLI-02, PUB-01–03 | Mantener selección compartida, mínimos, contexto y recálculo; sin reserva previa. | ESC-35–45 |
| CTX-RF-12 | Interacción de adición | PUB-01–03, SIS-01, MOD-08 | Añadir sin modal de éxito; verde derivado del carrito; conservar cambio de modalidad. | ESC-35–45 |
| CTX-RF-13 | Cotización y revalidación | CLI-02–03, MOD-05 | Revalidar al continuar y confirmar; informar diferencias y errores solo en artículos afectados. | ESC-07, ESC-09, ESC-14 |
| CTX-RF-14 | Direcciones | CLI-09–10 | Gestionar direcciones propias, predeterminada y selección con retorno; cobertura al usarlas. | ESC-08 |
| CTX-RF-15 | Pedido inmediato | CLI-03–04, PED-03 | Confirmar automáticamente y reservar componentes conjuntamente. | ESC-03, ESC-04, TST-01 |
| CTX-RF-16 | Pedido futuro | CLI-03–04, PED-03 | Validar fecha/anticipación/capacidad y generar necesidad propia sin inventario comercial. | ESC-05, ESC-06, ESC-34 |
| CTX-RF-17 | Seguimiento | CLI-05–06, PED-01–02 | Consultar estados e historial según entrega, permisos y propiedad; revisión no es segunda confirmación. | ESC-03–06 |
| CTX-RF-18 | Pedido asistido | PED-03, GCL-01–02 | Registrar pedido para cliente comercial con las mismas reglas comerciales. | TST-15 |
| CTX-RF-19 | Solicitud de modificación | CLI-08, PED-04, MOD-17 | Conservar original; evaluar propuesta, conformidad y revalidación antes de aplicarla. | ESC-26 |
| CTX-RF-20 | Cancelación | MOD-06, MOD-12, PED-02 | Solicitar o resolver según estado, con motivo, consecuencias y comunicación al cliente. | ESC-25 |
| CTX-RF-21 | Clientes comerciales | GCL-01–03 | Gestionar contacto e historial autorizado; no crear cuenta de acceso automáticamente. | TST-15 |
| CTX-RF-22 | Inventario por sede | INV-01–02 | Consultar físico, reservado, bloqueado, disponible, mínimos, lotes e incidencias. | ESC-23, ESC-33 |
| CTX-RF-23 | Entradas | INV-03 | Registrar entrada positiva trazable y no duplicar ingresos de producción. | TST-02 |
| CTX-RF-24 | Salidas y ajustes | INV-04, MOD-10 | Registrar pérdidas, ajustes y retiros autorizados, resolviendo reservas afectadas. | ESC-33, TST-02 |
| CTX-RF-25 | Historial de inventario | INV-05, MOD-11 | Consultar origen, responsable y consecuencias sin editar movimientos históricos. | TST-02 |
| CTX-RF-26 | Promociones | CAT-06–08 | Configurar y operar campañas válidas; descuentos automáticos y cupos/lotes controlados. | ESC-11–15 |
| CTX-RF-27 | Necesidades y planes | PRO-01, PRO-02 | Separar carga comercial/futura; aprobación y versiones antes de ejecución. | ESC-18, ESC-19, ESC-22 |
| CTX-RF-28 | Recomendación | PRO-02, PRO-06 | Calcular, explicar y parametrizar el método documentado y sus limitaciones. | ESC-18–22, TST-09 |
| CTX-RF-29 | Producción ejecutada | PRO-03–04 | Registrar apto/rechazado e ingreso comercial o asignación futura exclusiva. | ESC-23 |
| CTX-RF-30 | Merma | PRO-05 | Registrar corrección comercial/futura una sola vez y recalcular pendientes. | ESC-24, TST-02 |
| CTX-RF-31 | Análisis productivo | PRO-07 | Presentar seis gráficos y tabla, filtros y evaluación retrospectiva válida. | ESC-20, TST-09 |
| CTX-RF-32 | Venta directa | VEN-01–02 | Vender stock libre apto con promociones; borrador sin consumo. | TST-04 |
| CTX-RF-33 | Cierre de pedido | VEN-02 | Coordinar cobro, entrega, venta y consumo según inmediato o futuro. | ESC-03–06, ESC-30 |
| CTX-RF-34 | Cobros | VEN-02 | Registrar efectivo suficiente y vuelto o medio externo manualmente verificado. | TST-04 |
| CTX-RF-35 | Comprobantes | MOD-16, CLI-11, VEN-04 | Emitir documento informativo, consultar, imprimir y descargar PDF propio/autorizado. | ESC-16, ESC-17, TST-06 |
| CTX-RF-36 | Anulación y devolución | VEN-05 | Administrador revierte importe real, mantiene historia y controla reincorporaciones aptas. | ESC-27, TST-04 |
| CTX-RF-37 | Reportes | REP-01–04 | Consultar indicadores comerciales/operativos por alcance sin duplicar ingresos ni ocultar fallos. | TST-08 |
| CTX-RF-38 | Excepciones | SIS-01–05, MOD-10, MOD-13 | Gestionar errores, permisos, expiración, borradores y resultado incierto sin duplicar operaciones. | ESC-29, ESC-30 |
| CTX-RF-39 | Responsive | Transversal | Conservar datos, permisos y acciones al adaptar tamaño y navegación. | ESC-31, ESC-32, ESC-44 |
| CTX-RF-40 | Android integrado | WebToApp/Capacitor y Kotlin | Entregar clientes funcionales sobre la misma API; comprobar sesiones, Google, descargas y conectividad. | TST-10 |

Los identificadores de pruebas adicionales se definen en
[pruebas](18_pruebas_criterios_aceptacion.md). La navegación y acciones completas,
incluidas las modales y retornos contextuales, están en el
[catálogo](20_catalogo_interfaces.md); un resumen de módulo no las elimina.
