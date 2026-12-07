# Diseño de interfaz y experiencia de usuario

Fundamento: EX del grafo §§8–23 y SRC-SKILL; AC de React y sistema real.
Dueño: diseño e interacción transversal. El contenido y las conexiones por
referencia pertenecen al [catálogo](20_catalogo_interfaces.md); las reglas
comerciales a [07](07_reglas_negocio.md).

## Identidad y organización

Identidad artesanal contemporánea: crema/blanco cálido, marrón y dorado, con
sobriedad operativa. La paleta de ejemplo del SKILL es orientativa; los colores
expresamente fijados por RN-23 sí se conservan. Marca/títulos y texto operativo
con jerarquía clara, fuentes legibles y recursos propios o autorizados.
No inventar reseñas, fotografías del negocio, premios o cifras.

AC DEC-22: el titular autoriza imágenes genéricas de internet para todos los productos visibles y corregirá su correspondencia al final; la coincidencia exacta de presentación o composición de packs no es puerta previa de esta sustitución. Conservar fuentes/licencias y no presentarlas como fotografías propias del negocio. [Asignación efectiva y verificación](../docs/imagenes/README.md): fotografías almacenadas por la aplicación, no dependencias de hotlink en las tarjetas; recetas y cantidades permanecen iguales.

Experiencia comercial: descubrimiento y compra. Trabajo: precisión, rapidez,
tablas/listas escaneables y filtros. Misma marca y componentes, distinta densidad.
Organizar por tareas del usuario, sin nombres de tablas ni detalles internos.
Evitar adornos que ralenticen caja/inventario y controles decorativos sin acción.

## Componentes y estado

Sistema de tokens para color, tipografía, espacio, radio, foco y estados.
Reutilizar encabezado, navegación, tarjetas, tablas, formularios, avisos,
diálogos y gráficos. Distinguir estado del servidor, caché consultada y estado
visual. Carga, vacío, sin coincidencias, error, desactualizado, éxito y falta de
permiso tienen presentaciones distintas; no fabricar esperas.

Etiquetas visibles, obligatoriedad y unidades claras; errores específicos
junto al campo; conservar información válida. Modales con foco contenido,
retorno al disparador y Escape cuando sea compatible; fondo difuminado en los
casos definidos. Confirmar decisiones sensibles, no cada acción frecuente.
No cerrar una operación incierta como si fuera un borrador.

## Carrito — cumplimiento de RN-23–26

Su definición comercial e interacción exacta está en
[reglas](07_reglas_negocio.md). Pruebas visuales obligatorias:

- cantidad positiva en carrito determina fondo #E6F3E8 y borde #A7C9AD;
- adición válida muestra aviso verde dinámico durante 4500 ms, sin navegar,
  bloquear, oscurecer ni abrir MOD-01;
- disminuir parcialmente conserva pertenencia; eliminar/vaciar/confirmar limpia
  el resaltado pertinente;
- fallo no altera selección previa ni muestra éxito;
- MOD-08 Cambiar modalidad permanece y conserva su aceptación/cancelación.

El color no significa reserva. La fila roja identifica el artículo inválido
sin marcar los válidos. El cambio de precio se comunica y requiere aceptación
cuando corresponda al grafo.

## Responsive y navegación

| Ancho | Tratamiento objetivo |
|---|---|
| >=1200 px | Escritorio amplio; navegación comercial horizontal y laboral lateral |
| 768–1199 px | Tablet/escritorio compacto |
| <768 px | Reorganización móvil, no reducción de toda la página |

Cliente: Inicio, Productos, Carrito, Pedidos y Cuenta. Trabajo: Inicio, Pedidos,
Nuevo pedido, Productos y Clientes, con menú complementario autorizado.
Barra inferior con nombre accesible, activo y contador; no cubrir contenido.
Tablas pueden cambiar a tarjetas o desplazamiento localizado si conservan datos,
acciones y relaciones. Cambiar ancho conserva ruta, borradores, filtros y carrito.

## Accesibilidad — meta AC

WCAG 2.2 AA aplicable: contraste 4.5:1 para texto normal, 3:1 para texto grande
y componentes/gráficos necesarios según el criterio. Semántica, etiquetas,
teclado, foco visible/no oculto, alternativas de imágenes y mensajes dinámicos.
No depender solo de color, hover o gestos. Preferir objetivos táctiles cómodos
de 44 x 44 CSS px; comprobar los requisitos AA aplicables de tamaño/separación.

Probar 320, 360, 390, 768, 1024, 1366 y 1440 px, texto al 200%, reflujo y movimiento
reducido. Gráficos con tabla de datos, ejes, leyendas y unidades; no circulares,
donas ni 3D decorativo para producción. Un analizador automático no certifica
conformidad completa.

## Adaptación del SKILL

Se preservan sus principios de calidad y conservación funcional. Su restricción
de HTML único/sin framework corresponde al prototipo y fue sustituida por el
stack AC. Los recursos del producto podrán compilarse y servirse normalmente.
No hay obligación de operar comercialmente sin conexión ni permiso para simular
la disponibilidad de servicios externos.
