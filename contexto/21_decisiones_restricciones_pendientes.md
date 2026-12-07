# Decisiones, restricciones, contradicciones y pendientes

Dueño: aceptación de decisiones y estado de políticas abiertas. Cambiar una
decisión obliga a actualizar el documento especializado correspondiente.
La fecha inicial es 2026-12-06; no hay aprobaciones inventadas.

## Decisiones vigentes

| ID | Estado y fundamento | Decisión | Definición dueña |
|---|---|---|---|
| DEC-01 | AC usuario | Sistema real desde cero; comportamiento del grafo y experiencia del prototipo | 01,20 |
| DEC-02 | AC usuario | React/TypeScript, NestJS, PostgreSQL/Prisma y herramientas elegidas | 09 |
| DEC-03 | AC usuario | Monolito modular; evaluar contextual y justificadamente los once patrones/principios solicitados | 10 |
| DEC-04 | AC usuario | Misma API y datos para web, Capacitor y complemento Kotlin | 14,23 |
| DEC-05 | AC usuario | Autenticación del sistema en backend e integración Google; no adoptar Better Auth por defecto | 15 |
| DEC-06 | AC usuario | Neon PostgreSQL y Object Storage; uploads privado; demás servicios no seleccionados | 17 |
| DEC-07 | AC usuario | Financiamiento cero; alojamiento gratuito inicial de integración, sin prometer continuidad comercial | 17 |
| DEC-08 | EX grafo / AC usuario | Alcance fiscal/financiero limitado; cobro registrado y documento informativo | 01,07 |
| DEC-09 | AC usuario | GitHub público PanaderiaBarriosGithub; secretos siempre fuera de publicaciones | 15,17 |
| DEC-10 | AC usuario | contexto/ como referencia central mantenida y coherente | README,26 |
| DEC-11 | EX / AC | Preservar identificadores, reglas, excepciones e historial; sustituir simulaciones por servicios reales | 07,19,20 |
| DEC-12 | DT derivada de integridad | Validar procesos completos y coordinar efectos críticos mediante transacciones, versiones e idempotencia | 13,14,18 |
| DEC-13 | AC usuario, continuación del plan | Ejecutar el orden PB-01–25 y sus puertas; la autorización de trabajo no acredita políticas ni aprobación docente | 27,24 |
| DEC-14 | DT PB-02 | Workspace npm previsto, módulo Clientes dueño de contactos/direcciones y coordinación con unidad transaccional común | 10 |
| DEC-15 | DT PB-02 | UUID cadena, decimales exactos, UTC/agenda Lima, versiones separadas y bloqueo ordenado/SERIALIZABLE para comandos críticos | 13,14 |
| DEC-16 | DT PB-02 | Sesión opaca revocable; cookie web/CSRF y transporte nativo protegido; Argon2id sujeto a calibración | 15,23 |
| DEC-17 | AC aclaración posterior del usuario | Caso ideal de ejemplo; desarrollar y ejecutar directamente, sin aprobación docente ni permisos académicos previos. PEN-17 no bloquea | 01,24,27 |
| DEC-18 | AC instrucción posterior del usuario, 2026-12-06 | Máximo de espera aceptable: 10 s para catálogo y confirmación; sustituye <3/<5 s del antecedente, preservando mediciones y sin aprobar condiciones no medidas | 03,16,18 |
| DEC-19 | EV comunicada por el usuario, 2026-12-06 | Registro e ingreso con Google confirmados por el titular tras la verificación manual solicitada; no atribuirlo a una prueba automatizada ni extenderlo a Android/release/otro origen | 00,15,17,18 |
| DEC-20 | AC autorización explícita posterior, 2026-12-06 | Publicar código en GitHub y desplegar el ejemplo en Render con los servicios existentes, sin contratar servicios de pago; sustituye restricción previa de no publicar | 17,27 |
| DEC-21 | DT reversible, 1.4.4 | Release Android firmada sin ofuscación (minifyEnabled=false): R8 rompía ABI compartida con el APK instrumentado (Trace/Lambda/constructores). Priorizar probar exactamente el artefacto entregado, aceptar tamaño mayor; conservar firma, HTTPS, no depuración, backup desactivado y Keystore. No es requisito de seguridad ofuscar | 09,15,18,23 |
| DEC-22 | AC instrucción posterior del usuario, 2026-12-06 | Sustituir todas las imágenes de productos visibles por imágenes genéricas de internet; el titular corregirá las que no correspondan al final. Autoriza asignación efectiva, sin exigir foto exacta ni montaje de packs antes de cambiar. Conservar fuentes y licencias; no modifica recetas ni cantidades | 12; docs/imagenes |



