# Mantenimiento de la fuente central

Fundamento: AC del usuario. Esta carpeta debe evolucionar con el sistema.
La regla es documental y de revisión; no se afirma que exista automatización
que sincronice requisitos, código y documentación sin intervención.

## Responsabilidad y precedencia

Quien realiza un cambio mantiene sus documentos dueños y trazabilidad.
El responsable del producto resuelve políticas comerciales; el equipo técnico
resuelve detalles técnicos compatibles y documenta sus consecuencias.
Consultar [fuentes y precedencia](22_fuentes_precedencia.md) ante discrepancias.
Las instrucciones legítimas posteriores del usuario actualizan la línea base.

## Procedimiento para cada cambio

1. Leer README, estado actual, alcance y decisiones; después archivos afectados.
2. Identificar CTX-RF/RNF, RN, nodos, estados, contratos, datos y pruebas.
3. Comparar con implementación y evidencia. Clasificar nuevo requisito,
   corrección, refactorización o ampliación; distinguir EX/AC/DT/PV/EV/NV.
4. Resolver o registrar vacíos. No asumir una política que cambie cobros,
   permisos, reservas, historial, privacidad o compromisos.
5. Modificar la definición en su archivo dueño; enlazar desde los demás.
   Mantener identificadores estables y reservar los retirados.
6. Actualizar contrato ejecutable, migraciones, código, clientes y pruebas
   según impacto. Una refactorización no altera requisitos sin documentarlo.
7. Ejecutar comprobaciones pertinentes y registrar obtenido, fecha, versión,
   entorno y limitaciones. Actualizar 00 y 19 solo con evidencia.
8. Revisar consistencia cruzada y agregar entrada al historial de este archivo.

Los pendientes se cierran con decisión, motivo, responsable/fundamento,
archivos afectados y pruebas. No se resuelven por borrar la fila.
Continuar trabajo no dependiente cuando exista un bloqueo acotado.

## Puerta de revisión documental

- Índice enumera archivos y sus responsabilidades.
- Enlaces relativos, tablas y referencias son válidos.
- Los 82 identificadores originales están conservados: 81 de producto y DEM-01
  de pruebas; MOD-01 no se convierte en destino activo.
- RN-01–26 y ESC-01–45 conservan identidad y cobertura.
- Reglas, estados, permisos y contratos no se contradicen.
- El SQL candidato, los mocks y los formularios cloud no aparecen como producto operativo.
- Una medición antigua o verificación parcial no se generaliza.
- No hay contraseñas, cadenas de conexión, tokens, claves de firma o datos
  personales operativos en esta carpeta.
- Cambios normativos tienen pruebas/evidencia o un pendiente explícito.
- Material original se preserva; cambios de huella requieren revisar su impacto.

## Historial de contexto

| Fecha | Versión | Cambio | Evidencia |
|---|---|---|---|
| 2026-12-06 | 1.0.0 | Creación de fuente central, migración de lineamientos desde AGENTS, adaptación del grafo a producto real y registro de brechas | Auditoría estática local, fuentes y verificaciones previas declaradas |
| 2026-12-06 | 1.1.0 | Incorporación de 27_plan_implementacion.md e índice; PB-01 y base PB-02: Clientes como módulo dueño, ER/diccionario, auditoría 61 tablas/19 vistas, permisos/transiciones, seguridad y OpenAPI inicial. Resoluciones técnicas parciales y PEN abiertos registrados en 21; estado en 00; sin aplicación, instalaciones, migraciones ni cambios externos | VPL-01 documental: 25 tareas acíclicas, cobertura 40 CTX-RF/15 CTX-RNF/26 RN/82 nodos/45 ESC/16 TST; OpenAPI 21 operaciones/42 esquemas y 22 ejemplos de forma. Originales y cuatro configuraciones preservados; no son pruebas funcionales |
| 2026-12-06 | 1.2.0 | DEC-17 resuelve PEN-17: caso ideal sin aprobación previa; PB-03 inicia workspace React/NestJS/Prisma, diagnóstico real y UI responsive. Versiones/lockfile, scripts, CI preparada y evidencia; sin migración remota ni publicación | Build/Prisma validate; 7 API + 4 cliente + 8 navegador aprobadas; lectura PostgreSQL conectada/esquema pendiente. OpenAPI 22 operaciones/43 esquemas; fuentes originales preservadas. Detalle en docs/evidencia/pb03_arranque.md |
| 2026-12-06 | 1.3.0 | Continuación autorizada: rama aislada dev-application, tres migraciones PostgreSQL, fixtures identificados, identidad propia, permisos y procesos comerciales; demás módulos en desarrollo. ID OAuth público incorporado al entorno privado. Sin publicación | 39 comprobaciones HTTP con PostgreSQL real en docs/evidencia/commerce-results.json; navegador en curso conserva fallos. Google interactivo/Android/despliegue no verificados |

| 2026-12-06 | 1.4.0 | Implementación integral local, cuatro migraciones/43 modelos, dos APK debug, contratos generados, recuperación y manuales; actualización de documentos dueños, preservando historia y pendientes externos | Build web/API/Android; 21 API + 8 cliente; comercio 57/procesos 46/identidad 19 (doble Google)/web 28; APK 3+1; restauración 96 comprobaciones; resultados por suite en docs/evidencia, sin acreditar Google/publicación/firma release |

