# Imágenes del catálogo

## Estado actual — asignación genérica autorizada

El titular indicó cambiar todas por una imagen genérica de internet y corregir las correspondencias al final (DEC-22). Se asignaron imágenes a los **24 productos visibles**, incluidos los 20 del ejemplo y cuatro registros de prueba. Se reutilizaron 18 fotografías de [Pexels](https://www.pexels.com/license/), almacenadas en el bucket privado y servidas por la API pública de imágenes referenciadas. Los packs usan fotos genéricas; no se afirma composición exacta. Pan de yema usa panecillos genéricos con licencia identificada, no la referencia comercial sin licencia confirmada.

[Asignación por código, fuentes y licencia](asignacion-generica.json) · [Resultado efectivo](asignacion-resultado.json). Los demás campos del producto y la composición se compararon antes/después y permanecieron iguales; solo se modificaron imageId y versión. Fotografías descargadas y copia previa privada en `.development/product-images/`, excluida de Git. No se borraron imágenes anteriores ni se editaron pedidos, stock, cobros o cuentas.

La asignación usa el servidor y almacenamiento existentes: no requiere publicar código, reiniciar Render ni reconstruir APK. La corrección visual posterior se puede hacer en Administración → Productos → Editar → Imagen → Guardar producto. Las fuentes de la preselección que sigue son históricas; la asignación actual es la del JSON enlazado, no esa lista previa.

## Comprobación posterior

[Verificación pública](verificacion.json): **123 comprobaciones aprobadas**, cero errores JavaScript y cero respuestas fallidas de imágenes. Se cotejó SHA-256 de las 18 imágenes almacenadas con sus archivos descargados; se recorrieron los 24 productos en Centro/escritorio y Norte/móvil, ambas páginas de cada catálogo y un detalle por sede, con decodificación real y sin desborde horizontal. No acredita prueba APK ni correspondencia exacta de los productos.

[Captura de escritorio](catalogo-centro.png) · [Captura móvil](catalogo-norte.png). Ambas capturas fueron revisadas visualmente. Las imágenes genéricas ya aparecen en el servicio público; no fue necesario desplegar otro servidor.

## Preselección anterior — evidencia histórica

Consulta: 2026-12-06, America/Lima. Preselección solicitada; no se cambiaron productos, archivos remotos, código ni servicios. Fotografías de terceros referenciales, sin presentarlas como fotografías de Panadería Barrios.

El [catálogo público consultado](catalogo-consultado.json) contiene 24 registros: 20 productos del ejemplo (17 individuales y tres packs), más cuatro fixtures de prueba. Se localizaron 17 referencias individuales, 16 con licencia identificada en sus fichas y una sin reutilización confirmada. Los packs tienen fuentes de componentes, no una imagen final. No se descargaron archivos ni se aprobaron visualmente todos los originales. Dos fichas solo pudieron consultarse mediante resultados indexados; se señalan abajo.

[Datos estructurados](seleccion.json) · [CSV para revisión](seleccion.csv).

## Productos individuales

| Código / producto | Fuente / autor | Licencia identificada | Correspondencia y preparación pendiente |
|---|---|---|---|
| ALF-CLA — Alfajor | [Ver candidata](https://commons.wikimedia.org/wiki/File:Alfajor_Peru.jpg) — LWYang | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | Alfajores peruanos; encuadre ancho. Identificar como foto referencial y acreditar autor y recorte. |
| CAF-AME — Café americano | [Ver candidata](https://www.pexels.com/photo/cup-of-black-coffee-15920113/) — Maxim Chizhevsky | [Pexels](https://www.pexels.com/license/) | Café negro visto desde arriba; sin leche. Revisar recorte de la foto vertical. |
| CHO-CAL — Chocolate caliente | [Ver candidata](https://www.pexels.com/photo/cozy-ceramic-cup-of-hot-chocolate-36010230/) — azra melek | [Pexels](https://www.pexels.com/license/) | Chocolate en taza cerámica; evitar que el recorte elimine la taza. |
| PAN-CHI — Ciabatta | [Ver candidata](https://www.pexels.com/photo/close-up-shot-of-a-ciabatta-7630753/) — Marina Leonova | [Pexels](https://www.pexels.com/license/) | Ciabattas rústicas sobre fondo neutro, formato horizontal. |
| CRO-CLA — Croissant | [Ver candidata](https://www.pexels.com/photo/close-up-of-two-croissants-and-butter-on-a-plate-25747196/) — Nunun Dy | [Pexels](https://www.pexels.com/license/) | Dos croissants con mantequilla; centrar en la pieza y no sugerir acompañamientos incluidos. |
| EMP-POL — Empanada de pollo | [Ver candidata](https://commons.wikimedia.org/wiki/File:Empanada_de_pollo_El_Bosque_Yokohama_01.jpg) — KQuhen | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | La ficha identifica pollo, variante boliviana. Candidata condicionada a apariencia compatible; fuente encontrada en búsqueda, reapertura directa falló. |
| EMP-QUE — Empanada de queso | [Ver candidata](https://commons.wikimedia.org/wiki/File:Empanadas_de_queso.jpg) — E4024 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Empanadas fritas de queso; confirmar que esta presentación corresponda al producto del ejemplo antes de usar. |
| GAL-AVE — Galleta de avena | [Ver candidata](https://www.pexels.com/photo/cookies-on-baking-tray-14839145/) — Sarah Films | [Pexels](https://www.pexels.com/license/) | Galletas de avena en bandeja; escoger recorte con una pieza reconocible. |
| JUG-NAR — Jugo de naranja | [Ver candidata](https://www.pexels.com/photo/person-holding-glass-with-orange-juice-4443515/) — Polina Tankilevitch | [Pexels](https://www.pexels.com/license/) | Vaso de jugo con naranja, sostenido con una mano. Confirmar presentación y tamaño referenciales. |
| MUF-CHO — Muffin de chocolate | [Ver candidata](https://www.pexels.com/photo/close-up-of-chocolate-muffins-in-a-basket-8251003/) — Julia Filirovska | [Pexels](https://www.pexels.com/license/) | Muffins de chocolate, formato horizontal. Apto como fuente del montaje Pausa dulce. |
| PAN-YEM — Pan de yema | [Ver candidata](https://panificadoravictoria.com.pe/project/pan-de-yema/) — Panificadora Victoria (sitio; fotógrafo no identificado) | Sin licencia de reutilización confirmada | Referencia peruana localizada en búsqueda; reapertura directa no disponible. No descargar/publicar como propia; conseguir licencia o fotografía propia. Se descartaron referencias de Oaxaca por variedad distinta. |
| PAN-FRA — Pan francés | [Ver candidata](https://commons.wikimedia.org/wiki/File:Pan_franc%C3%A9s_Per%C3%BA.jpg) — MiguelAlanCS | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Cuatro panes franceses de Lima. La ficha pide crédito legible junto a la imagen; registrar cambios y licencia del recorte. Solicita comunicar el uso: no se contactó al autor. |
| PAN-INT — Pan integral | [Ver candidata](https://www.pexels.com/photo/artisan-whole-wheat-bread-on-rustic-paper-36353181/) — Sabine Freiberger | [Pexels](https://www.pexels.com/license/) | Pan integral artesanal; confirmar formato de pieza/porción respecto al catálogo antes de publicar. |
| PIZ-IND — Pizza individual | [Ver candidata](https://www.pexels.com/photo/close-up-photo-of-delicious-pizza-10577007/) — TUBARONES PHOTOGRAPHY | [Pexels](https://www.pexels.com/license/) | Mini pizzas con aceitunas y tomate. El catálogo no define ingredientes: confirmar o elegir otra variante; no modificar la receta basándose en la foto. |
| TOR-POR — Porción de torta | [Ver candidata](https://www.pexels.com/photo/cake-on-plate-19526787/) — Yulia Oliinychenko | [Pexels](https://www.pexels.com/license/) | Porción de torta por capas. El catálogo no define sabor ni relleno: es una candidata visual, pendiente de correspondencia. |
| KEK-VAIN — Queque de vainilla | [Ver candidata](https://www.pexels.com/photo/close-up-of-glazed-vanilla-pound-cake-30632225/) — Natalia Olivera | [Pexels](https://www.pexels.com/license/) | Queque de vainilla con glaseado. Confirmar glaseado; alternativa sin afirmación de sabor: https://commons.wikimedia.org/wiki/File:Pound_cake_1.jpg (Douglas Paul Perkins, CC BY 3.0). |
| ROL-CAN — Roll de canela | [Ver candidata](https://www.pexels.com/photo/delicious-homemade-cinnamon-roll-close-up-33626999/) — Anhelina Vasylyk | [Pexels](https://www.pexels.com/license/) | Roll de canela con espiral visible; revisar recorte de vertical a tarjeta horizontal. |

## Packs: composición exacta pendiente

No asignar fotografías genéricas de desayunos o canastas que añadan productos o cantidades. Estas son las composiciones actuales y las fuentes para preparar un montaje; no se ha creado ese montaje.

| Código / pack | Composición real | Fuentes encontradas |
|---|---|---|
| PACK-DES — Desayuno para compartir | 4 × Pan francés + 2 × Croissant + 1 × Café americano | [PAN-FRA](https://commons.wikimedia.org/wiki/File:Pan_franc%C3%A9s_Per%C3%BA.jpg); [CRO-CLA](https://www.pexels.com/photo/close-up-of-two-croissants-and-butter-on-a-plate-25747196/); [CAF-AME](https://www.pexels.com/photo/cup-of-black-coffee-15920113/) |
| PACK-FAM — La mesa familiar | 10 × Pan francés + 4 × Pan integral | [PAN-FRA](https://commons.wikimedia.org/wiki/File:Pan_franc%C3%A9s_Per%C3%BA.jpg); [PAN-INT](https://www.pexels.com/photo/artisan-whole-wheat-bread-on-rustic-paper-36353181/) |
| PACK-DUL — Pausa dulce | 2 × Muffin de chocolate + 2 × Galleta de avena | [MUF-CHO](https://www.pexels.com/photo/close-up-of-chocolate-muffins-in-a-basket-8251003/); [GAL-AVE](https://www.pexels.com/photo/cookies-on-baking-tray-14839145/) |

## Registros de prueba detectados

No representan productos comerciales identificables; no se inventa una fotografía para ellos ni se cambia su estado en esta búsqueda.

| Código | Registro |
|---|---|
| TST-90E1D165 | Prueba integrada 90e1d165 |
| TST-B206B275A | Prueba procesos b206b275A |
| TST-B206B275B | Prueba procesos b206b275B |
| TST-B206B275P | Prueba procesos b206b275P |

## Antes de incorporarlas

1. Revisar imagen original y correspondencia del producto, receta, presentación y tamaño; queque glaseado, pizza, torta y empanada frita requieren especial atención porque la descripción actual no especifica esas variantes.
2. Resolver pan de yema con foto propia o licencia de la referencia peruana; los resultados de pan de yema oaxaqueño corresponden a otra variedad. No se enviaron solicitudes ni se contactó a terceros.
3. Preparar tres montajes de packs respetando cantidades y licencias; mantener crédito visible junto a la imagen cuando la ficha lo solicita.
4. Descargar versiones elegidas desde la fuente, registrar créditos y cambios, comprimir (propuesta: WebP, unos 150–300 KB cuando la calidad lo permita) y revisar recortes a escritorio/móvil. El sistema admite PNG/JPEG/WebP hasta 5 MiB; eso no es un peso recomendado.
5. Cargar como administrador y guardar producto; verificar persistencia, catálogo/detalle/Capacitor, acceso público a la imagen y rechazo de cargas por empleado. Mantener los anteriores hasta validar la sustitución y decidir su limpieza.

La [licencia Pexels](https://www.pexels.com/license/) permite uso gratuito y adaptación sin crédito obligatorio, con restricciones, entre ellas no sugerir respaldo de personas o marcas. En Wikimedia aplica la licencia específica de cada archivo y su atribución; no todo Commons tiene las mismas condiciones. Son condiciones de las fuentes consultadas, no una aprobación de la adecuación visual de cada imagen.

Trazabilidad: CTX-RF-08/10/39, CAT-01/02/04 y PUB-01/02/03 → PB-07/PB-22 → revisión de correspondencia, archivos, recorte y permisos antes de publicar; no se declara una prueba funcional ejecutada por encontrar enlaces.
