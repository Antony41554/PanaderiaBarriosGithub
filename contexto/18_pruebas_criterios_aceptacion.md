# Pruebas y criterios de aceptación

Actualización 1.4.5: [auditoría de administrador y empleados](../docs/evidencia/verificacion_roles.md), API pública 234/234; interfaz 63 aprobadas y dos fallidas por QA-STAFF-01 (edición de cliente devuelve 422, reproducido en Centro/Norte). Los recorridos de pedido asistido hasta entrega/cobro completaron en ambas sedes. El fallo funcional queda abierto; no aprobar edición de CTX-RF-21/PB-13 ni cierre PB-25 por las lecturas previas de módulos. Las tablas siguientes conservan escenarios normativos y las secciones de ejecuciones previas sus resultados históricos.

Fundamento: EX de los 45 escenarios del grafo y curso; DT de pruebas reales.
Los informes de ejecución vigentes y sus límites se enlazan al final. Las tablas conservan identidad/resultado esperado; Pendiente significa que el recorrido integral todavía no está certificado, aunque existan subcasos reales.

## Estrategia

- Unitarias de reglas, importes, packs, estados y recomendador, con casos límite.
- Integración con PostgreSQL real aislado: restricciones, transacciones,
  rollback, bloqueos/versiones e idempotencia.
- API: permisos, propiedad, versiones, errores y contratos.
- E2E web: recorridos, contexto, formularios y accesibilidad; Playwright más
  revisión manual donde corresponda.
- Android: instalación, sesión/Google, navegación, archivos y conectividad en
  medio Android especificado; no sustituirlo por emulación responsive.
- Operación: instalación/migración, despliegue, respaldo/restauración y secretos.
- Usabilidad y calidad: métodos/metas/mediciones reales según 03, 12, 16 y 24.

Fixtures y dobles pueden provocar fallos/controlar el reloj en pruebas
aisladas. No exponer DEM-01, reset de datos o autenticación ficticia en producción.
La integración final con Google y datos persistentes requiere pruebas reales.

## Datos de prueba de referencia

Derivados del grafo §30 y adaptados a pruebas aisladas: cuentas de un
administrador, dos empleados, tres clientes y una cuenta desactivada, con
sedes/permisos diferenciados e identidades verificadas o dobles identificados.
Las credenciales se generan/custodian para el entorno de prueba; no copiar
contraseñas del prototipo a producción.

Al menos dos sedes ficticias con horarios/cobertura distintos, 12–20 productos
variados, tres packs y seis promociones de tipos/estados diferentes.
Lotes aptos, próximos a caducar, bloqueados y reservados, con movimientos
coherentes. Historial sintético de 56 días para casos pertinentes del modelo,
agotamientos/faltantes conocidos, producción, merma y costos identificados.
Pedidos de las cuatro combinaciones y sus estados, solicitudes e incidencias;
ventas directas/asociadas/anuladas y medios diferentes.
No presentar sedes, demanda o personas ficticias como evidencia empresarial.

## Escenarios originales adaptados al producto

Se conservan ESC-01–45 y los resultados funcionales. Las referencias a DEM-01
se sustituyen por preparación de fixtures; la recuperación usa Google real
y los documentos se descargan como PDF informativo sin validez tributaria.
Los cambios entre cliente y trabajador requieren el contexto/cuenta correcto.
Una ruta aquí es un recorrido de prueba, no una nueva pantalla.

