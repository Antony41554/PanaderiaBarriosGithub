# Cobertura de ejecución y límites

Fecha de revisión: 2026-12-06. Esta matriz enlaza inventario normativo → tarea → prueba prevista → hito → evidencia de ejecución. La asignación no aprueba automáticamente un requisito, una interfaz ni todas las variantes del escenario. Los JSON contienen fecha, esperado/obtenido por comprobación y fallos explícitos. La condición externa no convierte una prueba pendiente en aprobada.

## Evidencias reproducibles

| Artefacto | Qué ejecuta | Qué no acredita |
|---|---|---|
| [Comercio](commerce-results.json) | HTTP real/PostgreSQL/S3; concurrencia/reservas/packs/cierre/PDF/producción/propiedad | Todas las pantallas o Google real |
| [Procesos](process-results.json) | Cuatro variantes, delivery/solicitudes/devoluciones/promociones/conciliación/capacidad/demanda | UX exhaustiva de administración |
| [Identidad](identity-results.json) | Registro/vínculo/recuperación/revocación/último admin/nonce con persistencia real | Firma/token Google externo: verificador TEST_DOUBLE explícito |
| [Gestión web](web/work-results.json) | Diez lecturas de módulos y ausencia de errores/desborde; 11 comprobaciones | Mutaciones exhaustivas de cada editor |
| [Navegador](web/results.json) | Siete anchos, axe, carrito/identidad/pedido y borradores | Participantes, lector de pantalla completo o Android real |
| [Android](android/results.json) | Ambos APK debug, pruebas instrumentadas sobre emulador API 37/API real | Release firmado, Google, impresora/teléfono físico o cada pantalla |
| [Restauración](restore-results.json) | Migraciones en esquema vacío, 43 tablas/hashes/checks y un archivo privado | Pérdida de cuenta, copia independiente o RPO/RTO real |
| [Documentación](../plan/validacion_documental.json) | IDs/enlaces/dependencias/esquemas/originales/secretos comparados en memoria | Integración o calidad funcional |

Resultados locales: comercio 57/57; procesos 46/46; identidad 19/19 (verificador doble); navegador 28/28; Android 3+1 instrumentadas; restauración 96/96. npm test: 21 pruebas API/dominio y 8 cliente. Base Playwright usa configuración degradada sin base: valida navegación/errores, separada del navegador con datos reales. Google web ID configurado no es prueba OAuth. Las capturas Android iniciales detectaron ANR de System UI del emulador; no se usan como evidencia visual de la aplicación aunque la instrumentación haya pasado.

## Seguimiento PB-01–25

| Tarea | Implementación / evidencia y puerta |
|---|---|
| PB-01 | validacion_documental.json; inventarios y enlaces |
| PB-02 | OpenAPI, Prisma, matrices 04/06/13/14; verificación por recorrido |
| PB-03 | build, npm test, base Playwright; salud/readiness |
| PB-04 | identity-results.json, commerce-results.json; Google real pendiente |
| PB-05 | android/results.json; debug, proveedor/release pendientes |
| PB-06 | identity-results.json, process-results.json; guardas organización |
| PB-07 | commerce-results.json, process-results.json; catálogo/packs |
| PB-08 | commerce-results.json, process-results.json; lotes/reservas/incidencias |
| PB-09 | web/results.json y procesos; carrito/cotización |
| PB-10 | commerce-results.json; cierre/PDF/anulación |
| PB-11 | commerce-results.json, web/results.json; inmediato/recojo |
| PB-12 | process-results.json; delivery/direcciones/cobertura |
| PB-13 | commerce-results.json; cliente comercial y pedido asistido. Auditoría pública posterior: QA-STAFF-01 abierto en edición web, ver verificacion_roles.md |
| PB-14 | process-results.json; futuro delivery/viabilidad |
| PB-15 | process-results.json; solicitud/conformidad/cancelación |
| PB-16 | process-results.json; campaña/cupos/precio; UI no exhaustiva |
| PB-17 | npm test, process-results.json; recomendación y originales |
| PB-18 | commerce-results.json, process-results.json; ejecución/merma |
| PB-19 | commerce-results.json, process-results.json; reportes por evento |
| PB-20 | android/results.json; Capacitor debug |
| PB-21 | android/results.json; Kotlin debug |
| PB-22 | web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| PB-23 | manuales e informe técnico; evaluación participantes pendiente |
| PB-24 | restore-results.json y render.yaml; despliegue público pendiente |
| PB-25 | cierre condicionado a Google/release/URL pública; no cerrado |

## Inventario completo y enlace de ejecución

La columna final identifica suites aplicables, no un porcentaje de cobertura ni aprobación integral. Estado efectivo de ESC/TST en contexto/18. No hay identificador sin asignación normativa; Google real/escenarios visuales o de operación aún no ejecutados conservan esa brecha.