Los números de archivo de la última columna se resuelven en el
[índice](README.md). Las decisiones DT no son aprobación de nuevas políticas comerciales.


## Discrepancias y tratamiento

| ID | Evidencia / conflicto | Tratamiento actual |
|---|---|---|
| CON-01 | SQL de MySQL frente a elección PostgreSQL 18 | Adaptar y probar; no ejecutar como migración PostgreSQL |
| CON-02 | Documentos anteriores usan Java/Spring/Thymeleaf/MySQL | Históricos; el informe debe reflejar el stack AC real |
| CON-03 | Grafo/SKILL piden HTML único y memoria frente a sistema real | Restricción del prototipo sustituida por DEC-01/02; conservar UX |
| CON-04 | 82 nodos incluye DEM-01 | 81 referencias funcionales de producto y una referencia exclusiva de pruebas |
| CON-05 | Verificación Google ficticia frente a recuperación real | Proveedor y servidor verifican; identidad escrita no acredita propiedad |
| CON-06 | RN-20 coordina comprobante con venta, pero un archivo PDF puede fallar | Registro comercial atómico; PDF regenerable sin repetir venta |
| CON-07 | Fuentes antiguas no contemplan empleado/experiencias completas | Usar matriz vigente del grafo §4 |
| CON-08 | Prototipo descarga TXT; objetivo elige PDFKit | Implementar PDF real informativo y probar impresión/descarga |
| CON-09 | Plantilla contiene metas de ejemplo, pero Grupo WEB exige tiempos concretos | Antecedente <3/<5 s preservado; DEC-18 fija máximo 10 s para el ejemplo; no implica aprobación docente |
| CON-10 | Sin generar y Modificado de producción no especifican su semántica persistente | Mantener vocabulario; resolver PEN-08 antes de fijar máquina |
| CON-11 | Catálogo puede estar agotado inmediato y habilitado futuro a la vez | Modelar dimensiones independientes, no enum excluyente ambiguo |
| CON-12 | Rúbrica del curso declara 20 puntos; los criterios numéricos listados suman 19 | Confirmar con docente; no alterar la fuente ni inventar un punto |

CON-12 se obtiene de 2 + 2.5 + 3 + 2 + 3 + 1 + 1.5 + 1 + 1.5 + 1.5.
Los descuentos por entrega/redacción no corrigen esa suma.

## Políticas y decisiones abiertas