| ID | Recorrido / preparación | Resultado esperado | Resultado actual |
|---|---|---|---|
| ESC-01 | AUT-01 → AUT-02 → MOD-04 → AUT-02 → AUT-01 → CLI-01 | Registro y recuperación asociada. | Parcial: flujo con doble Google; OAuth real pendiente |
| ESC-02 | AUT-01 → MOD-02 → CLI-01 → PUB-02 | Administrador como cliente, sin permisos laborales. | Parcial; consultar matriz de ejecución y límites |
| ESC-03 | PUB-02 → CLI-02 → CLI-03 → CLI-04 → PED-01 → PED-02 → VEN-02 → VEN-04 | Inmediato recojo; reserva, entrega y cobro. | Parcial: UI hasta confirmar + API hasta cobro/PDF |
| ESC-04 | CLI-02 → CLI-03 → CLI-09 → CLI-03 → CLI-04 → PED-02 → En camino → VEN-02 | Inmediato delivery, entregado. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-05 | CLI-02 → CLI-03 → CLI-04 → PRO-01 → PRO-03 → PED-02 → VEN-02 | Futuro recojo, stock comercial intacto. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-06 | CLI-03 → CLI-04 → PRO-01 → PRO-03 → PED-02 → En camino → VEN-02 | Futuro delivery, producción independiente. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-07 | CLI-02 → fixture aislado baja stock → Continuar → CLI-02 rojo pastel → corregir → CLI-03 | Solo filas afectadas, no continuar con error. | Parcial; consultar matriz de ejecución y límites |
| ESC-08 | CLI-03 → dirección sin cobertura → cambiar dirección/sede o recojo | No confirmar delivery incompatible. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-09 | PUB-03/CLI-02 → cantidad inferior al mínimo → corregir | Validación y aviso. | Parcial; consultar matriz de ejecución y límites |
| ESC-10 | PUB-03 pack → CLI-02 → CLI-03 → CLI-04 | Reserva de componentes, no doble stock. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-11 | CAT-06 → CAT-07 → MOD-08 → CAT-08 → PUB-02 → CLI-02 | Promoción válida aplicada automáticamente. | Parcial; consultar matriz de ejecución y límites |
| ESC-12 | INV-02 → CAT-07 lote → CAT-08 → VEN-01 → VEN-02 | Venta promocional apta y cupo controlado. | Parcial; consultar matriz de ejecución y límites |
| ESC-13 | PRO-01 excedente → CAT-07 → CAT-08 | Promoción por exceso. | Parcial; consultar matriz de ejecución y límites |
| ESC-14 | CLI-02 → fixture aislado fin promoción → MOD-05 | Aceptar nuevo precio o modificar. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-15 | CAT-07 → superposición incompatible → corregir | Activación bloqueada hasta resolver. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-16 | CLI-03 boleta/DNI → CLI-04 → VEN-02 → MOD-16 | Solo DNI adicional, comprobante informativo PDF. | Parcial; consultar matriz de ejecución y límites |
| ESC-17 | CLI-03 factura/RUC → CLI-04 → VEN-02 → MOD-16 | Solo RUC adicional, comprobante informativo PDF. | Parcial; consultar matriz de ejecución y límites |
| ESC-18 | PRO-01 → PRO-02 calcular/explicar → MOD-08 → PRO-01 | Recomendación dinámica y plan aprobado. | Subcasos motor/API; UI integral pendiente |
| ESC-19 | PRO-02 editar cantidad/motivo → aprobar → PRO-01 | Original y ajuste conservados. | Subcasos motor/API; UI integral pendiente |
| ESC-20 | PRO-01 → PRO-07 → filtrar/comparar | Gráficos pertinentes y datos consultables. | Parcial; consultar matriz de ejecución y límites |
| ESC-21 | fixture aislado historial insuficiente → PRO-02 | Provisional y baja confianza. | Subcasos motor/API; UI integral pendiente |
| ESC-22 | PRO-02 capacidad insuficiente → pedidos afectados → revisar plan | Advertencia, no cancelar automáticamente. | Subcasos motor/API; UI integral pendiente |
| ESC-23 | PRO-01 → PRO-03 comercial → PRO-03 futuro → INV-01/PED-02 | Solo comercial aumenta inventario normal. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-24 | PRO-03 → PRO-05 merma futura → PED-02 → PRO-03 | Reponer pendiente sin tocar stock comercial. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-25 | PED-02 → MOD-12 → CLI-06 | Cancelación motivada y consecuencias. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-26 | CLI-08 → PED-04 → MOD-17 → CLI-06 | Conformidad y revalidación antes de cambio. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-27 | VEN-03 → VEN-04 → VEN-05 → MOD-08 → REP-02 | Anulación promocional al importe real. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-28 | AUT-03 → MOD-04 → AUT-04 → AUT-01 | Recuperación Google verificada. | Parcial: flujo con doble Google; OAuth real pendiente |
| ESC-29 | Interfaz protegida → fixture aislado → SIS-03 → AUT-01 → origen | Sesión recuperada, ruta revalidada. | Parcial; consultar matriz de ejecución y límites |
| ESC-30 | VEN-02 → SIS-05 → verificar → VEN-04 o reintento | No duplicar venta/cobro. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-31 | Escritorio → reducir ancho → misma interfaz móvil | Barra inferior y estado intacto. | Parcial: responsive/base y APK; falta recorrido completo |
| ESC-32 | AUT-01 → MOD-02 trabajo → MOD-02 cliente | Navegación móvil según experiencia. | Parcial: responsive/base y APK; falta recorrido completo |
| ESC-33 | CAT-08 → fixture aislado vencimiento → INV-02 → INV-04 | Lote no comercializable pese a promoción. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-34 | PUB-03 agotado → futuro → CLI-02 → CLI-03 → CLI-04 | Válido sin reservar stock comercial. | Subcasos API verificados; recorrido visual integral pendiente |
| ESC-35 | PUB-02 añadir válido → SIS-01 | Verde pastel, sin modal, contador actualizado. | Verificado en navegador local; ver web/results.json |
| ESC-36 | PUB-02 añadir más de producto existente | Incremento, verde permanece y aviso éxito. | Verificado en navegador local; ver web/results.json |
| ESC-37 | PUB-02 añadir inválido → SIS-04 | No añadir ni falso éxito; conservar resaltado previo. | Verificado en navegador local; ver web/results.json |
| ESC-38 | CLI-02 disminuir dejando cantidad positiva → PUB-02 | Verde permanece. | Verificado en navegador local; ver web/results.json |
| ESC-39 | CLI-02 eliminar completamente → PUB-02 | Fondo original. | Verificado en navegador local; ver web/results.json |
| ESC-40 | CLI-02 vaciar → MOD-08 confirmar → PUB-02 | Todas tarjetas normales. | Verificado en navegador local; ver web/results.json |
| ESC-41 | PUB-02 modalidad diferente → MOD-08 aceptar → validar | Añadir solo si válido; aviso correspondiente. | Verificado en navegador local; ver web/results.json |
| ESC-42 | PUB-02 modalidad diferente → MOD-08 cancelar | Carrito intacto, sin éxito. | Verificado en navegador local; ver web/results.json |
| ESC-43 | PUB-02 añadir → PUB-03 → CLI-02 → PUB-02 | Resaltado persiste por estado compartido. | Verificado en navegador local; ver web/results.json |
| ESC-44 | PUB-02 añadir → ancho móvil → carrito por icono → catálogo | Resaltado, contador y navegación conservados. | Verificado en navegador local; ver web/results.json |
| ESC-45 | PUB-02 añadir → CLI-02 → CLI-03 → CLI-04 → PUB-02 | Carrito limpiado, tarjetas originales. | Verificado en navegador local; ver web/results.json |