| Requisito/regla/nodo/prueba | Tarea | Prueba prevista | Hito | Evidencia aplicable / límite |
|---|---|---|---|---|
| CTX-RF-01 | PB-04 | ESC-01, ESC-28, TST-07 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| CTX-RF-02 | PB-04 | ESC-29, TST-07 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| CTX-RF-03 | PB-04, PB-05 | ESC-02, ESC-32, TST-05, TST-10 | H1 | identity-results.json, commerce-results.json; Google real pendiente; android/results.json; debug, proveedor/release pendientes |
| CTX-RF-04 | PB-06 | TST-05 | H2 | identity-results.json, process-results.json; guardas organización |
| CTX-RF-05 | PB-06 | TST-05, TST-14 | H2 | identity-results.json, process-results.json; guardas organización |
| CTX-RF-06 | PB-06, PB-12 | ESC-08, TST-14 | H2, H3 | identity-results.json, process-results.json; guardas organización; process-results.json; delivery/direcciones/cobertura |
| CTX-RF-07 | PB-07 | TST-14 | H2 | commerce-results.json, process-results.json; catálogo/packs |
| CTX-RF-08 | PB-07 | TST-14 | H2 | commerce-results.json, process-results.json; catálogo/packs |
| CTX-RF-09 | PB-07, PB-08 | ESC-10, TST-03 | H2 | commerce-results.json, process-results.json; catálogo/packs; commerce-results.json, process-results.json; lotes/reservas/incidencias |
| CTX-RF-10 | PB-09 | ESC-09, ESC-34, TST-16 | H2 | web/results.json y procesos; carrito/cotización |
| CTX-RF-11 | PB-09 | ESC-35, ESC-36, ESC-37, ESC-38, ESC-39, ESC-40, ESC-41, ESC-42, ESC-43, ESC-44, ESC-45 | H2 | web/results.json y procesos; carrito/cotización |
| CTX-RF-12 | PB-09 | ESC-35, ESC-36, ESC-37, ESC-38, ESC-39, ESC-40, ESC-41, ESC-42, ESC-43, ESC-44 | H2 | web/results.json y procesos; carrito/cotización |
| CTX-RF-13 | PB-09, PB-11, PB-16 | ESC-07, ESC-09, ESC-14, TST-16 | H2, H3, H5 | web/results.json y procesos; carrito/cotización; commerce-results.json, web/results.json; inmediato/recojo; process-results.json; campaña/cupos/precio; UI no exhaustiva |
| CTX-RF-14 | PB-12 | ESC-08, TST-05 | H3 | process-results.json; delivery/direcciones/cobertura |
| CTX-RF-15 | PB-11, PB-12 | ESC-03, ESC-04, TST-01 | H3 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; delivery/direcciones/cobertura |
| CTX-RF-16 | PB-14 | ESC-05, ESC-06, ESC-34, TST-01 | H4 | process-results.json; futuro delivery/viabilidad |
| CTX-RF-17 | PB-11, PB-12, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, TST-05 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; delivery/direcciones/cobertura; process-results.json; futuro delivery/viabilidad |
| CTX-RF-18 | PB-13, PB-14 | TST-15 | H3, H4 | commerce-results.json; producción/necesidad dedicada; process-results.json; futuro delivery/viabilidad |
| CTX-RF-19 | PB-15 | ESC-26 | H4 | process-results.json; solicitud/conformidad/cancelación |
| CTX-RF-20 | PB-15 | ESC-25 | H4 | process-results.json; solicitud/conformidad/cancelación |
| CTX-RF-21 | PB-13 | TST-15 | H3 | commerce-results.json; producción/necesidad dedicada |
| CTX-RF-22 | PB-08 | ESC-23, ESC-33, TST-02 | H2 | commerce-results.json, process-results.json; lotes/reservas/incidencias |
| CTX-RF-23 | PB-08 | TST-02 | H2 | commerce-results.json, process-results.json; lotes/reservas/incidencias |
| CTX-RF-24 | PB-08, PB-15 | ESC-33, TST-02 | H2, H4 | commerce-results.json, process-results.json; lotes/reservas/incidencias; process-results.json; solicitud/conformidad/cancelación |
| CTX-RF-25 | PB-08 | TST-02 | H2 | commerce-results.json, process-results.json; lotes/reservas/incidencias |
| CTX-RF-26 | PB-16 | ESC-11, ESC-12, ESC-13, ESC-14, ESC-15, ESC-33, TST-01, TST-04 | H5 | process-results.json; campaña/cupos/precio; UI no exhaustiva |
| CTX-RF-27 | PB-14, PB-18 | ESC-18, ESC-19, ESC-22, ESC-23 | H4, H5 | process-results.json; futuro delivery/viabilidad; commerce-results.json, process-results.json; ejecución/merma |
| CTX-RF-28 | PB-17 | ESC-18, ESC-19, ESC-20, ESC-21, ESC-22, TST-09 | H5 | npm test, process-results.json; recomendación y originales |
| CTX-RF-29 | PB-14, PB-18 | ESC-23, TST-02 | H4, H5 | process-results.json; futuro delivery/viabilidad; commerce-results.json, process-results.json; ejecución/merma |
| CTX-RF-30 | PB-14, PB-18 | ESC-24, TST-02 | H4, H5 | process-results.json; futuro delivery/viabilidad; commerce-results.json, process-results.json; ejecución/merma |
| CTX-RF-31 | PB-19 | ESC-20, TST-09 | H5 | commerce-results.json, process-results.json; reportes por evento |
| CTX-RF-32 | PB-10 | TST-04 | H3 | commerce-results.json; cierre/PDF/anulación |
| CTX-RF-33 | PB-11, PB-12, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-30, TST-04 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; delivery/direcciones/cobertura; process-results.json; futuro delivery/viabilidad |
| CTX-RF-34 | PB-10 | TST-04 | H3 | commerce-results.json; cierre/PDF/anulación |
| CTX-RF-35 | PB-10 | ESC-16, ESC-17, TST-06 | H3 | commerce-results.json; cierre/PDF/anulación |
| CTX-RF-36 | PB-10, PB-15, PB-16 | ESC-27, TST-04 | H3, H4, H5 | commerce-results.json; cierre/PDF/anulación; process-results.json; solicitud/conformidad/cancelación; process-results.json; campaña/cupos/precio; UI no exhaustiva |
| CTX-RF-37 | PB-19 | TST-08 | H5 | commerce-results.json, process-results.json; reportes por evento |
| CTX-RF-38 | PB-03, PB-04, PB-10, PB-15 | ESC-29, ESC-30, TST-01, TST-05 | H1, H3, H4 | build, npm test, base Playwright; salud/readiness; identity-results.json, commerce-results.json; Google real pendiente; commerce-results.json; cierre/PDF/anulación; process-results.json; solicitud/conformidad/cancelación |
| CTX-RF-39 | PB-03, PB-09, PB-22 | ESC-31, ESC-32, ESC-44, CAL-01 | H1, H2, H6 | build, npm test, base Playwright; salud/readiness; web/results.json y procesos; carrito/cotización; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| CTX-RF-40 | PB-05, PB-20, PB-21 | TST-10, TST-16 | H1, H6 | android/results.json; debug, proveedor/release pendientes; android/results.json; Capacitor debug; android/results.json; Kotlin debug |
| RN-01 | PB-06 | TST-05, TST-14 | H2 | identity-results.json, process-results.json; guardas organización |
| RN-02 | PB-08, PB-11 | TST-01, TST-02 | H2, H3 | commerce-results.json, process-results.json; lotes/reservas/incidencias; commerce-results.json, web/results.json; inmediato/recojo |
| RN-03 | PB-08, PB-15, PB-16 | ESC-33, TST-02, TST-04 | H2, H4, H5 | commerce-results.json, process-results.json; lotes/reservas/incidencias; process-results.json; solicitud/conformidad/cancelación; process-results.json; campaña/cupos/precio; UI no exhaustiva |
| RN-04 | PB-07, PB-09 | ESC-34, TST-14 | H2 | commerce-results.json, process-results.json; catálogo/packs; web/results.json y procesos; carrito/cotización |
| RN-05 | PB-07, PB-09, PB-10, PB-13 | ESC-09, TST-04, TST-15 | H2, H3 | commerce-results.json, process-results.json; catálogo/packs; web/results.json y procesos; carrito/cotización; commerce-results.json; cierre/PDF/anulación; commerce-results.json; producción/necesidad dedicada |
| RN-06 | PB-07, PB-08, PB-11, PB-14 | ESC-10, TST-03 | H2, H3, H4 | commerce-results.json, process-results.json; catálogo/packs; commerce-results.json, process-results.json; lotes/reservas/incidencias; commerce-results.json, web/results.json; inmediato/recojo; process-results.json; futuro delivery/viabilidad |
| RN-07 | PB-11 | ESC-03, ESC-04, TST-01 | H3 | commerce-results.json, web/results.json; inmediato/recojo |
| RN-08 | PB-14 | ESC-05, ESC-06, ESC-23, ESC-24, ESC-34 | H4 | process-results.json; futuro delivery/viabilidad |
| RN-09 | PB-09, PB-12, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-41, ESC-42 | H2, H3, H4 | web/results.json y procesos; carrito/cotización; process-results.json; delivery/direcciones/cobertura; process-results.json; futuro delivery/viabilidad |
| RN-10 | PB-11, PB-13, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, TST-15 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; commerce-results.json; producción/necesidad dedicada; process-results.json; futuro delivery/viabilidad |
| RN-11 | PB-11, PB-12, PB-14, PB-15 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-25, ESC-26 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; delivery/direcciones/cobertura; process-results.json; futuro delivery/viabilidad; process-results.json; solicitud/conformidad/cancelación |
| RN-12 | PB-09, PB-11, PB-16 | ESC-07, ESC-09, ESC-14 | H2, H3, H5 | web/results.json y procesos; carrito/cotización; commerce-results.json, web/results.json; inmediato/recojo; process-results.json; campaña/cupos/precio; UI no exhaustiva |
| RN-13 | PB-12 | ESC-08, TST-05 | H3 | process-results.json; delivery/direcciones/cobertura |
| RN-14 | PB-06, PB-12 | ESC-08 | H2, H3 | identity-results.json, process-results.json; guardas organización; process-results.json; delivery/direcciones/cobertura |
| RN-15 | PB-10, PB-11, PB-15, PB-16 | ESC-14, ESC-26, TST-03, TST-14 | H3, H4, H5 | commerce-results.json; cierre/PDF/anulación; commerce-results.json, web/results.json; inmediato/recojo; process-results.json; solicitud/conformidad/cancelación; process-results.json; campaña/cupos/precio; UI no exhaustiva |
| RN-16 | PB-16 | ESC-11, ESC-12, ESC-13, ESC-14, ESC-15, TST-04 | H5 | process-results.json; campaña/cupos/precio; UI no exhaustiva |
| RN-17 | PB-10 | ESC-16, ESC-17, TST-06 | H3 | commerce-results.json; cierre/PDF/anulación |
| RN-18 | PB-10 | TST-04 | H3 | commerce-results.json; cierre/PDF/anulación |
| RN-19 | PB-15 | ESC-25, TST-02 | H4 | process-results.json; solicitud/conformidad/cancelación |
| RN-20 | PB-10, PB-11, PB-14 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-30, TST-04 | H3, H4 | commerce-results.json; cierre/PDF/anulación; commerce-results.json, web/results.json; inmediato/recojo; process-results.json; futuro delivery/viabilidad |
| RN-21 | PB-07, PB-10, PB-15, PB-18 | ESC-26, ESC-27, TST-03, TST-04, TST-14 | H2, H3, H4, H5 | commerce-results.json, process-results.json; catálogo/packs; commerce-results.json; cierre/PDF/anulación; process-results.json; solicitud/conformidad/cancelación; commerce-results.json, process-results.json; ejecución/merma |
| RN-22 | PB-03, PB-10, PB-11, PB-14, PB-22 | ESC-30, TST-01, TST-02, TST-03, TST-04 | H1, H3, H4, H6 | build, npm test, base Playwright; salud/readiness; commerce-results.json; cierre/PDF/anulación; commerce-results.json, web/results.json; inmediato/recojo; process-results.json; futuro delivery/viabilidad; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| RN-23 | PB-09 | ESC-35, ESC-36, ESC-37, ESC-38, ESC-39, ESC-40, ESC-43, ESC-44, ESC-45 | H2 | web/results.json y procesos; carrito/cotización |
| RN-24 | PB-09 | ESC-35, ESC-36, ESC-37, ESC-41, ESC-42, ESC-43, ESC-44 | H2 | web/results.json y procesos; carrito/cotización |
| RN-25 | PB-09 | ESC-09, ESC-34, ESC-37, ESC-41 | H2 | web/results.json y procesos; carrito/cotización |
| RN-26 | PB-09 | ESC-41, ESC-42 | H2 | web/results.json y procesos; carrito/cotización |
| PUB-01 | PB-09 | TST-03, TST-16, ESC-35, ESC-37 | H2 | web/results.json y procesos; carrito/cotización |
| PUB-02 | PB-09 | ESC-02, ESC-03, ESC-11, ESC-35, ESC-36, ESC-37, ESC-38, ESC-39, ESC-40, ESC-41, ESC-42, ESC-43, ESC-44, ESC-45 | H2 | web/results.json y procesos; carrito/cotización |
| PUB-03 | PB-09 | ESC-09, ESC-10, ESC-34, ESC-43 | H2 | web/results.json y procesos; carrito/cotización |
| AUT-01 | PB-04 | ESC-01, ESC-02, ESC-28, ESC-29, ESC-32 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| AUT-02 | PB-04 | ESC-01 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| AUT-03 | PB-04 | ESC-28 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| AUT-04 | PB-04 | ESC-28 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| CLI-01 | PB-09 | ESC-01, ESC-02 | H2 | web/results.json y procesos; carrito/cotización |
| CLI-02 | PB-09 | ESC-03, ESC-04, ESC-05, ESC-07, ESC-09, ESC-10, ESC-11, ESC-14, ESC-34, ESC-38, ESC-39, ESC-40, ESC-43, ESC-45 | H2 | web/results.json y procesos; carrito/cotización |
| CLI-03 | PB-11, PB-12, PB-14, PB-15 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-07, ESC-08, ESC-10, ESC-16, ESC-17, ESC-34, ESC-45 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; delivery/direcciones/cobertura; process-results.json; futuro delivery/viabilidad; process-results.json; solicitud/conformidad/cancelación |
| CLI-04 | PB-11, PB-12, PB-14, PB-15 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-10, ESC-16, ESC-17, ESC-34, ESC-45 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; delivery/direcciones/cobertura; process-results.json; futuro delivery/viabilidad; process-results.json; solicitud/conformidad/cancelación |
| CLI-05 | PB-11, PB-12, PB-14, PB-15 | TST-05, TST-07 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; delivery/direcciones/cobertura; process-results.json; futuro delivery/viabilidad; process-results.json; solicitud/conformidad/cancelación |
| CLI-06 | PB-11, PB-12, PB-14, PB-15 | ESC-25, ESC-26 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; delivery/direcciones/cobertura; process-results.json; futuro delivery/viabilidad; process-results.json; solicitud/conformidad/cancelación |
| CLI-07 | PB-04 | TST-05, TST-07 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| CLI-08 | PB-15 | ESC-26 | H4 | process-results.json; solicitud/conformidad/cancelación |
| CLI-09 | PB-12 | ESC-04 | H3 | process-results.json; delivery/direcciones/cobertura |
| CLI-10 | PB-12 | TST-05, TST-07 | H3 | process-results.json; delivery/direcciones/cobertura |
| CLI-11 | PB-10 | TST-05, TST-07, TST-06 | H3 | commerce-results.json; cierre/PDF/anulación |
| ADM-01 | PB-06 | TST-05 | H2 | identity-results.json, process-results.json; guardas organización |
| ADM-02 | PB-06 | TST-05 | H2 | identity-results.json, process-results.json; guardas organización |
| ADM-03 | PB-06 | TST-05 | H2 | identity-results.json, process-results.json; guardas organización |
| CAT-01 | PB-07 | TST-14 | H2 | commerce-results.json, process-results.json; catálogo/packs |
| CAT-02 | PB-07 | TST-14 | H2 | commerce-results.json, process-results.json; catálogo/packs |
| CAT-03 | PB-07 | TST-14 | H2 | commerce-results.json, process-results.json; catálogo/packs |
| CAT-04 | PB-07 | TST-14 | H2 | commerce-results.json, process-results.json; catálogo/packs |
| CAT-05 | PB-07 | TST-14 | H2 | commerce-results.json, process-results.json; catálogo/packs |
| CAT-06 | PB-16 | ESC-11 | H5 | process-results.json; campaña/cupos/precio; UI no exhaustiva |
| CAT-07 | PB-16 | ESC-11, ESC-12, ESC-13, ESC-15 | H5 | process-results.json; campaña/cupos/precio; UI no exhaustiva |
| CAT-08 | PB-16 | ESC-11, ESC-12, ESC-13, ESC-33 | H5 | process-results.json; campaña/cupos/precio; UI no exhaustiva |
| SED-01 | PB-06 | TST-05, TST-14 | H2 | identity-results.json, process-results.json; guardas organización |
| SED-02 | PB-06 | TST-05, TST-14 | H2 | identity-results.json, process-results.json; guardas organización |
| SED-03 | PB-06 | TST-05, TST-14 | H2 | identity-results.json, process-results.json; guardas organización |
| INV-01 | PB-08 | ESC-23 | H2 | commerce-results.json, process-results.json; lotes/reservas/incidencias |
| INV-02 | PB-08 | ESC-12, ESC-33 | H2 | commerce-results.json, process-results.json; lotes/reservas/incidencias |
| INV-03 | PB-08 | TST-02 | H2 | commerce-results.json, process-results.json; lotes/reservas/incidencias |
| INV-04 | PB-08 | ESC-33 | H2 | commerce-results.json, process-results.json; lotes/reservas/incidencias |
| INV-05 | PB-08 | TST-02 | H2 | commerce-results.json, process-results.json; lotes/reservas/incidencias |
| PRO-01 | PB-14, PB-18 | ESC-05, ESC-06, ESC-13, ESC-18, ESC-19, ESC-20, ESC-23 | H4, H5 | process-results.json; futuro delivery/viabilidad; commerce-results.json, process-results.json; ejecución/merma |
| PRO-02 | PB-17 | ESC-18, ESC-19, ESC-21, ESC-22 | H5 | npm test, process-results.json; recomendación y originales |
| PRO-03 | PB-14, PB-18 | ESC-05, ESC-06, ESC-23, ESC-24 | H4, H5 | process-results.json; futuro delivery/viabilidad; commerce-results.json, process-results.json; ejecución/merma |
| PRO-04 | PB-14, PB-18 | TST-09 | H4, H5 | process-results.json; futuro delivery/viabilidad; commerce-results.json, process-results.json; ejecución/merma |
| PRO-05 | PB-14, PB-18 | ESC-24 | H4, H5 | process-results.json; futuro delivery/viabilidad; commerce-results.json, process-results.json; ejecución/merma |
| PRO-06 | PB-17 | TST-09 | H5 | npm test, process-results.json; recomendación y originales |
| PRO-07 | PB-19 | ESC-20 | H5 | commerce-results.json, process-results.json; reportes por evento |
| GCL-01 | PB-13 | TST-15 | H3 | commerce-results.json; producción/necesidad dedicada |
| GCL-02 | PB-13 | TST-15 | H3 | commerce-results.json; producción/necesidad dedicada |
| GCL-03 | PB-13 | TST-15 | H3 | commerce-results.json; producción/necesidad dedicada |
| PED-01 | PB-11, PB-14, PB-15 | ESC-03 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; futuro delivery/viabilidad; process-results.json; solicitud/conformidad/cancelación |
| PED-02 | PB-11, PB-14, PB-15 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-23, ESC-24, ESC-25 | H3, H4 | commerce-results.json, web/results.json; inmediato/recojo; process-results.json; futuro delivery/viabilidad; process-results.json; solicitud/conformidad/cancelación |
| PED-03 | PB-13, PB-14 | TST-01, TST-15 | H3, H4 | commerce-results.json; producción/necesidad dedicada; process-results.json; futuro delivery/viabilidad |
| PED-04 | PB-15 | ESC-26 | H4 | process-results.json; solicitud/conformidad/cancelación |
| VEN-01 | PB-10 | ESC-12 | H3 | commerce-results.json; cierre/PDF/anulación |
| VEN-02 | PB-10 | ESC-03, ESC-04, ESC-05, ESC-06, ESC-12, ESC-16, ESC-17, ESC-30 | H3 | commerce-results.json; cierre/PDF/anulación |
| VEN-03 | PB-10 | ESC-27 | H3 | commerce-results.json; cierre/PDF/anulación |
| VEN-04 | PB-10 | ESC-03, ESC-27, ESC-30, TST-06 | H3 | commerce-results.json; cierre/PDF/anulación |
| VEN-05 | PB-10 | ESC-27 | H3 | commerce-results.json; cierre/PDF/anulación |
| REP-01 | PB-19 | TST-08 | H5 | commerce-results.json, process-results.json; reportes por evento |
| REP-02 | PB-19 | ESC-27 | H5 | commerce-results.json, process-results.json; reportes por evento |
| REP-03 | PB-19 | TST-08 | H5 | commerce-results.json, process-results.json; reportes por evento |
| REP-04 | PB-19 | TST-08 | H5 | commerce-results.json, process-results.json; reportes por evento |
| MOD-02 | PB-04 | ESC-02, ESC-32 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| MOD-03 | PB-04 | TST-05, TST-14 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| MOD-04 | PB-04 | ESC-01, ESC-28 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| MOD-05 | PB-09, PB-16 | ESC-14 | H2, H5 | web/results.json y procesos; carrito/cotización; process-results.json; campaña/cupos/precio; UI no exhaustiva |
| MOD-06 | PB-15 | TST-05, TST-14 | H4 | process-results.json; solicitud/conformidad/cancelación |
| MOD-07 | PB-04 | TST-05, TST-14, TST-07 | H1 | identity-results.json, commerce-results.json; Google real pendiente |
| MOD-08 | PB-03, PB-09, PB-25 | ESC-11, ESC-18, ESC-27, ESC-40, ESC-41, ESC-42, DOC-01 | H1, H2, H7 | build, npm test, base Playwright; salud/readiness; web/results.json y procesos; carrito/cotización; cierre condicionado a Google/release/URL pública; no cerrado |
| MOD-09 | PB-07 | TST-05, TST-14 | H2 | commerce-results.json, process-results.json; catálogo/packs |
| MOD-10 | PB-08, PB-15 | TST-05, TST-14 | H2, H4 | commerce-results.json, process-results.json; lotes/reservas/incidencias; process-results.json; solicitud/conformidad/cancelación |
| MOD-11 | PB-08, PB-18 | TST-05, TST-14 | H2, H5 | commerce-results.json, process-results.json; lotes/reservas/incidencias; commerce-results.json, process-results.json; ejecución/merma |
| MOD-12 | PB-15 | ESC-25 | H4 | process-results.json; solicitud/conformidad/cancelación |
| MOD-13 | PB-03, PB-09 | TST-05, TST-14 | H1, H2 | build, npm test, base Playwright; salud/readiness; web/results.json y procesos; carrito/cotización |
| MOD-14 | PB-06 | TST-05, TST-14 | H2 | identity-results.json, process-results.json; guardas organización |
| MOD-15 | PB-06 | TST-05, TST-14 | H2 | identity-results.json, process-results.json; guardas organización |
| MOD-16 | PB-10 | ESC-16, ESC-17, TST-06 | H3 | commerce-results.json; cierre/PDF/anulación |
| MOD-17 | PB-15 | ESC-26 | H4 | process-results.json; solicitud/conformidad/cancelación |
| SIS-01 | PB-03, PB-10, PB-22 | ESC-35 | H1, H3, H6 | build, npm test, base Playwright; salud/readiness; commerce-results.json; cierre/PDF/anulación; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| SIS-02 | PB-03, PB-10, PB-22 | TST-01, TST-05 | H1, H3, H6 | build, npm test, base Playwright; salud/readiness; commerce-results.json; cierre/PDF/anulación; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| SIS-03 | PB-03, PB-10, PB-22 | ESC-29 | H1, H3, H6 | build, npm test, base Playwright; salud/readiness; commerce-results.json; cierre/PDF/anulación; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| SIS-04 | PB-03, PB-10, PB-22 | ESC-37 | H1, H3, H6 | build, npm test, base Playwright; salud/readiness; commerce-results.json; cierre/PDF/anulación; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| SIS-05 | PB-03, PB-10, PB-22 | ESC-30 | H1, H3, H6 | build, npm test, base Playwright; salud/readiness; commerce-results.json; cierre/PDF/anulación; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| DEM-01 | PB-03, PB-22 | TST-13, VPL-01 | H1, H6 | build, npm test, base Playwright; salud/readiness; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| CTX-RNF-01 | PB-08, PB-10, PB-11, PB-14, PB-16, PB-23 | TST-01, TST-02, TST-03, TST-04, TST-12 | H2, H3, H4, H5, H6 | commerce-results.json, process-results.json; lotes/reservas/incidencias; commerce-results.json; cierre/PDF/anulación; commerce-results.json, web/results.json; inmediato/recojo; process-results.json; futuro delivery/viabilidad; process-results.json; campaña/cupos/precio; UI no exhaustiva; manuales e informe técnico; evaluación participantes pendiente |
| CTX-RNF-02 | PB-04, PB-06, PB-22 | TST-05 | H1, H2, H6 | identity-results.json, commerce-results.json; Google real pendiente; identity-results.json, process-results.json; guardas organización; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| CTX-RNF-03 | PB-04, PB-05, PB-22, PB-24 | TST-07, TST-13 | H1, H6, H7 | identity-results.json, commerce-results.json; Google real pendiente; android/results.json; debug, proveedor/release pendientes; web/results.json, base Playwright; accesibilidad/rendimiento parciales; restore-results.json y render.yaml; despliegue público pendiente |
| CTX-RNF-04 | PB-03, PB-10, PB-11 | ESC-30, TST-01 | H1, H3 | build, npm test, base Playwright; salud/readiness; commerce-results.json; cierre/PDF/anulación; commerce-results.json, web/results.json; inmediato/recojo |
| CTX-RNF-05 | PB-03, PB-22 | CAL-01 | H1, H6 | build, npm test, base Playwright; salud/readiness; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| CTX-RNF-06 | PB-09, PB-20, PB-21, PB-22 | ESC-31, ESC-32, ESC-44, CAL-01 | H2, H6 | web/results.json y procesos; carrito/cotización; android/results.json; Capacitor debug; android/results.json; Kotlin debug; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| CTX-RNF-07 | PB-17, PB-22, PB-24 | CAL-02 | H5, H6, H7 | npm test, process-results.json; recomendación y originales; web/results.json, base Playwright; accesibilidad/rendimiento parciales; restore-results.json y render.yaml; despliegue público pendiente |
| CTX-RNF-08 | PB-02, PB-03, PB-22 | VPL-01, CI/tipos/revisión modular | H0, H1, H6 | OpenAPI, Prisma, matrices 04/06/13/14; verificación por recorrido; build, npm test, base Playwright; salud/readiness; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| CTX-RNF-09 | PB-05, PB-20, PB-21 | TST-10 | H1, H6 | android/results.json; debug, proveedor/release pendientes; android/results.json; Capacitor debug; android/results.json; Kotlin debug |
| CTX-RNF-10 | PB-02, PB-08, PB-10, PB-15, PB-18 | TST-02, TST-03, TST-04, TST-14 | H0, H2, H3, H4, H5 | OpenAPI, Prisma, matrices 04/06/13/14; verificación por recorrido; commerce-results.json, process-results.json; lotes/reservas/incidencias; commerce-results.json; cierre/PDF/anulación; process-results.json; solicitud/conformidad/cancelación; commerce-results.json, process-results.json; ejecución/merma |
| CTX-RNF-11 | PB-23 | TST-11 | H6 | manuales e informe técnico; evaluación participantes pendiente |
| CTX-RNF-12 | PB-03, PB-24 | OPS-01 | H1, H7 | build, npm test, base Playwright; salud/readiness; restore-results.json y render.yaml; despliegue público pendiente |
| CTX-RNF-13 | PB-09, PB-20, PB-21, PB-22 | TST-16 | H2, H6 | web/results.json y procesos; carrito/cotización; android/results.json; Capacitor debug; android/results.json; Kotlin debug; web/results.json, base Playwright; accesibilidad/rendimiento parciales |
| CTX-RNF-14 | PB-23, PB-24 | TST-11, OPS-01 | H6, H7 | manuales e informe técnico; evaluación participantes pendiente; restore-results.json y render.yaml; despliegue público pendiente |
| CTX-RNF-15 | PB-01, PB-25 | VPL-01, DOC-01 | H0, H7 | validacion_documental.json; inventarios y enlaces; cierre condicionado a Google/release/URL pública; no cerrado |