| 2026-12-06 | 1.4.1 | DEC-18 máximo de espera 10 s; DEC-19 registro/ingreso Google confirmados por el titular; DEC-20 autoriza publicación GitHub y Render sin pago. Revisión de muestras conservadas y pendientes por plataforma/origen | Mensajes explícitos del usuario; acceptance-update.json distingue revisión de resultados previos de nuevas pruebas; publicación efectiva se registrará al ejecutarse |

| 2026-12-06 | 1.4.2 | Publicación efectiva GitHub; primera CI aprobada. Servicio Render existente inspeccionado, variables públicas guardadas y archivo privado validado. Carga directa autorizada pendiente por permiso de la extensión; paso manual concreto, sin servicio público declarado operativo | de9ba01 / CI 47710624506; deployment-progress.json; sin secretos publicados ni servicios de pago |

| 2026-12-06 | 1.4.3 | Render Live tras carga privada por titular; pruebas ficticias públicas expresamente autorizadas, 41 API aprobadas y 60 muestras de catálogo. Fallo navegador conservado; corrección de cancelación de consultas públicas con prueba de regresión. Preparación de firma privada Android | deployment-progress.json, deployment-smoke.json, performance-public.json y web-public/; 9 pruebas cliente y build web aprobados; repetir web tras despliegue, no certificar OAuth/release por compilación |

| 2026-12-06 | 1.4.4 | Corrección del catálogo publicada/desplegada con CI; navegador público 28/28. Firma release preparada y verificada; dos fallos instrumentados R8 conservados, DEC-21 selecciona release sin ofuscación para probar ABI/artefacto entregado. Origen Google público y dos clientes Android guardados y comprobados tras autorización explícita | 44b5b11, CI 47715250006, deploy dep-dcaupvnlk1mc73bluci0; web-public/results.json, android-release/build.json, intentos instrumentados e incidents.json; google-public-configuration.json; release 3+1 contra Render aprobadas y capturas recuperadas/revisadas en results.json; proveedor interactivo pendiente |

| 2026-12-06 | 1.4.5 | Auditoría pública de administrador/empleados Centro/Norte y permisos mínimos; corrección documental de revocación ya implementada. Hallazgo QA-STAFF-01 de edición de clientes abierto, sin modificación de aplicación o despliegue | staff-api-results.json 234/234; staff-web/results.json 63 aprobadas y dos fallidas por 422 al editar cliente. Intentos previos conservados, fixtures desactivados, cuentas reales sin cambios; alcance y límites en verificacion_roles.md |

| 2026-12-06 | 1.4.6 | DEC-22 autoriza imágenes genéricas y revisión posterior del titular. Asignación efectiva por API a 24 productos visibles, con 18 fotografías almacenadas y sin cambios en los demás campos de producto | docs/imagenes/asignacion-resultado.json, fuentes/licencia en asignacion-generica.json; comprobación pública y capturas enlazadas desde docs/imagenes/README.md. Sin despliegue nuevo ni prueba APK atribuida a esta operación |

| 2026-12-06 | 1.4.7 | Corrige carga de imágenes públicas en Capacitor: CORP cross-origin acotada a catálogo publicado, privados aislados. Backend publicado b717a07, CI aprobada y comportamiento efectivo en Render; APK de aplicación sin cambios | 24 API/nueve web, build API, tres regresiones nuevas y un JUnit real sobre APK release original. Captura recuperada/revisada; intentos DOM/ANR conservados en docs/evidencia/capacitor-images; emulador sin root y detenido |

Al actualizar, añadir filas y precisar cambios materiales. No registrar una
aplicación como verificada sin sus pruebas. La versión 1.0.0 identifica esta
documentación, no una versión entregada del sistema.

## Reproducir la comprobación documental

Desde la raíz del repositorio ejecutar
`python scripts/validar_documentacion.py --require-originals --report docs/plan/validacion_documental.json`.
El [verificador](../scripts/validar_documentacion.py) revisa enlaces/anclajes,
índice/tablas, identificadores, dependencias/cobertura, referencias OpenAPI y
huellas de fuentes. Compara valores sensibles en memoria sin imprimirlos.
Con jsonschema disponible comprueba sintaxis JSON Schema 2020-12 y ejemplos
válidos/inválidos; no instala nada. Si no está disponible lo declara sin
presentar ejemplos como ejecutados. El [informe](../docs/plan/validacion_documental.json)
conserva alcance, conteos, errores y huellas de entradas publicables.

En un clon sin materiales originales, omitir --require-originals: informa
fuentes no locales; los requisitos se entienden desde contexto. La comprobación
no levanta aplicación, conecta cuentas, ejecuta SQL ni valida conformidad OAS
completa. Tampoco certifica políticas, seguridad o transacciones implementadas.
Estado vigente: consultar 00, 18 y los informes de evidencia. Los procesos locales están implementados con pruebas por recorrido; los hitos externos y calidad integral no se declaran completos. DEC-17:
no se requiere aprobación académica previa para desarrollar el caso ideal.

La ejecución 1.4.0 incluye hallazgos conservados: muestras de catálogo/confirmación fuera de meta, ANR/timeout de captura del laboratorio Android con recuperación visual posterior, y Google/release/despliegue pendientes. No se presenta la versión local como cierre final de calidad o disponibilidad pública.
