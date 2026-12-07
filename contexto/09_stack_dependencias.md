# Stack tecnológico y dependencias

Dueño: tecnologías elegidas, versiones y condición de instalación.
Fundamento: AC de la conversación y EV de archivos locales. No inferir
instalación por una mención en documentos.

| Área | Elección vigente AC | Estado actual |
|---|---|---|
| Lenguaje principal | TypeScript | 5.9.3 instalado; contratos/API/web compilados en PB-03 |
| Web | React, Vite, React Router | React 19.2.9, Vite 7.3.8, Router 7.18.7 instalados; base web ejecutable |
| Formularios | React Hook Form y Zod | Zod 4.6.7 web/API; React Hook Form 7.93.0 y resolvers 5.9.2 en formularios |
| Consultas del cliente | TanStack Query | 5.108.6 instalado; consultas y mutaciones integradas con invalidación/errores |
| Diseño | CSS propio, variables y componentes; SVG coherentes | React/CSS/SVG, formularios y procesos integrados |
| Backend | Node.js y NestJS | Node 24.18.0; NestJS 11.2.12 instalado y API local verificada |
| Persistencia | PostgreSQL 18 y Prisma | Prisma/adapter-pg 7.10.1; 43 modelos; cuatro migraciones aplicadas y PostgreSQL real probado |
| Contrato | REST y OpenAPI | 96 operaciones/90 esquemas generados desde metadatos Nest/Zod; pruebas por recorrido |
| Identidad | Autenticación de la aplicación en NestJS e integración Google | Identidad propia y pruebas Google implementadas; registro/ingreso Google confirmados por el titular (DEC-19); Android/público no inferidos |
| Archivos | Neon Object Storage, bucket uploads privado | Carga/lectura privada real y recuperación comprobadas |
| Gráficos | Apache ECharts | Implementado; verificar alcance en 00/18 |
| PDF | PDFKit en servidor | Implementado; verificar alcance en 00/18 |
| Android principal | Capacitor, empaquetado de la web responsive | Proyecto y APK debug compilado; verificación instrumentada en 18 |
| Android complementario | Kotlin, Compose y Retrofit | Implementado; verificar alcance en 00/18 |
| Pruebas web/dominio/API | Vitest, Jest/Supertest, PostgreSQL real de pruebas, Playwright | Vitest 4.1.12, Jest 29.7.0, Supertest 7.3.2 y Playwright 1.65.2 instalados; pruebas unitarias y PostgreSQL real; informes en docs/evidencia |
| Pruebas Android | Unitarias e instrumentadas según cliente | JUnit/AndroidX/Compose instrumentadas; ver 23 |
| Versionado | Git y GitHub | Repositorio nuevo creado y clonado, sin commit |
| Integración pública | Render Free + Neon Free | Render solo formulario; no despliegue verificado |

## Dependencias realmente presentes — EV

package.json conserva @neon/config ^1.14.17 y @neon/env ^2.1.20 y ahora define
workspace npm con apps/api, apps/web y packages/contracts. Manifiestos/lockfile
fijan dependencias añadidas; Zod 4.6.7 valida contratos públicos. Los paquetes
Neon originales son configuración, no módulos comerciales. La CLI Neon 9.15.0
fue verificada previamente y no se reinstaló para este arranque.
Las habilidades de Neon son herramientas del agente y no dependencias del producto.

PB-03: override effect 3.22.6 corrige una alerta alta de dependencia transitoria
de Prisma. Auditoría de ejecución sin alertas; la total conserva moderadas de
glob en herramientas de desarrollo. Detalle y límites en
[evidencia](../docs/evidencia/pb03_arranque.md). Se autorizaron únicamente scripts
fijados de Prisma, @prisma/engines y esbuild; no aprobación global de scripts.

## Gobierno de versiones — DT

Elegir un conjunto compatible al inicializar, registrar versiones de Node,
gestor, paquetes y herramientas Android, y conservar lockfiles.
No instalar automáticamente la última versión de todo ni convertir las versiones
antiguas de las fuentes en requisitos actuales. Ejecutar instalación reproducible
en CI y revisar cambios de dependencias, vulnerabilidades y licencias.

## Antecedentes sustituidos — evidencia histórica

Los documentos originales describen Java 17, Spring Boot, Spring Security,
Thymeleaf, Bootstrap, JPA/Hibernate y MySQL/InnoDB, entre otras herramientas.
Son antecedentes del trabajo anterior, no el stack del proyecto nuevo.
El avance Android conserva valor como alcance Kotlin, pero sus mocks no prueban
integración. El informe final debe actualizar tecnologías y evidencias.

Better Auth, Neon Functions, AI Gateway y Neon Realtime no fueron seleccionados
para este stack. No añadirlos por recomendación genérica de una habilidad.
Una necesidad futura se analiza con KISS/YAGNI y se registra en
[decisiones](21_decisiones_restricciones_pendientes.md).

## Versiones efectivas de la implementación — EV

React 19.2.9; Vite 7.3.8; Router 7.18.7; TypeScript 5.9.3; TanStack Query 5.108.6; RHF 7.93.0/resolvers 5.9.2; Zod 4.6.7 (web y API); Nest 11.2.12; Prisma/client/adapter 7.10.1; pg 8.23.1; Argon2 0.44.0; google-auth-library 10.9.1; AWS SDK 3.1185.0; ECharts 6.1.0; PDFKit 0.17.2; Luxon 3.7.2. Manifiestos/lockfile son autoridad exacta de versiones instaladas.

Capacitor 9.1.0; AGP 9.4.1/Gradle 9.8.2; Java 21; Kotlin Compose 2.2.10, BOM 2026.12.00; compilación SDK 37.2, target 37, mínimo 26. Entorno local privado con emulador API 37. Override tar 8.1.3 acotado al CLI Capacitor; effect 3.22.6 conserva corrección previa. No se adoptó Firebase/Neon Auth/Realtime/Functions.

Las observaciones PB-03 sobre ausencia de módulos eran históricas. Dependencias, vulnerabilidades y disponibilidad gratuita deben revisarse en cada entrega; no aplicar actualizaciones forzadas que cambien el stack sin revisión.

Release 1.4.4 / DEC-21: mismos componentes/versiones, firma privada y HTTPS, minifyEnabled=false para conservar la ABI entre producto y su APK de pruebas. R8 había eliminado/cambiado clases y constructores usados desde el test independiente; intentos conservados en android-release/. Se acepta APK mayor como decisión técnica reversible. No se añadieron dependencias, Firebase ni servicios de pago para resolverlo. Ofuscación no sustituye autorización ni cifrado; huellas/hashes y ejecución en 23/18.