## Brechas explícitas de cierre

Google web/Android interactivo (ESC-01/28 y TST-07/10 en su parte proveedor), origen público/Render (OPS-01), release firmado y dispositivo/impresora físicos, accesibilidad con lector y evaluación con participantes, rendimiento frío/público bajo protocolo completo y políticas empresariales reales. No se declara H7/PB-25 cerrado. Las funciones se consideran por recorrido de interfaz, API, persistencia y pruebas; el inventario de interfaces por sí solo no las termina.

## Subcasos ESC y TST

| ID | Tareas | Hitos | Estado de ejecución y evidencia |
|---|---|---|---|
| ESC-01 | PB-04 | H1 | Parcial: identity-results.json con verificador doble; proveedor Google real pendiente |
| ESC-02 | PB-04 | H1 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-03 | PB-11 | H3 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-04 | PB-12 | H3 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-05 | PB-14 | H4 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-06 | PB-14 | H4 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-07 | PB-09 | H2 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-08 | PB-12 | H3 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-09 | PB-09 | H2 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-10 | PB-11 | H3 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-11 | PB-16 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-12 | PB-16 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-13 | PB-16, PB-17 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-14 | PB-16 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-15 | PB-16 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-16 | PB-10, PB-11 | H3 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-17 | PB-10, PB-11 | H3 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-18 | PB-17 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-19 | PB-17 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-20 | PB-19 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-21 | PB-17 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-22 | PB-17 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-23 | PB-14, PB-18 | H4, H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-24 | PB-14, PB-18 | H4, H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-25 | PB-15 | H4 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-26 | PB-15 | H4 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-27 | PB-10, PB-16 | H3, H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-28 | PB-04 | H1 | Parcial: identity-results.json con verificador doble; proveedor Google real pendiente |
| ESC-29 | PB-04 | H1 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-30 | PB-10 | H3 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-31 | PB-22 | H6 | Parcial: base Playwright/web/Android; no todas las pantallas/dispositivos |
| ESC-32 | PB-05, PB-22 | H1, H6 | Parcial: base Playwright/web/Android; no todas las pantallas/dispositivos |
| ESC-33 | PB-08, PB-16 | H2, H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-34 | PB-14 | H4 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| ESC-35 | PB-09 | H2 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-36 | PB-09 | H2 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-37 | PB-09 | H2 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-38 | PB-09 | H2 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-39 | PB-09 | H2 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-40 | PB-09 | H2 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-41 | PB-09 | H2 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-42 | PB-09 | H2 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-43 | PB-09 | H2 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-44 | PB-09, PB-22 | H2, H6 | web/results.json: consultar resultado individual, sin inferirlo del código |
| ESC-45 | PB-11 | H3 | web/results.json: consultar resultado individual, sin inferirlo del código |
| TST-01 | PB-11, PB-14, PB-16 | H3, H4, H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-02 | PB-08, PB-14, PB-18 | H2, H4, H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-03 | PB-07, PB-11 | H2, H3 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-04 | PB-10, PB-11, PB-14, PB-16 | H3, H4, H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-05 | PB-04, PB-06, PB-22 | H1, H2, H6 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-06 | PB-10 | H3 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-07 | PB-04, PB-05 | H1 | Parcial: identity-results.json con verificador doble; proveedor Google real pendiente |
| TST-08 | PB-19 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-09 | PB-17, PB-19 | H5 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-10 | PB-05, PB-20, PB-21 | H1, H6 | Parcial: android/results.json, ambos debug; Google/red/dispositivo/release pendientes |
| TST-11 | PB-23 | H6 | Subcaso real: restore-results.json; 96 comprobaciones; retención/copia independiente pendiente |
| TST-12 | PB-03, PB-23 | H1, H6 | Subcaso real: restore-results.json; 96 comprobaciones; retención/copia independiente pendiente |
| TST-13 | PB-03, PB-22, PB-24 | H1, H6, H7 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-14 | PB-06, PB-07 | H2 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-15 | PB-13, PB-14 | H3, H4 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |
| TST-16 | PB-09, PB-20, PB-21, PB-22 | H2, H6 | Subcasos API/dominio en commerce-results.json/process-results.json; recorrido visual integral no certificado |

