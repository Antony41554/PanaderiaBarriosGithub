# Google Android: datos públicos para el titular

Los dos APK debug se verificaron con apksigner (sin modificar claves). Estos datos son públicos; no son contraseñas ni un cliente OAuth Android ya registrado.

| Campo | Capacitor | Kotlin |
|---|---|---|
| Paquete | pe.barrios.panaderia | pe.barrios.operaciones |
| SHA-1 debug | F4:3F:2F:D0:72:E5:D1:1C:C1:31:48:10:6A:9C:B8:95:9C:AD:F4:4A | F4:3F:2F:D0:72:E5:D1:1C:C1:31:48:10:6A:9C:B8:95:9C:AD:F4:4A |
| SHA-256 debug | 6B:F8:ED:5C:3A:7F:3E:B3:FA:ED:2B:70:70:6C:9B:4E:7F:36:40:79:F4:D4:FC:91:67:BE:92:F2:2C:D8:BE:6B | 6B:F8:ED:5C:3A:7F:3E:B3:FA:ED:2B:70:70:6C:9B:4E:7F:36:40:79:F4:D4:FC:91:67:BE:92:F2:2C:D8:BE:6B |

En el proyecto Google que contiene el cliente web facilitado, registrar un cliente Android por paquete/huella y conservar la audiencia web actual para Credential Manager. Revisar usuarios de prueba mientras la aplicación esté en modo Prueba. No habilitar APIs adicionales ni crear secretos de cliente para incrustarlos en APK.

Al decidir firma release, registrar su propia huella; debug no autoriza release. Keystore y contraseñas quedan en archivo privado PB_SIGNING_PROPERTIES y copia independiente. No enviarlos por chat ni Git. Cambiar la URL de API a HTTPS público al construir release. Ver [procedimiento](despliegue_recuperacion.md). La prueba real necesita cuenta Google y dispositivo/emulador con Google Play Services; apksigner no demuestra OAuth.
