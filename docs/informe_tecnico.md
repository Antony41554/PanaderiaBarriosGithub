# Panadería Barrios: informe técnico de implementación

Fecha: 2026-12-06. Caso ideal de ejemplo autorizado por el usuario. Este informe describe software construido y evidencia de laboratorio; no demuestra uso empresarial, entrevistas, aprobación docente ni eficacia comercial. Los datos y nombres son ficticios. Estado efectivo y resultados actualizados: [contexto/00](../contexto/00_estado_actual.md), [pruebas](../contexto/18_pruebas_criterios_aceptacion.md) y [cobertura](evidencia/cobertura_ejecucion.md).

## Problema, objetivo y alcance

El caso plantea coordinar catálogo, pedidos, inventario por lote, producción y cierre comercial para evitar comprometer unidades no aptas, duplicar cobros o confundir stock comercial con producción dedicada. La magnitud real de esos problemas no se ha medido en una empresa. Se busca demostrar recorridos consistentes sobre persistencia y autorización reales, con interfaz web y Android y recomendaciones explicables bajo aprobación humana.

El alcance conserva 40 CTX-RF, 15 CTX-RNF, RN-01–26, submodelos promocional/productivo, 81 referencias de producto y DEM-01 exclusivo de pruebas. MOD-01 permanece eliminado. Incluye cuatro combinaciones inmediato/futuro y recojo/delivery, venta directa/asistida, solicitudes, anulaciones/devoluciones, campañas, producción, archivos privados y reportes. No incorpora SUNAT, pasarela bancaria, reparto geolocalizado, compras/contabilidad/ERP ni infraestructura especulativa. [Definición completa](../contexto/01_proposito_alcance_objetivos.md).

## WSDM y evidencia de diseño

| Etapa | Artefacto y decisión aplicada | Evidencia |
|---|---|---|
| Modelado de usuarios | Visitante, cliente, empleado y administrador; personal elige experiencia y sede | contexto/04 y guardas IdentityService |
| Diseño conceptual | Contacto comercial separado de identidad; pedido/versiones; lote/reserva; necesidad futura; venta/pago/documento | ER siguiente, Prisma y contexto/13 |
| Objetos de contenido | Campos/acciones/retornos de PUB/AUT/CLI/ADM/SED/CAT/INV/PED/PRO/VEN/REP/MOD/SIS | contexto/20, sin convertir 81 referencias en obligación de 81 rutas |
| Navegación | Selección/cotización/confirmación; operación de trabajo con contexto; retornos y borradores | diagrama siguiente y Router/Compose |
| Presentación | CSS/SVG propio, referencia crema/marrón, verde derivado del carrito, toast 4500 ms | web y capturas en evidencia; sin modal de éxito |
| Implementación | Monolito modular y adaptadores sobre una autoridad común | apps/api, apps/web, ambos proyectos Android |
| Validación | Unitarias, HTTP/PostgreSQL, navegador, APK, migración/restauración | informes fechados, sin generalizar subcasos |

## Arquitectura efectiva y patrones

```mermaid
flowchart LR
  WEB[React / Vite] --> API[NestJS: monolito modular]
  CAP[Capacitor: web empaquetada] --> BR[Puente nativo / Keystore]
  KOT[Compose / Retrofit] --> BR
  BR --> API
  API --> PG[(PostgreSQL 18 / Prisma)]
  API --> OBJ[Object Storage privado]
  API --> G[Verificador Google]
  API --> PDF[PDFKit: documento regenerable]
```

Módulos: identidad, organización, catálogo, clientes, inventario/incidencias, pedidos/cotizaciones/solicitudes/ventas, promociones, producción, reportes, archivos y plataforma. El frontend compilado se sirve con la API, sin otro servicio obligatorio. Los cierres coordinan un cliente transaccional común, nunca una transacción independiente por módulo.