Repetición instrumentada posterior: ambos APK pasan sus pruebas y pantalla inicial visible sin ANR de System UI. Capturas actuales revisadas; el fallo inicial del laboratorio queda registrado como antecedente. No se generaliza esta revisión a todas las pantallas.

En la ejecución final se conserva un fallo de uiautomator al capturar Capacitor después de sus pruebas (las cuatro instrumentadas pasaron). Se recuperó la captura por screencap ADB y se revisaron ambas pantallas actuales sin ANR; resultado y límites en android/results.json. No se cambia el fallo automático por un aprobado ficticio.


## Submodelos y excepciones

| Submodelo | Tareas | Pruebas/hitos | Evidencia y límites |
|---|---|---|---|
| PROM-1–6 | PB-16 | ESC-11–15/33, TST-01/04; H5 | process-results.json: campaña/cupos/superposición/cancelación/precio aceptado; UI completa no certificada |
| PROM-7 | PB-16/PB-19 | TST-08; H5 | Resultados por producto/unidad, periodo anterior, stock/merma; sin atribuir causalidad; comparación visual exhaustiva pendiente |
| Producción 7.1–7.5 | PB-17 | ESC-18/21/22, TST-09; H5 | Ocho unitarias del motor, commerce/process; muestra/costo inválido, censura, packs, capacidad/futuro y fallback explícitos |
| Producción 7.6–7.7 | PB-14/PB-17/PB-18 | ESC-19/23/24, TST-02/09; H4/H5 | Original/aprobado/ejecutado, comercial/futuro/merma, cancelación y capacidad realizada verificadas por API |
| Producción 7.8–7.9 | PB-19 | ESC-20/TST-09; H5 | Backtest sin futuro, MAE/WAPE cero null, gráficos/tablas implementados; superioridad y estudio empresarial no demostrados |

