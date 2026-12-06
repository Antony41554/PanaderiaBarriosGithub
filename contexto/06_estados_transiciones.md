# Estados, transiciones y efectos

Fundamento: EX del grafo RN-10/11/18/19/21/22, §§6–7 y nodos.
Las matrices propuestas de persistencia no sustituyen las reglas de negocio.

## Pedido — EX

| Entrega | Recorrido normal |
|---|---|
| Recojo | Confirmado → En preparación → Listo para recoger → Entregado |
| Delivery | Confirmado → En preparación → Listo para enviar → En camino → Entregado |

Inmediato/futuro es otra dimensión: ambos siguen el recorrido de su entrega,
pero tienen disponibilidad y consumo distintos. Confirmado es inicial después
de validar; Pendiente de confirmación no existe.

| Acción | Guarda principal | Consecuencia coordinada |
|---|---|---|
| Confirmar inmediato | Permisos, datos, precios, stock y cupos válidos | Pedido + historial + reservas + cupo; limpiar carrito tras éxito |
| Confirmar futuro | Datos, habilitación, agenda/capacidad y cupos válidos | Pedido + historial + necesidades dedicadas; sin reserva comercial |
| Iniciar preparación | Confirmado, permiso y revisión operativa | Nuevo estado y seguimiento |
| Marcar listo | Preparación, cantidades completas aptas y sin reserva afectada pendiente | Estado según entrega |
| Despachar | Listo para enviar y autorización | En camino y seguimiento |
| Entregar/cobrar | Estado compatible, cobro y cantidades válidos | Venta/pago/consumo/Entregado/comprobante registrado |
| Cancelar | Estado compatible, motivo, autorización y consecuencias resueltas | Cancelado, historial, liberaciones o gestión de elaborado |

Cancelación es excepcional. La lista exacta de estados/autoridades compatibles
en preparación o reparto está abierta en PEN-01; no deducir permiso universal.
Entregado no se reabre. Revisión pendiente, retraso, incidencia y solicitudes
son indicadores asociados, no nuevas etapas de aprobación.

## Pago — EX

Pendiente, Pagado, Devolución pendiente, Devuelto y No realizado.
Separado del estado del pedido. Registrar pago verificado al cerrar operación.
La devolución se vincula al importe efectivamente pagado y conserva su evidencia.
Pago insuficiente/no verificado no produce una venta completada.
No se introducen pagos parciales, crédito o anticipos sin ampliación de alcance.

## Promoción — EX

Borrador → Programada o Activa. Programada → Activa o Cancelada.
Activa → Pausada, Finalizada o Cancelada. Pausada → Activa tras revalidar.
Fin de vigencia/cupo/lotes limitados finaliza aplicabilidad. Existencia agotada
no necesariamente cancela una campaña ilimitada. Liberar un cupo al cancelar
no autoriza reactivar automáticamente una campaña finalizada/consumida.
Vigencia y aptitud se verifican también en cada operación.

## Plan de producción — EX y precisión pendiente

Vocabulario del grafo: Sin generar, Recomendado, En revisión, Aprobado,
En ejecución, Completado, Modificado, Cancelado. Administrador decide;
personal autorizado ejecuta plan aprobado.
Generar o modificar recomendación no reemplaza aprobación vigente.
Sin generar puede representarse como ausencia de plan; Modificado requiere
precisar si es etapa o atributo de revisión (PEN-08). No inventar transiciones
para salir de ejecución ni eliminar producción realizada al cancelar un plan.

## Solicitudes, reservas e incidencias — PV/DT

El grafo exige solicitud separada, resolución, conformidad y motivo, pero no
enumera todos sus estados persistentes. El SQL candidato propone:

| Entidad | Vocabulario candidato | Validación requerida |
|---|---|---|
| Solicitud | Pendiente, Propuesta, Aceptada, Rechazada, Aplicada, Expirada | Aceptar no equivale a aplicar sin revalidar; PEN-03 |
| Reserva | Activa, Liberada, Consumida, Afectada | Afectada no cuenta doble como reserva y bloqueo |
| Incidencia | Abierta, Resuelta | Resolver registra responsable y consecuencias |
| Necesidad futura | Vigente, Cancelada, Sustituida, Cerrada | Conservar elaborado y movimientos |

Son candidatos de persistencia, no nuevas pantallas ni reglas automáticamente
aprobadas. Una reserva no recibe vencimiento por minutos arbitrario (PEN-13).

## Contrato común de transición — DT

Leer versión y contexto → autorizar → bloquear/revalidar → ejecutar efectos
críticos en transacción → registrar actor/instante/motivo/versiones →
commit → actualizar consultas y reacciones secundarias.
Dos operadores no pueden aplicar cambios sobre la misma versión sin resolver
conflicto. Ninguna API permite saltarse guardas escribiendo un estado libre.
Ver [API](14_contratos_api.md), [integridad](13_base_datos_integridad.md) y
[pruebas](18_pruebas_criterios_aceptacion.md).

## Recorrido inmediato/recojo — PB-02, diseño DT

Los nombres técnicos se corresponden con las etiquetas EX anteriores; no
añaden un estado de aprobación. expectedVersion es la versión operativa de
concurrencia; la versión histórica de condiciones del pedido es otra magnitud.

