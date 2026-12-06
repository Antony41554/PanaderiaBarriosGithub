# Metodología, exigencias académicas y entregables

Fundamento: EX de SRC-CURSO y SRC-PLANTILLA; antecedentes SRC-WSDM,
SRC-WEB, SRC-ACT, SRC-LAB y SRC-AVANCE. La evidencia debe corresponder
a la implementación nueva, no a afirmaciones de un documento anterior.

## Metodología

Mantener WSDM por su orientación a usuarios y contexto del proyecto. El curso
permite OOHDM o metodología equivalente; justificar y mostrar correspondencia:

| Exigencia de curso/plantilla | Evidencia en WSDM/proyecto |
|---|---|
| Análisis y usuarios | Problema real, actores, necesidades, alcance, CTX-RF/RNF y matriz |
| Diseño conceptual | Conceptos, clases, entidades, relaciones e invariantes |
| Objetos de contenido | Atributos y enlaces de cada referencia del catálogo |
| Diseño navegacional | Recorridos, contextos, retornos y conexiones por experiencia |
| Interfaces abstractas | Wireframes/representaciones y correspondencia de acciones |
| Arquitectura | Módulos, responsabilidades, dependencias, web/Android/API/datos |
| Implementación | Código y migraciones reales sobre el stack vigente |
| Validación | Pruebas, resultados, métricas, usabilidad y correcciones |
| Despliegue | URL, APK/medio móvil y procedimiento reproducible |

El grafo ayuda a estos entregables pero no reemplaza diagrama de clases,
modelo entidad-relación, diccionario de datos, arquitectura ni aplicación.
La versión exacta de representaciones requeridas debe reflejar la metodología
justificada y la aceptación del docente.

## Caso de ejemplo y referencia académica — AC del usuario

El usuario aclaró que el desarrollo representa una situación ideal de ejemplo
y puede comenzar directamente, sin permisos ni aprobaciones docentes previas.
PEN-17 queda resuelto como restricción no aplicable al desarrollo; no se afirma
que exista una aprobación docente. Las exigencias del documento del curso se
conservan como referencia de organización, metodología y entregables, no como
puerta que impida programar o comprobar la aplicación local.

No presentar datos del ejemplo, entrevistas, integrantes o uso empresarial como
hechos reales. WSDM, pruebas y evidencias deben reflejar el software construido.
La aclaración no elimina controles de acceso del producto ni cuidado de secretos.

## Entregables

- Informe: introducción, problemática/evidencia, justificación, objetivos,
  alcance, actores, requisitos, reglas, metodología y modelos.
- Diseño conceptual, contenido, arquitectura, navegación, interfaces web/móvil.
- Tecnologías y versiones efectivas, módulos y responsabilidades, estructura
  del código, datos/relaciones/diccionario y seguridad aplicada.
- Casos de prueba con esperado/obtenido/estado, correcciones y resumen.
- Evaluación de funcionalidad, usabilidad, navegabilidad, accesibilidad,
  rendimiento, seguridad y mantenibilidad con método/meta/resultado.
- Aplicación web funcional, componente Android funcional integrado, API,
  PostgreSQL/esquema instalable y fuente.
- URL de ejecución, APK o medio móvil, credenciales de demostración controladas,
  instrucciones de instalación/ejecución y configuración sin secretos.
- Conclusiones sustentadas por objetivo, recomendaciones y referencias uniformes APA 7.

## Honestidad de evidencia

Los ejemplos de SUS, Lighthouse/WAVE, tiempos o cobertura de una plantilla no
son resultados. Los umbrales explícitos de Grupo WEB se conservan en
[RNF](03_requisitos_no_funcionales.md). Elegir instrumentos apropiados y
medir; una puntuación automática no certifica toda la calidad.
Actualizar menciones Java/MySQL/Thymeleaf por lo realmente construido.
Las 45 pruebas del grafo deben adaptarse a backend/Google/Android reales.
Datos sintéticos y mocks se identifican y no sustituyen integración final.
Registrar la discrepancia de la rúbrica en CON-12 y consultarla con docente.

## Entrega técnica actual

[Informe técnico](../docs/informe_tecnico.md), [manual de operación](../docs/guia_operacion.md), [despliegue/recuperación](../docs/despliegue_recuperacion.md) y [cobertura ejecutada](../docs/evidencia/cobertura_ejecucion.md) acompañan al código. Incluyen correspondencia WSDM, modelos, fuente de datos sintética, pruebas y límites. URL pública, Google real y APK release firmado siguen como puertas concretas, no como resultados.

No hay encuesta/participantes/SUS ni aprobación docente inventados. CON-12 mantiene diferencia entre total nominal de rúbrica y suma de componentes; no se corrige fingiendo criterio del docente. Las conclusiones deben limitarse al laboratorio y no reutilizar porcentajes de la plantilla.


Actualización posterior del titular (DEC-18/19/20, 2026-12-06): espera máxima aceptada 10 s; registro/ingreso Google confirmados manualmente por el usuario; publicación GitHub y despliegue Render sin pago autorizados. Estas decisiones sustituyen las restricciones/metas anteriores del ejemplo, conservadas como historia. No acreditan por sí solas OAuth Android/recuperación/origen público, firma release, despliegue ni CAL-02 integral. Resultados y pendientes vigentes en contexto/00, 03, 16, 18 y docs/evidencia/acceptance-update.json.
