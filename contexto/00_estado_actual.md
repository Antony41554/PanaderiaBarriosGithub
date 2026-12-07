# Estado actual y brecha con el objetivo

Fecha: 2026-12-06. Dueño de este archivo: estado y evidencia, no requisitos.
Fuentes: SRC-LOCAL, SRC-CHAT, SRC-UI, SRC-SQL; véase [procedencia](22_fuentes_precedencia.md).

## Estado vigente — aplicación local y servicio público, 2026-12-06

Existe aplicación ejecutable: React/NestJS/PostgreSQL, archivos privados, identidad propia, catálogo/carrito, clientes/direcciones, cuatro combinaciones de pedidos, caja/PDF, solicitudes/incidencias, promociones, recomendación/producción y reportes. Código en apps/api y apps/web; Android Capacitor y complemento Kotlin en apps/mobile/android y apps/android-native, servicios compartidos en apps/android-shared. El servidor local está en localhost:3000. No se identifica una interfaz aislada como proceso terminado.

La rama Neon dev-application tiene cuatro migraciones Prisma, 43 modelos/tablas, fixtures ficticios y 56 días sintéticos. La rama original no fue migrada; el SQL MySQL original se preserva. Bucket uploads privado con carga/lectura efectiva. Configuración privada en .env.development.local, accesos en .development/accesos.json; no publicarlos.

EV: build API/web y APK debug de ambos clientes; 21 pruebas API/dominio y 9 de cliente aprobadas. Respaldo cifrado/restauración temporal real: 96 comprobaciones, 43 tablas y un objeto. Comercio 57/57, procesos 46/46, identidad 19/19 con verificador Google doble y navegador 28/28; APK Kotlin 3 y Capacitor 1 instrumentadas. Los resultados vigentes se registran por ejecución en [evidencia](../docs/evidencia); los fallos se conservan como fallos y no se extrapolan a casos completos. Consultar [18](18_pruebas_criterios_aceptacion.md) y la matriz de ejecución.

Calidad parcial: DEC-18 fija un máximo de 10 s. Las 60 muestras API de catálogo (máximo 4777,36 ms) y la confirmación web de 6134 ms (n=1) quedan dentro del límite nuevo. Conservan sus resultados y discrepancias históricas frente a <3/<5 s. Faltan muestras completas de UI/confirmación/frío/público; CAL-02 no se declara integralmente aprobado.

EV comunicada por el titular (DEC-19): registro e ingreso con Google listos tras el paso manual. No es otra ejecución automatizada ni certifica Android/recuperación/origen público.

EV pública: https://panaderiabarrios.onrender.com está Live con corrección de catálogo (deploy dep-dcaupvnlk1mc73bluci0, commit 44b5b11, CI 47715250006 aprobada). El titular cargó el archivo privado y el agente inició el despliegue; no se mostraron secretos. Health/readiness y páginas públicas responden. [Pruebas públicas API](../docs/evidencia/deployment-smoke.json): 41/41, cuatro pedidos, producción futura dedicada, caja/PDF, idempotencia, propiedad, S3 privado y cookies/CSRF; fixture TST-PUB desactivado con historial conservado. GitHub y tres CI aprobadas: [despliegue](../docs/evidencia/deployment-progress.json).

[Rendimiento público](../docs/evidencia/performance-public.json): API catálogo activa, 30 muestras por concurrencia 1 y 5, máximos 271,57 y 610,68 ms, sin errores ni esperas >10 s. No mide interfaz, confirmación ni arranque frío. Dos intentos de navegador detectaron espera indefinida: la respuesta anónima 401 cancelaba consultas públicas. Corrección limita cancelación/borrado a consultas privadas; nueva prueba de regresión y nueve pruebas cliente aprobadas. Corrección desplegada y navegador repetido: 28/28 comprobaciones públicas, confirmación visible en 1135 ms (n=1). Los fallos originales se conservan en web-public/first-attempt.json y second-attempt.json.

Android release: ambos APK firmados con API pública, no depuración/backup/HTTP y sin ofuscación (DEC-21). [Verificación de artefactos](../docs/evidencia/android-release/build.json) y [resultado consolidado](../docs/evidencia/android-release/results.json): 3 pruebas Kotlin y 1 Capacitor aprobadas contra Render, hashes coincidentes. Se revisaron ambas capturas recuperadas. Los intentos R8, fallos de DNS/UID y ANR de System UI permanecen separados en incidents.json; no se modificaron los APK para recuperar capturas ni se repitieron cobros. adb root revocado y emulador detenido.

Google Cloud: origen público persistido y ambos clientes Android release creados con paquete/certificado autorizados; [configuración efectiva](../docs/evidencia/google-public-configuration.json). Falta comprobación interactiva del proveedor con cuenta de prueba del titular, por plataforma/recuperación. NV: teléfono/impresora físicos y evaluación con participantes; CAL-02 conserva límites de muestra/frío. La firma privada requiere copia independiente del titular; no se publica.