| Acción | Origen → destino | Actor | Guarda revalidada | Efectos / recuperación |
|---|---|---|---|---|
| Confirmar | Sin pedido → CONFIRMADO | Cliente propietario; asistido según permiso en PB-13 | Cotización aceptada, sede/modo, contacto, documento, stock agregado/FEFO y cupos | Snapshot, reservas, historial y operación juntos; mismo intento recupera pedido |
| Preparar | CONFIRMADO → EN_PREPARACION | Trabajo autorizado | Versión actual, sede, revisión operativa y viabilidad; incidencia no resuelta no se ignora | Actor/hora e historial; no segunda confirmación ni nuevo descuento |
| Marcar listo recojo | EN_PREPARACION → LISTO_RECOJO | Trabajo autorizado | Reservas completas aptas para atención; sin incidencia que impida entrega | Versión/historial; stock sigue reservado, no consumido |
| Marcar listo envío | EN_PREPARACION → LISTO_ENVIO | Trabajo autorizado | Delivery y cantidades/aptitud completas | PB-12/PB-14 completan entrega; sin venta anticipada |
| Despachar | LISTO_ENVIO → EN_CAMINO | Trabajo autorizado | Delivery, versión y viabilidad | Historial; no consumo comercial anticipado |
| Entregar/cobrar | LISTO_RECOJO o EN_CAMINO → ENTREGADO | Trabajo con sale.close | Estado de entrega correcto, pago verificado, aptitud/cantidades y versión | Venta/pago/consumo/comprobante/historial atómicos; SIS-05 si respuesta incierta |
| Cancelar/modificar | Estados compatibles → según matriz PEN-01 | Según política | PEN-01/PEN-03 cerrados para esa transición; no permiso universal | PB-15 define efectos y conformidad; puerta pendiente impide habilitación |

Un rechazo de comando no cambia versión ni estado del pedido. Una repetición
idempotente devuelve el resultado anterior; otro comando sobre versión antigua
produce VERSION_CONFLICT. No marcar listo con una reserva afectada ni entregar
unidades que perdieron aptitud después de marcar listo.

### Reservas y lotes

ACTIVA significa cantidad apta comprometida. ACTIVA → CONSUMIDA al cerrar;
ACTIVA → LIBERADA al aplicar cancelación/cambio admitido; ACTIVA → AFECTADA
cuando sus unidades pierden aptitud, junto con bloqueo/retiro e incidencia.
AFECTADA no se suma como reserva apta ni se descuenta dos veces. Reposición
crea asignación apta trazable; no revive silenciosamente la reserva dañada.
Lecturas excluyen lotes vencidos aunque el proceso de incidencia no haya corrido.
Todo comando sensible reevalúa reloj/aptitud, sin depender de un temporizador.

### Operación durable e idempotencia — DT

Vocabulario técnico inicial: EN_PROCESO, COMPLETADA, RECHAZADA, CONCILIACION.
RECHAZADA solo afirma ausencia de efectos cuando la transacción de negocio
revirtió de forma comprobada. Un error de transporte no permite asignarlo.
FALLIDA del SQL es antecedente ambiguo y se sustituye por esa distinción.

Crear intención y huella de petición; bajo bloqueo de esa operación comprobar
resultado existente; aplicar efectos/resultado juntos. Reinicio con EN_PROCESO:
recuperar bloqueo y verificar efectos únicos antes de repetir. Sin certeza de un
hecho físico, CONCILIACION y resolución motivada. Nunca resolver por timeout
como prueba de que no hubo cobro. El contrato público proyecta registrado,
en proceso, no registrado/rechazado o conciliación; conserva la clave original
si no hay resultado definitivo. Detalles de transporte en [14](14_contratos_api.md).

## Máquinas implementadas — DT del caso ideal

Los estados persistidos se encuentran en enums Prisma; comandos por caso de uso, no PATCH libre. Pedido CONFIRMADO → EN_PREPARACION → LISTO_RECOJO (recojo) o LISTO_ENVIO → EN_CAMINO (delivery) → ENTREGADO al cobro/cierre. Cancelación directa de cliente antes de preparar; cambios/cancelaciones posteriores mediante solicitud y resolución autorizada. Entregado no se reabre por anulación/devolución. Condiciones y operación usan versiones distintas.

Propuesta mantiene original hasta aceptación vigente y revalidación; caducada se proyecta EXPIRADA y no impide una nueva solicitud. Valores del ejemplo se detallan en 21. Reserva afectada impide listo/entrega y exige reposición/decisión trazable. La disponibilidad excluye vencidos aunque no exista proceso periódico.

Campaña deriva vigencia/agotamiento al consultar y al mutar. Cupo reservado temporal no equivale a consumo irreversible; cancelación libera solo si tiempo/lote apto permiten reutilizar. Producción conserva original, approved y ejecución; cancelación de plan libera pendientes, nunca borra realizado ni devuelve capacidad gastada. MODIFICADO es indicador derivado de revisión (version>1), no estado que borre aprobación. SIN_GENERAR es ausencia de recomendación. Conciliación obtiene bloqueo y prueba ausencia de efectos, o sella intención inexistente para impedir petición tardía; ver 14.