| ID | Qué falta precisar | Condición de cierre y quién interviene |
|---|---|---|
| PEN-01 | Cancelaciones/modificaciones compatibles en preparación, listo y reparto | Matriz estado/actor/consecuencia; decisión del negocio antes de habilitar transiciones |
| PEN-02 | Permisos finos de empleados, ajustes/incidencias y mínimos en venta directa | Catálogo de permisos y asignaciones explícitas; negocio y diseño |
| PEN-03 | Conformidad, vigencia de propuestas y resolución de solicitudes | Estados, versión base, vencimiento y aplicación tras revalidación |
| PEN-04 | Hash/parámetros, contraseñas, alta inicial y recuperación excepcional | Diseño seguro y pruebas; asociación Google exigida donde marca el grafo |
| PEN-05 | Sesión web/native, duración, renovación, revocación y contexto entre pestañas | Contrato de identidad, almacenamiento seguro y pruebas de aislamiento |
| PEN-06 | Horarios, anticipación, franjas, capacidad y tiempos por producto/sede | Valores reales configurados; no usar datos demo como política comercial |
| PEN-07 | Unidades, precisión y redondeo | Diccionario aprobado y ejemplos de importe/cantidad límite |
| PEN-08 | Estados/versiones del plan y tratamiento de Modificado/Sin generar | Modelo que preserve aprobación y ejecución previa |
| PEN-09 | Históricos reales, costos, recuperable y validación del recomendador | Datos con procedencia, supuestos, muestras y evaluación sin información futura |
| PEN-10 | Protocolo de rendimiento y límites de cálculo | Carga/red/dispositivo/estadístico, umbrales existentes y reporte frío/activo |
| PEN-11 | Respaldo, restauración, conservación de datos y privacidad | Frecuencia, ubicación independiente, responsable y objetivos de recuperación/conservación |
| PEN-12 | Android mínimo, dispositivos, distribución y funcionamiento Capacitor | Prueba APK real; aceptación académica solo referencia no bloqueante por DEC-17 |
| PEN-13 | Persistencia/fusión de carrito y política de pedidos no recogidos | Separar borradores de confirmados; no inventar expiración automática de reserva |
| PEN-14 | Rutas/DTO, IDs, importes, errores y compatibilidad | OpenAPI y pruebas acordes a nodos/reglas; resolver técnicamente sin cambiar negocio |
| PEN-15 | Publicación, dominio/páginas, cuotas y aptitud comercial del alojamiento | Servicio operativo, Google público y revisión de operación real |
| PEN-16 | Adaptación del SQL, restricciones/vistas y migraciones Prisma | Instalación/actualización y concurrencia probadas en PostgreSQL aislado |
| PEN-17 | Resuelto por DEC-17: aprobación docente previa no aplicable al caso ideal de ejemplo | Desarrollo autorizado directamente; rúbrica/responsabilidades son referencias documentales, no bloqueos |

No todos los pendientes bloquean todos los módulos. Identificar el proceso
afectado, resolver decisiones técnicas rutinarias de forma documentada y
continuar trabajo independiente. Una política material no definida se mantiene
como PV y no se introduce silenciosamente en producción.

## Resoluciones parciales PB-02 — 2026-12-06

| Pendiente | Parte concretada | Parte que conserva la puerta |
|---|---|---|
| PEN-02 | Matriz por operación/contexto/propiedad en 04 | Concesiones finas a empleados y mínimos de caja por negocio |
| PEN-04 | Argon2id como selección técnica y alta inicial restringida propuesta en 15 | Calibración, política, recuperación excepcional y evidencia real |
| PEN-05 | Persistencia opaca, contexto separado y transportes definidos en 15 | Duraciones/inactividad/renovación y contrato nativo PB-05 |
| PEN-07 | UUID/decimales exactos y diccionario inicial en 13; escalas de diseño 2/4/3 | Unidad/paso, precisión/rounding aprobados con ejemplos |
| PEN-10 | Protocolo de laboratorio propuesto en 16 | Entorno concreto, red/dispositivos y límites medidos de cálculo |
| PEN-13 | Alternativas/persistencia y fusión explícita propuestas en 27 | Política aceptada de carrito y pedidos no recogidos |
| PEN-14 | OpenAPI 0.1.0-draft y convenciones en 14 | Contratos de procesos restantes, nativo y pruebas de integración |
| PEN-16 | Auditoría estática por objeto y destino en 13 | Esquema/migraciones PostgreSQL y TST-01/12 ejecutados |
| PEN-17 | Resolución posterior AC: el usuario elimina la puerta académica para el caso ideal | Sin aprobación pendiente para empezar; no inventar aprobación ni datos reales |