Caso ideal autorizado (DEC-17): horarios, capacidad y políticas ficticias no son acuerdos de una empresa real. PEN-17 no bloquea. La carga privada de Render ya no es pendiente. Quedan prueba interactiva Google por plataforma y las condiciones externas de calidad/custodia descritas. El titular autorizó el origen público y ambos clientes Android con la huella release: los tres cambios ya están guardados y comprobados en Google Cloud; falta prueba interactiva del proveedor. [Runbook](../docs/despliegue_recuperacion.md) y [manual](../docs/guia_operacion.md).

Auditoría pública de administrador y empleados — 1.4.5: [informe](../docs/evidencia/verificacion_roles.md), 234 comprobaciones API aprobadas; 63 UI aprobadas y dos fallidas por el mismo defecto de edición de clientes comerciales. Ambos empleados completaron pedido asistido/preparación/listo/cobro/entrega; los casos de límites por rol, experiencia, sede y revocación pasaron. QA-STAFF-01 permanece abierto: el formulario remite campos de lectura que la API estricta rechaza con 422. No se corrigió ni desplegó código en esta auditoría; PB-13/PB-25 no pueden considerar cerrada esa edición. No depende de configuración externa. Fixtures desactivados y operaciones ficticias conservadas; cuentas reales sin cambios.

Imágenes genéricas — 1.4.6/DEC-22: el titular solicitó asignarlas directamente y revisará la correspondencia después. [Resultado](../docs/imagenes/asignacion-resultado.json): 24 productos públicos visibles (20 del ejemplo y cuatro registros de prueba), 18 fotografías Pexels distintas almacenadas en uploads mediante la API y vinculadas con imageId. Se preservaron precios, descripciones, estados, pasos/mínimos y componentes; versiones incrementadas por la edición auditada. [Fuentes, comprobación pública y capturas](../docs/imagenes/README.md). No se usó la referencia de pan de yema sin licencia confirmada, ni se afirma receta/composición exacta por la imagen genérica. Cambio de datos efectivo sin recompilar/desplegar código ni reconstruir APK; no se vuelve a certificar Android por esta operación.

Corrección Capacitor — 1.4.7: [evidencia](../docs/evidencia/capacitor-images/README.md). La política CORP same-origin bloqueaba imágenes públicas desde el origen local del APK. El servicio público ya responde cross-origin solo para imágenes publicadas; vistas previas y demás recursos mantienen su protección. Fuente b717a07 y CI 47735309839 aprobada; 24 API/nueve web y build API aprobados. Un test JUnit real del catálogo paginado y detalle pasa sobre el mismo APK release c4357c4d; captura recuperada/revisada tras aviso System UI del laboratorio, informes originales preservados. No hace falta un APK nuevo; no se modificó su binario ni se atribuye esta ejecución a la versión antigua del backend 44b5b11.

Las secciones siguientes son evidencia histórica; sus afirmaciones de ausencia de código o servicios no describen la versión actual.

## Arranque PB-03 — evidencia histórica 1.2.0

Existe una primera base ejecutable en apps/api, apps/web y packages/contracts:
React/Vite + React Router/TanStack Query, API NestJS y Prisma 7 con adaptador pg.
Está construida y se arrancó localmente en http://localhost:3000. Inicio,
Productos (estado explícito pendiente) y Estado tienen navegación real.

Comprobaciones efectivas: HTML 200; /api/health 200; /api/readiness 503 con
database=connected y schema=pending; catálogo 503 explícito sin fingir productos;
API inexistente 404 JSON. La lectura PostgreSQL usa la conexión privada existente
sin DDL/semillas ni mostrar credenciales. No certifica transacciones comerciales.

Build y validación Prisma aprobados; 7 pruebas API (con doble de base declarado),
4 de cliente y 8 de navegador aprobadas. Siete anchos, ruta directa, foco de
teclado y ausencia de error JavaScript comprobados; capturas escritorio/móvil
inspeccionadas. [Evidencia de arranque](../docs/evidencia/pb03_arranque.md).

PEN-17 resuelto por aclaración del usuario: caso ideal de ejemplo, sin aprobación
académica previa. PB-03 es parcial: falta aplicar/probar migraciones en entorno
aislado y completar módulos del plan. Identidad/Google, catálogo comercial,
pedidos, inventario/ventas/producción/reportes y Android aún no están implementados.
No hay primer commit ni publicación GitHub/Render; no se modificaron servicios
externos. El servidor local se dejó en ejecución al cerrar esta entrega.

Lo que sigue recoge observaciones históricas; no sustituye este estado vigente.

## Evidencia histórica de la consolidación 1.0.0 — EV

