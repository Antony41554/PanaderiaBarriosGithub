# Flujos de uso y funcionamiento

Fundamento: EX del grafo y AC de implementación real. Esta es la definición
canónica de recorridos entre procesos. El detalle de cada interfaz está en
[catálogo](20_catalogo_interfaces.md); las guardas en [estados](06_estados_transiciones.md).

## FL-01. Identidad, recuperación y contexto

Visitante → AUT-01/AUT-02 → asociación Google verificada → registro/autenticación.
Cliente → CLI-01 o destino propio revalidado. Personal → MOD-02 obligatorio →
trabajo ADM-01 o cliente CLI-01. Recuperación AUT-03 → proveedor autorizado →
AUT-04 con autorización única vigente → AUT-01. Cambiar identidad exige prueba
del titular. Fallos no revelan innecesariamente existencia de cuentas.

Sesión expirada → SIS-03 → autenticación → revalidar permisos, ruta y borrador
propio. Cerrar sesión conserva operaciones confirmadas, limpia contexto privado.

## FL-02. Descubrimiento, carrito y cotización

PUB-01/02/03 → añadir validado → carrito compartido y notificación SIS-01.
No reserva. Error conserva selección y usa SIS-04. Modalidad incompatible →
MOD-08: aceptar aplica procedimiento de cambio y revalida; cancelar conserva.
CLI-02 Continuar → revalidar mínimos, sede, modo, componentes y condiciones →
visitante AUT-01 conservando selección o cliente CLI-03.
Errores específicos en filas afectadas impiden avance. MOD-05 gestiona cambio
de precio; no aceptar silenciosamente importes distintos.

## FL-03. Inmediato y recojo/delivery

CLI-03 → contacto, documento, entrega, cobertura y precio aceptado → confirmar →
transacción que crea pedido Confirmado, versiones históricas, reservas y cupos →
CLI-04; limpiar carrito solo después de éxito.
Trabajo PED-01/PED-02 → revisión operativa → preparación → listo →
recojo: VEN-02; delivery: despacho, En camino, VEN-02 al entregar/cobrar →
venta, consumo, pago, Entregado y comprobante consistentes.
No segunda aprobación del pedido. Reserva afectada bloquea listo/entrega y abre incidencia.

## FL-04. Futuro y recojo/delivery

CLI-03 o PED-03 → validar habilitación, fecha, horario, anticipación y capacidad →
Confirmado + necesidades futuras y cupo promocional aplicable, sin reservar
inventario comercial. PRO-01/02 → planificación/aprobación → PRO-03 →
unidades aptas dedicadas al pedido → listo → entrega/cobro.
La entrega consume asignaciones futuras, sin descontar comercial.
Producto agotado puede admitirse si habilitado para futuro.

## FL-05. Operación asistida y cliente comercial

Trabajo autorizado → GCL-01/02 seleccionar o registrar cliente, sin crear cuenta
automática → PED-03 → mismas validaciones y consecuencias que FL-03/04.
Los datos adicionales del comprobante siguen siendo solo DNI/RUC; contacto del
pedido es información independiente. Evitar duplicar la persona al vincular cuenta.

## FL-06. Cambios y cancelaciones

Cliente CLI-08 o MOD-06 → solicitud separada → personal PED-04/MOD-12 →
evaluar estado, reservas, elaborado, cobertura e importe. Si necesita conformidad,
MOD-17: aceptar revalida y aplica versión; rechazar conserva original.
Una solicitud pendiente no altera reservas ni historial confirmado.
Cancelación operativa exige motivo y notifica al cliente:
inmediato libera reservas no consumidas; futuro retira necesidades pendientes y
gestiona preparado. Ninguna operación traslada reservas entre sedes implícitamente.

## FL-07. Inventario, lotes y promociones

INV-03 entrada o producción comercial apta → lote/movimiento → disponibilidad.
INV-04 salida/merma/ajuste autorizado → comprobar saldo y reservas → movimiento.
Reserva afectada → MOD-10 → reposición, cambio acordado o cancelación.
CAT-07 promoción → validar tipo, productos, sedes, vigencia, cupos, lotes y
compatibilidad → borrador/programación/activación. Confirmar reserva cupos;
vender consume; cancelar libera solo cuando corresponda. Vencido/no apto no se vende.

## FL-08. Producción, recomendación y merma

PRO-01 → PRO-02 datos y método → explicación/alertas → administrador acepta o
ajusta con motivo → aprobación versionada → empleado ejecuta PRO-03.
Planificar no incrementa stock. Total elaborado = apto + rechazado.
Comercial apta ingresa a lotes; futura se asigna al pedido. PRO-05 corrige o
registra merma una sola vez y recalcula pendientes. Ver [método](08_produccion_recomendacion.md).

## FL-09. Venta directa, anulación y documentos

VEN-01 borrador → selección sobre stock libre → VEN-02 revalidación, efectivo o
medio externo verificado → cierre atómico → VEN-04 y PDF informativo.
Administrador VEN-05 → motivo, importe efectivamente pagado, devolución y aptitud →
reversión trazable. No reabrir entregado ni reincorporar futuros automáticamente.
Fallo de generación de PDF permite regenerar el documento sin repetir el cobro.

## FL-10. Consulta, reportes y sincronización

REP-01 → alcance autorizado → REP-02/03/04 con filtros y enlaces al origen.
Distinguir stock actual de flujos históricos y ventas de pedidos. Anulación
afecta su fecha y no reescribe la venta original. Error no equivale a cero.
Actualizar consultas después de mutación; otro dispositivo revalida al operar.
El mecanismo de refresco no añade por sí solo Neon Realtime.

## Recuperación transversal

Error de entrada: conservar válidos y explicar corrección. Falta de permiso:
SIS-02 sin exponer información. Comunicación fallida: SIS-04. Resultado crítico
incierto: SIS-05 con identificador; consultar registrado/no registrado/conciliación
antes de permitir reintento. Cobro incierto no se descarta como borrador.


## Sincronización tras confirmar — DT implementado

La transacción del pedido vacía únicamente el borrador servidor que coincide con la selección comprada. El cliente espera su cola previa, recupera la versión del borrador y limpia la selección local sin enviar otro PUT obsoleto ni sobrescribir un borrador concurrente. Fallar la lectura posterior no transforma el pedido confirmado en un resultado incierto: se informa fallo de sincronización y se conserva el resultado durable. Prueba del recorrido en docs/evidencia/web/results.json.
