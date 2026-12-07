# Seguridad y privacidad

Fundamento: EX de grafo/curso; AC de identidad Google real; DT de controles.
No hay implementación comercial de seguridad verificada. Este documento
define obligaciones y decisiones aún pendientes, no una certificación.

## Identidad y autorización

Aplicar la [matriz](04_usuarios_roles_permisos.md) en cada operación y consulta,
con cuenta activa, experiencia, sede, propiedad y estado. Menús ocultos no
protegen recursos. Contexto elegido no cambia el rol ni autoriza sedes ajenas.
La revocación de permisos/desactivación afecta sesiones vigentes.

Hash seguro con sal y costo calibrado para el entorno; algoritmo/parámetros
finales, política y alta inicial se cierran en PEN-04. Nunca contraseña en
texto plano ni contraseñas de demostración en operación real.
Limitar intentos y abuso con persistencia apropiada para reinicios; los
mensajes no deben facilitar enumeración de cuentas.

## Google y recuperación

Verificar en el backend la autenticidad y destinatario del token, emisor,
vigencia y controles correspondientes al flujo elegido. Identificar por
Google sub, conservando vínculo comprobado; un correo escrito no acredita
propiedad ni permite fusionar cuentas.
La cuenta de recuperación se asocia mediante verificación real. Cambiarla
requiere comprobar identidad del titular. Recuperación válida crea autorización
limitada, expirable y de un solo uso; consumirla al actualizar el hash.
Definir revocación posterior y recuperación excepcional en PEN-04/05.

Google Auth quedó preparado para web local según [estado](00_estado_actual.md).
Los permisos elegidos son identidad básica, no acceso a Gmail o Drive.
Android debe usar proveedor nativo o navegador autorizado; no autenticar a Google
en una WebView embebida controlada por la aplicación. No inventar un éxito OAuth.

## Sesiones — DT / PV

Diseñar sesiones revocables con autoridad en servidor. Opción inicial:
sesión web en cookie HttpOnly/Secure en HTTPS y protección CSRF apropiada;
cliente Android con almacenamiento seguro y mecanismo compatible.
Transporte, expiraciones, inactividad y renovación se fijan en PEN-05; no hay
implementación aprobada por copiar una receta de JWT.
Evitar secretos de sesión en almacenamiento accesible al JavaScript del cliente.
Tras logout limpiar caché privada y borradores según propietario; las
operaciones confirmadas continúan en PostgreSQL.

## Entradas, archivos y exposición

Consultas parametrizadas, validación en servidor y escape de contenido mostrado.
Proteger frente a inyección, XSS y CSRF según superficie. Límites de tamaño,
tipo y nombre de cargas; confirmar contenido y destino. Evitar que una URL
predecible exponga documentos privados.
uploads es privado actualmente; lectura pública de imágenes solo con política
explícita, sin ampliar a comprobantes u otros archivos. Firmar accesos temporales
cuando corresponda. No usar datos operativos en analítica o telemetría innecesaria.

## Secretos y cuentas

.env.local, .neon, claves privadas y tokens quedan fuera de Git. No copiar
valores a contexto, ejemplos, incidencias, logs, capturas o frontend/APK.
Compartir solo nombres de variables y procedimientos. Credenciales del backend
con mínimo privilegio; separar operación normal de migración/administración.
No cambiar credenciales o permisos cloud solo por ejecutar una herramienta.
Mantener configuración preexistente y verificar ámbito de cualquier integración.

## Privacidad y conservación

Recoger contacto y dirección necesarios para atender el pedido; DNI/RUC según
regla de comprobante, sin consultas externas ni datos tributarios extra.
Limitar acceso y exportaciones; ocultar datos internos al cliente.
Registros de auditoría con identificadores y contexto mínimo, sin contraseñas,
tokens ni copias indiscriminadas de datos personales.

La política pública debe describir datos, fines, proveedores, contactos,
conservación y atención de solicitudes reales. Los plazos y tratamiento de
datos históricos deben definirse antes de operación (PEN-11); no se afirma
cumplimiento legal completo sin esa revisión. Una solicitud de supresión debe
respetar obligaciones aplicables e integridad, mediante procedimiento documentado.

## Diseño inicial PB-02 — DT, políticas parcialmente abiertas

Se selecciona técnicamente sesión opaca revocable: guardar solo hash del
secreto, transporte, propietario, versión de acceso y fechas de expiración/
revocación; contexto separado por cliente/pestaña ligado a esa sesión. La
versión de acceso de la cuenta y permisos/sedes vigentes se comprueban en
comandos; revocación no espera a que la UI recargue.

Web: cookie pb_session HttpOnly, Secure en HTTPS, SameSite coherente con el
flujo Google elegido, CSRF y origen para mutaciones/login. No localStorage
para sesión. Nativo: secreto cifrado protegido mediante Android Keystore y
transporte nativo; puente Capacitor con destinos/métodos autorizados que no
devuelve el token a JavaScript. El contrato web inicial no representa todavía
ese intercambio nativo; se cierra en PB-05. No OAuth Google dentro de WebView.

