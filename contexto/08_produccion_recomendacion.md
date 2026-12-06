# Producción, recomendación y evaluación

Fundamento: EX del grafo §7, con adaptación AC de cálculo real en servidor.
Esta es la definición normativa del método. La implementación actual se describe al final; la declaración inicial de ausencia correspondía a PB-02. No se acredita operación empresarial real
en el proyecto nuevo. No se necesita una API de inteligencia artificial.
El historial sintético es un fixture de pruebas, nunca evidencia de demanda real.

## Modelo de recomendación


### 7.1. Objetivo y método
Recomendar producción diaria equilibrando demanda, stock apto, faltantes, excedentes, mermas, costos, pedidos futuros y capacidad. Método híbrido: demanda empírica de históricos comparables + Newsvendor (periodo único) + ajuste por stock y planificación pendiente + compromisos futuros separados + restricción básica de capacidad. La recomendación no es una orden automática: administrador acepta o modifica y aprueba; empleado ejecuta.

### 7.2. Datos y preparación
Por producto, sede y fecha: ventas normales/promocionales, demanda observada, solicitudes no atendidas registradas, agotamientos, stock físico/reservado/bloqueado/apto, lotes próximos a vencer, producción realizada/pendiente, merma, pedidos inmediatos y futuros, día de semana, fecha especial, precio, costo, valor recuperable y tiempo de elaboración si existe. Para pruebas puede utilizarse un conjunto sintético de 56 días claramente identificado; la operación real requiere históricos reales y conserva el modo provisional cuando faltan. Priorizar mismo día de semana y condiciones comparables (promociones/horario); luego días recientes similares, historial general y, finalmente, referencia provisional manual. Procurar al menos cuatro observaciones. Excluir registros inválidos y duplicados. Agotamiento censura demanda: incorporar faltantes conocidos; si no existen, advertir limitación. Convertir packs en demanda de componentes, sin duplicarlos. Excluir pedidos futuros independientes, ventas anuladas y mermas. Contar un pedido inmediato una sola vez, no al confirmar y cobrar por separado.

### 7.3. Newsvendor
Variables: D = demanda comercial incierta pendiente; p = precio esperado; c = costo unitario; v = valor recuperable neto; Cu = p − c (costo por falta); Co = c − v (costo por exceso).

Fracción crítica = Cu / (Cu + Co). Si parámetros inválidos, informar y utilizar referencia provisional, no presentar resultado como óptimo. Ejemplo p=1, c=0.40, v=0.10 → Cu=0.60, Co=0.30, fracción 0.6667. Ordenar observaciones comparables, seleccionar cuantil empírico correspondiente y redondear a unidad comercial. Registrar método, muestra y parámetros; no asumir normalidad ni un incremento promocional ficticio. El objetivo de demanda pendiente debe excluir compromisos inmediatos ya cubiertos mediante reservas y considerar ventas ya realizadas en recálculos.

### 7.4. Cálculo operativo
- Stock apto utilizable: libre, no bloqueado y apto cuando se prevé atender demanda; no incluir reservas ni lotes que vencerán antes de utilizarse.
- Producción comercial adicional recomendada = max(0, objetivo comercial pendiente − stock apto disponible − producción comercial ya comprometida y pendiente para el periodo).
- Producción futura pendiente = suma por pedido futuro válido, no cancelado y programado en la sede/periodo, de max(0, cantidad requerida − cantidad apta ya preparada). Si se presenta como nueva producción adicional, no duplicar unidades futuras ya planificadas; distinguir carga pendiente y nuevo compromiso.
- Carga adicional total = comercial adicional + futura pendiente; ambas columnas permanecen separadas. Solo la producción comercial apta ingresa al stock normal.

Ejemplo: objetivo comercial pendiente 165; físico 50, reservado 15, bloqueado 0 → disponible 35. Sin producción pendiente previa, recomendar 130 comerciales. Pedidos futuros A=30 y B=20 aún sin preparar → 50 futuras. Total 180; únicamente las 130 comerciales aptas incrementan stock comercial.

### 7.5. Capacidad
Configurar minutos disponibles, tiempo por unidad/lote, límites razonables. Primero considerar compromisos futuros. Con información suficiente, minimizar suma de costos esperados de faltantes y sobrantes por producto sobre observaciones históricas, sujeto a capacidad restante, cantidades no negativas y enteras cuando corresponda. Una programación dinámica con un recurso y minutos discretizados es una opción a evaluar en el servicio de dominio; no exige un solucionador externo y debe medirse antes de fijar sus límites. Si faltan datos, indicar recomendación sin restricción. Si compromisos futuros superan capacidad, identificar pedidos, alertar y permitir reprogramar o gestionar incidencias; no cancelarlos automáticamente.

### 7.6. Aprobación y ejecución
Generar fecha, sede, producto, demanda, muestra, fracción, stock apto, recomendación comercial, futura, total, confianza cualitativa y explicación. Aceptar todo/individual, editar cantidad, comparar escenarios, regenerar o aprobar. Guardar recomendación original, cantidad aprobada, diferencia, motivo, responsable y fecha. Estados: Sin generar, Recomendado, En revisión, Aprobado, En ejecución, Completado, Modificado, Cancelado. Una regeneración no sustituye automáticamente el plan aprobado. Al registrar producción: total = apta + rechazada; cantidades no negativas, identificador único. Comercial: ingresa aptas, registra rechazo. Futura: aumenta solo unidades asignadas, excedentes no ingresan automáticamente al stock. Merma comercial descontar una sola vez; futura reducir aptas asignadas y recalcular pendientes.

