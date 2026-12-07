# Rendimiento, escalabilidad y mantenibilidad

Fundamento: EX de SRC-WEB RNF-01–10 y curso; AC de presupuesto cero;
DT de medición y evolución proporcional.

## Metas heredadas y protocolo pendiente

Grupo WEB fijaba catálogo <3 s y confirmación <5 s. DEC-18 del usuario fija ahora un máximo de 10 s para ambos en el ejemplo; conservar las metas anteriores como antecedente,
además de adaptación a 360/1366 px (ampliada por el grafo).
Definir dispositivo, red, volumen, concurrencia, muestras y estadístico
de cumplimiento en PEN-10 antes de evaluar.

Registrar carga de interfaz, latencia API p50/p95, tiempo de consulta,
filas/bytes transferidos, costo del cálculo y arranque frío.
Medir entorno activo y suspensión/reanudación por separado; ambos se informan.
Una cuota gratuita o respuesta lenta no autoriza cambiar la meta ni ocultar
fallos. Las mediciones efectivas se describen al final; no existe compromiso de disponibilidad.

## Diseño inicial

Índices y paginación orientados a consultas reales; evitar N+1, columnas no
utilizadas, descarga masiva y agregación innecesaria en el cliente.
Procesar packs y FEFO de forma consistente y eficiente sin omitir validaciones.
Transacciones cortas, bloqueo estable y conexiones limitadas/pooling.
La conexión directa se reserva para migración/administración según herramienta.

Servir recursos compilados, imágenes optimizadas y caché HTTP pertinente;
invalidar por versión de recurso. No almacenar blobs en PostgreSQL por comodidad.
TanStack Query administra lecturas, no existencias ni permisos autoritativos.
No sondear artificialmente para mantener despierto un plan gratuito.

## Cálculo productivo

Versionar entradas/método, usar datos anteriores al corte y acotar la muestra.
Medir complejidad de programación dinámica: productos, alternativas y minutos
discretizados. Si no es viable con recursos disponibles, documentar algoritmo
factible, aproximación/limitaciones y aprobación; no anunciar óptimo sin prueba.
No bloquear el bucle de eventos del servidor con trabajo ilimitado. Un worker
u otra estrategia se justifica con mediciones, no se añade preventivamente.

## Escalabilidad proporcional

Monolito modular y PostgreSQL permiten empezar con pocas piezas y migrar
alojamiento. Sesiones, operaciones y tareas críticas no dependen solo de memoria
de una instancia. Escalado horizontal exige evaluar coordinación, sesiones,
conexiones y trabajos; no se considera implementado.
Redis, colas externas, microservicios y bases duplicadas requieren un problema
medido y un registro de decisión. La necesidad real determina su adopción.

## Mantenibilidad y observación

Contratos, límites, migraciones y pruebas registradas; seguimiento de errores
sin secretos; salud operativa y correlación. Actualización controlada de
dependencias y documentación. Elegir una optimización por evidencia,
verificar antes/después con la misma carga y conservar comportamiento.

## Protocolo inicial de laboratorio — PB-02, propuesta PEN-10

Antes de evaluar, congelar ficha con versión, entorno, hardware/OS/navegador/
WebView, red (latencia/ancho/baseline observados o throttling), fixture y volumen,
concurrencia y condición de caché/suspensión. No inventar equivalencia entre
un emulador y dispositivo real ni carga empresarial por un ensayo de laboratorio.

Propuesta: fixture base del documento 18; una sesión y cinco concurrentes;
al menos 30 observaciones por condición. Catálogo mide acción hasta datos y
controles utilizables; confirmar mide clic hasta resultado durable mostrado.
Además API/SQL, p50/p95/máximo, errores y bytes. Reportar cada incumplimiento
de <3 s / <5 s; promedios o percentiles no ocultan muestras fallidas. Arranque
frío separado del activo, ambos publicados. Pruebas adicionales de volumen
se registran como otra condición, sin sustituir la base después de ver resultados.

Para recomendación, fijar muestra máxima, productos, alternativas y minutos
discretizados después de perfilado acotado; registrar costo/tiempo y calidad de
aproximación si la capacidad obliga a ella. PEN-10 sigue parcial hasta completar
el entorno y límites efectivos; no hay rendimiento medido de aplicación todavía.

## Límites operativos efectivos — DT

