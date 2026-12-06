# Reglas y lógica de negocio

Fundamento: EX del grafo §5–6. Se conservan RN-01 a RN-26 como identificadores
normativos. Las menciones de descarga y pago se adaptan a la decisión AC de
software real: documentos informativos descargables y cobros registrados, sin
pasarelas ni ejecución de transferencias. Ningún cambio concede validez tributaria.

Este archivo es dueño de las reglas comerciales y del submodelo promocional.
El algoritmo de producción pertenece a [08](08_produccion_recomendacion.md);
las interfaces detalladas a [20](20_catalogo_interfaces.md). Las políticas sin
especificar se registran en [21](21_decisiones_restricciones_pendientes.md).

## Reglas generales


### RN-01. Organización empresarial
Una empresa con una o varias sedes. Cada sede posee identificador, nombre, ubicación, teléfono, horarios, estado, inventario, pedidos, producción, ventas y cobertura. El empleado trabaja solo en sus sedes asignadas; el administrador selecciona la sede de gestión. No se trasladan automáticamente pedidos confirmados o reservas al cambiar de sede.

### RN-02. Inventario por sede
Existencias independientes por producto y sede: físico, reservado, bloqueado, disponible, umbral mínimo y fecha de actualización. Disponible = físico − reservado − bloqueado (reservas y bloqueos se contabilizan sin duplicar unidades). No admitir valores negativos ni reservas superiores a existencias aptas; el stock no apto no se vende.

### RN-03. Lotes y vencimientos básicos
Cada lote registra sede, producto, fecha de ingreso/elaboración, límite de comercialización cuando corresponda, cantidad inicial/restante/reservada y aptitud. Aplicar preferentemente FEFO (primero los productos aptos con fecha límite más cercana). Bloquear vencidos o dañados hasta su retiro o merma. Una promoción jamás permite comercializar unidades no aptas. Si se afectan reservas, abrir incidencia y resolver mediante reposición, modificación acordada o cancelación.

### RN-04. Catálogo compartido
Catálogo común, disponibilidad por sede. Estados: disponible inmediatamente, agotado, habilitado para pedido futuro, temporalmente no disponible, desactivado. Un producto inactivo no aparece en el catálogo público.

### RN-05. Compra mínima
Cantidad mínima configurable por producto, por defecto 1. Mostrar antes de agregar; validar en carrito, confirmación y pedido asistido; en venta directa según política habilitada. No confundir con stock mínimo de alerta.

### RN-06. Packs
Producto compuesto con nombre, descripción, imagen, precio propio, componentes, cantidades, estado y habilitación futura. Disponibilidad inmediata = mínimo de los cocientes enteros entre stock disponible de cada componente y cantidad requerida. Sin inventario propio; reservar y consumir componentes. Validar conjuntamente componentes compartidos con otros packs o artículos sueltos del carrito. No permitir ciclos ni packs anidados. Conservar composición histórica. Para futuros, generar necesidades independientes sin utilizar stock comercial.

### RN-07. Pedidos inmediatos
Validar producto, cantidad mínima, sede, precios/promociones, disponibilidad agregada, entrega y demás datos. Registrar y confirmar automáticamente reservando existencias de forma conjunta. El carrito no reserva stock antes de confirmar.

### RN-08. Pedidos futuros
Confirmación automática si producto, sede, fecha, horario, anticipación y capacidad básica configurada son válidos. No dependen del stock comercial, no reservan ni descuentan ese stock. Permitir pedir un producto agotado si está habilitado para esa modalidad. Generar necesidad de elaboración/abastecimiento separada, vinculada al pedido y sede. Registrar unidades aptas preparadas exclusivamente para el pedido. No mezclar con producción habitual.

### RN-09. Modalidad y entrega
Dos dimensiones independientes: inmediato/futuro y recojo/delivery. Las cuatro combinaciones son válidas cuando sus condiciones se cumplen. Un carrito utiliza una modalidad y sede comunes.

### RN-10. Confirmación automática
Todo pedido válido queda Confirmado sin segunda aprobación manual. Mensaje: «Tu pedido ha sido confirmado. Revisaremos los detalles antes de prepararlo. Si surge algún inconveniente que impida atenderlo, te informaremos del motivo de la cancelación». Revisión operativa al iniciar preparación, no una confirmación adicional.

### RN-11. Estados de pedido
Recojo: Confirmado → En preparación → Listo para recoger → Entregado.
Delivery: Confirmado → En preparación → Listo para enviar → En camino → Entregado.
Cancelado es una transición excepcional desde estados compatibles, con consecuencias gestionadas. Indicadores adicionales: revisión operativa pendiente, incidencia, retraso, solicitud de modificación o cancelación. Nunca existe Pendiente de confirmación. No marcar listo si hay reservas dañadas o producción futura incompleta. Entrega y cobro se coordinan.

