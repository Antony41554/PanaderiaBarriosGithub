# Google Android: datos públicos para el titular

Los dos APK debug se verificaron con apksigner (sin modificar claves). Estos datos son públicos; no son contraseñas ni un cliente OAuth Android ya registrado.

| Campo | Capacitor | Kotlin |
|---|---|---|
| Paquete | pe.barrios.panaderia | pe.barrios.operaciones |
| SHA-1 debug | F4:3F:2F:D0:72:E5:D1:1C:C1:31:48:10:6A:9C:B8:95:9C:AD:F4:4A | F4:3F:2F:D0:72:E5:D1:1C:C1:31:48:10:6A:9C:B8:95:9C:AD:F4:4A |
| SHA-256 debug | 6B:F8:ED:5C:3A:7F:3E:B3:FA:ED:2B:70:70:6C:9B:4E:7F:36:40:79:F4:D4:FC:91:67:BE:92:F2:2C:D8:BE:6B | 6B:F8:ED:5C:3A:7F:3E:B3:FA:ED:2B:70:70:6C:9B:4E:7F:36:40:79:F4:D4:FC:91:67:BE:92:F2:2C:D8:BE:6B |

En el proyecto Google que contiene el cliente web facilitado, registrar un cliente Android por paquete/huella y conservar la audiencia web actual para Credential Manager. Revisar usuarios de prueba mientras la aplicación esté en modo Prueba. No habilitar APIs adicionales ni crear secretos de cliente para incrustarlos en APK.

Al decidir firma release, registrar su propia huella; debug no autoriza release. Keystore y contraseñas quedan en archivo privado PB_SIGNING_PROPERTIES y copia independiente. No enviarlos por chat ni Git. Cambiar la URL de API a HTTPS público al construir release. Ver [procedimiento](despliegue_recuperacion.md). La prueba real necesita cuenta Google y dispositivo/emulador con Google Play Services; apksigner no demuestra OAuth.

## Firma release preparada — 2026-12-06

Ambos APK release se construyen para https://panaderiabarrios.onrender.com y utilizan el mismo certificado privado nuevo (RSA 3072, PKCS12, validez de 10 000 días). apksigner verificó tanto aplicaciones como APK test. La huella identifica el certificado y permanece igual si cambia el código; los hashes del APK cambian al recompilar.

| Campo público | Valor |
|---|---|
| Capacitor | pe.barrios.panaderia |
| Kotlin | pe.barrios.operaciones |
| SHA-1 release de ambos | 08:1A:D8:2E:6E:B7:E5:89:98:ED:C7:21:BB:43:07:10:A8:B8:1B:49 |
| SHA-256 release de ambos | 25:B0:97:E7:24:C6:C8:6B:C0:07:C2:00:A7:DF:40:FF:0D:09:B7:BA:12:6A:90:C6:A6:18:95:8A:4D:42:ED:4D |
| Origen web a autorizar | https://panaderiabarrios.onrender.com |

Inspección inicial: solo existía el cliente web con tres URI localhost. Tras autorización explícita del titular, el origen público se guardó y se verificó al reabrir el cliente; ambos clientes Android release se crearon y aparecen en la lista. [Configuración comprobada](evidencia/google-public-configuration.json). No se confunde DEC-19 (comprobación manual previa) con autorización OAuth del origen público ni de los APK. Crear clientes cambia acceso persistente; conservar el alcance básico de identidad existente.

Clave y propiedades permanecen exclusivamente en .development/signing, ignorado. El script prepare-signing.mjs preserva archivos existentes y pasa contraseñas a keytool mediante variables del proceso, nunca como argumentos ni salida. El titular debe guardar copia independiente de ambos archivos para mantener actualizaciones con la misma firma; no enviarlos al chat, Render, GitHub ni Android. [Verificación del build](evidencia/android-release/build.json) contiene únicamente certificado público, hashes y controles del artefacto, no la clave.

Clientes Android persistidos: Capacitor 733111843163-h7n31njeobnkk9n0o2h5j1g0g38oedrg.apps.googleusercontent.com y Kotlin 733111843163-8v9h6112tbud65ullh522q5jrbrphp38.apps.googleusercontent.com. Son identificadores públicos. Credential Manager conserva el ID web como audiencia; no incrustar secretos ni sustituir esa audiencia por el ID Android. No se amplió el acceso a datos ni se activó facturación. Google muestra restricción a usuarios de prueba y propagación entre cinco minutos y algunas horas; configuración guardada no garantiza que ya se haya propagado. Falta prueba interactiva del proveedor por plataforma y recuperación.
