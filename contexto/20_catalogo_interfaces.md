# Catálogo de interfaces y conexiones

Fundamento: EX del grafo §§10–24, conservando identificadores, contenido y
conexiones. AC adapta simulación, identidad y descarga al sistema real.
Dueño del contenido, acciones y navegación de cada referencia. Las reglas
comerciales pertenecen a [07](07_reglas_negocio.md), producción a
[08](08_produccion_recomendacion.md), permisos a
[04](04_usuarios_roles_permisos.md) y estilos a [12](12_ui_ux.md).

Referencias internas de la fuente a sección 6 significan promociones en 07;
sección 7/7.9 significa método/gráficos en 08. Una conexión A actualiza datos
y no obliga a navegar. Un retorno conserva contexto autorizado y borrador
propio cuando corresponda. Las decisiones abiertas se resuelven mediante
[21](21_decisiones_restricciones_pendientes.md).

Hay 81 referencias de producto y DEM-01 exclusivo de pruebas. MOD-01
permanece eliminado. Estos elementos no tienen que ser 81 rutas distintas.
No afirmar implementación por tener esta ficha.

## Área pública

### PUB-01

**Página principal (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actores:** todos en experiencia pública/comercial. **Contenido:** logotipo, presentación, sede, categorías, productos destacados, promociones activas, pedidos futuros, recojo/delivery, horarios, contacto autorizado de la empresa, carrito y cuenta. Solo productos activos; agotados identificados y opción futura cuando habilitada. Tarjetas compartidas con catálogo: fondo verde pastel cuando cantidad en carrito >0, fondo original si no.

**Conexiones:** Ver productos → PUB-02; seleccionar categoría/promoción → PUB-02 filtrado; ver producto → PUB-03; cambiar sede → MOD-14; carrito → CLI-02; iniciar sesión → AUT-01; cuenta → MOD-03 o CLI-07. Añadir válido → PUB-01 actualizado + SIS-01 notificación; inválido → SIS-04 notificación; modalidad incompatible → MOD-08. Conservar ubicación y actualizar contador, cantidades y totales sin modal de éxito.

### PUB-02

**Catálogo (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actores:** visitante y experiencia cliente. **Contenido:** búsqueda, categoría, sede, filtros de disponibilidad/promociones/packs, orden nombre/precio, tarjetas con imagen, nombre, descripción breve, precio y ahorro, compra mínima, disponibilidad inmediata/futura, Ver y Añadir. Estados vacío/sin coincidencias, agotado, en carrito. No mostrar inactivos. Cada tarjeta consulta cantidad real del producto en carrito; verde pastel y borde verde suave si >0, normal en otro caso.

**Acción Añadir:** identificar producto/cantidad; verificar modalidad y sede; validar disponibilidad agregada, mínimo, producto activo, pack y futuro según RN-25; si válido actualizar carrito, contador e importes, repintar tarjeta y mostrar «[Nombre] añadido al carrito» verde 4500 ms; permanecer en catálogo y conservar búsqueda/filtros. Si falla, mantener carrito y resaltados previos, notificar error; si requiere cambiar modalidad, conservar diálogo MOD-08 con decisión explícita.

**Conexiones:** Ver → PUB-03; Añadir válido → PUB-02 + SIS-01 notificación; inválido → PUB-02 + SIS-04 notificación; incompatibilidad → MOD-08; buscar/filtrar → PUB-02; cambiar sede → MOD-14; carrito → CLI-02; inicio → PUB-01; error de consulta → SIS-04. Efecto compartido: tarjetas correspondientes de PUB-01, PUB-02, contador y CLI-02 se actualizan.

### PUB-03

**Detalle de producto o pack (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** imagen ampliada, nombre, descripción, categoría, precio base/promocional, ahorro, vigencia/condiciones, mínimo, sede, disponibilidad, componentes si pack, selector cantidad, modalidad, subtotal y productos relacionados. Si stock insuficiente mostrar máximo y alternativa futura cuando habilitada. Misma lógica central de adición que catálogo; sin modal de éxito; regresar al catálogo refleja pertenencia.

**Conexiones:** Agregar válido → PUB-03 + SIS-01 notificación; cantidad inválida → PUB-03 con error; stock insuficiente → SIS-04 notificación; modalidad incompatible → MOD-08; cambiar sede → MOD-14; componente/relacionado → PUB-03 parametrizado; ver carrito → CLI-02; volver → PUB-02.

## Autenticación

### AUT-01

**Inicio de sesión (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** correo/usuario, contraseña, mostrar/ocultar, iniciar sesión, registro, recuperar acceso, volver. Preservar carrito y ruta protegida de origen. Validar credenciales, cuenta activa, campos obligatorios y límite de intentos aplicado por el servidor; mensajes no revelan innecesariamente existencia de cuenta.

**Conexiones:** cliente válido → CLI-01 o ruta de cliente revalidada; empleado/admin válido → MOD-02 obligatorio; inválido/desactivado/límite → AUT-01 con mensaje; registro → AUT-02; recuperar → AUT-03; servicio indisponible → SIS-04; volver → origen público.

### AUT-02

**Registro de cliente (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** nombres, apellidos, correo, teléfono, contraseña, confirmación, cuenta Google de recuperación verificada mediante el proveedor y el servidor. Rol Cliente fijo. Validar formato, unicidad, coincidencia y política de contraseña, teléfono y asociación Google. No basta escribir dirección Gmail para acreditar propiedad en sistema real.

**Conexiones:** asociar Google → MOD-04 asociación; registro válido → AUT-01; datos inválidos/duplicados → AUT-02 con errores y alternativa de acceso/recuperación; cancelar → AUT-01.

### AUT-03

**Recuperar cuenta (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** identificación de cuenta, explicación y Continuar con Google. Verificar identidad real vinculada mediante un flujo autorizado. La aplicación no recoge contraseñas de Google ni necesita enviar correos para este flujo.

**Conexiones:** verificar → MOD-04 recuperación; identidad válida → AUT-04; no coincide → AUT-03; canal no disponible → SIS-04 con orientación; volver → AUT-01.

### AUT-04

**Restablecer contraseña (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** nueva contraseña, confirmación, visibilidad. Requiere verificación de recuperación vigente y de un solo uso; actualiza el hash de contraseña y consume la autorización de recuperación.

**Conexiones:** guardar válido → SIS-01 → AUT-01; inválida → AUT-04; autorización expirada → AUT-03; cancelar → AUT-01.

## Experiencia cliente

### CLI-01

**Inicio del cliente (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** saludo, sede, categorías, promociones, destacados, pedido reciente, accesos a catálogo, carrito, pedidos, perfil. Tarjetas reutilizadas conservan estado del carrito.

**Conexiones:** catálogo → PUB-02; producto → PUB-03; añadir destacado → comportamiento PUB-01/RN-23–26; carrito → CLI-02; pedidos → CLI-05; reciente → CLI-06; perfil → CLI-07; direcciones → CLI-09; comprobantes → CLI-11; sede → MOD-14; experiencia → MOD-02 si autorizado; cuenta → MOD-03.

### CLI-02

**Carrito (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actores:** visitante/cliente. **Contenido:** sede, modalidad inmediata/futura, filas o tarjetas con imagen, producto/pack, precio base/promocional, cantidad y controles, mínimo, disponibilidad, ahorro, subtotal, eliminar, vaciar, total y botón inferior Continuar con mi pedido; seguir comprando. No reserva stock. Estado vacío con enlace a catálogo.

**Comportamiento:** cantidades y totales se recalculan; los productos persistentes en carrito determinan el resaltado verde del catálogo. Disminuir manteniendo cantidad positiva conserva verde; eliminación total, vaciado confirmado o confirmación de pedido restauran fondos. Al continuar revalidar; rojo pastel solo en filas afectadas, mensaje concreto y cantidad disponible; no avanzar hasta corregir. Cambio de sede/modo vuelve a validar; futuro no usa stock comercial. Precios modificados se aceptan explícitamente cuando corresponde. Mantener selección al autenticarse.

**Conexiones:** modificar/eliminar → CLI-02 actualizado + A PUB-01/PUB-02; vaciar → MOD-08 → CLI-02 vacío; producto → PUB-03; cambiar modalidad → CLI-02 revalidado (MOD-08 contextual cuando aplica); sede → MOD-14; precio → MOD-05; errores → CLI-02 resaltado; continuar válido visitante → AUT-01; válido cliente → CLI-03; seguir comprando → PUB-02.

### CLI-03

**Configuración y confirmación (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** productos, cantidades, base, promociones, subtotales; contacto registrado (nombre/teléfono/correo); sede, inmediato/futuro, recojo/delivery, fecha, franja y dirección solo delivery; observaciones limitadas; selector boleta/factura con único dato adicional DNI/RUC; resumen base, descuentos, neto, envío, total; información pago al recoger/recibir; Confirmar y Volver.

**Validación:** datos, fecha/horario, sede, cobertura, mínimos, productos activos, precio aceptado, stock agregado solo inmediato, habilitación/capacidad básica futura. Evitar doble clic y duplicación. Confirmación automática, reserva solo inmediata, necesidad de producción futura separada. Guardar precios/dirección/composición históricos. Vaciar carrito solo tras éxito; restablecer tarjetas.

**Conexiones:** sede → MOD-14; dirección → CLI-09/CLI-10 con retorno; cambiar tipo/fecha/comprobante → CLI-03 recalculado; cobertura inválida → CLI-03 con alternativas; DNI/RUC inválido → CLI-03; precio → MOD-05; stock insuficiente → CLI-02 rojo pastel; fecha inválida → CLI-03; confirmar válido → CLI-04 + A PED-01/INV-01 o PRO-01 y CLI-05/PUB-01/PUB-02; sesión → SIS-03; incierto → SIS-05; volver → CLI-02.

### CLI-04

**Pedido confirmado (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** éxito, código, sede, modalidad, entrega, fecha/hora, productos, ahorro, envío, total, comprobante, estado Confirmado y mensaje obligatorio RN-10. Futuro: «Tus productos serán preparados especialmente para la fecha seleccionada». Información de pago al recibir/recoger.

**Conexiones:** ver pedido → CLI-06; mis pedidos → CLI-05; seguir comprando → PUB-02; inicio → CLI-01.

### CLI-05

**Mis pedidos (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** únicamente propios, búsqueda por código, filtros estado/fecha/sede/modalidad/entrega; agrupaciones activos/futuros/finalizados/cancelados; fecha registro y entrega, cantidad, importe, estado, solicitudes/incidencias.

**Conexiones:** detalle → CLI-06; filtros → CLI-05; nuevo → PUB-02; comprobantes → CLI-11; error → SIS-04; volver → CLI-01.

### CLI-06

**Detalle y seguimiento (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** código, sede, modalidad, entrega, fecha/hora, dirección histórica, productos, precios/promociones históricos, total, pago, historial visual de estados, incidencias, solicitudes, motivo/fecha cancelación, comprobante disponible. Confirmado: solicitar cambio/cancelación; en preparación o listo: solicitudes excepcionales compatibles; entregado: consultar constancia/comprobante; cancelado: motivo y volver catálogo.

**Conexiones:** solicitar modificación → CLI-08; cancelación → MOD-06; conformidad propuesta → MOD-17; comprobante → MOD-16; constancia propia → VEN-04 modo lectura cliente; actualizar → CLI-06; ajeno/inexistente → SIS-02; volver → CLI-05; nuevo pedido → PUB-02.

### CLI-07

**Mi perfil (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** nombres, apellidos, correo, teléfono, cuenta Google y estado verificación; no editar rol/permisos. Cambio de cuenta Google requiere verificación y comprobación de identidad.

**Conexiones:** guardar válido → CLI-07; cambiar contraseña → MOD-07; cambiar Google → MOD-04; direcciones → CLI-09; comprobantes → CLI-11; experiencia → MOD-02 si procede; cierre → MOD-03; volver → inicio de experiencia de origen (también desde trabajo).

### CLI-08

**Solicitar modificación (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** pedido original, productos y cantidades actuales/propuestas, fecha, dirección/tipo de entrega cuando corresponda, motivo y diferencia estimada. No sustituye original hasta resolver. Inmediato revalida reservas; futuro revalida producción, no stock comercial.

**Conexiones:** enviar válida → CLI-06 con indicador + A PED-01/PED-02; inválida → CLI-08; estado incompatible → CLI-06 actualizado; dirección → CLI-09; cancelar → CLI-06.

### CLI-09

**Mis direcciones (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** direcciones, alias, ubicación, predeterminada, cobertura según sede. En modo selección devuelve dirección al formulario de origen. En modo autorizado de cliente comercial se limita a ese cliente.

**Conexiones:** agregar/editar → CLI-10; eliminar → MOD-08; predeterminada → CLI-09; seleccionar → CLI-03/CLI-08; volver → origen.

### CLI-10

**Formulario de dirección (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** alias, departamento, provincia, distrito (dependientes), calle, número, referencia y predeterminada cuando corresponda. Datos válidos pueden guardarse aunque fuera de cobertura; impedir uso en delivery incompatible. Conservar histórico del pedido.

**Conexiones:** guardar → CLI-09 o formulario invocante (CLI-03, PED-03, GCL-02); inválido → CLI-10; fuera cobertura → advertencia; cancelar → origen.

### CLI-11

**Mis comprobantes (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** documentos propios, número, tipo, fecha, pedido/venta, importe, estado; estado vacío. No documentos de terceros.

**Conexiones:** consultar → MOD-16; descargar PDF informativo → CLI-11; pedido → CLI-06; volver → CLI-07/CLI-01.

## Administración y trabajo

### ADM-01

**Panel principal (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actores:** administrador y empleado, según permisos. **Contenido:** sede, rol, alertas, pedidos recientes/activos/futuros/próximos, stock bajo, lotes próximos a caducar, promociones, producción recomendada/aprobada, indicadores comerciales autorizados. Menú lateral escritorio e inferior móvil.

**Conexiones:** usuarios → ADM-02 (admin); productos → CAT-01 (admin) o CAT-04 (consulta); promociones → CAT-06 (admin); sedes → SED-01 (admin); inventario → INV-01; producción → PRO-01; recomendación → PRO-02 (admin/lectura autorizada); pedidos → PED-01; nuevo pedido → PED-03; venta → VEN-01; historial ventas → VEN-03; clientes → GCL-01; reportes → REP-01; sede → MOD-14; experiencia → MOD-02; cuenta → MOD-03; perfil → CLI-07 conservando origen.

### ADM-02

**Gestión de usuarios (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actor:** administrador. **Contenido:** búsqueda, filtros rol/estado/sede, tabla nombre, correo, teléfono, rol, sedes asignadas, estado y acciones.

**Conexiones:** crear/editar/consultar → ADM-03 modo correspondiente; activar/desactivar → MOD-08; volver → ADM-01.

### ADM-03

**Formulario de usuario (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** nombres, apellidos, correo, teléfono, rol, permisos, sedes, estado, recuperación Google y procedimiento seguro de alta inicial cuando corresponda (PEN-04). Validar identidad única, rol permitido, campos, no eliminar historial ni dejar sin administrador activo. Asociación Google requiere verificación real del titular.

**Conexiones:** guardar válido → ADM-02 + A AUT-01; inválido → ADM-03; cambio sensible → MOD-08; cancelar → ADM-02. Revocación/desactivación afecta acceso vigente.

## Productos y promociones

### CAT-01

**Gestión de productos (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actor:** admin. **Contenido:** búsqueda/filtros categoría, estado, sede, disponibilidad y promoción; tabla imagen, código, nombre, precio, compra mínima, stock, pack, futuro, estado.

**Conexiones:** crear/editar → CAT-02; categorías → CAT-03; configurar pack → CAT-05; promocionar → CAT-07; promociones → CAT-06; stock → INV-02; activar/desactivar → MOD-08; volver → ADM-01.

### CAT-02

**Formulario de producto (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** nombre, código, descripción, categoría, imagen, unidad, precio base, costo estimado, compra mínima, stock mínimo, tipo (elaborado/adquirido/pack), disponibilidad futura, vida comercial, tiempo producción opcional y estado. Nuevo producto con stock cero; no generar entrada por crear catálogo. Validar código/nombre según unicidad, precio positivo, categoría activa, unidades/umbrales válidos. Cambios no afectan histórico.

**Conexiones:** guardar → CAT-01; composición → CAT-05; categoría → MOD-09; inválido → CAT-02; cambio que afecta promoción → MOD-08; cancelar → CAT-01.

### CAT-03

**Categorías (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** nombre, descripción, cantidad productos y estado. No desactivar categoría con productos activos sin resolver dependencias.

**Conexiones:** crear/editar → MOD-09; desactivar → MOD-08; productos asociados → CAT-01 filtrado; volver → CAT-01/origen.

### CAT-04

**Consulta interna de productos (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** búsqueda, categoría, precio, promociones, físico/reservado/disponible, mínimos, estado y habilitación futura. Empleado consulta sin editar precio/categoría/estado restringidos.

**Conexiones:** stock → INV-02; venta → VEN-01; producción → PRO-03; promoción → CAT-08 lectura autorizada; volver → ADM-01.

### CAT-05

**Configuración de packs (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** producto principal, componentes y cantidades, precio propio, costo estimado, suma precios individuales, disponibilidad por sede, habilitación futura. Validar componentes, cantidades y ausencia de ciclos/packs anidados. Conservar composición histórica.

**Conexiones:** agregar/eliminar componente → CAT-05; guardar → CAT-01; inválido → CAT-05; existencias componente → INV-02; promoción pack → CAT-07; cancelar → CAT-02/CAT-01.

### CAT-06

**Gestión de promociones (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actor:** admin. **Contenido:** indicadores activas/programadas/finalizadas, cupos/unidades, excedentes y próxima caducidad; filtros sede, producto, estado, motivo y fechas.

**Conexiones:** nueva/editar → CAT-07; detalle → CAT-08; desde excedente/lote → CAT-07 precargada; pausar/reactivar/cancelar → MOD-08; volver → ADM-01.

### CAT-07

**Configurar promoción (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos/secciones:** código/nombre/descripción/motivo, productos/packs, sedes, tipo/valor descuento, fechas/horas, modalidades/canales, mínimo y cupo opcionales, lotes elegibles, vista previa precio, margen y tarjeta. Validar RN-16 y sección 6; advertir venta debajo de costo, registrar autorización/motivo. No promoción de vencidos ni caducidad en futuros.

**Conexiones:** seleccionar/calcular → CAT-07 actualizado; guardar borrador/programar → CAT-06; activar válida → MOD-08 → CAT-08 + A PUB-01/PUB-02/CLI-02/VEN-01; conflicto/descuento inválido/lote no apto → CAT-07 con corrección; stock → INV-02; cancelar → CAT-06.

### CAT-08

**Detalle y rendimiento promocional (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** estado, vigencia, configuración, productos/sedes, unidades vendidas, cupos, descuentos, ingresos, margen estimado, stock, evolución y mermas, historial cambios. Lectura para personal autorizado; edición admin.

**Conexiones:** editar → CAT-07; pausar/reactivar/finalizar/cancelar → MOD-08; ventas → VEN-03 filtrado; reporte → REP-02; stock → INV-02; volver → CAT-06 u origen autorizado.

## Sedes y cobertura

### SED-01

**Gestión de sedes (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actor:** admin. **Contenido:** nombre, dirección, teléfono, horario, estado, recojo/delivery, indicadores inventario. No desactivar sin gestionar compromisos activos.

**Conexiones:** crear/editar → SED-02; zonas → SED-03; inventario → INV-01 contexto sede; producción → PRO-01; desactivar → MOD-08; volver → ADM-01.

### SED-02

**Formulario de sede (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** nombre, dirección/distrito, teléfono, horario, habilitación recojo/delivery, anticipación futura, estado. Validar campos y condiciones coherentes.

**Conexiones:** guardar → SED-01; inválido → SED-02; cobertura → SED-03; cancelar → SED-01.

### SED-03

**Zonas de envío (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** sede, distrito, tarifa, umbral envío gratuito, tiempo estimado, horario cuando aplique, estado.

**Conexiones:** crear/editar → MOD-15; activar/desactivar → MOD-08; sede → SED-02; volver → SED-01. Cambios afectan nuevos pedidos, no importes confirmados.

## Inventario

### INV-01

**Panel de inventario (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** sede, indicadores stock bajo/agotado/reservado/bloqueado, vencimientos, excedentes e incidencias; tabla producto, físico, reservado, disponible, bloqueado, mínimo, próxima caducidad.

**Conexiones:** detalle → INV-02; entrada → INV-03; salida/ajuste → INV-04; historial → INV-05; promoción por excedente/caducidad → CAT-07 (admin); recomendación → PRO-02 (autorizado); sede → MOD-14; volver → ADM-01.

### INV-02

**Detalle de existencias (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** producto/sede, físico, reservado, bloqueado, disponible, mínimo, lotes con fechas y cantidades, aptitud, alertas, pedidos asociados a reservas, movimientos. Producción futura se muestra separada, no como stock comercial.

**Conexiones:** entrada → INV-03 precargada; salida → INV-04; historial → INV-05 filtrado; pedido reservado → PED-02; promoción lote → CAT-07; promoción existente → CAT-08; volver → origen.

### INV-03

**Registrar entrada (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** sede, producto, cantidad positiva, lote, ingreso, elaboración/límite comercial cuando aplique, motivo, referencia, observación. Vista previa físico/disponible antes y después. No duplicar entrada derivada de producción.

**Conexiones:** guardar válido → SIS-01 → INV-02 + A catálogo/producción; inválido/duplicado → INV-03; incierto → SIS-05; cancelar → origen.

### INV-04

**Salida, pérdida o ajuste (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** producto, sede, lote, tipo (salida/pérdida/merma/ajuste de conteo autorizado), cantidad o conteo, motivo y consecuencias. Si afecta reservas, bloquear operación normal, identificar pedidos y resolver incidencia; no inventar stock negativo. Retiro de vencidos trazable.

**Conexiones:** válido → SIS-01 → INV-02; inválido → INV-04; reservas afectadas → MOD-10; ajuste sin autorización → SIS-02; incierto → SIS-05; cancelar → origen.

### INV-05

**Historial de movimientos (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** filtros producto/sede/lote/tipo/fecha/responsable; identificador, fecha, cantidad, motivo, origen. No editar directamente históricos.

**Conexiones:** detalle → MOD-11; producción origen → PRO-04; venta origen → VEN-04; pedido origen → PED-02; producto → INV-02; volver → INV-01.

## Producción

### PRO-01

**Hoja de producción consolidada (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actores:** admin y empleado autorizado. **Contenido:** fecha/sede/estado plan, indicadores comercial recomendada/aprobada/realizada/pendiente, futura requerida/preparada/pendiente, mermas, capacidad y carga. Tabla por producto: vendido/demanda comercial observada, demanda pendiente estimada, físico, reservado, bloqueado, apto libre, recomendado, aprobado, futuro, realizado, pendiente, merma. Distinguir ventas efectuadas de demanda no atendida, y comercial de futuro. Pedidos futuros con código, fecha, cantidades, prioridad e incidencias.

**Conexiones:** generar/consultar recomendación → PRO-02; registrar → PRO-03; historial → PRO-04; merma → PRO-05; parámetros → PRO-06 (admin); gráficos → PRO-07; pedido futuro → PED-02; stock → INV-02; crear promoción excedente → CAT-07 (admin); volver → ADM-01. Planificar no aumenta stock.

### PRO-02

**Recomendación y aprobación (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actor decisor:** admin; empleado solo lectura autorizada de plan. **Contenido:** fecha/sede, método, muestra, parámetros, fracción crítica, confianza, demanda, stock apto, recomendación comercial, futuros, capacidad, alertas, explicación; por producto cantidad recomendada/aprobada editable, diferencia y motivo. Aceptar todo/individual, modificar, regenerar, comparar escenarios, aprobar. Cálculo sección 7. Guardar versión original y ajuste autorizado; no reemplazar plan aprobado al recalcular.

**Conexiones:** generar/modificar → PRO-02 recalculado; datos/gráficos → PRO-07; parámetros → PRO-06; aprobar válido → MOD-08 → PRO-01; capacidad insuficiente → PRO-02 con pedidos afectados/advertencia; historial insuficiente → modo provisional; pedido → PED-02; cancelar → PRO-01.

### PRO-03

**Registrar producción (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** sede, producto, plan, tipo comercial/futuro, fecha, lote, total elaborado, apto, rechazado, fecha límite, motivo de rechazo; futuro: pedido, requerido, preparado previamente, pendiente. Total = apto + rechazado, cantidades no negativas, id único; advertir exceso no planificado. Comercial incrementa stock por aptas; futura incrementa asignación al pedido, sin stock comercial.

**Conexiones:** comercial válido → SIS-01 → PRO-01 + A INV-01/PUB-02; futura válida → SIS-01 → PED-02 + A PRO-01; incompatibilidad → PRO-03; producto desactivado/incidencia → MOD-10; incierto → SIS-05; cancelar → origen.

### PRO-04

**Historial de producción (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** filtros fecha/sede/producto/tipo/plan/pedido; fecha, recomendado, aprobado, elaborado, apto, rechazado, responsable y pedido.

**Conexiones:** registro → MOD-11; corrección → PRO-05; plan → PRO-02; movimiento → INV-05; pedido → PED-02; evolución → PRO-07; volver → PRO-01.

### PRO-05

**Merma y corrección (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** registro, producto, lote, tipo, cantidad, motivo, condición y vista previa. Comercial ya ingresado genera salida una sola vez; futuro reduce aptas asignadas y recalcula pendiente; si afecta pedido listo/reserva, impedir entrega incompleta y resolver reposición/cambio/cancelación.

**Conexiones:** válida → SIS-01 → PRO-04; comercial → INV-04 si procede; futura → PED-02; reservas → MOD-10; restringida → SIS-02; cancelar → origen.

### PRO-06

**Configuración de recomendación (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actor:** admin. **Contenido:** método, periodo, comparabilidad, muestra mínima, costos, recuperable, fracción calculada, capacidad, tiempos, tratamiento de promociones/agotamiento y supuestos provisionales; explicación sencilla de cada parámetro.

**Conexiones:** guardar válido → PRO-02; restaurar inicial → MOD-08; costos inválidos → PRO-06; muestra insuficiente → advertencia; resultados → PRO-07; cancelar → origen.

### PRO-07

**Análisis gráfico (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** seis gráficos sección 7.9; filtros producto/sede/fecha/periodo/modalidad/series/método; indicadores MAE/WAPE, faltantes, excedentes y costo cuando válidos; tabla de datos. No donas/circulares. Gráficos accesibles y unidades coherentes.

**Conexiones:** filtros → PRO-07; plan → PRO-02; inventario → INV-02; histórico → PRO-04; promoción → CAT-08; volver → PRO-01.

## Clientes comerciales

### GCL-01

**Listado de clientes (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actores:** personal autorizado. **Contenido:** búsqueda, nombre, teléfono, correo, pedidos activos, última compra, estado comercial. Diferenciar datos comerciales de roles/acceso.

**Conexiones:** registrar/editar → GCL-02; detalle → GCL-03; pedido asistido → PED-03; seleccionar cliente → formulario invocante; volver → ADM-01.

### GCL-02

**Formulario de cliente (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** nombres, apellidos, teléfono, correo cuando corresponda, direcciones y observaciones indispensables. Evitar duplicar persona existente. Registrar cliente comercial no crea cuenta de acceso automáticamente.

**Conexiones:** guardar → GCL-01/PED-03; duplicado → seleccionar existente; dirección → CLI-10 autorizado; inválido → GCL-02; cancelar → origen.

### GCL-03

**Detalle comercial (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** contacto, direcciones, pedidos activos/históricos, ventas relacionadas. Sin controles de asignación de roles.

**Conexiones:** editar → GCL-02; pedido → PED-02; nuevo pedido → PED-03; venta → VEN-04; volver → GCL-01.

## Pedidos

### PED-01

**Panel de pedidos (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** sede, búsqueda código/cliente, filtros fecha, modalidad, entrega, estado, cambios/cancelaciones/incidencias; indicadores y tabla de código, cliente, fecha, importe, estado. Todo pedido confirmado automáticamente aparece aquí; revisión operativa pendiente no equivale a una bandeja de aprobación.

**Conexiones:** detalle → PED-02; nuevo → PED-03; programación futura → PRO-01 filtrada; cliente → GCL-01; sede → MOD-14; filtros → PED-01; volver → ADM-01.

### PED-02

**Gestión y detalle (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** código, cliente/contacto, sede, modalidad, tipo entrega, dirección histórica, fechas, productos/packs, cantidades, precios congelados, promociones, importes, DNI/RUC, pago, historial, solicitudes, incidencias. Inmediato: reservas; futuro: requerido, preparado/apto/pendiente, producción vinculada. Confirmado: revisar, iniciar preparación, cambios/cancelación; preparación: producción, incidencias, listo; listo recojo: cobro/entrega; listo envío: despachar; en camino: entrega/cobro e incidencia; entregado: venta y comprobante; cancelado: motivo y consecuencias. No botón de segunda confirmación. No listo si faltan aptas o reserva afectada.

**Conexiones:** iniciar preparación → PED-02 + A CLI-06; producción → PRO-03; plan → PRO-01; marcar listo/despachar → MOD-08 → PED-02; incidencia → MOD-10; modificar → PED-04; cancelar → MOD-12; entregar/cobrar → VEN-02; venta → VEN-04; comprobante → MOD-16; cliente → GCL-03; reserva → INV-02; volver → PED-01. Reprogramar recojo/entrega mediante cambio válido, no alterar histórico sin registro.

### PED-03

**Nuevo pedido asistido (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** cliente existente/nuevo, sede, productos/packs, cantidades/mínimos, promociones automáticas, modalidad, recojo/delivery, dirección, fecha/hora, observaciones, boleta/factura, DNI/RUC y total. Mismas validaciones y reglas que CLI-03; confirmación automática; sin descuentos libres.

**Conexiones:** buscar cliente → GCL-01; crear → GCL-02; dirección → CLI-10; sede → MOD-14; válido → PED-02 + reserva o necesidad futura; insuficiencia → PED-03 filas rojas; mínimo/datos/fecha inválidos → PED-03; cambio precio → MOD-05; cancelar → PED-01.

### PED-04

**Modificación de pedido (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** original y solicitud, productos/cantidades/fecha/sede/entrega/dirección anterior y propuesta, importe, motivo, consecuencias y conformidad. Inmediato recalcular reservas, liberar no requeridas y reservar adicional si disponible; futuro ajustar necesidades y considerar elaborado, sin stock comercial. Conservar original si no viable. No trasladar reservas entre sedes de forma implícita.

**Conexiones:** cambio válido sin conformidad adicional → PED-02 actualizado; diferencia que requiere aceptación → PED-02 con propuesta + A CLI-06; cliente acepta/rechaza → MOD-17 → actualizar o conservar original; insuficiencia → PED-04; rechazo de solicitud → MOD-12; estado incompatible → PED-02; cancelar → PED-02.

## Ventas y cobros

### VEN-01

**Nueva venta (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** sede, buscador/categorías, productos/packs activos, precio, promociones, compra mínima según política, stock disponible, selección, cantidad, subtotales, total, Continuar al cobro y Cancelar. Borrador no consume stock; no vender unidades reservadas o futuras asignadas. No descuento manual.

**Conexiones:** añadir/modificar/eliminar → VEN-01 recalculado; sede → MOD-14; stock insuficiente → VEN-01 resaltado; precio → MOD-05; válido → VEN-02; cancelar → MOD-08; volver → ADM-01.

### VEN-02

**Cobro y confirmación (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** origen, pedido, productos, base/descuentos/envío/total, pago efectivo o externo, importe recibido/vuelto o referencia y verificación externa, tipo comprobante y DNI/RUC (precargados del pedido). Confirmar, regresar, cancelar. Validar pago, stock/reserva o producción futura apta, evitar duplicación, mantener precio histórico del pedido. Aplicar RN-20 y RN-22 de forma conjunta.

**Conexiones:** válida → VEN-04 + A inventario/producción/pedido/pago/reportes/comprobante; pago insuficiente/no verificado o documento inválido → VEN-02; stock cambiado → VEN-01/PED-02; futuro incompleto → PED-02; resultado incierto → SIS-05; cancelar sin cobro → MOD-08; después de cobro incierto → SIS-05; volver → origen.

### VEN-03

**Historial de ventas (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** filtros código, sede, fecha, estado, medio, origen, promoción; tabla código, importe, medio, responsable, estado y promoción.

**Conexiones:** detalle → VEN-04; anular → VEN-05 (admin); nueva → VEN-01; promoción → CAT-08; reporte → REP-02 según permiso; volver → ADM-01.

### VEN-04

**Detalle y constancia (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** código, fecha, productos/cantidades, precio/descuento histórico, total, medio, vuelto, estado, comprobante, pedido y anulación si existe. Éxito tras venta. Cliente solo constancia propia, sin datos internos ni acciones administrativas.

**Conexiones:** comprobante → MOD-16; descargar/imprimir → VEN-04; nueva venta → VEN-01 (trabajo); historial → VEN-03 (trabajo); pedido → PED-02/CLI-06 según experiencia; anular → VEN-05 (admin); volver → origen autorizado.

### VEN-05

**Anulación y devolución (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actor:** admin. **Contenido:** venta original, productos, importes/descuentos, motivo, devolución financiera verificada cuando corresponda, cantidades devueltas, aptas/no aptas, vista previa. Mantener original, registrar reversión, devolver importe real, no reintegrar unidades sin aptitud/trazabilidad ni futuras automáticamente, no reactivar cupos automáticamente ni reabrir pedido entregado.

**Conexiones:** válida → MOD-08 → VEN-04 actualizado + A REP-02/INV-01 si corresponde; ya anulada → VEN-04; devolución no verificada → VEN-05; incierto → SIS-05; cancelar → VEN-04.

## Reportes

### REP-01

**Panel de reportes (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** periodo, sede, indicadores según rol, accesos comerciales, operativos y pedidos.

**Conexiones:** ventas/ingresos → REP-02 (admin); inventario/producción → REP-03; pedidos → REP-04; sede → MOD-14; volver → ADM-01.

### REP-02

**Ventas, ingresos y promociones (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** periodo/sede, ventas, ingresos brutos, descuentos, envío, anulaciones, neto, medios/origen, normales/promocionales, productos más vendidos, margen estimado si costos, líneas temporales/barras y tabla. No contar pedidos sin cobrar/entregar como ventas. Distinguir fecha de venta/anulación. Sin datos: estado vacío; error no sustituido por cero.

**Conexiones:** filtros → REP-02; venta → VEN-04; promoción → CAT-08; producto → CAT-04; volver → REP-01.

### REP-03

**Inventario y producción (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** existencias actuales y reservas/bloqueos/stock bajo/vencimientos, movimientos periodo, recomendado/aprobado/realizado, merma y rechazo, producción habitual/futura y diferencia plan-ejecución. Distinguir stock actual de flujo histórico.

**Conexiones:** producto → INV-02; movimientos → INV-05; producción → PRO-04; gráficos → PRO-07; plan → PRO-02; pedido futuro → PED-02; volver → REP-01.

### REP-04

**Pedidos (PANTALLA)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** periodo/sede, total, inmediato/futuro, recojo/delivery, estados, próximos, cancelaciones/motivos, retrasos/incidencias. Filtros válidos.

**Conexiones:** indicador → PED-01 filtrado; pedido → PED-02; filtros → REP-04; volver → REP-01.

## Modales y paneles reutilizables

### MOD-02

**Selección de experiencia (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** fondo difuminado y bloqueado, nombre, dos tarjetas: «Acceder como Administrador/Empleado» (rol real) y «Acceder como Cliente». Selección obligatoria tras autenticación inicial de trabajador; voluntaria después. No alterar rol asignado. Operación pendiente requiere gestionar cambios.

**Conexiones:** trabajo → ADM-01; cliente → CLI-01/ruta cliente previa revalidada; cancelar inicial → AUT-01 sin sesión activa; cancelar voluntario → origen; cambios pendientes → MOD-13.

### MOD-03

**Menú de cuenta (MODAL/PANEL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** nombre, rol, experiencia, perfil, direcciones/comprobantes cuando corresponda, cambiar experiencia y cerrar sesión. Cerrar sesión elimina contexto autenticado sin borrar operaciones confirmadas en la base de datos.

**Conexiones:** perfil → CLI-07; direcciones → CLI-09; comprobantes → CLI-11; experiencia → MOD-02; cierre → MOD-08 → PUB-01; cerrar menú → origen.

### MOD-04

**Asociación/recuperación Google (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Modos:** asociación inicial, cambio, recuperación. Identidad vinculada, explicación, verificación con Google mediante flujo permitido y cancelar. No solicitar contraseñas de Google en la aplicación. La recuperación requiere identidad vinculada y autorización vigente de un solo uso.

**Conexiones:** asociación válida → AUT-02; cambio válido → CLI-07; recuperación válida → AUT-04; fallo → MOD-04; cancelar → origen.

### MOD-05

**Cambio de precio/promoción (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** producto, precio/promoción anterior y actual, diferencia, motivo, total anterior/nuevo. Aceptar, modificar selección, cancelar. No alterar pedido confirmado sin modificación válida.

**Conexiones:** aceptar → origen actualizado/revalidado; modificar → CLI-02/PED-03/PED-04/VEN-01; cancelar → origen sin confirmar.

### MOD-06

**Solicitar cancelación (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** pedido, estado, motivo y aviso de gestión según estado.

**Conexiones:** enviar válida → CLI-06 con indicador + A PED-01/PED-02; inválida → MOD-06; cancelar → CLI-06.

### MOD-07

**Cambiar contraseña (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** actual, nueva, confirmación y visibilidad. Validar contraseña actual/política/coincidencia.

**Conexiones:** guardar válido → CLI-07; error → MOD-07; cancelar → CLI-07.

### MOD-08

**Confirmación contextual (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido general:** título, entidad, consecuencias, acción confirmar y cancelar. Ejecutar una vez si válida; bloqueo con explicación si no. Usos: cierre, activar/desactivar usuario/producto/categoría/sede/zona, eliminar dirección, vaciar carrito, descartar borrador, aprobar producción, restaurar parámetros (el restablecimiento de datos se limita a pruebas aisladas), activar/pausar/reactivar/finalizar/cancelar promoción, marcar listo/despachar, anular venta y operaciones sensibles.

**Caso especial «Cambiar modalidad»:** se conserva íntegramente. Mensaje «Se aplicará la nueva modalidad a todos los productos del carrito. Deberás revisar sus condiciones». Cambiar y agregar aplica el procedimiento existente y valida; éxito → origen actualizado + SIS-01 verde; rechazo → SIS-04 error, no adición ni éxito; cancelar → origen sin añadir, carrito conservado. No confundir con el modal de éxito eliminado.

**Conexiones generales:** confirmar válido → destino contextual; bloqueado → origen con incidencia; cancelar → origen sin cambios.

### MOD-09

**Formulario de categoría (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** nombre, descripción opcional, estado. Validar unicidad/dependencias.

**Conexiones:** guardar → CAT-03/CAT-02; inválido/duplicado → MOD-09; cancelar → origen.

### MOD-10

**Incidencia operativa (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** problema, productos/pedido/lote/movimiento afectados, consecuencias y opciones permitidas; stock dañado, reserva afectada, desactivado, producción insuficiente, retraso, delivery fallido, datos incoherentes o pedido no atendible.

**Conexiones:** stock → INV-02; reposición → INV-03; producción → PRO-03; pedido → PED-02; modificar → PED-04; cancelar pedido → MOD-12; cerrar → origen. Mostrar solo acciones pertinentes/autorizadas.

### MOD-11

**Detalle histórico (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** identificador, fecha, responsable, valores, motivo, origen y consecuencias del movimiento/producción/operación. Solo lectura.

**Conexiones:** entidad asociada → interfaz autorizada correspondiente; cerrar → origen.

### MOD-12

**Cancelación/rechazo operativo (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Modos:** cancelar pedido, rechazar solicitud de modificación, rechazar solicitud de cancelación. Código, estado, motivo obligatorio, mensaje para cliente, consecuencias en reservas/producción. Cancelar inmediato libera reservas; futuro retira planificación y gestiona elaborado; rechazos conservan pedido original y comunican motivo.

**Conexiones:** válida → PED-02 + A CLI-06/INV-01 o PRO-01; inválida → MOD-12; cerrar → origen.

### MOD-13

**Cambios sin guardar (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** aviso de borrador; Continuar editando o Descartar y continuar. No descartar como borrador una operación con cobro/resultado incierto.

**Conexiones:** continuar → origen; descartar → destino solicitado; incierto → SIS-05.

### MOD-14

**Selector de sede (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** sedes activas autorizadas, dirección, horario, recojo/delivery, estado. Cambio de sede revalida carrito, no mueve pedidos/reservas confirmados.

**Conexiones:** válida → origen actualizado; incompatible → MOD-14; carrito afectado → CLI-02 revalidado cuando proceda; borrador pendiente → MOD-13; cancelar → origen.

### MOD-15

**Formulario de zona (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Campos:** distrito, tarifa, umbral envío gratuito, tiempo estimado, horario cuando proceda, estado. Validar unicidad sede/distrito, valores no negativos.

**Conexiones:** guardar válida → SED-03; duplicada/inválida → MOD-15; cancelar → SED-03.

### MOD-16

**Comprobante (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** marca de documento informativo sin validez tributaria, número/tipo/fecha, DNI o RUC, productos, importes/descuentos/envío/total. Sin datos tributarios adicionales requeridos.

**Conexiones:** imprimir/descargar PDF informativo → MOD-16; pedido → CLI-06/PED-02 según autorización; venta → VEN-04; cerrar → origen.

### MOD-17

**Conformidad de modificación (MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Actor:** cliente propietario. **Contenido:** original/propuesta, productos afectados, fechas, importe anterior/nuevo y motivo. Aceptar revalida existencias o producción y condiciones antes de aplicar; rechazo conserva original.

**Conexiones:** aceptar válida → CLI-06 + A PED-02/INV-01 o PRO-01; rechazar → CLI-06; propuesta expirada/incompatible → aviso y CLI-06; cerrar → CLI-06.

## Estados transversales

### SIS-01

**Operación satisfactoria (ESTADO)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Modo normal:** indicador, operación, identificador, consecuencias, continuar o consultar registro. **Modo notificación:** éxito de adición (PUB-01/02/03, destacados y MOD-08), verde, texto dinámico, 4500 ms, misma ubicación/duración/comportamiento del componente de disponibilidad, no bloquea ni navega; se sustituye por aviso siguiente. No modal ni oscurecimiento.

**Conexiones:** continuar → destino contextual; registro → detalle; fin notificación → permanece origen.

### SIS-02

**Acceso restringido (ESTADO)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** permiso insuficiente, regresar/inicio, sin revelar recurso privado. Aplica a rol/experiencia/sede/propiedad y permiso revocado.

**Conexiones:** volver → última interfaz permitida; inicio → CLI-01/ADM-01; autenticarse → AUT-01 si corresponde.

### SIS-03

**Sesión expirada (ESTADO/MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** aviso, iniciar sesión o volver. Impedir operación protegida; recuperar borrador solo para propietario y revalidar.

**Conexiones:** autenticarse → AUT-01 con retorno; éxito → ruta original revalidada (MOD-02 si trabajador); inicio → PUB-01.

### SIS-04

**Error de consulta, comunicación u operación (ESTADO)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Modo consulta:** problema, reintentar/volver, distinguir sin datos, error e información desactualizada; no sustituir por cero. **Modo notificación:** error de adición u operación, ejemplo «Disponibilidad insuficiente (Croissant)...», misma infraestructura de avisos de SIS-01 con variante de error. No cambia carrito ni genera falso éxito/resaltado.

**Conexiones:** reintento válido → origen actualizado; fallo → SIS-04; volver → última válida; fin aviso → permanece origen.

### SIS-05

**Resultado incierto (ESTADO/MODAL)**

**Clasificación:** comportamiento objetivo normativo; implementación/evidencia actual en 00, 18 y matriz de ejecución, sin certificar esta ficha por su presencia.

**Contenido:** id operación, estado conocido, no repetir, verificar. Doble clic, interrupción, cobro sin respuesta o fallo crítico. Resultados: registrado, no registrado, conciliación necesaria.

**Conexiones:** registrado pedido → CLI-04/PED-02; venta → VEN-04; movimiento → INV-02; producción → PRO-04; no registrado → origen para reintento seguro; conciliación → SIS-05 hasta resolver. No duplicar pedido, venta, pago o movimiento.

## Referencia exclusiva de pruebas

### DEM-01

**Panel de demostración (PANEL)**

**Clasificación:** referencia histórica y herramienta exclusiva de pruebas; excluida del producto desplegado.

**Solo prototipo**, no módulo real. Cuentas ficticias, sede, fecha/hora simulada, agotamiento/pérdida/caducidad/vencimiento, precio/promoción nueva/fin, demanda elevada, excedente, pedido futuro, historial/capacidad insuficientes, desconexión, sesión expirada, resultado incierto, reset; vista móvil opcional (responsive por ancho real). Reloj compartido para promociones, lotes, fechas y reportes.

**Conexiones:** cuenta → AUT-01 precargada; simulaciones → estado compartido y pantallas afectadas; sesión → SIS-03; error → SIS-04; incierto → SIS-05; reset → MOD-08 → PUB-01; ancho → misma interfaz reorganizada. Los escenarios no se presentan como funcionalidades reales de administración.