Los pendientes no se cierran por existir un diseño. No se fabricó aprobación
docente ni se otorgaron permisos operativos por una recomendación técnica.

## Resoluciones de implementación para el caso ideal — DT, 2026-12-06

No son acuerdos de una empresa real ni bloqueos académicos. El usuario autoriza desarrollar directamente el ejemplo. PEN-01/02/03: cliente cancela antes de preparación; después solicita; administrador resuelve, empleado con permiso opera estados/stock/incidencias. Propuestas de cambio requieren conformidad/versión y vigencia; rechazos conservan original. PEN-04/05: Argon2id 19 MiB/2/1, contraseña validada, sesiones opacas 12 h/30 min y Google con nonce/prueba de un uso. PEN-07: dinero 2/costo 4/cantidad 3, paso por producto. PEN-08: ausencia=Sin generar; Modificado indicador de revisión; original/aprobado/ejecutado independientes. PEN-13: carrito local invitado y servidor autenticado; elegir explícitamente dispositivo o cuenta, sin fusionar silenciosamente; no caducidad automática de reservas no recogidas. PEN-14: contrato generado actual en 14. PEN-16: cuatro migraciones y restauración verificadas, ver 13/18.

PEN-06/09 conservan datos ficticios de horario/capacidad/costos/56 días sintéticos; requieren sustitución y validación si se opera realmente. PEN-10: límites técnicos en 16; desempeño público aún no medido. PEN-11: restauración técnica comprobada, pero responsable/retención/copia independiente y RPO/RTO reales siguen abiertos. PEN-12: min26 y emulador37/debug; Google/dispositivo/firma release pendientes. PEN-15: URL pública/Google/Render requieren titular y autorización de publicar. PEN-17 resuelto/no aplicable. La tabla histórica PB-02 no prevalece sobre estas resoluciones técnicas posteriores.

No se inventa política de pedidos no recogidos, garantía gratuita, causalidad promocional, eficacia empresarial del recomendador ni aprobación docente.


## Actualización del titular — 2026-12-06

DEC-18 cambia explícitamente el criterio de espera del ejemplo a ≤10 s. PEN-10 conserva muestras/distribución/frío y no se cierra por una sola confirmación. DEC-19 da por concluido el paso manual Google informado por el titular; recuperación, clientes Android y origen público mantienen pruebas propias, sin solicitar nuevamente lo ya confirmado. DEC-20 levanta la restricción de publicación: GitHub/Render están autorizados sin contratación de pago; registrar resultados efectivos después de publicar, nunca antes.

## Configuración pública posterior y autorizaciones concretas

DEC-20 ejecutada: GitHub publicado y Render Live en 44b5b11, con 41 comprobaciones API y 28 navegador aprobadas. El titular autorizó expresamente las pruebas ficticias públicas: pedidos/caja/producción sin mover dinero real; fixture TST-PUB desactivado conservando historial. PEN-15 ya dispone de URL/páginas y operación de ejemplo comprobadas; no equivale a aptitud comercial.

Google Cloud inspeccionado: cliente web solo con los tres orígenes localhost, sin clientes Android. El titular autoriza añadir exclusivamente https://panaderiabarrios.onrender.com y crear clientes para pe.barrios.panaderia y pe.barrios.operaciones con SHA-1 release documentada en docs/android_oauth.md. Autorización no es configuración guardada ni prueba del proveedor: registrar resultado efectivo después de realizarlo. Firma privada preparada; prueba release en curso. PEN-11 mantiene copia independiente y política real de conservación; no se inventa aprobación empresarial/académica.

Resultado efectivo posterior: origen público guardado y verificado al reabrir el cliente web; dos clientes Android creados con confirmación y presentes en lista. [Evidencia pública sin secretos](../docs/evidencia/google-public-configuration.json). No se agregaron scopes ni facturación; modo Prueba y propagación informada por Google se conservan. Queda prueba interactiva por plataforma, no autorización ni formulario pendiente.