Argon2id es la selección técnica inicial; costo/memoria/paralelismo se calibran
con límites del alojamiento antes de fijar versión de hash. PEN-04 conserva
política de contraseña, altas del personal y recuperación excepcional;
PEN-05 conserva duraciones/inactividad/renovación. No usar duraciones inventadas
en operación. Pruebas con reloj/valores explícitos no aprueban políticas reales.

Alta inicial propuesta: registrar normalmente una cuenta con Google verificado;
procedimiento operativo restringido de instalación promueve ese ID únicamente
si no existe administrador activo. Proteger la comprobación concurrente bajo
bloqueo de empresa. No endpoint público de elevación ni contraseña de seed.
No se ejecutó ese procedimiento ni se creó usuario alguno.

Google se liga por sub exacto; firma/audiencia/emisor/expiración y desafío/nonce
según flujo. Cambiar asociación requiere prueba del titular y consumo único.
Recuperación crea autorización limitada separada de sesión comercial y revoca
según política que cierre PEN-04/05. Email de contacto no se marca verificado
por una identidad Google distinta ni se usa para fusión automática.

Pruebas mínimas previas al cierre: audiencia/emisor incorrectos, token usado o
vencido, asociación ajena, recuperación repetida, sesión revocada en otro
dispositivo, contexto de otra sesión, CSRF/origen inválidos y acceso por ID/lista/
archivo ajeno. DEC-19 registra confirmación manual del titular para registro/ingreso Google; Android/recuperación/origen público tienen verificaciones separadas. Los mocks solo prueban
ramas del adaptador (TST-05/07/10/13/16).

## Seguridad implementada y límites de verificación

Argon2id: memoria 19 MiB, timeCost 2, parallelism 1; contraseña robusta y confirmación. Parámetros del ejemplo deben recalibrarse al cambiar host. Sesiones opacas hasheadas en base, 12 h absolutas/30 min inactividad, accessVersion y revocación. Cookie HttpOnly/SameSite=Lax/Secure en producción; CSRF y Origin; bearer solo código nativo cifrado AES-GCM/Keystore, nunca JS. Google nonce/audiencia/email_verified/uso único y propósito, ver 14; las pruebas con doble no acreditan OAuth real.

Helmet/CSP, API no-store, errores seguros/correlación, throttling persistente de identidad y validación de entorno público. Carga autenticada antes de multipart: hasta 5 MiB, PNG/JPEG/WebP con cabecera/contenedor/dimensiones acotadas (8192 por eje/16 Mi píxeles), rechaza animación; no equivale a decodificación/normalización completa de imagen. Lectura pública solo imágenes referenciadas por catálogo activo; bucket sigue privado. Documentos y metadatos requieren permiso/propiedad.

Variables/accesos/SDK/firmas/respaldo/logs privados están ignorados. Capacitor loggingBehavior=none evita registrar entradas de login. No existen integraciones bancarias/fiscales. La prueba local no es auditoría de penetración, política legal de retención ni garantía del alojamiento.

## Configuración pública de identidad — EV, 1.4.4

El titular autorizó añadir el origen Render y crear dos clientes Android restringidos por paquete y certificado release. Google Cloud confirmó guardado/persistencia de https://panaderiabarrios.onrender.com y creación de pe.barrios.panaderia/pe.barrios.operaciones con huella en docs/android_oauth.md. No se añadieron scopes ni servicios de pago; el cliente web sigue siendo audiencia. google-public-configuration.json distingue esta evidencia de la prueba interactiva del proveedor, aún pendiente. No se leyeron/copiaron secretos OAuth a la aplicación ni se descargó JSON privado.

clearPrivateQueries cancela y elimina solo consultas privadas: un 401 anónimo concurrente no detiene catálogo/configuración pública. Regresión cliente y 28 controles web públicos aprobados. Los APK release desactivan depuración/backup/HTTP; la inyección de fixtures de instrumentación ocurre solo en directorio privado de la aplicación bajo prueba, con el UID del proceso instrumentado del AVD aislado, no en el artefacto ni en teléfonos.


## Entrega de imágenes al WebView — 1.4.7

Imágenes PRODUCT_IMAGE listas y referenciadas por producto/categoría activos pueden incrustarse con Cross-Origin-Resource-Policy: cross-origin: el origen empaquetado Capacitor es https://localhost. La vista previa autenticada mantiene same-origin y private, no-store; se conserva política global Helmet, bucket privado y controles de autenticación/propiedad en los demás archivos. [Pruebas](../docs/evidencia/capacitor-images/README.md) comprueban permiso de incrustación público y rechazo/aislamiento privado; no se abre CORS global ni se devuelven credenciales al WebView.