## Pruebas adicionales necesarias — DT

| ID | Caso verificable | Resultado exigido |
|---|---|---|
| TST-01 | Confirmar concurrentemente últimas unidades, cupos y reintentos con misma clave; perder respuesta tras commit | No sobreventa/cupo excedido ni duplicación; resultado recuperable; rollback completo al fallar |
| TST-02 | Entradas, salidas, rechazo, merma, bloqueo y reserva afectada; repetir solicitudes | Un movimiento efectivo por operación, saldo no negativo, incidencia trazable y aptitud efectiva |
| TST-03 | Varios packs y artículos comparten componentes; editar composición después | Demanda agregada correcta y snapshots históricos inalterados |
| TST-04 | Directa/inmediato/futuro, efectivo insuficiente/justo/con vuelto, externo no verificado, anulación repetida y devolución no apta | Solo cierre válido; importe real; consumo correcto; no reintegro indebido ni doble cobro |
| TST-05 | Acceso por ID/listado/exportación a recursos ajenos u otra sede, experiencia cliente de administrador, permisos revocados y último administrador | Acceso efectivamente restringido sin filtración ni elevación; no dejar sin administrador |
| TST-06 | Falla al producir PDF después de venta; repetir descarga e intentar documento ajeno | Venta única, documento regenerable y acceso controlado |
| TST-07 | Google inválido/no vinculado, token para otro cliente/expirado, recuperación usada o vencida, logout/desactivación | No recuperar ni autenticar indebidamente; vínculo/consumo único y revocación |
| TST-08 | Ventas/anulaciones en días diferentes, pedidos sin cobro, vacío y fallo de consulta | Reportes por evento correcto; sin doble ingreso ni error presentado como cero |
| TST-09 | Newsvendor con muestra/costos inválidos, agotamiento, packs, futuro, capacidad y backtest | Fallback explicado, sin duplicar ni usar información futura; métricas válidas |
| TST-10 | APK Capacitor y Kotlin frente a la misma API, Atrás, OAuth, documentos, pérdida y reanudación de red | Instalación/flujo real y datos consistentes; sin repetir efectos |
| TST-11 | Restaurar una copia en ambiente aislado y comprobar muestras de operaciones/archivos | Recuperación comprobada según política, sin exponer datos ni depender de una copia única |
| TST-12 | Instalar PostgreSQL desde cero y actualizar mediante migraciones con datos representativos | Restricciones/vistas/transacciones válidas; no ejecutar sintaxis MySQL |
| TST-13 | Revisar fuentes, bundles, APK, logs, historial y archivos publicables | Sin secretos, cadenas de conexión ni datos personales operativos publicados |
| TST-14 | Alta/desactivación de sede, categoría y producto con dependencias; cambiar precio; cantidades por unidad | Compromisos e históricos preservados, nuevo producto sin stock, validación coherente |
| TST-15 | Cliente comercial sin cuenta, vinculación posterior y cuenta laboral en experiencia cliente | Sin acceso automático ni duplicación de persona; pedido asistido con reglas comunes |
| TST-16 | Dos dispositivos con precio/stock/permiso anterior y cambios desde otro cliente | Lectura actualizable y revalidación autoritativa al operar; sin aceptar datos obsoletos |

