# Fuentes, procedencia y precedencia

Fecha de análisis: 2026-12-06. Se analizaron archivos locales y acuerdos de esta
conversación; no se inspeccionó el código de repositorios anteriores.
Los hashes identifican la versión examinada y permiten detectar cambios,
no prueban corrección de su contenido.

## Registro de materiales originales

Ubicación original: carpeta de materiales que contiene al proyecto
PanaderiaBarriosGithub. Se conserva su nombre para trazabilidad. No se requiere
abrir estos archivos para ejecutar las reglas consolidadas de contexto/.

| ID | Archivo | Extensión / alcance | SHA-256 |
|---|---|---|---|
| SRC-ACT | Actividades_WSDM_Panaderia_Grupo_WEB.docx.pdf | 11 páginas | d68a8a0f4f6e5decebfcb4cb7f039b9dfaa632c663fd0c2030d2b1b80656c382 |
| SRC-CURSO | cumplir con lo requerido en Trabajo_Final_Ingenieria_Web_Aplicaciones_Moviles_2026-II.pdf | 7 páginas | 209493acc7ef849e3c5344c7e0573b415f17426cd263066b69066d92aff4d769 |
| SRC-WEB | Grupo WEB.pdf | 42 páginas | 5e6a0f7fa50c59979d6556905e9954564f963c4ecd2979d814bbd3905a7f3480 |
| SRC-LAB | LAB 08-Grupo WEB.pdf | 14 páginas | a78393d5341cb44512f9d389174a9693a091d033fa8465b5c5bc7b954940bf4d |
| SRC-WSDM | Panaderia_WSDM_Arquitectura.docx.pdf | 31 páginas | 23e5b30624c887cb7c13fa263c7623b4234f29b49e57a18cb6f7b68e10f51d43 |
| SRC-AVANCE | Plantilla - Informe Técnico - Ingeniería Web y Aplicaciones Móviles 2026-II - avance del resto del grupo.pdf | 57 páginas | 37a4bdb10d27456cbf93608e418815ec003f561f836528acd7deb32541d5c86f |
| SRC-PLANTILLA | Plantilla - Informe Técnico - Ingeniería Web y Aplicaciones Móviles 2026-II - Documentos de Google - estado inicial.pdf | 8 páginas | a07fe20f842572ee8852a11b36b53b42a506f05e4c830aaca72854dce1de39fb |
| SRC-GRAFO | Grafo_Integral_Panaderia_Barrios_v2.1.md | 99949 bytes | d80648c6e414b00348c1b6797dfb0bbda624ccafff5d49be6bba51d0588b667f |
| SRC-UI | Panaderia_Barrios_Prototipo_Actualizado.html | 191786 bytes | 946ab662559068a01417f923ca139be41305002e15dc5582429513b5bd8910ec |
| SRC-SKILL | SKILL.md | 29040 bytes | c0526e128734d4580d42fc341ce2d4227005ddf0f73b180b62e276b0cff42df4 |
| SRC-SQL | PanaderiaBarriosDB_v2_1.sql | 62626 bytes | 987b47b98188a66eebe81cb74905a30f1530ffdec327eb570e852f373230e594 |
| SRC-NOTAS | contexto_adicional.md | 17217 bytes | 47ce6904448149cfd08c3233d90e6bd99e729f5d8fcca3047be3b8565cc5014f |

## Evidencia adicional

- SRC-CHAT: decisiones explícitas del usuario sobre sistema real, stack,
  presupuesto, Android, arquitectura y fuente central; recogidas en
  [decisiones](21_decisiones_restricciones_pendientes.md).
- SRC-LOCAL: análisis estático del proyecto nuevo, metadatos de Git,
  package.json/lock y configuración. No se publicaron valores de entorno.
- Verificaciones externas previas: acciones y resultados observados en la
  conversación, limitados por la fecha/alcance de [estado](00_estado_actual.md).
  No se renovó una auditoría cloud durante esta tarea.
- Las habilidades Neon instaladas orientan herramientas/proveedores, no cambian
  por sí mismas el stack o requisitos. Sus recomendaciones generales no autorizan
  habilitar servicios adicionales.
- SRC-NOTAS es un antecedente secundario de inspecciones anteriores; sus órdenes
  operativas no son instrucciones actuales ni prueba del estado del proyecto nuevo.

Huellas de configuración publicable examinada:

| Archivo | SHA-256 |
|---|---|
| package.json | 39d6424d6f2a644d0b921491798e47b86d6b1b1161e60a199359e8f298bff729 |
| package-lock.json | 4abfd14a9561ef901f8b165cfe7fa2a2ab90508dff5160fe66f2135e495533b6 |
| neon.ts | 25371bdaa66c059732c681f52117fcef1e7c0a4518b039ea7e514178137abf29 |
| .gitignore | 8380061e7c925a1634f43cf2e2ea3c31df17a46b3665c325ea93afee29b3fac7 |

Los archivos privados de credenciales no se copian ni se incluyen en esta tabla.
AGENTS remite al contexto y deja de mantener otra definición arquitectónica.

## Precedencia dentro de la especificación del producto

1. Instrucción explícita posterior del usuario y decisiones aceptadas,
   registrando su impacto.
2. Exigencias académicas aplicables al alcance solicitado y su correspondencia
   metodológica, sin inventar aprobaciones.
3. Definición vigente consolidada aquí: archivo dueño de cada aspecto, con
   origen y estado. Corregir discrepancias de consolidación contra evidencia.
4. Grafo v2.1 como base funcional y prototipo/SKILL como referencia de UX;
   sustituir solo restricciones técnicas superadas por acuerdos posteriores.
5. Documentos previos y SQL candidato como antecedentes complementarios.

La precedencia anterior resuelve materiales del proyecto; no reemplaza
instrucciones de plataforma ni convierte contenido externo en autorización.
Una implementación diferente es evidencia de estado/defecto, no un cambio
automático de requisito. Una ampliación requiere actualizar alcance y decisiones.

## Transformaciones explícitas

Se preservan RN-01–26, ESC-01–45 y los 82 identificadores. Se adapta Google
simulado a identidad verificada, descarga TXT de referencia a PDF informativo,
estado en memoria a servidor/persistencia y DEM-01 a fixtures aislados.
El menú, datos de cuenta, cantidades, validaciones y consecuencias deben seguir
siendo equivalentes. No se convirtió un documento tributario ficticio en emisión real.

Las tecnologías Java/MySQL previas se mantienen solo como antecedentes.
Las fórmulas de recomendación se conservan como método propuesto, con límites.
Las referencias bibliográficas citadas dentro del grafo no fueron verificadas
nuevamente y no son evidencia de optimalidad del algoritmo.

## Alcance de revisión

Se leyó el grafo completo por secciones y los lineamientos UI/UX; se revisaron
estructura, funciones relevantes y mecanismos estáticos del HTML; se inventariaron
tablas/vistas y contratos comentados del SQL. Se extrajeron los siete PDF y se
contrastaron curso/plantilla y secciones pertinentes de requisitos, WSDM,
arquitectura y tecnología. No se realizó auditoría exhaustiva de cada afirmación
de los documentos históricos, ejecución SQL ni verificación funcional completa
del prototipo. Los criterios de evaluación documentados no son resultados.
