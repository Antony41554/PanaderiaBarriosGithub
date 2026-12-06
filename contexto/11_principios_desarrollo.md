# Principios, estándares y buenas prácticas

Fundamento: AC de criterios arquitectónicos; DT para ejecutar cambios mantenibles.
Esta guía aplica a código nuevo y refactorizaciones; no afirma que ya existan CI o pruebas.

## Antes de cambiar

Leer README y archivos dueños; identificar regla, nodos, datos, permisos,
transiciones, API y pruebas afectadas. Revisar primero código y configuración
existentes y preservar cambios del usuario. No reescribir un módulo funcional
solo para sustituir el estilo.

## Implementación

- TypeScript estricto y validación de entradas no confiables en servidor.
- Tipos/contratos compartidos cuando aporten; no exponer modelos privados ni
  asumir que un tipo TypeScript valida datos en tiempo de ejecución.
- Funciones y componentes con responsabilidad clara; nombres del glosario.
- Reglas comerciales centralizadas, pero validación pertinente en UI y servidor.
- Separar componentes visuales, estado de interfaz y consultas de datos.
- Usar operaciones decimales para dinero y cantidades; unidades explícitas.
- Mantener mensajes de usuario claros y errores técnicos estructurados.
- Consultas parametrizadas y paginación real donde aplique.
- Borradores son distintos de operaciones confirmadas o inciertas.
- Evitar cambios optimistas irreversibles en stock/cobro; reflejar confirmación del servidor.
- No almacenar credenciales en fuentes, fixtures públicos, frontend, APK o logs.
- Desactivar entidades con dependencias en lugar de romper historia.

SOLID, DRY, KISS y YAGNI se interpretan según
[arquitectura](10_arquitectura_patrones.md), no como reglas para crear más capas.

## Cambios de datos y dependencias

Migraciones versionadas, revisadas y probadas con datos representativos y sin
secretos. Probar adaptación MySQL a PostgreSQL antes de importar información.
Conservar lockfiles. Revisar vulnerabilidades, licencia y costo de cada servicio.
Actualizar comandos documentados cuando cambien los scripts reales.

## Revisión y comprobación

Aplicar formato, análisis estático, tipos y pruebas pertinentes. Probar las
reglas críticas con resultados observables, incluyendo fallos y concurrencia.
Una refactorización preserva resultados y efectos verificables.
No inventar porcentajes de cobertura ni pasar una prueba no ejecutada.
Las pruebas del algoritmo deben incluir valores conocidos y límites, no copiar
su implementación para repetir el mismo error.

## Definición de cambio terminado

Requisito cubierto, contratos consistentes, permisos efectivos, transacciones
correctas, estados y recuperación comprobados, interfaz accesible, evidencias
registradas y contexto actualizado. Una capacidad parcial se identifica como tal.
Una entrega comercial necesita además el cierre de
[infraestructura](17_infraestructura_despliegue.md) y
[pruebas](18_pruebas_criterios_aceptacion.md).