Se adopta inyección NestJS; DDD como lenguaje/invariantes y agregados; CQRS para distinguir comandos y proyecciones dentro de una base; separación hexagonal práctica para Google/archivos/PDF y motor productivo puro. Clean Architecture orienta responsabilidades, pero no se duplican capas ni modelos para cumplir etiquetas. Prisma funciona como adaptador de datos; se descarta Repository genérico que repita sus métodos. Las consultas especializadas y coordinadores reciben la unidad transaccional.

Auditoría/historial registran hechos dentro de la transacción; no se delega integridad a eventos volátiles. No se necesita broker/outbox sin entrega secundaria obligatoria. PDF se regenera desde un registro ya confirmado. SOLID y DRY se aplican en autoridad de reglas, validadores y transporte compartido; KISS/YAGNI justifican descartar microservicios, Redis, event sourcing, doble base, Neon Auth/Functions/Realtime y capas sin responsabilidad concreta. [Fundamento](../contexto/10_arquitectura_patrones.md).

## Conceptos, clases y datos

```mermaid
classDiagram
  class IdentityService {
    require(request)
    allow(identity, permission)
  }
  class OperationsService {
    execute(identity, request, kind, input, action)
    reconcile(identity, key)
  }
  class QuotesService {
    calculate(selection)
  }
  class OrdersService {
    confirm(quote, acceptedDigest)
    transition(command, expectedVersion)
  }
  class SalesService {
    close(source, payment)
    annul(reason, physicalReturns)
  }
  class DatabaseService {
    transaction(action)
  }
  IdentityService <-- OrdersService
  OperationsService <-- OrdersService
  QuotesService <-- OrdersService
  OperationsService <-- SalesService
  DatabaseService <-- OperationsService
```

El diagrama de clases representa dependencias principales y responsabilidades, no pretende copiar todas las firmas TypeScript. Los contratos exactos están en fuente/OpenAPI. El modelo relacional completo y sus tipos/restricciones son `apps/api/prisma/schema.prisma` y cuatro migraciones.

```mermaid
erDiagram
  User ||--o{ Session : autentica
  Session ||--o{ UserContext : selecciona
  User o|--o| Client : vincula
  Client ||--o{ Address : conserva
  Site ||--o{ Lot : almacena
  Product ||--o{ Lot : identifica
  Product ||--o{ PackComponent : compone
  Client ||--o{ Order : solicita
  Order ||--|{ OrderVersion : conserva
  Order ||--o{ Reservation : compromete
  Lot ||--o{ Reservation : asigna
  Order ||--o{ FutureNeed : requiere
  FutureNeed o|--o{ Production : dedica
  ProductionPlan ||--o{ Production : ejecuta
  Order o|--o| Sale : cierra
  Sale ||--|| Payment : cobra
  Sale ||--|| Receipt : documenta
  Sale ||--o| Annulment : anula
  Annulment ||--o{ ReturnItem : declara
  Promotion ||--o{ PromotionUse : limita
  User ||--o{ Operation : intenta
```

43 modelos mantienen claves foráneas, checks, unicidad e historial. El análisis de 61 tablas/19 vistas MySQL originales se preserva en contexto/13; se adapta por responsabilidad, no por copia literal de objetos. JSONB agrupa condiciones y entradas inmutables dentro de su agregado; movimientos/reservas/pagos/asignaciones permanecen relacionales. UUID; decimal exacto 2/4/3 para dinero/costo/cantidad; instantes UTC, agenda Lima. No se ejecutó el SQL original en Neon.

Reglas críticas: SERIALIZABLE y bloqueo de operación; efectos y resultado atómicos; idempotencia por actor/clave/huella/contexto; revisión optimista; FEFO/aptitud en cada comando; packs agregan componentes; futuro no consume stock comercial; cambio confirmado conserva snapshots; devolución financiera no implica retorno físico. Restauración temporal real conserva cifras y hashes; [procedimiento](despliegue_recuperacion.md).

## Navegación y estados

