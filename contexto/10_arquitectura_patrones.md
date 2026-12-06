# Arquitectura y patrones

Fundamento: AC del usuario; DT de responsabilidades necesarias para el grafo.
La arquitectura objetivo es un monolito modular: una aplicación backend,
una base relacional y clientes web/Android que consumen la misma API.
El frontend compilado se sirve junto con la API para reducir despliegues.
Los límites están implementados en apps/api, apps/web, packages/contracts y ambos proyectos Android; la evidencia por recorrido se mantiene en 00/18.

## Módulos y responsabilidad

| Módulo | Dueño de |
|---|---|
| Identidad y acceso | Cuentas, identidades, sesiones, permisos y contexto |
| Organización | Empresa, sedes, horarios, geografía y cobertura |
| Catálogo | Categorías, productos, unidades y packs |
| Promociones | Campañas, elegibilidad y asignación de cupos |
| Inventario | Lotes comerciales, reservas, bloqueos y movimientos |
| Pedidos | Pedido y versiones, entrega, solicitudes e incidencias |
| Producción | Necesidades futuras, recomendaciones, planes y ejecución |
| Ventas | Cierre comercial, cobros, anulaciones, devoluciones y comprobantes |
| Clientes | Personas/contactos comerciales, vinculación comprobada con cuenta y direcciones |
| Reportes | Consultas derivadas sin reescribir la operación |
| Infraestructura transversal | Persistencia, archivos, reloj, identidad externa y observabilidad |

Cliente comercial es información del negocio, separada de autorización.
PB-02 fija Clientes como dueño; Identidad conserva cuentas, credenciales y permisos.

## Límites y dependencias — DT

Dominio: invariantes y conceptos del negocio. Aplicación: casos de uso y límites
transaccionales. Adaptadores: HTTP, Prisma/PostgreSQL, Google, archivos y PDF.
Composición NestJS: módulos e inyección. Los módulos se comunican mediante
contratos explícitos; no mediante escritura arbitraria en tablas ajenas.
Un agregado no equivale automáticamente a una tabla ni a un módulo.

Casos como confirmar pedido o cerrar venta coordinan varios módulos dentro
de una transacción PostgreSQL. Esa coordinación debe conservarse aunque
haya varios repositorios. No fragmentar integridad por adoptar un patrón.

## Selección contextual de estrategias — AC

| Estrategia | Aplicación útil | Límite de adopción |
|---|---|---|
| Arquitectura hexagonal | Puertos para proveedores y persistencia; pruebas de reglas sin HTTP | Crear puertos por necesidad concreta |
| Clean Architecture | Dependencias dirigidas hacia negocio y casos de uso | Una separación coherente; no duplicar capas para cumplir dos etiquetas |
| DDD | Lenguaje compartido, invariantes y límites en pedidos, inventario, producción, ventas y promociones | CRUD sencillo no exige un dominio artificialmente complejo |
| CQRS | Separar comandos de consultas/reportes y sus DTO | Una base puede servir a ambos; event sourcing y doble almacenamiento no se derivan |
| Repository Pattern | Contratos específicos que expresen necesidades del caso de uso | Evitar repositorios genéricos que repitan Prisma |
| Inyección de dependencias | Composición NestJS y adaptadores sustituibles | Hacer explícitas dependencias y evitar localizadores globales |
| Comunicación orientada a eventos | Reacciones secundarias, actualización o tareas posteriores al commit | La integridad crítica no depende de un evento volátil |
| SOLID | Responsabilidades, contratos y dependencias proporcionales | No multiplicar interfaces sin un motivo |
| DRY | Centralizar reglas y duplicación comprobada | Conceptos parecidos pueden evolucionar separados |
| KISS | Solución más simple que cumple negocio, seguridad y calidad | Simplicidad no permite omitir requisitos |
| YAGNI | Resolver necesidades acordadas y riesgos presentes | No añadir infraestructura para un escalado hipotético |

## Eventos y fallos — DT

Publicar reacciones después del commit. Si una reacción debe sobrevivir a un
reinicio, persistirla en la misma transacción (por ejemplo, outbox), con reintento
e idempotencia del consumidor. Elegirlo solo para obligaciones que lo requieran.
Un evento en memoria no garantiza entrega; un servicio gratuito dormido no
garantiza ejecutar una tarea en una hora exacta.

El registro del comprobante forma parte del cierre; la materialización PDF
puede reintentarse posteriormente sin duplicar la venta. Reportes leen fuentes
confirmadas. La caché del cliente no es autoridad de autorización o existencias.

Toda decisión relevante describe problema, beneficio, costo y alternativa más
simple. Registrar adopción y cambios en [decisiones](21_decisiones_restricciones_pendientes.md).

## Base de implementación PB-02 — DT, incorporada progresivamente en PB-03

Workspace npm previsto: apps/api (NestJS), apps/web (React/Vite),
packages/contracts (solo DTO/esquemas públicos), proyecto Android de Capacitor
y aplicación Kotlin independiente. La ubicación exacta de proyectos nativos se
fija al inicializar; ambos usan la misma API. No compartir modelos Prisma,
credenciales ni entidades privadas con clientes.

Los casos de uso coordinadores de Pedidos y Ventas reciben puertos específicos
de Inventario/Promociones/Producción y una unidad de trabajo común. Cada
adaptador usa el mismo cliente transaccional: no abrir una transacción por
repositorio ni confirmar efectos parciales. El módulo dueño controla escrituras;
las consultas de Reportes pueden unir fuentes autorizadas sin alterar negocio.

El primer recorrido es organización/catálogo → entrada por lote → cotización →
pedido inmediato/recojo → preparación/listo → venta/pago/comprobante → consulta.
Packs e idempotencia pertenecen a ese recorrido desde su primera integración.
Promoción/futuro/delivery se incorporan después según
[el plan](27_plan_implementacion.md), con sus matrices previas; no son exclusiones.

El registro de comprobante es atómico; PDF bajo demanda y regenerable. Esto
evita una cola para ese caso concreto. Los avisos de cambio/cancelación se
conservan en el pedido/historial consultable, sin agregar correo o push.
Si otra obligación postcommit necesita entrega durable, justificar outbox y
consumidor idempotente. No se ha adoptado un broker ni cron externo.