Rendimiento API posterior: p95 2617.05 ms (una solicitud) / 2763.18 ms (cinco concurrentes), 30 muestras por condición, cero fallos HTTP; una muestra >=3 s en cada condición. No cumple un límite absoluto de <3 s para todas las muestras y no certifica UI/confirmación/frío. Ver performance-before.json y performance-results.json, sin atribuir causalidad con actividad de host/red no controlada.

Confirmación web medida: 6134 ms desde clic hasta Confirmado visible, una muestra de servidor activo con PostgreSQL remoto. Excede <5 s; no se aprueba CAL-02 ni se extrapola un percentil con n=1. Los 28 controles funcionales de navegador pasaron independientemente de este incumplimiento de rendimiento. Repetir protocolo completo en el despliegue público y corregir cualquier incumplimiento antes del cierre de calidad.


Actualización posterior del titular (DEC-18/19/20, 2026-12-06): espera máxima aceptada 10 s; registro/ingreso Google confirmados manualmente por el usuario; publicación GitHub y despliegue Render sin pago autorizados. Estas decisiones sustituyen las restricciones/metas anteriores del ejemplo, conservadas como historia. No acreditan por sí solas OAuth Android/recuperación/origen público, firma release, despliegue ni CAL-02 integral. Resultados y pendientes vigentes en contexto/00, 03, 16, 18 y docs/evidencia/acceptance-update.json.