## Aceptación transversal

- Cobertura de CTX-RF/RNF y catálogo, incluyendo errores y retornos; MOD-01
  ausente como destino; DEM-01 solo pruebas.
- Cuatro combinaciones inmediato/futuro y recojo/delivery comprobadas.
- RN-01–26 y submodelos conservados, estados y efectos consistentes.
- Aplicación persistente y autorización real, no sustituidas por simulación.
- Interacción de carrito exacta y responsive/teclado en 320,360,390,768,1024,1366,1440.
- Documentos informativos, PDF y privacidad/autorización verificadas.
- Tiempos <3 s catálogo y <5 s confirmación medidos con protocolo definido;
  arranque frío y limitaciones reportados.
- Móvil integrado, despliegue reproducible, respaldo y evidencia académica.

Cada ejecución registra caso, versión, fecha, entorno, datos de prueba,
esperado, obtenido, estado, evidencia sin secretos e incidencias/correcciones.
Un caso no ejecutado no es aprobado. Si una política sigue abierta, identificar
qué caso no puede cerrarse; no eliminarlo de cobertura.

## Evidencia de revisión documental de esta consolidación

Fecha 2026-12-06. Se comprobó índice/enlaces locales, correspondencia de
82 identificadores, 26 RN, 45 escenarios, 40 CTX-RF y 15 CTX-RNF,
referencias a pendientes/pruebas y ausencia de los valores sensibles locales
en los documentos. Se conservaron los originales y se revisaron tablas Markdown.
Esta evidencia valida la organización y cobertura documental; no ejecuta ni
aprueba la aplicación, el SQL, Google o Android. Repetir los controles pertinentes
cuando cambien los documentos.

## Verificaciones complementarias del plan — PB-02

No sustituyen ni renumeran ESC-01–45/TST-01–16. Los escenarios se subdividen
en subcasos cuando se incorporan variantes; aprobar un subcaso inmediato no
aprueba el mismo TST para futuro/promoción. Resultado funcional actual: consultar informes por suite y matriz de ejecución; no extrapolar un subcaso a todas sus variantes.