Pool PostgreSQL máximo tres conexiones; conexión y consulta 15 s, idle 60 s; transacción 20 s y hasta tres reintentos de conflicto serializable. No aplicar reintento ciego de comandos HTTP. Históricos de producción se consultan por producto; lista/capacidad omiten el JSON original completo. Reportes 93 días/10 000 filas; catálogo derivado/precio hasta 500 candidatos; selección 30. Errores explícitos al exceder límites.

Ensayos de suites y respaldo se ejecutan secuencialmente para evitar contención del laboratorio. Estos límites no demuestran cumplir <3 s/<5 s. El protocolo frío/activo y público permanece separado; no sustituirlo por tiempo total del test. El gráfico ECharts carga diferida; el build informa chunks mayores de 500 KiB, una advertencia medible pendiente de presupuesto por dispositivo, no evidencia de caída.


## Ensayo API local ejecutado — parcial CAL-02

[Medición inicial](../docs/evidencia/performance-before.json): 30 muestras con una solicitud y 30 con cinco concurrentes, sin errores HTTP, pero 2 y 11 muestras respectivamente >=3 s. P95 4151.35/4532.74 ms; no cumple el umbral en esas condiciones. Mide respuesta API, no clic/interfaz utilizable ni confirmación. Red externa y actividad del host no controladas; no representa despliegue público frío. Se conservan las muestras, no se ocultan en promedios.

Se eliminaron lecturas redundantes de productos ya obtenidos y se paralelizaron dependencias independientes del catálogo. Se corrigió además evaluar todos los candidatos antes de filtrar/ordenar/paginar (hasta 500), con [nueve comprobaciones de regresión](../docs/evidencia/catalog-results.json). [Medición posterior](../docs/evidencia/performance-results.json) conserva la misma consulta/n/concurrencia; diferencias de host/red impiden atribuir causalidad solo a este ensayo. CAL-02 permanece parcial hasta medir UI/confirmación/frío en su entorno acordado.

Medición API posterior: p50 667.77/1660.62 ms; p95 2617.05/2763.18 ms; máximos 3709.59/4777.36 ms, una muestra >=3 s por condición y cero fallos HTTP. La reducción observada no convierte el criterio absoluto en aprobado. La API local consulta Neon remoto; repetir UI/confirmación/frío sobre el origen público antes de cerrar CAL-02.

Confirmación web medida: 6134 ms desde clic hasta Confirmado visible, una muestra de servidor activo con PostgreSQL remoto. Excede <5 s; no se aprueba CAL-02 ni se extrapola un percentil con n=1. Los 28 controles funcionales de navegador pasaron independientemente de este incumplimiento de rendimiento. Repetir protocolo completo en el despliegue público y corregir cualquier incumplimiento antes del cierre de calidad.


## Criterio aceptado posterior — DEC-18

Máximo 10 000 ms para catálogo y confirmación. Evaluación de muestras existentes: 60 API catálogo, todas ≤10 s (máximo 4777,36 ms); confirmación UI 6134 ms, n=1, dentro del límite. No se repitió ni alteró la medición para obtener esta evaluación. Los incumplimientos registrados antes correspondían a <3/<5 s y siguen como antecedente explícito. No equivalen a un fallo del criterio vigente.

[Revisión de aceptación](../docs/evidencia/acceptance-update.json) conserva procedencia/alcance. CAL-02 permanece parcial por UI/confirmación con muestra suficiente, arranque frío y despliegue público. No cambiar timeouts internos, sesiones ni transacciones por un cambio de umbral de calidad; un timeout de transporte mantiene SIS-05 y no autoriza repetir el cobro.

## Servicio público activo — ejecución 1.4.4

API catálogo: performance-public.json registra 30 muestras con concurrencia 1 y 30 con concurrencia 5. p95 235,23/590,23 ms, máximos 271,57/610,68 ms, sin errores ni >10 s. La red incluye equipo → Render → Neon; no es la latencia de consultas aisladas. Navegador público corregido: 28 comprobaciones funcionales aprobadas y confirmación visible en 1135 ms (n=1). Ambas mediciones cumplen DEC-18 en su alcance; no acreditan 30 observaciones UI ni frío.

Render muestra explícitamente que la reactivación gratuita puede tardar 50 s o más. Esto impide garantizar 10 s en frío con ese alojamiento; se mantiene separado del objetivo de servicio activo, sin contratar pago ni generar keepalive. Los primeros intentos fallidos de navegador y su corrección están conservados; no se borran para presentar disponibilidad perfecta.