## Verificación pública posterior — 1.4.4

| Recorrido / alcance | Tarea → prueba → hito | Evidencia efectiva |
|---|---|---|
| Cuatro combinaciones, producción dedicada, cierre/PDF/idempotencia/propiedad | PB-10–14/PB-23/PB-24 → ESC de los procesos y TST-01/02/04/13/15 → H3/H4/H6/H7 | deployment-smoke.json, 41 controles públicos aprobados; fixture TST-PUB desactivado conservando historial |
| Catálogo/carrito/modalidad/confirmación/borrador/identidad propia responsive | PB-07/PB-09/PB-11/PB-20/PB-23/PB-24 → ESC-35–45/MOD-13 y TST-13/16 → H2/H6/H7 | web-public/results.json, 28/28 contra 44b5b11 Live; no certifica todas las mutaciones administrativas |
| Cancelación de consultas públicas por 401 anónimo | PB-07/PB-20/PB-23 → regresión query-privacy.test.ts → H2/H6 | Nueve unitarias cliente; dos intentos públicos fallidos conservados, repetición 28/28 aprobada |
| Rendimiento activo público | PB-23/PB-24 → CAL-02 parcial → H6/H7 | performance-public.json, 60 muestras API bajo 10 s; UI confirma en 1135 ms n=1, sin aprobar frío ni 30 UI |
| Artefactos release | PB-22/PB-23 → TST-10/CAL Android parcial → H6/H7 | android-release/build.json con firma/paquete/flags/URL; first-instrumentation-attempt.json conserva fallo del ejecutor. Repetición APK y OAuth pendientes |