### RN-12. Revalidación del carrito
Al pulsar Continuar (botón inferior), revalidar productos, cantidades, compra mínima, componentes, sede, modalidad, disponibilidad, habilitación futura y precios. Filas afectadas: rojo pastel, mensaje específico, cantidad disponible y opción de corregir/eliminar. Las filas válidas no cambian; al corregir desaparece el error. No avanzar con errores. Revalidar al confirmar definitivamente. Futuros no se invalidan por stock comercial. Cambio de precio/promoción se comunica con MOD-05.

### RN-13. Direcciones
Varias por cliente: alias, departamento, provincia, distrito, calle/avenida, número, referencia y predeterminada. Selectores dependientes. Modificar/eliminar no altera la dirección histórica de pedidos. Una dirección fuera de cobertura puede guardarse, pero no utilizarse para delivery incompatible.

### RN-14. Cobertura de delivery
Zona = sede + distrito, tarifa, umbral de envío gratuito, tiempo estimado, estado y horario cuando corresponda. Validar cobertura y calcular costo antes de confirmar. Si no hay cobertura, ofrecer otra dirección, sede compatible o recojo; si sede sin delivery, deshabilitar. Cambio de dirección recalcula condiciones. Conservar tarifa acordada en pedidos confirmados. Sin GPS ni logística avanzada.

### RN-15. Precios históricos
Guardar precio base, promoción, descuento, precio final, cantidad, subtotal, envío y total aplicables. Cambios posteriores no alteran pedidos o ventas confirmados. Cambios de precio antes de confirmar se informan y se acepta el nuevo total cuando corresponda.

### RN-16. Descuentos exclusivamente promocionales
Solo promoción configurada por administrador y aplicable según condiciones. No descuentos manuales arbitrarios ni campos libres de descuento para el empleado. Ver submodelo de promociones.

### RN-17. Comprobantes
Boleta: solo DNI como dato adicional obligatorio (8 dígitos). Factura: solo RUC (11 dígitos y comprobación estructural cuando corresponda). No solicitar nombres, apellidos, razón social ni dirección fiscal como datos adicionales del comprobante. Datos de contacto del pedido son independientes. Generar al cerrar operación comercial; consulta, impresión y descarga del documento informativo. No consultar servicios de identidad/SUNAT. Identificar documento sin validez tributaria; no se afirma suficiencia legal de campos para emisión real.

### RN-18. Pagos
Estado independiente del pedido: Pendiente, Pagado, Devolución pendiente, Devuelto, No realizado. Pago al recoger/recibir o venta presencial. Efectivo (importe recibido y vuelto) o medio externo registrado y verificado manualmente. Registrar cobros efectivos o externos verificados; la aplicación no procesa fondos mediante pasarelas ni ejecuta transferencias.

### RN-19. Cancelaciones
Registrar motivo, fecha, responsable, estado previo y consecuencias. Inmediato: liberar reservas no consumidas y gestionar unidades dañadas. Futuro: cancelar planificación pendiente y registrar destino de lo ya elaborado (sobrante, merma o incidencia), sin ingreso automático a stock comercial; cualquier incorporación excepcional será explícita, autorizada y trazable. Comunicar al cliente el motivo. Solicitudes del cliente se gestionan según estado; no son una aprobación inicial.

### RN-20. Ventas
Venta directa: consume stock disponible. Venta de pedido inmediato: consume reserva y stock físico. Venta de futuro: consume cantidades preparadas para ese pedido, no stock comercial. Venta y pago, entrega, inventario, comprobante y reportes se actualizan conjuntamente.

### RN-21. Historial
Desactivar entidades referenciadas; cancelar pedidos; anular ventas; corregir por registros trazables. Nunca sobrescribir precios, composición ni direcciones históricas. Anulación financiera por importe efectivamente pagado. Reincorporar productos devueltos solo si están físicamente presentes, aptos, trazables y política de conservación permite; los futuros no se reincorporan automáticamente. No reabrir pedido entregado ni reactivar promociones consumidas automáticamente.

### RN-22. Operaciones consistentes
Validar y aplicar conjuntamente todas las consecuencias; evitar registros duplicados y cobros repetidos. En resultado incierto usar SIS-05 y verificar identificador antes de reintentar. No dejar cambios parciales inconsistentes.

### RN-23. Identificación visual de productos en carrito
Tarjeta normal cuando cantidad en carrito activo = 0: fondo y borde originales. Tarjeta incluida cuando cantidad > 0: fondo verde pastel `#E6F3E8`, borde suave `#A7C9AD`, controles habituales. Se deriva del estado compartido, no de una bandera visual independiente ni del último clic. Mantener al añadir más, disminuir parcialmente, navegar, buscar, filtrar o redimensionar. Restaurar al eliminar completamente, vaciar o confirmar pedido y limpiar carrito. Un intento rechazado no cambia pertenencia; si ya estaba añadido sigue verde. No representa reserva ni pedido confirmado.