```mermaid
flowchart TD
  PUBLICO[Inicio / catálogo / detalle] --> CAR[Carrito: borrador sin reserva]
  CAR --> ACC[Acceso / identidad]
  ACC --> REV[Cotización y revisión]
  REV --> CON[Confirmado]
  CON --> PRE[Preparación]
  PRE --> LIST[Control de aptitud y listo]
  LIST --> ENT[Recojo o despacho / entrega]
  ENT --> CIE[Cobro / venta / documento]
  ACC --> CONT[Experiencia Trabajo y sede]
  CONT --> OPS[Pedidos / caja / inventario / producción]
  OPS --> PRE
  REV --> CAM[Cambio de precio: aceptación explícita]
  CAM --> REV
  CON --> SOL[Solicitud / propuesta / conformidad]
  SOL --> CON
  CIE --> INC[Resultado incierto: consultar clave]
  INC --> DOC[Resultado durable / PDF regenerable]
```

Cliente tiene propiedad propia; trabajo requiere sede y permiso. Listos/envío/recojo, solicitudes y pago tienen ejes separados. Ningún modal confirma por sí solo un hecho comercial. Los formularios principales protegen cambios sin guardar. Carrito se conserva al explorar otra modalidad; solo Cambiar y agregar reemplaza tras validación. [Estados](../contexto/06_estados_transiciones.md), [interfaces](../contexto/20_catalogo_interfaces.md).

## Recomendación y evaluación

Históricos comparables (día/promoción) → recientes/general → referencia provisional. Newsvendor con Cu=p−c, Co=c−v y cuantil empírico; paso comercial; stock y compromisos separados; capacidad discreta acotada. Original y aprobación se conservan; ejecución comercial apta crea lote y futura se asigna de forma independiente. El backtest informa MAE/WAPE, faltantes/excedentes y supuestos; nunca utiliza información posterior al corte. Su comparación retrospectiva no demuestra superioridad ni causalidad.

Venta inmediata neta actualiza demanda por componentes una vez; observación manual registra ceros medidos, faltantes, agotamientos y fuente sin sobrescritura automática. Los 56 días sintéticos validan el algoritmo y las invariantes, no la exactitud de demanda empresarial. [Modelo y límites](../contexto/08_produccion_recomendacion.md).

## Resultados, calidad y límites

Compilación web/API y ambos APK debug; pruebas de dominio/transporte y suites reales con resultados en [matriz de ejecución](evidencia/cobertura_ejecucion.md). La restauración realizada aprobó 96 comprobaciones, 43 tablas y un objeto. Los informes distinguen fixtures/dobles/servicios reales. No se asigna aprobación a todos los ESC/TST por tener cobertura documental.

Accesibilidad automatizada y siete anchos complementan revisión de teclado/visual; no reemplazan usuarios/lector de pantalla ni prueban todo el sistema. No se realizó SUS ni estudio de navegabilidad con participantes. Los tiempos <3 s/<5 s son criterios conservados; cualquier muestra que los exceda y el arranque frío se informan por separado. El servicio público aún no existe, por lo que no hay resultados públicos ni SLA.

Google real, URL HTTPS/Render, credenciales remotas y firma release son puertas externas detalladas en el runbook. Presupuesto cero admite integración gratuita con suspensión/cuotas, sin garantizar operación comercial. La rúbrica presenta discrepancia nominal/suma (CON-12); se registra sin atribuir aprobación al docente.

## Conclusiones por objetivo

OBJ-01/02/03: hay procesos implementados sobre una autoridad persistente y guardas, con evidencia por recorrido y límites explícitos. OBJ-04: web responsive y dos clientes Android debug construidos, con pruebas APK independientes de Playwright; release y proveedor real pendientes. OBJ-05: recomendación explicable/provisional y aprobación humana implementadas; validación comercial requiere datos reales. OBJ-06: fuente, migraciones, contratos, manuales y evidencias corresponden al caso ficticio; el cierre público sigue condicionado a las puertas externas.