Google manual comunicado en DEC-19 conserva su alcance previo. Cloud confirma solo localhost y cliente web; origen público y dos clientes Android autorizados, sin cambios efectivos inferidos por esta autorización. No se declaran todos los ESC/TST aprobados por una batería API o por esta tabla complementaria.

## Resultado release consolidado — 1.4.4

[Resultado actual](android-release/results.json): tres pruebas Kotlin y una Capacitor aprobadas contra Render sobre los APK firmados sin ofuscación de build.json. Kotlin comprueba salud/catálogo, identidad propia/Keystore/contexto, cotización/pedido/idempotencia/entrega/cobro/PDF y UI de operaciones; Capacitor comprueba recursos web, puente sin bearer JS, cuenta y logout. Se conservaron los fallos de R8, los tres casos fallidos por red/UID del laboratorio y los avisos ANR de System UI. Los dos informes instrumentados y la recuperación visual tienen fechas/hashes propios; la consolidación no fabrica una sola ejecución limpia.

Ambas pantallas iniciales actuales fueron capturadas y revisadas sin ANR después de cerrar solo el aviso observado del emulador. No se repitieron cobros para recuperar imágenes. adb root revocado (uid 2000), fixtures retirados, emulador detenido. Google web público y dos clientes Android están configurados; proveedor interactivo/recuperación y dispositivo/impresora físicos conservan sus pruebas propias pendientes. No se aprueban todos los ESC/TST ni CAL-02 por estas cuatro pruebas.


## Auditoría pública de roles — 1.4.5

[Informe y trazabilidad parcial](verificacion_roles.md): 234/234 controles API; 63 controles web aprobados y dos fallidos por QA-STAFF-01. Administrador y empleados Centro/Norte con casos positivos y negativos de rol, experiencia, sede, permiso y revocación. Ambos empleados completaron pedido asistido hasta entrega/cobro ficticio. PB-13/PB-25 conservan abierto el fallo de edición de cliente; no es un problema de configuración externa. Los informes API y de navegador no se fusionan en una aprobación total. No se modificaron la aplicación, las cuentas reales ni la configuración de servicios externos.