| ID | Criterio verificable | Evidencia exigida |
|---|---|---|
| VPL-01 | Documentación con enlaces/anclajes, índice, referencias, 25 tareas sin ciclos y matrices completas; OpenAPI inicial estructurado | Salida reproducible del validador documental; no prueba aplicación |
| CAL-01 | Responsive/accesibilidad, estados y navegación por teclado/foco en anchos requeridos | Analizador + revisión manual; lector en recorridos críticos; tablas de gráficos |
| CAL-02 | Catálogo <3 s y confirmación <5 s bajo protocolo previo; límites de cálculo y arranque frío/activo separados | Muestras, p50/p95/máximo/errores y entorno; no resultados inventados |
| CAL-03 | Usabilidad/navegabilidad en catálogo/pedido/caja/producción | Participantes, tareas, finalización, errores, pasos/tiempo y hallazgos |
| OPS-01 | Versión desplegada, salud/HTTPS/Google/archivos, venta/cuatro pedidos, reinicio/recuperación | Smoke sobre integración real con datos identificados y sin secretos |
| DOC-01 | Implementación, nodos/acciones/retornos/excepciones, contratos, datos y evidencias académicas corresponden | Matriz final revisada, APK/URL/manual/informe y conclusiones sustentadas |

El contrato PB-02 recibe ejemplos de esquema de decimales, documentos, errores,
versiones y peticiones inválidas. Validarlos comprueba forma/referencias, no
stock real, criptografía, autorización, disponibilidad ni transacciones. Las
pruebas comerciales requieren PostgreSQL real y servicios en su etapa.

## Evidencia PB-03 — 2026-12-06

Build/validación Prisma correctos. npm test: 7 pruebas API con doble de base
identificado y 4 de cliente aprobadas. Playwright: 8 aprobadas en siete anchos,
navegación/ruta directa/foco y API 404; capturas escritorio/móvil inspeccionadas.
Lectura real independiente confirmó conexión PostgreSQL y esquema pendiente.
[Evidencia y límites](../docs/evidencia/pb03_arranque.md).

Esto cubre subcomprobaciones iniciales de CAL-01/observabilidad/errores/secretos,
no aprueba ESC-01–45, TST-01–16 ni CAL completos. Falta identidad y negocio,
concurrencia, migraciones/restauración, Android y calidad integral. La validación
documental mantiene sus inventarios y no convierte estas 19 pruebas base en
casos comerciales ejecutados.


## Ejecución actual — evidencia real, 2026-12-06

[Comercio](../docs/evidencia/commerce-results.json), [procesos](../docs/evidencia/process-results.json), [identidad](../docs/evidencia/identity-results.json), [web](../docs/evidencia/web/results.json), [Android](../docs/evidencia/android/results.json) y [restauración](../docs/evidencia/restore-results.json) conservan comprobaciones y fallos actuales. [Matriz completa](../docs/evidencia/cobertura_ejecucion.md) relaciona requisito/regla/nodo → tarea → prueba → hito. Las secciones PB-02/PB-03 son históricas.

npm test: 21 API/dominio + 8 cliente aprobadas. Android: tres pruebas Kotlin y una Capacitor instrumentadas en API 37 con backend local real. Restauración: 96 comprobaciones/43 tablas/un objeto. No se presentan como todos los ESC/TST aprobados: proveedor Google real, firma release, URL pública, dispositivo/impresora físicos, participantes y calidad integral siguen sin ejecución suficiente. El doble Google solo verifica consumo de desafíos y flujos posteriores.

Las capturas Android iniciales mostraron ANR de System UI del emulador: no acreditan revisión visual ni anulan silenciosamente esa incidencia del laboratorio. Instrumentación y capturas son evidencias distintas. Actualizaciones de resultados deben reabrir el subcaso afectado, no borrar el fallo por un comentario.