### RN-24. Adición no intrusiva
Tras validar correctamente, actualizar carrito, cantidad, contador, importes y tarjeta; mostrar notificación verde «[Nombre del producto] añadido al carrito» durante 4500 ms, misma ubicación y comportamiento de la notificación existente de disponibilidad, sin bloqueo, sin fondo difuminado ni navegación automática. La siguiente notificación sustituye la anterior. Se elimina el modal «Agregado a tu carrito» (MOD-01). Aplica a catálogo, destacados y acción compartida de detalle.

### RN-25. Validaciones conservadas
Antes de añadir: activo, cantidad, compra mínima, sede, modalidad, disponibilidad inmediata, componentes, habilitación futura y compatibilidad con selección existente. Si falla, no añadir unidades, conservar cantidades previas, mostrar error específico, no mostrar éxito ni crear resaltado incorrecto. Un futuro no se rechaza solo por stock comercial.

### RN-26. Cambio de modalidad conservado
Si carrito no vacío y modalidad solicitada distinta: MOD-08 contextual «Cambiar modalidad», con Cambiar y agregar / Cancelar. Aceptar aplica el procedimiento existente y revalida selección; notificar éxito únicamente si se añade correctamente. Cancelar conserva carrito sin añadir ni notificar éxito. Eliminar MOD-01 no afecta este diálogo.

## Submodelo promocional — EX

### PROM-1. Finalidad y tipos
Administrador crea campañas por excedente, próxima caducidad, baja rotación, fechas especiales, lanzamiento o packs. Tipos: porcentaje, importe fijo, precio promocional directo o promoción sobre precio propio de pack. No cupones, 3x2 complejo ni acumulación; packs pueden representar combinaciones comerciales. Ejemplo: base S/ 10, descuento 20 % → S/ 8; fijo S/ 2 → S/ 8; precio directo S/ 7.50.

### PROM-2. Configuración
Código, nombre, descripción, motivo, productos/packs, sedes, tipo y valor, inicio/fin (fecha y hora), máximo de unidades opcional, mínimo promocional opcional, aplicación a inmediato/futuro/venta presencial, lotes elegibles opcionales, estado y responsable. Vista previa: base, descuento, final, margen estimado y tarjeta comercial. Advertir si precio inferior al costo conocido; administrador puede aceptar con justificación para liquidación de productos aptos.

### PROM-3. Estados y transiciones
Borrador → Programada o Activa; Programada → Activa o Cancelada; Activa → Pausada, Finalizada o Cancelada; Pausada → Activa. Finalización automática por fin de vigencia o agotamiento de cupos/lotes limitados. Agotamiento temporal de stock no cancela necesariamente promoción ilimitada. Revalidar condiciones al activar/reactivar.

### PROM-4. Validación y compatibilidad
No descuento negativo, porcentaje >100 %, final ≤0 o >base, fin anterior al inicio, ausencia de productos/sedes, superposición incompatible, lote no apto ni promoción por caducidad en futuros. No acumular dos promociones por unidad ni heredar descuento de componentes al precio del pack. Resolver conflictos antes de activar. Las promociones aplicables se calculan automáticamente, sin código de cliente ni descuento libre.

### PROM-5. Próxima caducidad y cupos
Seleccionar producto, sede, lotes aptos, unidades y fin anterior al límite de comercialización. Cupo inicial limitado por existencias elegibles. Al confirmar pedido se reserva asignación promocional además de las unidades; al cancelar se libera si sigue vigente y apta. Conservar precio acordado aunque termine la campaña. Si lote deja de ser apto antes de entregar, gestionar reposición o cancelación; nunca entregar no apto. FEFO y control de aptitud prevalecen.

### PROM-6. Experiencia y cambios de precio
Tarjeta: precio original tachado, final destacado, ahorro, etiqueta, vigencia y condiciones pertinentes. Si termina una promoción antes de confirmar, MOD-05 explica precio anterior/nuevo, total y permite aceptar, modificar o cancelar; si aparece una favorable, recalcular e informar. No alterar precio histórico confirmado.

### PROM-7. Resultados
Unidades vendidas, cupos usados/restantes, descuento total, ingresos promocionales, margen estimado si hay costos, stock, mermas antes/después y ventas históricas comparables. No atribuir causalidad a una promoción solo por comparación temporal.


## Aplicación y evidencia actuales

Las RN/PROM precedentes conservan su carácter normativo. Revalidación transaccional y excepciones están implementadas en API; resultados por comprobación en 18. Catálogo público calcula disponibilidad por componentes y precio promocional, filtra/ordena antes de paginar candidatos acotados a 500. Carga de imágenes, estados derivados por reloj y cupos se revalidan al mutar. El carrito es borrador: verdes/toast dependen de selección y éxito real, no representan reserva; confirmar limpia solo selección comprada sin sobrescribir un borrador concurrente. Las resoluciones del ejemplo se registran en 21, no sustituyen políticas reales pendientes.
