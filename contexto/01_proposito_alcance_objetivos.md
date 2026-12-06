# Propósito, alcance y objetivos

Fundamento: EX del grafo §§2,4–8 y curso; AC del desarrollo desde cero y presupuesto cero.

## Propósito

AC posterior del usuario: el desarrollo representa un caso ideal de ejemplo.
Se puede implementar y ejecutar directamente, sin aprobación docente previa.
Los datos ficticios se identificarán; no equivalen a evidencia empresarial real.

Apoyar a Panadería Barrios en la atención comercial y operación diaria:
ofrecer productos aptos, atender pedidos, registrar ventas, controlar existencias
y organizar producción con trazabilidad. La evidencia de la problemática real
debe aportarse al informe; el prototipo y sus cifras ficticias no la prueban.

## Objetivos verificables

- OBJ-01: permitir los recorridos públicos y privados completos según los
  [requisitos funcionales](02_requisitos_funcionales.md).
- OBJ-02: conservar integridad entre pedidos, lotes, reservas, producción,
  ventas, pagos registrados y documentos.
- OBJ-03: aplicar autorización por rol, experiencia, sede y propiedad.
- OBJ-04: mantener la experiencia web responsive y su integración Android.
- OBJ-05: explicar recomendaciones de producción sin sustituir la aprobación
  humana ni presentar datos sintéticos como validación empresarial.
- OBJ-06: entregar software funcional, pruebas y documentación académica
  coherentes con lo efectivamente implementado.

La medición y la evidencia se definen en [calidad](03_requisitos_no_funcionales.md)
y [pruebas](18_pruebas_criterios_aceptacion.md).

## Incluido

Una empresa con una o varias sedes. Usuarios y seguridad; catálogo, categorías,
productos, packs y promociones; inventario comercial por lote y sede;
producción comercial y futura; carrito y pedidos inmediatos/futuros con
recojo/delivery; clientes y direcciones; ventas, cobros registrados, anulaciones,
devoluciones y comprobantes informativos; reportes; web y Android.

El grafo contiene 82 referencias: 81 elementos funcionales de producto
(pantallas, modales, paneles o estados) y DEM-01, exclusivo de demostración.
MOD-01 fue eliminado y su identificador sigue reservado. No se exige una URL
independiente por cada referencia.

## Excluido — EX

Contabilidad completa, emisión tributaria electrónica/SUNAT, pasarelas de pago
o transferencias ejecutadas por el sistema, recetas e insumos detallados,
optimización industrial de hornos, recursos humanos, mantenimiento, GPS y
optimización de reparto, almacenes avanzados, múltiples empresas independientes,
cupones complejos y aplicaciones independientes por cada rol.

Cobrar efectivo o registrar un pago externo verificado sí pertenece al alcance.
Los comprobantes llamados boleta/factura son informativos y sin validez
tributaria. Una ampliación fiscal o financiera exige redefinir este alcance.

## Cambio respecto al prototipo — AC

El HTML único, sus datos reiniciables y las verificaciones ficticias dejan de
ser restricciones del producto real. Se preservan comportamiento, flujos y
calidad visual, sustituyendo la simulación por persistencia y servicios reales.
DEM-01 y el restablecimiento indiscriminado de datos no son administración de producción.

## Criterio de ampliación

Una idea de panadería ideal no añade por sí sola una obligación. Debe resolver
una necesidad identificada, analizar impacto y actualizar esta carpeta según
[mantenimiento](26_mantenimiento_contexto.md). La simplicidad no permite
eliminar comportamientos mínimos ya acordados.
