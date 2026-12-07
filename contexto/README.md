# Contexto central de Panadería Barrios

Versión actual: 1.4.4. Versión inicial: 1.0.0. Fecha de consolidación: 2026-12-06.

Esta carpeta es la referencia operativa del proyecto para desarrollar, corregir,
refactorizar y ampliar el sistema. Describe el producto objetivo y distingue la
evidencia existente. No certifica que una función esté implementada.

El proyecto está dentro de PanaderiaBarriosGithub. Los materiales originales
permanecen fuera del repositorio; sus contenidos necesarios están consolidados
aquí. Sus ubicaciones y huellas se conservan en [fuentes](22_fuentes_precedencia.md).
Una copia del repositorio debe poder comprender el alcance sin necesitar esos
archivos externos. Los archivos originales se conservan como evidencia histórica.

## Cómo interpretar las afirmaciones

| Marca | Significado | Uso |
|---|---|---|
| EX | Requisito explícito del grafo o documento académico | Obligación funcional dentro del alcance vigente |
| AC | Decisión expresamente acordada con el usuario | Línea base, aunque todavía no exista implementación |
| DT | Criterio técnico derivado y justificado | Implementar de forma proporcional y registrar cambios relevantes |
| PV | Propuesta o política pendiente de validación | No convertir en regla comercial silenciosa |
| EV | Estado comprobado con evidencia indicada | Válido solo para el artefacto, alcance y fecha descritos |
| NV | Sin verificación suficiente | No presentar como operativo, probado o aprobado |

Las etiquetas pueden aplicarse a una sección completa. Los estados de
implementación son: no iniciado, parcial, implementado sin verificar, verificado
y sustituido. Tener una cuenta o un archivo no equivale a tener el sistema listo.

## Índice y responsabilidad de cada documento

| Archivo | Qué define y mantiene | Cuándo consultarlo |
|---|---|---|
| [00 Estado actual](00_estado_actual.md) | Evidencia local, antecedentes y brecha con el objetivo | Antes de estimar avance o afirmar que algo funciona |
| [01 Propósito y alcance](01_proposito_alcance_objetivos.md) | Problema, objetivos, inclusiones y exclusiones | Antes de agregar o retirar una capacidad |
| [02 Requisitos funcionales](02_requisitos_funcionales.md) | Inventario CTX-RF y cobertura por módulo | Al planificar una funcionalidad |
| [03 Requisitos no funcionales](03_requisitos_no_funcionales.md) | Cualidades verificables y sus condiciones | Al diseñar o evaluar calidad |
| [04 Usuarios y permisos](04_usuarios_roles_permisos.md) | Roles, contexto y autorización de operaciones | Al crear rutas, consultas o acciones protegidas |
| [05 Flujos](05_flujos_uso_funcionamiento.md) | Recorridos completos, alternativas y recuperación | Al conectar pantallas y casos de uso |
| [06 Estados](06_estados_transiciones.md) | Transiciones, guardas y consecuencias | Al modificar una operación o su ciclo de vida |
| [07 Reglas de negocio](07_reglas_negocio.md) | RN-01 a RN-26 y submodelo promocional | Al programar o corregir decisiones comerciales |
| [08 Producción](08_produccion_recomendacion.md) | Método, datos, aprobación, ejecución y evaluación | Al cambiar cálculos o compromisos productivos |
| [09 Stack](09_stack_dependencias.md) | Tecnologías elegidas, instaladas y pendientes | Antes de añadir dependencias o cambiar tecnología |
| [10 Arquitectura](10_arquitectura_patrones.md) | Módulos, límites y selección contextual de patrones | Al organizar responsabilidades y dependencias |
| [11 Desarrollo](11_principios_desarrollo.md) | Convenciones y prácticas de implementación | En cualquier cambio de código |
| [12 UI/UX](12_ui_ux.md) | Diseño, accesibilidad, interacción y adaptación | Al construir o alterar interfaces |
| [13 Datos](13_base_datos_integridad.md) | Modelo conceptual, transacciones y auditoría del SQL | Antes de modificar esquema o persistencia |
| [14 API](14_contratos_api.md) | Contratos objetivo, operaciones, errores y compatibilidad | Al integrar web, backend o Android |
| [15 Seguridad](15_seguridad_privacidad.md) | Identidad, sesiones, datos personales y secretos | Al manejar accesos, credenciales o información privada |
| [16 Operación y calidad técnica](16_rendimiento_escalabilidad_mantenibilidad.md) | Rendimiento, límites y evolución proporcional | Al optimizar o decidir escalado |
| [17 Infraestructura](17_infraestructura_despliegue.md) | Entornos, configuración externa, publicación y recuperación | Antes de desplegar o cambiar proveedores |
| [18 Pruebas](18_pruebas_criterios_aceptacion.md) | Los 45 escenarios adaptados, pruebas adicionales y cierre | Al verificar una entrega |
| [19 Trazabilidad](19_trazabilidad.md) | Cobertura de nodos, relaciones y cambios de alcance | Al analizar el impacto de un cambio |
| [20 Catálogo de interfaces](20_catalogo_interfaces.md) | Contenido, acciones y conexiones por identificador | Al implementar una pantalla, modal, panel o estado |
| [21 Decisiones y pendientes](21_decisiones_restricciones_pendientes.md) | Decisiones aceptadas, conflictos y políticas sin cerrar | Antes de asumir un comportamiento no definido |
| [22 Fuentes y precedencia](22_fuentes_precedencia.md) | Procedencia, huellas y resolución de discrepancias | Cuando dos materiales no coinciden |
| [23 Android](23_componente_movil.md) | Capacitor, complemento Kotlin y verificación real | Al desarrollar o distribuir las aplicaciones |
| [24 Metodología y entrega](24_metodologia_entregables.md) | WSDM, correspondencia académica y evidencias | Al preparar informe o sustentación |
| [25 Glosario](25_glosario.md) | Significado de términos compartidos | Para evitar interpretar distinto el mismo concepto |
| [26 Mantenimiento](26_mantenimiento_contexto.md) | Cómo actualizar esta fuente y revisar su coherencia | En toda modificación del comportamiento o tecnología |
| [27 Plan de implementación](27_plan_implementacion.md) | Tareas PB-01–25, hitos, puertas, dependencias y cobertura completa | Antes de ejecutar una etapa o declarar un hito cerrado |

## Lectura mínima y reglas de uso

1. Leer 00, 01 y 21; después los documentos especializados afectados.
2. Vincular el cambio con CTX-RF, CTX-RNF, RN, nodo, contrato y prueba.
3. Mantener una sola definición normativa de cada aspecto en su archivo dueño.
   Otros documentos la referencian; los resúmenes no crean reglas alternativas.
4. Registrar una política nueva como PV hasta resolverla; una decisión técnica
   rutinaria, reversible y compatible puede documentarse como DT sin bloquear
   trabajo independiente.
5. Actualizar contexto, implementación y evidencia en la misma entrega.
6. Aplicar [el procedimiento de mantenimiento](26_mantenimiento_contexto.md).

Los identificadores originales RN, ESC y nodos se conservan. CTX-RF y CTX-RNF
son el inventario consolidado y no sustituyen silenciosamente los códigos
homónimos de informes antiguos.

No hay credenciales ni datos personales operativos en esta carpeta. Los nombres
de variables de entorno son documentación; sus valores permanecen fuera de Git.