Estas conclusiones no atribuyen mejoras porcentuales, ahorro, satisfacción o aprobaciones no medidos. Antes de uso real: sustituir datos, validar políticas/costos/horarios, definir privacidad/retención/respaldo, completar pruebas externas y medir calidad con su entorno.

## Referencias y trazabilidad

Fuentes originales y sus huellas: [contexto/22](../contexto/22_fuentes_precedencia.md). Requisitos/criterios: contexto/02, 03, 07, 08 y 18. Correspondencia académica completa: [contexto/24](../contexto/24_metodologia_entregables.md). Documentación técnica: [NestJS](https://docs.nestjs.com/), [Prisma](https://www.prisma.io/docs), [PostgreSQL](https://www.postgresql.org/docs/), [Capacitor](https://capacitorjs.com/docs), [Android Credential Manager](https://developer.android.com/identity/sign-in/credential-manager). Las versiones concretas son las fijadas en manifests/lockfiles, no las que puedan mostrar posteriormente estas páginas.


Referencias técnicas en formato APA 7 (autor institucional, sin fecha de publicación acreditada):

- NestJS. (s. f.). *Documentation*. https://docs.nestjs.com/
- Prisma. (s. f.). *Prisma documentation*. https://www.prisma.io/docs
- PostgreSQL Global Development Group. (s. f.). *PostgreSQL documentation*. https://www.postgresql.org/docs/
- Ionic. (s. f.). *Capacitor documentation*. https://capacitorjs.com/docs
- Google. (s. f.). *Credential Manager*. https://developer.android.com/identity/sign-in/credential-manager

Las fuentes internas originales conservan título/versión/ubicación/huella en contexto/22; no se inventa autor, aprobación o fecha de publicación donde no consta. La discrepancia CON-12 es 20 puntos nominales frente a 19 por suma de componentes y queda registrada para revisión del criterio académico, sin bloquear el ejemplo.


Actualización posterior del titular (DEC-18/19/20, 2026-12-06): espera máxima aceptada 10 s; registro/ingreso Google confirmados manualmente por el usuario; publicación GitHub y despliegue Render sin pago autorizados. Estas decisiones sustituyen las restricciones/metas anteriores del ejemplo, conservadas como historia. No acreditan por sí solas OAuth Android/recuperación/origen público, firma release, despliegue ni CAL-02 integral. Resultados y pendientes vigentes en contexto/00, 03, 16, 18 y docs/evidencia/acceptance-update.json.

## Actualización de publicación y Android — 1.4.4

Web https://panaderiabarrios.onrender.com desplegada sobre Neon dev-application y bucket privado: 41 controles API públicos y 28 de navegador aprobados; CI real y commit 44b5b11. Confirmación UI 1135 ms n=1 y 60 muestras API activas bajo 10 s; frío y calidad integral mantienen límites explícitos. Google web público y dos clientes Android release ya configurados con autorización del titular; falta prueba interactiva del proveedor, no creación de cuentas/servicios.

Android release firmado con clave privada local. Dos fallos del ejecutor R8 antes de ejecutar los casos motivan DEC-21: versión firmada sin ofuscación para preservar ABI y probar exactamente el artefacto distribuible; mayor tamaño, mismas protecciones de red/sesión/depuración. Reportes/hashes actuales en docs/evidencia/android-release. La decisión no altera el stack ni incorpora infraestructura. La actualización no inventa participantes, aprobación docente, eficacia comercial ni garantías gratuitas.

Resultado Android posterior: cuatro instrumentadas release aprobadas contra Render (Kotlin 3, Capacitor 1), APK firmados sin ofuscación y capturas recuperadas revisadas, con hashes en android-release/results.json. Se preservan intentos y fallos del laboratorio; no se atribuyen al proveedor Google pruebas hechas con identidad propia. La cuenta real de prueba y el hardware físico conservan intervención/verificación del titular.