| Artefacto | Observación comprobada | Límite de la conclusión |
|---|---|---|
| Proyecto nuevo | Existe carpeta Git local sin primer commit; HEAD no resuelve | No es una aplicación implementada |
| package.json | Solo declara @neon/config y @neon/env | No declara frontend, API ni ORM del producto |
| neon.ts | Auth desactivado; bucket uploads declarado privado | Configuración de infraestructura, no backend comercial |
| .env.local | Existe; no se publica ni se copia en esta documentación | Su existencia no demuestra que cada valor esté vigente |
| .codex/config.toml | Existe configuración MCP Neon | Carga y autorización dependen de la sesión del agente |
| Habilidades | Existen neon, neon-postgres y neon-object-storage en .agents/skills | No equivalen a módulos implementados |
| Prototipo HTML | Un script integrado; análisis estático sin fetch, XMLHttpRequest, WebSocket, localStorage, sessionStorage ni IndexedDB | No se repitieron aquí los 45 escenarios ni una auditoría visual completa |
| SQL v2.1 | 61 tablas y 19 vistas; dialecto MySQL/InnoDB | No es una migración PostgreSQL y no se ha certificado ejecutándolo |

En el prototipo hay funciones de carrito, pedidos, lotes, producción, cobro y
reportes sobre un estado de memoria. Esto es evidencia de una simulación
existente; no demuestra integridad multiusuario, autenticación real o persistencia.

## Verificaciones externas previas en esta conversación — EV histórica

| Servicio | Último resultado observado | Pendiente / advertencia |
|---|---|---|
| GitHub | Repositorio público Antony41554/PanaderiaBarriosGithub creado y comprobado vacío | No se subieron los archivos locales |
| Neon | Proyecto PanaderiaBarriosNeon, PostgreSQL 18, aws-us-east-1; diagnóstico de lectura correcto; bucket uploads privado | No se certificó un esquema comercial desplegado |
| Neon CLI | Versión 9.15.0; sesión autenticada; deploy terminó sin cambios remotos y sincronizó entorno | Revalidar cuando se use; no reinstalar ni rotar por defecto |
| Google Auth | Cliente web creado; localhost, localhost:5173 y localhost:3000 guardados; openid, correo y perfil guardados; externo en Prueba | No hay prueba de inicio de sesión con la aplicación; Android y publicación pública pendientes |
| Render | Formulario con Node, Virginia, Free y comandos previstos | Servicio no creado ni URL funcional; un formulario abierto no es configuración persistida |

Estas observaciones corresponden al 2026-12-06, antes de crear contexto/.
No se volvieron a consultar los servicios remotos durante esta consolidación.
Los estados externos cambian; verificar antes de publicar o afirmar disponibilidad.

## Objetivo — EX / AC

Aplicación web y Android que usa una API y PostgreSQL reales, aplica permisos
en servidor, preserva historial y satisface las reglas del grafo. Véanse
[alcance](01_proposito_alcance_objetivos.md), [stack](09_stack_dependencias.md)
y [pruebas](18_pruebas_criterios_aceptacion.md).

## Brecha registrada antes de PB-03 — evidencia histórica

- Faltan código de aplicación, esquema Prisma y migraciones. Existe un contrato
  OpenAPI inicial documental, todavía parcial y sin servidor implementado.
- Falta adaptar el SQL MySQL y comprobar restricciones y transacciones.
- Faltan autenticación integrada, sesiones, recuperación y permisos efectivos.
- Faltan procesos comerciales conectados, pruebas ejecutadas y métricas.
- Faltan APK, complemento Kotlin, firma y pruebas de integración Android.
- Faltan servicio Render, variables remotas, páginas públicas y verificación de despliegue.

Estado histórico de 1.1.0: preparación de infraestructura y especificación,
antes de comenzar código. Consultar el estado más reciente de PB-03 en esta entrega.

## Reinspección y ejecución documental del plan — 2026-12-06

Se repitió inspección local antes de esta entrega: main sin primer commit y
cero archivos registrados; no src/apps/prisma/test/tests/android. Dependencias
declaradas/instaladas @neon/config 1.14.17 y @neon/env 2.1.20; Node 24.18.0;
sin scripts npm. Java/javac encontrados; adb/Gradle no localizados en PATH,
sin concluir por ello que el SDK no exista. No se consultaron cuentas remotas.

Se incorporó [el plan PB-01 a PB-25](27_plan_implementacion.md), con tareas,
puertas, dependencias y matrices completas. PB-01 tiene incorporación y
verificación documental VPL-01; no es implementación funcional. PB-02 dispone de ER/diccionario inicial, auditoría
por objeto de 61 tablas/19 vistas, permisos, transiciones y OpenAPI del primer
recorrido en sus documentos responsables. No son Prisma/migraciones ejecutadas.

PB-02 es parcial en decisiones: PEN-04/05/07/13 conservan políticas abiertas;
PEN-14 tiene contrato inicial parcial y PEN-16 aún requiere migraciones/pruebas.
En esa entrega PB-03 a PB-25 no estaban iniciadas. Aclaración posterior DEC-17:
el usuario autoriza el caso ideal de ejemplo sin aprobación académica previa.

No se instalaron dependencias, ejecutaron migraciones, crearon cuentas, cambiaron
servicios externos ni publicaron commits. package.json/lock, neon.ts y .gitignore
conservan las huellas originales. Evidencia de validación documental en el
historial de [26](26_mantenimiento_contexto.md); ninguna prueba de aplicación
se declara ejecutada por esa validación.
