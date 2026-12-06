# Instrucciones del proyecto Panadería Barrios

La fuente central de conocimiento, requisitos y lineamientos está en
[contexto/README.md](contexto/README.md). Leerla antes de desarrollar, modificar,
refactorizar o ampliar el sistema, junto con los documentos especializados afectados.

- Consultar primero estado actual, alcance y decisiones; distinguir requisito,
  acuerdo, criterio técnico, propuesta pendiente y evidencia verificada.
- Aplicar la arquitectura y selección contextual de patrones de
  [contexto/10_arquitectura_patrones.md](contexto/10_arquitectura_patrones.md).
  Las consideraciones anteriores de este AGENTS se consolidaron allí.
- Mantener trazabilidad entre reglas, permisos, interfaces, datos, estados,
  contratos y pruebas. Conservar identificadores y registrar cambios de alcance.
- Actualizar los documentos dueños y la evidencia en la misma entrega que cambia
  comportamiento, tecnología, datos o infraestructura. Seguir
  [contexto/26_mantenimiento_contexto.md](contexto/26_mantenimiento_contexto.md).
- Resolver detalles técnicos compatibles de forma proporcional; registrar políticas
  comerciales abiertas y no convertir propuestas en requisitos silenciosos.
- No presentar simulaciones, archivos SQL candidatos o formularios cloud como
  implementación verificada. Preservar los materiales originales.
- Mantener credenciales y datos operativos privados fuera de documentación, Git,
  clientes y logs. Usar las habilidades Neon instaladas al operar ese proveedor,
  sin habilitar servicios ajenos al stack solo por recomendaciones generales.

Los documentos especializados son dueños de sus definiciones. Este archivo
orienta su consulta y mantenimiento; no mantiene otra copia del diseño.