Resultado de cierre local: comercio 57/57, procesos 46/46, identidad 19/19 (verificador Google TEST_DOUBLE), navegador cliente 28/28; ambos APK 3+1 instrumentadas. Base Playwright 8/8. Revisión posterior de sincronización de carrito y nuevas lecturas de trabajo requieren informes de la compilación más reciente; no asignar fecha/hash de una versión previa a un APK reconstruido.

Lecturas de gestión: [11 comprobaciones](../docs/evidencia/web/work-results.json) sobre diez módulos con contexto administrador/Trabajo/Centro, sin errores ni desborde. No certifican todas las mutaciones de los editores.

Repetición instrumentada posterior: ambos APK pasan sus pruebas y pantalla inicial visible sin ANR de System UI. Capturas actuales revisadas; el fallo inicial del laboratorio queda registrado como antecedente. No se generaliza esta revisión a todas las pantallas.

Catálogo: [nueve comprobaciones](../docs/evidencia/catalog-results.json) sobre filtros, precio final, paginación de más de 12 productos, packs, consulta por ID y ausencia de costos públicos. [Artefactos](../docs/evidencia/artifact-results.json): comparación de valores privados conocidos y patrones en web/APK debug descomprimidos; no sustituye auditoría de penetración. [Rendimiento](16_rendimiento_escalabilidad_mantenibilidad.md): resultados y límites, incluidos incumplimientos.

En la ejecución final se conserva un fallo de uiautomator al capturar Capacitor después de sus pruebas (las cuatro instrumentadas pasaron). Se recuperó la captura por screencap ADB y se revisaron ambas pantallas actuales sin ANR; resultado y límites en android/results.json. No se cambia el fallo automático por un aprobado ficticio.

Confirmación web medida: 6134 ms desde clic hasta Confirmado visible, una muestra de servidor activo con PostgreSQL remoto. Excede <5 s; no se aprueba CAL-02 ni se extrapola un percentil con n=1. Los 28 controles funcionales de navegador pasaron independientemente de este incumplimiento de rendimiento. Repetir protocolo completo en el despliegue público y corregir cualquier incumplimiento antes del cierre de calidad.


## Actualización de aceptación del titular — DEC-18/19/20

El máximo vigente de espera es 10 s (03/16), sustitución explícita de <3/<5 s para el ejemplo. Catálogo API (60 muestras) y confirmación UI (n=1) existentes cumplen este límite, sin modificar ni volver a fechar los JSON originales. La aceptación integral CAL-02 sigue parcial por alcance de muestra/frío/público. [Revisión](../docs/evidencia/acceptance-update.json).

El titular confirma registro e ingreso con Google listos. Se registra como evidencia manual comunicada (DEC-19), sin fabricar token, captura, cuenta ni ejecución del agente. No se extrapola a recuperación, a ambos APK o al nuevo origen público. DEC-20 autoriza GitHub/Render; las pruebas de ese despliegue se añadirán cuando existan resultados reales.

## Verificación pública y regresión de catálogo — 1.4.3

[API pública](../docs/evidencia/deployment-smoke.json): 41 comprobaciones aprobadas, cuatro combinaciones pedido, dedicación futura sin stock comercial, cierre/PDF, idempotencia, propietario, archivos y cookie/CSRF. Autorización explícita del titular para datos ficticios; producto TST-PUB desactivado, historial conservado. No hubo dinero real.

[Navegador público](../docs/evidencia/web-public/results.json) y [primer intento](../docs/evidencia/web-public/first-attempt.json) conservan fallos de carga. Causa identificada: cancelación indiscriminada de consultas al recibir 401 anónimo. query-privacy.test.ts verifica que una carga pública pendiente se completa y que desaparecen datos privados. Nueve pruebas cliente y build web aprobados; repetir navegador contra commit corregido antes de cerrar el subcaso. Las 60 muestras API activas de performance-public.json no acreditan UI ni frío/CAL-02 integral.

### Repetición pública sobre corrección — 1.4.4

