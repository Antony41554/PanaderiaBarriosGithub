# Trazabilidad y análisis de impacto

Fundamento: EX del grafo §§25–29 y DT del inventario CTX-RF.
Este archivo mantiene referencias y cobertura; las fichas funcionales son
[20](20_catalogo_interfaces.md), las reglas [07](07_reglas_negocio.md) y las
pruebas [18](18_pruebas_criterios_aceptacion.md).

## Cadena obligatoria

Fuente → requisito/regla → actor/contexto → nodo/acción → caso de uso →
datos/transacción → estado → contrato API → prueba → evidencia/versiones.
Las columnas actuales son diseño de cobertura, no prueba de implementación.

## Cobertura de referencias

| Nodo | Requisitos consolidados | Escenarios/pruebas relacionados | Estado |
|---|---|---|---|
| [PUB-01](20_catalogo_interfaces.md#pub-01) | CTX-RF-10, CTX-RF-11, CTX-RF-12, CTX-RF-13, CTX-RF-39 | TST-03, TST-16 | Objetivo pendiente |
| [PUB-02](20_catalogo_interfaces.md#pub-02) | CTX-RF-10, CTX-RF-11, CTX-RF-12, CTX-RF-13, CTX-RF-39 | ESC-02, ESC-03, ESC-11, ESC-35, ESC-36, ESC-37, ESC-38, ESC-39, ESC-40, ESC-41, ESC-42, ESC-43, ESC-44, ESC-45 | Objetivo pendiente |
| [PUB-03](20_catalogo_interfaces.md#pub-03) | CTX-RF-10, CTX-RF-11, CTX-RF-12, CTX-RF-13, CTX-RF-39 | ESC-09, ESC-10, ESC-34, ESC-43 | Objetivo pendiente |
| [AUT-01](20_catalogo_interfaces.md#aut-01) | CTX-RF-01, CTX-RF-02 | ESC-01, ESC-02, ESC-28, ESC-29, ESC-32 | Objetivo pendiente |
| [AUT-02](20_catalogo_interfaces.md#aut-02) | CTX-RF-01, CTX-RF-02 | ESC-01 | Objetivo pendiente |
| [AUT-03](20_catalogo_interfaces.md#aut-03) | CTX-RF-01, CTX-RF-02 | ESC-28 | Objetivo pendiente |
| [AUT-04](20_catalogo_interfaces.md#aut-04) | CTX-RF-01, CTX-RF-02 | ESC-28 | Objetivo pendiente |
| [CLI-01](20_catalogo_interfaces.md#cli-01) | CTX-RF-10, CTX-RF-11, CTX-RF-17, CTX-RF-39 | ESC-01, ESC-02 | Objetivo pendiente |
| [CLI-02](20_catalogo_interfaces.md#cli-02) | CTX-RF-11, CTX-RF-12, CTX-RF-13 | ESC-03, ESC-04, ESC-05, ESC-07, ESC-09, ESC-10, ESC-11, ESC-14, ESC-34, ESC-38, ESC-39, ESC-40, ESC-43, ESC-45 | Objetivo pendiente |
| [CLI-03](20_catalogo_interfaces.md#cli-03) | CTX-RF-13, CTX-RF-14, CTX-RF-15, CTX-RF-16 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-07, ESC-08, ESC-10, ESC-16, ESC-17, ESC-34, ESC-45 | Objetivo pendiente |
| [CLI-04](20_catalogo_interfaces.md#cli-04) | CTX-RF-15, CTX-RF-16, CTX-RF-17 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-10, ESC-16, ESC-17, ESC-34, ESC-45 | Objetivo pendiente |
| [CLI-05](20_catalogo_interfaces.md#cli-05) | CTX-RF-17 | TST-05, TST-07 | Objetivo pendiente |
| [CLI-06](20_catalogo_interfaces.md#cli-06) | CTX-RF-17, CTX-RF-19, CTX-RF-20 | ESC-25, ESC-26 | Objetivo pendiente |
| [CLI-07](20_catalogo_interfaces.md#cli-07) | CTX-RF-01, CTX-RF-02, CTX-RF-03, CTX-RF-14 | TST-05, TST-07 | Objetivo pendiente |
| [CLI-08](20_catalogo_interfaces.md#cli-08) | CTX-RF-19 | ESC-26 | Objetivo pendiente |
| [CLI-09](20_catalogo_interfaces.md#cli-09) | CTX-RF-14 | ESC-04 | Objetivo pendiente |
| [CLI-10](20_catalogo_interfaces.md#cli-10) | CTX-RF-14 | TST-05, TST-07 | Objetivo pendiente |
| [CLI-11](20_catalogo_interfaces.md#cli-11) | CTX-RF-35 | TST-05, TST-07 | Objetivo pendiente |
| [ADM-01](20_catalogo_interfaces.md#adm-01) | CTX-RF-04, CTX-RF-22, CTX-RF-27, CTX-RF-37 | TST-05 | Objetivo pendiente |
| [ADM-02](20_catalogo_interfaces.md#adm-02) | CTX-RF-04 | TST-05 | Objetivo pendiente |
| [ADM-03](20_catalogo_interfaces.md#adm-03) | CTX-RF-04 | TST-05 | Objetivo pendiente |
| [CAT-01](20_catalogo_interfaces.md#cat-01) | CTX-RF-08 | TST-14 | Objetivo pendiente |
| [CAT-02](20_catalogo_interfaces.md#cat-02) | CTX-RF-08 | TST-14 | Objetivo pendiente |
| [CAT-03](20_catalogo_interfaces.md#cat-03) | CTX-RF-07 | TST-14 | Objetivo pendiente |
| [CAT-04](20_catalogo_interfaces.md#cat-04) | CTX-RF-08 | TST-14 | Objetivo pendiente |
| [CAT-05](20_catalogo_interfaces.md#cat-05) | CTX-RF-09 | TST-14 | Objetivo pendiente |
| [CAT-06](20_catalogo_interfaces.md#cat-06) | CTX-RF-26 | ESC-11 | Objetivo pendiente |
| [CAT-07](20_catalogo_interfaces.md#cat-07) | CTX-RF-26 | ESC-11, ESC-12, ESC-13, ESC-15 | Objetivo pendiente |
| [CAT-08](20_catalogo_interfaces.md#cat-08) | CTX-RF-26 | ESC-11, ESC-12, ESC-13, ESC-33 | Objetivo pendiente |
| [SED-01](20_catalogo_interfaces.md#sed-01) | CTX-RF-05 | TST-05, TST-14 | Objetivo pendiente |
| [SED-02](20_catalogo_interfaces.md#sed-02) | CTX-RF-05 | TST-05, TST-14 | Objetivo pendiente |
| [SED-03](20_catalogo_interfaces.md#sed-03) | CTX-RF-06 | TST-05, TST-14 | Objetivo pendiente |
| [INV-01](20_catalogo_interfaces.md#inv-01) | CTX-RF-22 | ESC-23 | Objetivo pendiente |
| [INV-02](20_catalogo_interfaces.md#inv-02) | CTX-RF-22 | ESC-12, ESC-33 | Objetivo pendiente |
| [INV-03](20_catalogo_interfaces.md#inv-03) | CTX-RF-23 | TST-02 | Objetivo pendiente |
| [INV-04](20_catalogo_interfaces.md#inv-04) | CTX-RF-24 | ESC-33 | Objetivo pendiente |
| [INV-05](20_catalogo_interfaces.md#inv-05) | CTX-RF-25 | TST-02 | Objetivo pendiente |
| [PRO-01](20_catalogo_interfaces.md#pro-01) | CTX-RF-27 | ESC-05, ESC-06, ESC-13, ESC-18, ESC-19, ESC-20, ESC-23 | Objetivo pendiente |
| [PRO-02](20_catalogo_interfaces.md#pro-02) | CTX-RF-27, CTX-RF-28 | ESC-18, ESC-19, ESC-21, ESC-22 | Objetivo pendiente |
| [PRO-03](20_catalogo_interfaces.md#pro-03) | CTX-RF-29 | ESC-05, ESC-06, ESC-23, ESC-24 | Objetivo pendiente |
| [PRO-04](20_catalogo_interfaces.md#pro-04) | CTX-RF-29 | TST-09 | Objetivo pendiente |
| [PRO-05](20_catalogo_interfaces.md#pro-05) | CTX-RF-30 | ESC-24 | Objetivo pendiente |
| [PRO-06](20_catalogo_interfaces.md#pro-06) | CTX-RF-28 | TST-09 | Objetivo pendiente |
| [PRO-07](20_catalogo_interfaces.md#pro-07) | CTX-RF-31 | ESC-20 | Objetivo pendiente |
| [GCL-01](20_catalogo_interfaces.md#gcl-01) | CTX-RF-18, CTX-RF-21 | TST-15 | Objetivo pendiente |
| [GCL-02](20_catalogo_interfaces.md#gcl-02) | CTX-RF-18, CTX-RF-21 | TST-15 | Objetivo pendiente |
| [GCL-03](20_catalogo_interfaces.md#gcl-03) | CTX-RF-18, CTX-RF-21 | TST-15 | Objetivo pendiente |
| [PED-01](20_catalogo_interfaces.md#ped-01) | CTX-RF-17 | ESC-03 | Objetivo pendiente |
| [PED-02](20_catalogo_interfaces.md#ped-02) | CTX-RF-15, CTX-RF-16, CTX-RF-17 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-23, ESC-24, ESC-25 | Objetivo pendiente |
| [PED-03](20_catalogo_interfaces.md#ped-03) | CTX-RF-15, CTX-RF-16, CTX-RF-18 | TST-01, TST-15 | Objetivo pendiente |
| [PED-04](20_catalogo_interfaces.md#ped-04) | CTX-RF-19, CTX-RF-20 | ESC-26 | Objetivo pendiente |
| [VEN-01](20_catalogo_interfaces.md#ven-01) | CTX-RF-32 | ESC-12 | Objetivo pendiente |
| [VEN-02](20_catalogo_interfaces.md#ven-02) | CTX-RF-33, CTX-RF-34 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-12, ESC-16, ESC-17, ESC-30 | Objetivo pendiente |
| [VEN-03](20_catalogo_interfaces.md#ven-03) | CTX-RF-32, CTX-RF-33, CTX-RF-37 | ESC-27 | Objetivo pendiente |
| [VEN-04](20_catalogo_interfaces.md#ven-04) | CTX-RF-32, CTX-RF-33, CTX-RF-35 | ESC-03, ESC-27, ESC-30 | Objetivo pendiente |
| [VEN-05](20_catalogo_interfaces.md#ven-05) | CTX-RF-36 | ESC-27 | Objetivo pendiente |
| [REP-01](20_catalogo_interfaces.md#rep-01) | CTX-RF-37 | TST-08 | Objetivo pendiente |
| [REP-02](20_catalogo_interfaces.md#rep-02) | CTX-RF-37 | ESC-27 | Objetivo pendiente |
| [REP-03](20_catalogo_interfaces.md#rep-03) | CTX-RF-37 | TST-08 | Objetivo pendiente |
| [REP-04](20_catalogo_interfaces.md#rep-04) | CTX-RF-37 | TST-08 | Objetivo pendiente |
| [MOD-02](20_catalogo_interfaces.md#mod-02) | CTX-RF-03 | ESC-02, ESC-32 | Objetivo pendiente |
| [MOD-03](20_catalogo_interfaces.md#mod-03) | CTX-RF-02, CTX-RF-03 | TST-05, TST-14 | Objetivo pendiente |
| [MOD-04](20_catalogo_interfaces.md#mod-04) | CTX-RF-01 | ESC-01, ESC-28 | Objetivo pendiente |
| [MOD-05](20_catalogo_interfaces.md#mod-05) | CTX-RF-13, CTX-RF-26 | ESC-14 | Objetivo pendiente |
| [MOD-06](20_catalogo_interfaces.md#mod-06) | CTX-RF-20 | TST-05, TST-14 | Objetivo pendiente |
| [MOD-07](20_catalogo_interfaces.md#mod-07) | CTX-RF-01 | TST-05, TST-14 | Objetivo pendiente |
| [MOD-08](20_catalogo_interfaces.md#mod-08) | CTX-RF-12, CTX-RF-38 | ESC-11, ESC-18, ESC-27, ESC-40, ESC-41, ESC-42 | Objetivo pendiente |
| [MOD-09](20_catalogo_interfaces.md#mod-09) | CTX-RF-07 | TST-05, TST-14 | Objetivo pendiente |
| [MOD-10](20_catalogo_interfaces.md#mod-10) | CTX-RF-20, CTX-RF-24, CTX-RF-30 | TST-05, TST-14 | Objetivo pendiente |
| [MOD-11](20_catalogo_interfaces.md#mod-11) | CTX-RF-25, CTX-RF-29, CTX-RF-36 | TST-05, TST-14 | Objetivo pendiente |
| [MOD-12](20_catalogo_interfaces.md#mod-12) | CTX-RF-19, CTX-RF-20 | ESC-25 | Objetivo pendiente |
| [MOD-13](20_catalogo_interfaces.md#mod-13) | CTX-RF-38 | TST-05, TST-14 | Objetivo pendiente |
| [MOD-14](20_catalogo_interfaces.md#mod-14) | CTX-RF-05, CTX-RF-11 | TST-05, TST-14 | Objetivo pendiente |
| [MOD-15](20_catalogo_interfaces.md#mod-15) | CTX-RF-06 | TST-05, TST-14 | Objetivo pendiente |
| [MOD-16](20_catalogo_interfaces.md#mod-16) | CTX-RF-35 | ESC-16, ESC-17 | Objetivo pendiente |
| [MOD-17](20_catalogo_interfaces.md#mod-17) | CTX-RF-19 | ESC-26 | Objetivo pendiente |
| [SIS-01](20_catalogo_interfaces.md#sis-01) | CTX-RF-38 | ESC-35 | Objetivo pendiente |
| [SIS-02](20_catalogo_interfaces.md#sis-02) | CTX-RF-38 | TST-01, TST-05 | Objetivo pendiente |
| [SIS-03](20_catalogo_interfaces.md#sis-03) | CTX-RF-38 | ESC-29 | Objetivo pendiente |
| [SIS-04](20_catalogo_interfaces.md#sis-04) | CTX-RF-38 | ESC-37 | Objetivo pendiente |
| [SIS-05](20_catalogo_interfaces.md#sis-05) | CTX-RF-38 | ESC-30 | Objetivo pendiente |
| [DEM-01](20_catalogo_interfaces.md#dem-01) | Solo pruebas | Fixtures aislados | Pruebas, no producto |

CTX-RF-40 (Android integrado) se verifica con TST-10 y los recorridos compartidos.
No tiene un nodo adicional en el grafo. Los CTX-RNF se verifican con los
documentos y casos de su inventario; no se omiten por no ser pantallas.

## Correspondencia de códigos funcionales anteriores

Se conserva la tabla del grafo §29 para interpretar informes anteriores.
Los códigos U/C/I/D/P/V/R/M/EXT no son nuevos requisitos adicionales;
los CTX-RF enlazan la capacidad consolidada con las mismas referencias.


| Identificador | Nodos principales |
|---|---|
| U1 Autenticación | AUT-01, MOD-02 |
| U2 Cuentas | AUT-02, ADM-02, ADM-03, CLI-07 |
| U3 Autorización | ADM-03, MOD-02, SIS-02, nodos protegidos |
| U4 Sesión/recuperación | AUT-03, AUT-04, MOD-03, MOD-04, MOD-07, SIS-03 |
| C1 Categorías | CAT-03, MOD-09 |
| C2 Productos/packs | CAT-01, CAT-02, CAT-05 |
| C3 Catálogo/disponibilidad | PUB-01, PUB-02, PUB-03, CLI-02, CAT-04, MOD-08, SIS-01, SIS-04 |
| C4 Activación | CAT-01, MOD-08 |
| I1 Entradas | INV-03 |
| I2 Salidas/ajustes | INV-04 |
| I3 Existencias/alertas | INV-01, INV-02, INV-05 |
| I4 Reservas/consumo | CLI-03, PED-02, PED-03, PED-04, VEN-02, MOD-12 |
| D1 Planificación | PRO-01, PRO-02, PRO-06, PRO-07 |
| D2 Producción | PRO-03 |
| D3 Merma/corrección | PRO-04, PRO-05 |
| P1 Creación/consulta | CLI-02, CLI-03, CLI-04, CLI-05, CLI-06, PED-01, PED-03 |
| P2 Confirmación automática | CLI-03, PED-02, PED-03 |
| P3 Gestión | CLI-06, CLI-08, PED-02, PED-04, MOD-06, MOD-12 |
| P4 Entrega | PED-02, VEN-02, VEN-04 |
| V1 Preparar venta | VEN-01 |
| V2 Cobro | VEN-02 |
| V3 Confirmar venta | VEN-02, VEN-04, SIS-05 |
| V4 Anular | VEN-05 |
| R1 Ventas/ingresos | REP-02 |
| R2 Operación/producción | REP-03, PRO-07 |
| R3 Pedidos | REP-04 |
| M1 Catálogo móvil | PUB-01, PUB-02, PUB-03 |
| M2 Pedido móvil | CLI-02, CLI-03, CLI-04, MOD-08, SIS-01, SIS-04 |
| M3 Seguimiento móvil | CLI-05, CLI-06, CLI-08 |
| M4 Integración/recuperación | SIS-03, SIS-04, SIS-05 |
| EXT-01 Sedes | SED-01, SED-02, MOD-14 |
| EXT-02 Cobertura | SED-03, MOD-15 |
| EXT-03 Direcciones | CLI-09, CLI-10 |
| EXT-04 Promociones | CAT-06, CAT-07, CAT-08 |
| EXT-05 Lotes | INV-02, INV-03, INV-04, PRO-03 |
| EXT-06 Comprobantes | CLI-03, CLI-11, MOD-16, VEN-02 |
| EXT-07 Clientes comerciales | GCL-01, GCL-02, GCL-03 |
| EXT-08 Conformidad | PED-04, MOD-17 |

## Dependencias funcionales entre interfaces

Matriz derivada del grafo. A significa actualización compartida, no navegación
forzada. Su implementación real usa datos del servidor e invalidación/recarga
de consultas; no copiar el estado mutable global del prototipo.


| Origen | Operación | Destinos afectados | Consecuencia |
|---|---|---|---|
| ADM-03 | Registrar usuario | AUT-01, ADM-02 | Cuenta disponible. |
| ADM-03 | Cambiar permisos/desactivar | ADM-01, AUT-01, SIS-02, SIS-03 | Acceso actualizado. |
| SED-02 | Registrar sede | MOD-14, INV-01 | Sede disponible. |
| SED-03 | Cambiar cobertura | CLI-03, PED-03 | Nuevas condiciones. |
| CLI-10 | Registrar dirección | CLI-09, CLI-03 | Dirección utilizable si cobertura. |
| GCL-02 | Registrar cliente | GCL-01, PED-03 | Cliente disponible. |
| CAT-02 | Crear producto | PUB-02, INV-01, PRO-01 | Catálogo, stock cero. |
| CAT-02 | Cambiar precio | PUB-01, PUB-02, PUB-03, CLI-02, VEN-01 | Precio vigente, no histórico. |
| CAT-01 | Desactivar producto | PUB-01, PUB-02, CLI-02, VEN-01 | Bloquear nuevas operaciones. |
| CAT-05 | Configurar pack | PUB-03, CLI-02, INV-02, VEN-01 | Composición/disponibilidad. |
| CAT-07 | Activar promoción | PUB-01, PUB-02, PUB-03, CLI-02, VEN-01 | Precio promocional. |
| CAT-08 | Finalizar promoción | PUB-02, CLI-02, VEN-01 | Restaurar precio vigente. |
| PUB-01/02/03 | Añadir válido | PUB-01, PUB-02, CLI-02, SIS-01 | Cantidad, total, contador y verde. |
| PUB-01/02/03 | Añadir inválido | SIS-04 | Aviso, sin nueva adición. |
| MOD-08 | Cambiar modalidad | origen, CLI-02 | Revalidar, añadir solo si válido. |
| CLI-02 | Disminuir parcialmente | PUB-01, PUB-02 | Mantener verde. |
| CLI-02 | Eliminar/vaciar | PUB-01, PUB-02 | Restaurar fondo correspondiente. |
| INV-03 | Entrada | INV-01, PUB-02, CLI-02, VEN-01, PRO-02 | Stock aumenta. |
| INV-04 | Salida/merma | INV-01, PUB-02, CLI-02, VEN-01, PRO-02, REP-03 | Stock disminuye, merma si procede. |
| CLI-03 | Confirmar inmediato | PED-01, INV-01, CLI-05, PUB-01/02, CLI-02 | Reserva, carrito limpio. |
| CLI-03 | Confirmar futuro | PED-01, PRO-01, CLI-05, PUB-01/02, CLI-02 | Necesidad futura, carrito limpio. |
| PED-03 | Pedido asistido | PED-01, INV-01 o PRO-01 | Confirmación automática. |
| CLI-08 | Solicitar cambio | PED-01, PED-02, PED-04 | Solicitud visible. |
| MOD-17 | Aceptar cambio | PED-02, CLI-06, INV-01 o PRO-01 | Aplicar cambio revalidado. |
| MOD-06 | Solicitar cancelación | PED-01, PED-02 | Solicitud visible. |
| PRO-06 | Parámetros | PRO-02 | Configuración actualizada. |
| PRO-02 | Recomendar | PRO-01, PRO-07 | Cálculo visible. |
| PRO-02 | Aprobar | PRO-01, PRO-03 | Plan autorizado. |
| PRO-03 | Comercial | INV-01, PUB-02, REP-03 | Aumenta stock apto. |
| PRO-03 | Futura | PED-02, PRO-01, REP-03 | Aumenta asignación exclusiva. |
| PRO-05 | Merma comercial | INV-01, REP-03 | Ajuste sin duplicación. |
| PRO-05 | Merma futura | PED-02, PRO-01 | Pendiente recalculado. |
| PED-02 | Cambio estado | CLI-06, PED-01 | Seguimiento. |
| MOD-12 | Cancelar inmediato | INV-01, CLI-06, PED-01 | Reserva liberada. |
| MOD-12 | Cancelar futuro | PRO-01, CLI-06, PED-01 | Retirar necesidad pendiente. |
| VEN-02 | Venta directa | INV-01, PUB-02, VEN-03, REP-02, PRO-02 | Consumo e ingreso. |
| VEN-02 | Venta pedido inmediato | PED-02, INV-01, CLI-06, REP-02 | Entrega, reserva consumida. |
| VEN-02 | Venta pedido futuro | PED-02, PRO-01, CLI-06, REP-02 | Entrega sin stock comercial. |
| VEN-02 | Consumir promoción | CAT-08, REP-02 | Resultados promocionales. |
| VEN-02 | Generar comprobante | CLI-11, VEN-04 | Documento disponible. |
| VEN-05 | Anular | VEN-03, REP-02, INV-01 si corresponde | Reversión trazable. |
| MOD-14 | Cambiar sede | PUB-02, CLI-02 o ADM-01 | Contexto actualizado. |
| MOD-02 | Cambiar experiencia | Menús y nodos protegidos | Permisos activos cambian sin modificar rol. |

## Mapa global de referencia

Conserva los 82 identificadores originales para trazabilidad. DEM-01 es solo
pruebas y sus aristas no se exponen como navegación de producción.
El catálogo es dueño de las conexiones; actualizar este mapa derivado cuando
cambien. Las representaciones de pantalla/modal/estado no crean rutas obligatorias.


```text
PANADERÍA BARRIOS
├─ Público: PUB-01 → PUB-02 → PUB-03
│  ├─ MOD-14 Sede
│  ├─ CLI-02 Carrito
│  └─ AUT-01 → AUT-02 / AUT-03 → MOD-04 → AUT-04
│     └─ MOD-02 Selección de experiencia (trabajadores)
├─ Cliente: CLI-01
│  ├─ PUB-02 Catálogo → PUB-03 Detalle
│  ├─ CLI-02 Carrito → CLI-03 Configuración → CLI-04 Confirmado
│  │  ├─ MOD-08 Cambiar modalidad / vaciar
│  │  ├─ MOD-05 Precio/promoción
│  │  └─ CLI-09 Dirección → CLI-10 Formulario
│  ├─ CLI-05 Mis pedidos → CLI-06 Detalle
│  │  ├─ CLI-08 Solicitar modificación
│  │  ├─ MOD-06 Solicitar cancelación
│  │  ├─ MOD-17 Conformidad
│  │  └─ VEN-04 Constancia propia → MOD-16 Comprobante
│  ├─ CLI-07 Perfil → MOD-04 / MOD-07
│  ├─ CLI-09 Direcciones → CLI-10
│  └─ CLI-11 Comprobantes → MOD-16
└─ Trabajo: ADM-01
   ├─ ADM-02 Usuarios → ADM-03
   ├─ CAT-01 Productos → CAT-02 / CAT-03 → MOD-09
   │  ├─ CAT-04 Consulta
   │  ├─ CAT-05 Packs
   │  └─ CAT-06 Promociones → CAT-07 / CAT-08
   ├─ SED-01 Sedes → SED-02 / SED-03 → MOD-15
   ├─ INV-01 Inventario → INV-02 / INV-03 / INV-04 / INV-05
   ├─ PRO-01 Hoja de producción
   │  ├─ PRO-02 Recomendación y aprobación
   │  ├─ PRO-03 Registrar
   │  ├─ PRO-04 Historial
   │  ├─ PRO-05 Merma
   │  ├─ PRO-06 Parámetros
   │  └─ PRO-07 Gráficos
   ├─ GCL-01 Clientes → GCL-02 / GCL-03
   ├─ PED-01 Pedidos → PED-02 / PED-03 / PED-04
   │  ├─ MOD-10 Incidencia
   │  ├─ MOD-12 Cancelación/rechazo
   │  └─ VEN-02 Entrega/cobro
   ├─ VEN-01 Nueva venta → VEN-02 → VEN-04 → VEN-05
   │  └─ VEN-03 Historial → VEN-04
   └─ REP-01 Reportes → REP-02 / REP-03 / REP-04

Transversales: MOD-03 Cuenta, MOD-08 Confirmación, MOD-11 Histórico,
MOD-13 Borrador, MOD-14 Sede, SIS-01 Éxito, SIS-02 Acceso restringido,
SIS-03 Sesión, SIS-04 Error, SIS-05 Resultado incierto, DEM-01 Demostración.
```

El árbol representa navegación principal, no elimina las conexiones cruzadas, alternativas, retornos y excepciones especificados en cada nodo.

### 26.1. Flujo de adición al carrito

```text
PUB-01 / PUB-02 / PUB-03 (y destacados reutilizados)
  → Añadir
  → ¿Modalidad incompatible con carrito no vacío?
     ├─ Sí → MOD-08 Cambiar modalidad
     │       ├─ Cancelar → origen, carrito intacto, sin éxito
     │       └─ Cambiar y agregar → validaciones
     └─ No → validaciones
  → ¿Selección válida?
     ├─ No → no añadir unidades, mantener pertenencias previas,
     │       SIS-04 aviso de error, permanecer origen
     └─ Sí → actualizar carrito, cantidades, contador, importes,
             tarjeta verde pastel, SIS-01 aviso verde de 4500 ms,
             permanecer origen
```

### 26.2. Estados visuales de tarjeta

```text
Normal (cantidad = 0) → adición válida → Incluido (cantidad > 0)
Incluido → añadir más / disminución parcial / rechazo de nueva adición /
           navegar / buscar / filtrar / redimensionar → Incluido
Incluido → retirar totalmente / vaciar / confirmar y limpiar carrito → Normal
Normal → adición rechazada → Normal
```

### 26.3. Ciclo de pedido y entrega

```text
CLI-02 → CLI-03 → validación → CLI-04 Confirmado automáticamente
                              ├─ Inmediato: reservar stock comercial
                              └─ Futuro: necesidad de producción separada
PED-01 → PED-02 → En preparación → ¿Unidades aptas completas?
                                   ├─ No → MOD-10 → reposición / cambio / cancelación
                                   └─ Sí → recojo: Listo para recoger
                                            delivery: Listo para enviar → En camino
                                         → VEN-02 Cobro y entrega → VEN-04
                                         → Entregado + comprobante + reportes
Desde estado compatible → MOD-12 → Cancelado + consecuencias según modalidad
```

### 26.4. Ciclo producción y promoción

```text
Historial + demanda + stock apto + pedidos futuros + costos/capacidad
 → PRO-02 calcular recomendación → aceptar o modificar con motivo
 → MOD-08 aprobar → PRO-01 plan → PRO-03 registrar → PRO-04 historial
     ├─ Comercial apta → INV-01 → catálogo / venta
     ├─ Futura apta → PED-02 (sin stock comercial)
     └─ Rechazo/merma → PRO-05 → incidencia o corrección
PRO-07 gráficos ↔ PRO-02 / PRO-01 / PRO-04
Excedente o lote apto próximo a caducar → CAT-07 configurar promoción
 → validar → CAT-08 activa → catálogo/carrito/ventas → REP-02
```

## Impacto antes de cambiar

Revisar nodos de origen, destinos, efectos A, permisos y retornos. Cambios de
producto/precio afectan catálogo, carrito, cotización, venta y promoción, pero
no reescriben historia. Cambios de lote afectan reservas/pedidos/producción;
cambios de rol o sede afectan consultas y sesiones; cambios de contrato afectan
web y ambos clientes Android. Registrar pruebas seleccionadas y resultados.

## Ejecución planificada y diseño inicial PB-02

[27 Plan de implementación](27_plan_implementacion.md) mantiene el inventario
PB-01 a PB-25, hitos H0 a H7 y las matrices requisito/regla/nodo → tarea →
prueba → hito, incluidas PROM y producción. Este archivo conserva trazabilidad
funcional del grafo; no duplica el estado de ejecución de las tareas.

Primera cadena diseñada: CTX-RF-08/09/10/13/15/22/23/32/33/34/35/38 →
CAT/PUB/CLI/PED/INV/VEN/SIS → PB-02, PB-07 a PB-11 → OpenAPI inicial y
modelo/matrices en 04/06/13/14/15 → TST-01/02/03/04/05/06/12/16 → H2/H3.
Es diseño, no cadena funcional verificada. Las variantes delivery/futuro,
solicitudes, promociones y producción se concretan antes de sus tareas y
reutilizan las invariantes, sin declararlas implementadas por estar enumeradas.

## Trazabilidad de ejecución

La matriz normativa completa de 27 conserva 40 RF/15 RNF/26 RN/82 referencias/45 ESC/16 TST y las dependencias PB-01–25. La matriz ejecutada de [evidencia](../docs/evidencia/cobertura_ejecucion.md) relaciona esas tareas con suites, artefactos y límites; una referencia asignada no significa prueba aprobada. [00](00_estado_actual.md) y [18](18_pruebas_criterios_aceptacion.md) son autoridad del estado efectivo. Se preservan MOD-01 eliminado y DEM-01 solo pruebas. Los recorridos implementados integran interfaz/API/SQL; las verificaciones parciales y externas pendientes se mantienen identificadas.
