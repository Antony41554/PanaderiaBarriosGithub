# Infraestructura, entornos y despliegue

Fundamento: AC de presupuesto cero y stack; EV histórica de configuración externa.
El estado confirmado y sus límites pertenecen a
[00](00_estado_actual.md). Este documento define operación y cierre.

## Entornos

| Entorno | Propósito | Datos y condiciones |
|---|---|---|
| Local | Desarrollo y pruebas | PostgreSQL local o rama aislada; datos sintéticos identificados |
| Integración pública | Demostración e integración web/Android | Render Free y Neon Free dentro de cuotas; sin garantía continua |
| Operación comercial | Uso diario real | Requiere revisar capacidad, disponibilidad, respaldo, privacidad y soporte antes de habilitar |

La rama Neon llamada production es un nombre heredado del proveedor; no
certifica un entorno comercial. Separar pruebas de datos operativos.
No crear ramas o cambiar infraestructura por defecto para tareas solo documentales.

## Configuración preparada

- GitHub público: https://github.com/Antony41554/PanaderiaBarriosGithub
- Neon: PanaderiaBarriosNeon, proyecto summer-dust-21810979,
  organización org-gentle-wind-86881529, región aws-us-east-1, PostgreSQL 18.
- PostgreSQL y Object Storage seleccionados; uploads privado.
- Google Cloud: proyecto panaderiabarrios, cliente web existente, externo/Prueba.
  Orígenes guardados: http://localhost, http://localhost:5173 y http://localhost:3000.
  Permisos básicos de identidad guardados; integración todavía pendiente.
- MCP Neon configurado localmente con OAuth y proyecto fijado; cargar sesión
  sobre esta carpeta y completar autorización si la solicita.

Los identificadores anteriores no son credenciales. No incluir valores de
conexión ni secretos al documentar o compartir configuración.

## Preparación histórica de Render — sustituida por estado efectivo al final

| Campo previsto | Valor preparado |
|---|---|
| Nombre | PanaderiaBarrios |
| Fuente | Repositorio indicado; rama main cuando exista primer commit |
| Runtime | Node |
| Región | Virginia |
| Instancia | Free |
| Directorio | Raíz del repositorio |
| Construcción | npm ci --include=dev && npm run build |
| Inicio | npm run start:prod |
| Salud | /api/health |
| Automático | Off durante preparación; evaluar después con CI |
| Variables no secretas | NODE_ENV=production; NODE_VERSION=24.18.0; TZ=UTC |

Estos comandos son una intención de configuración, no scripts existentes.
El package.json actual no contiene build/start:prod. Crear el servicio solo
cuando el código y el primer commit los hagan válidos. Un formulario puede
perder valores al cerrar/recargar; revalidar al crear.

La aplicación debe escuchar el puerto asignado por Render y una interfaz
accesible, servir frontend/API, exponer salud y cerrar conexiones ordenadamente.
No ejecutar el servidor de previsualización de Vite como servidor productivo.

## Entorno y secretos

Nombres actuales de conexión: DATABASE_URL y DATABASE_URL_UNPOOLED;
AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3 y AWS_REGION.
El archivo local también contiene metadatos de rama/proveedor. La aplicación
debe validar solo las variables que realmente requiere.
Copiar valores al entorno seguro del backend cuando corresponda; no al
frontend ni al repositorio público. Separar secretos de sesión y clientes OAuth
que requiera el flujo definitivo, sin inventar valores de ejemplo operativos.

## Presupuesto y restricciones