### 7.7. Actualización intradiaria y excepciones
Recalcular con ventas realizadas, demanda restante, stock actual, producción realizada/pendiente, pedidos nuevos, mermas, campañas y capacidad restante. No recomendar unidades ya elaboradas; separar realizada, pendiente aprobada, adicional sugerida y total previsto. Cambios requieren aprobación. Historial insuficiente/producto nuevo: referencia manual experimental y baja confianza. Datos inconsistentes: excluir y advertir. Agotamientos frecuentes: ventas pueden subestimar demanda. Promoción sin historial: escenario manual explícito. Exceso: recomendar cero adicional cuando proceda y sugerir revisar promoción. Próxima caducidad: identificar unidades aptas en riesgo. Futuro cancelado: retirar necesidad pendiente, gestionar elaborado. Capacidad insuficiente: mostrar restricciones.

### 7.8. Confianza y evaluación
Alta: muestra suficiente, comparabilidad, costos e inventario coherentes; media: limitaciones parciales; baja: escasez de datos, agotamientos frecuentes, producto nuevo, promoción sin antecedentes o costos provisionales. Es un indicador cualitativo de suficiencia, no probabilidad calibrada. Comparar retrospectivamente promedio móvil, mediana y Newsvendor usando solo datos disponibles antes de la fecha evaluada. MAE y WAPE (denominador válido) para previsiones puntuales, faltantes, sobrantes, mermas, nivel de atención y costo de exceso/defecto para decisiones. No afirmar superioridad sin prueba con datos reales.

### 7.9. Visualizaciones
| Gráfico | Contenido |
|---|---|
| Líneas | Fecha vs demanda observada, producción habitual, futura y merma. |
| Barras agrupadas | Recomendado vs aprobado vs realizado por producto. |
| Barras apiladas | Carga comercial y futura separadas. |
| Barras divergentes | Excedente positivo y faltante negativo, merma diferenciada. |
| Histograma | Distribución de demanda, cuantil y objetivo. |
| Líneas/barras de escenarios | Conservador, recomendado, mayor disponibilidad: producción, costo, exceso, falta y capacidad. |

Filtros de sede, producto, fecha, periodo, tipo y series; comparación de métodos, acceso a tabla de datos. No donas, pasteles, circulares ni 3D decorativo. Unidades, ejes y leyendas claros; no sumar piezas, kg y litros sin conversión. Gráficos y datos accesibles en móvil.

## Implementación y controles — DT

Servicio de dominio determinista: entradas explícitas, reloj/fecha de corte,
unidades, configuración y versión del método. Separar selección de muestra,
cuantil, ajustes comerciales, necesidades futuras, asignación de capacidad y
presentación. Conservar sus entradas y explicar cualquier exclusión.

El cálculo no escribe inventario. Solo la ejecución aprobada produce registros
y consecuencias transaccionales. Calcular fuera de una transacción larga;
revalidar versiones y compromisos al aprobar o ejecutar.
Evitar que packs o futuras generen doble demanda. Las ventas observadas no
son demanda completa si hubo agotamiento.

La cantidad apta futura necesita trazabilidad temporal por producción/lote dedicado,
no solo un acumulado sin vencimiento. Un plan cancelado no elimina lo producido.
La capacidad de un recurso no representa una optimización industrial del horno.
Pendientes: PEN-06, PEN-08, PEN-09 y PEN-10 en
[decisiones](21_decisiones_restricciones_pendientes.md).

## Implementación actual — DT / evidencia acotada

Motor puro en apps/api/src/production/recommender.ts, ocho pruebas unitarias: jerarquía empírica con mínimo cuatro comparables, cuantil Newsvendor, censura/faltantes, referencia provisional, redondeo/paso y capacidad acotada; backtest sin datos futuros, MAE/WAPE (denominador cero => null). No afirma superioridad empírica con datos sintéticos.

Ventas inmediatas reconstruyen demanda neta por día/sede y componentes de packs una sola vez dentro de la transacción; anular excluye esa venta. Futuro no alimenta demanda comercial. Observaciones automáticas no sobrescriben un histórico manual revisado. Un día sin ventas no significa demanda cero: administración permite registrar cero medido/faltantes/agotamiento/promoción/procedencia con versión, auditoría y fecha pasada. APP_EXAMPLE mantiene marca sintética. La UI muestra entradas originales por producto y fuente; ventas solas no miden solicitudes no atendidas.

Capacidad incluye trabajo realizado (también rechazo), compromisos pendientes aprobados y futuros activos, sin recuperar minutos ya gastados por cancelar. Guarda minutesPerUnit en aprobación para no alterar planes históricos al cambiar configuración. Listados usan proyección compacta; detalle no descarga todas las observaciones, consultables por producto. Original/approved/ejecuciones se conservan separados. Comercial apta crea lote una sola vez; futura permanece asignada y completamente rechazada no exige lote ficticio. Incidencias/merma/replanificación y cancelación se prueban por API; ver resultados vigentes en 18.
