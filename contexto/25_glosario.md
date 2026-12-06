# Glosario del dominio

Dueño: significado compartido. Fundamento EX del grafo y DT de desambiguación.
Las reglas y consecuencias se definen en sus archivos especializados.

| Término | Significado |
|---|---|
| Empresa | Una organización Panadería Barrios; no plataforma multiempresa |
| Sede | Unidad operativa con horarios, disponibilidad, pedidos y producción propios |
| Usuario | Cuenta autenticable; no equivale a cliente comercial |
| Cliente comercial | Persona/contacto comercial; puede existir sin cuenta de acceso |
| Rol | Clasificación de acceso asignada: cliente, empleado o administrador |
| Permiso | Autorización de una operación dentro del alcance y condiciones |
| Experiencia activa | Contexto cliente o trabajo; cambiarla no cambia el rol |
| Sede activa | Selección operativa/comercial; no mueve compromisos confirmados |
| Producto | Artículo con unidad, precio, mínimos, estado y habilitaciones |
| Pack | Producto compuesto con precio propio y consumo de componentes, sin stock propio |
| Compra mínima | Cantidad mínima para comprar; distinta de alerta de stock mínimo |
| Lote | Unidades trazables con fechas y aptitud |
| FEFO | Priorizar lotes aptos con límite comercial más cercano |
| Físico | Existencias comerciales presentes antes de separar reserva/bloqueo |
| Reservado | Unidades aptas comprometidas por pedidos inmediatos vigentes |
| Bloqueado | Unidades no disponibles por condición; no solapar con reservado apto |
| Disponible | Físico menos reservado menos bloqueado, sin doble cómputo |
| Inmediato | Pedido atendido con reserva del inventario comercial apto |
| Futuro | Pedido con necesidades y unidades preparadas dedicadas |
| Recojo / delivery | Formas de entrega independientes de inmediato/futuro |
| Confirmado | Pedido válido registrado automáticamente; revisión operativa posterior |
| Necesidad futura | Compromiso de componente/producto vinculado al pedido y sede |
| Producción comercial | Elaboración apta destinada al inventario comercial |
| Producción futura | Elaboración dedicada a un pedido futuro, separada del inventario comercial |
| Recomendación | Resultado calculado con explicación; no una orden automática |
| Plan aprobado | Compromiso autorizado de ejecución; recalcular no lo reemplaza |
| Rechazo | Parte de producción no apta al registrar elaboración |
| Merma | Pérdida trazable, con efecto correcto comercial o futuro |
| Cupo promocional | Límite de unidades elegibles, reservado/consumido con la operación |
| Snapshot / versión histórica | Copia de condiciones confirmadas que cambios posteriores no reescriben |
| Solicitud | Propuesta de cambio/cancelación separada del pedido vigente |
| Incidencia | Problema operativo que exige resolución; no necesariamente estado principal |
| Venta | Evento comercial cerrado y registrado; no contar todo pedido como ingreso |
| Pago externo registrado | Cobro realizado fuera del sistema y verificado manualmente |
| Anulación | Reversión trazable de venta; no borrar el original |
| Comprobante informativo | Documento sin validez tributaria, aunque se llame boleta/factura |
| Idempotencia | Reconocer el mismo intento para no duplicar sus efectos |
| Resultado incierto | Se desconoce el resultado tras un fallo; consultar antes de repetir |
| Transacción | Conjunto de efectos críticos que se confirma o revierte coordinadamente |
| Prototipo | Simulación de referencia visual/funcional, sin garantías productivas |
| Estado objetivo | Comportamiento exigido; no prueba de implementación |
| Evidencia verificada | Observación con fecha, alcance y método, no una afirmación de diseño |

Usar estos conceptos en código, API, documentación y pruebas. Si se utilizan
nombres técnicos en inglés, conservar un mapeo inequívoco y las etiquetas de
usuario en español. Evitar dos términos distintos para el mismo estado o
el mismo nombre para reserva comercial y asignación futura.
