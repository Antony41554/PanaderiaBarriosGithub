# Carga privada de configuración de Render

Estado vigente: carga privada completada por el titular con Save only; archivo observado sin abrir contenido, despliegue manual ejecutado y servicio Live. 41 comprobaciones API públicas aprobadas, con datos ficticios autorizados. Código publicado y dos CI aprobadas. Servicio existente: https://panaderiabarrios.onrender.com, plan Free, Virginia. La configuración privada se preparó localmente y validó sin imprimir valores; el titular autorizó transferirla únicamente a ese servicio.

## Procedimiento conservado — ya completado

1. Abrir https://dashboard.render.com/web/srv-dcal8pou01pc73dj2f7g/env.
2. En Secret Files, desplegar la flecha junto a Add file y elegir Upload files.
3. Seleccionar el archivo local `.development/render/barrios.env` del proyecto. Mantener exactamente el nombre `barrios.env`.
4. Guardar con Save only y regresar al chat. No copiar el contenido aquí ni a GitHub.

La ruta pública PB_ENV_FILE=/etc/secrets/barrios.env ya está guardada en Render, junto con NODE_ENV=production, NODE_VERSION=24.18.0 y TZ=UTC. Build `npm ci --include=dev && npm run build`, start `npm run start:prod`, health `/api/health`; repositorio/branch main correctos. No añadir claves privadas como variables VITE ni poner el archivo en assets.

El archivo contiene conexión de la rama Neon dev-application, credenciales del bucket privado, identificador público Google, secreto de sesión nuevo y ajustes de origen/servidor. Se excluye de Git y no se muestran sus valores. Su carga normal por el titular no requiere conceder acceso adicional a la extensión.

La carga automatizada por la extensión de Brave requiere Allow access to file URLs; ese permiso no estaba habilitado. No se cambió la seguridad del navegador. La revisión automática también rechazó abrir View secret file por posible revelación de secretos; se canceló ese editor y se eligió carga directa, autorizada por el usuario. No se intentó eludir el rechazo.

## Verificación posterior

El agente ejecutó Manual Deploy → Deploy latest commit y comprobó HTTPS, health/readiness, catálogo, identidad propia, archivos y procesos/PDF. Registrar versión y resultados, el nuevo origen Google y ambos clientes Android ya están configurados; finalizar las pruebas release contra el proveedor. La confirmación Google local no certifica automáticamente el origen público ni Android.

No migrar el SQL MySQL original ni sembrar de nuevo al arrancar. La rama de ejemplo ya tiene cuatro migraciones aplicadas; no alterar la rama original. No se ha contratado ningún servicio de pago. La suspensión gratuita puede superar 10 s; se reporta separada del servicio activo, sin garantía de continuidad ni keepalive artificial.