Commit 44b5b11/CI 47715250006/Render dep-dcaupvnlk1mc73bluci0 Live. web-public/results.json: 28 controles aprobados, siete anchos, axe sin violaciones en los dos anchos auditados, carrito/modalidad/borrador/login/pedido/logout sin error JS. Confirmación 1135 ms n=1, criterio vigente 10 s; no acredita protocolo integral ni frío. Los dos fallos anteriores están separados, conservados y vinculados a la corrección de cancelación pública.

android-release/build.json verifica APK de aplicación y test con certificado release común, R8 y origen público. first-instrumentation-attempt.json conserva cierre antes de ejecutar casos por androidx.tracing.Trace. Regla de conservación acotada en consumer-rules.pro; recompilar y repetir para acreditar APK actual. El runner inyecta fixtures temporalmente en el directorio privado de la aplicación dentro del AVD aislado; producto no depurable. No declarar Google real por estas pruebas de identidad propia.

DEC-21: la instrumentación directa utiliza ABI de librerías compartidas que R8 cambia en el producto. Se elige release firmada sin ofuscación y se retiran reglas experimentales; mayor tamaño, mismas protecciones. La versión actual debe reconstruirse y verificarse con nuevos hashes antes de presentar pruebas release aprobadas. incidents.json y los dos intentos previos se conservan, sin convertir fallos previos en pases.

## Resultado release consolidado — 1.4.4

[Resultado actual](../docs/evidencia/android-release/results.json): tres pruebas Kotlin y una Capacitor aprobadas contra Render sobre los APK firmados sin ofuscación de build.json. Kotlin comprueba salud/catálogo, identidad propia/Keystore/contexto, cotización/pedido/idempotencia/entrega/cobro/PDF y UI de operaciones; Capacitor comprueba recursos web, puente sin bearer JS, cuenta y logout. Se conservaron los fallos de R8, los tres casos fallidos por red/UID del laboratorio y los avisos ANR de System UI. Los dos informes instrumentados y la recuperación visual tienen fechas/hashes propios; la consolidación no fabrica una sola ejecución limpia.

Ambas pantallas iniciales actuales fueron capturadas y revisadas sin ANR después de cerrar solo el aviso observado del emulador. No se repitieron cobros para recuperar imágenes. adb root revocado (uid 2000), fixtures retirados, emulador detenido. Google web público y dos clientes Android están configurados; proveedor interactivo/recuperación y dispositivo/impresora físicos conservan sus pruebas propias pendientes. No se aprueban todos los ESC/TST ni CAL-02 por estas cuatro pruebas.


## Imágenes genéricas públicas — 1.4.6

DEC-22 autoriza sustituir todas las imágenes visibles por genéricas; la correspondencia exacta queda para revisión del titular. [Asignación](../docs/imagenes/asignacion-resultado.json): 24 productos, 18 imágenes, campos comerciales y composición preservados. [Verificación pública](../docs/imagenes/verificacion.json): 123 comprobaciones aprobadas (hash/contenido de las 18 imágenes, catálogo completo Centro/escritorio y Norte/móvil, detalle de un producto por sede, sin imágenes fallidas ni errores JS). Capturas revisadas y límites en [índice de imágenes](../docs/imagenes/README.md). No hay nueva prueba APK, Google ni aprobación integral de CTX-RF-08/10/39. QA-STAFF-01 continúa abierto.


## Regresión de imágenes en APK Capacitor — 1.4.7

[Corrección y evidencia](../docs/evidencia/capacitor-images/README.md): CORP aislaba imágenes públicas del origen local del WebView. Antes: navegador con origen local bloqueó imagen real (NotSameOrigin); primer intento Android no concluyente por consulta DOM y se conserva. Después: tres regresiones HTTP nuevas, suite completa 24 API/nueve web y build API aprobados; CI 47735309839 sobre b717a07 aprobada. Un JUnit de catálogo paginado, decodificación y detalle pasa sobre el APK release distribuido sin modificar; se verifica igualdad del total recorrido con API. La captura fue recuperada/revisada tras cerrar solo el ANR observado de System UI del emulador. No es prueba Google, Kotlin ni teléfono físico. La batería general Capacitor filtra BridgeIntegrationTest; esta regresión de imágenes usa el ejecutor dedicado check-capacitor-images.mjs y no cambia sus supuestos debug.