Render Free suspende por inactividad y usa disco efímero; no guardar allí
imágenes subidas, base de datos ni respaldo único. Su Postgres gratuito
caduca a los 30 días y no es el almacenamiento elegido.
Neon Free tiene cuotas de almacenamiento, cómputo y transferencia, suspensión
por límites y restauración limitada. Consultar condiciones al desplegar:
[Render](https://render.com/docs/free) y
[Neon](https://neon.com/docs/introduction/plans).

Las condiciones se revisaron previamente en esta conversación; no hay promesa
de permanencia del plan. Una prueba comercial o añadir método de pago puede
cambiar el riesgo de facturación. No activar planes pagados sin autorización.
Usar dominio del proveedor inicialmente; resolver dominio verificable/páginas
públicas y requisitos Google antes de publicación comercial.

## Publicación y recuperación

1. Código y migraciones revisados, configuración validada y secretos excluidos.
2. Pruebas en entorno aislado y respaldo previo a cambio de datos existentes.
3. Migraciones controladas; Render Free no ofrece el pre-deploy command pagado
   mostrado en el formulario, por lo que debe definirse otro paso fiable.
4. Publicación, salud y verificación de recorridos críticos.
5. Registrar versión, evidencia y procedimiento de reversión.
6. Probar restauración y custodiar copia fuera del proveedor; fijar responsables,
   frecuencia, conservación y pérdida/tiempo recuperable (PEN-11).

Una reversión de código no revierte automáticamente una migración o una venta.
Reanudar trabajos persistentes e identificar operaciones inciertas después
de un reinicio. Completar [Android](23_componente_movil.md) y
[aceptación](18_pruebas_criterios_aceptacion.md) antes de declarar entrega.

## Infraestructura local previa a publicación — evidencia histórica

Rama Neon dev-application PostgreSQL 18 migrada, fixtures ficticios y Object Storage privado probado. Rama original preservada. Servidor local con arranque seguro sin migrar/sembrar. SDK/emulador Android instalados privadamente; ambos proyectos/artefactos debug existen. render.yaml y CI están preparados, no aplicados/ejecutados remotamente. Git local sin primer commit, no publicación autorizada.

[Runbook vigente](../docs/despliegue_recuperacion.md) define variables, Google web/Android, firmas, publicación, migración previa, health/readiness, smoke y recuperación. Free no garantiza operación comercial; revalidar cuotas/condiciones al publicar. El respaldo/restauración real se registra en 13/18; retención/copia independiente/RPO/RTO reales siguen pendientes. Esta sección sustituye observaciones iniciales de formulario/sin scripts; no convierte configuración preparada en despliegue.


Actualización posterior del titular (DEC-18/19/20, 2026-12-06): espera máxima aceptada 10 s; registro/ingreso Google confirmados manualmente por el usuario; publicación GitHub y despliegue Render sin pago autorizados. Estas decisiones sustituyen las restricciones/metas anteriores del ejemplo, conservadas como historia. No acreditan por sí solas OAuth Android/recuperación/origen público, firma release, despliegue ni CAL-02 integral. Resultados y pendientes vigentes en contexto/00, 03, 16, 18 y docs/evidencia/acceptance-update.json.


## Publicación efectiva posterior — EV, 2026-12-06

GitHub Antony41554/PanaderiaBarriosGithub publicado; primer commit de9ba01c786bcdcc24a52bf2922b033669464f88 y CI 47710624506 aprobada. Revisión de 271 candidatos sin valores privados conocidos ni rutas excluidas. Originales y archivos privados preservados; primer commit usa correo noreply público.

Servicio Render srv-dcal8pou01pc73dj2f7g, Free/Virginia, https://panaderiabarrios.onrender.com, Live con corrección en commit 44b5b11 y deploy dep-dcaupvnlk1mc73bluci0. El titular cargó barrios.env con Save only; el agente verificó su existencia sin abrirlo y desplegó. PB_ENV_FILE=/etc/secrets/barrios.env; Node 24.18.0. Cuatro migraciones existentes, sin migración ni siembra al arrancar; misma rama dev-application del ejemplo y bucket privado. Rama original preservada.

Health/readiness, privacidad/términos, catálogo y 41 comprobaciones públicas aprobadas (cuatro pedidos/caja/PDF/producción/S3/permisos/cookies). 60 muestras API activas bajo 10 s; no garantía de frío. [Evidencia](../docs/evidencia/deployment-progress.json). Navegador detectó carrera al cancelar consultas públicas por sesión anónima; corrección desplegada, 28 controles públicos aprobados, confirmación 1135 ms (n=1). OAuth público/Android mantiene prueba independiente; carga privada ya completada. No se contrataron servicios de pago. Render Free puede tardar alrededor de un minuto al reactivarse según su documentación; informar aparte, sin keepalive ni garantía de 10 s en frío.
