# Gemini Deep Research prompts (one per industry, 2026-11-29)

How to use: paste the **common block** and then **one industry block** into a new Gemini Deep
Research chat (one industry per run, so each report goes deep). Save each result as PDF in
`docs/research/sources/gemini-<industry>-2026-12.pdf`; a session turns it into a digest
`docs/research/<industry>.md` and checks every claim against the primary source before anything
reaches `content/` (rule 8 in `AGENTS.md`: Gemini is a lead, never a citation).

## Common block (paste first, every time)

```text
Eres un investigador riguroso. Prepara un informe en español para una guía gratuita y abierta
dirigida a estudiantes universitarios en España que quieren entrar en la industria indicada abajo.
España primero; Londres y el resto de Europa solo cuando un estudiante en España suele optar a
esos puestos desde aquí.

Reglas de fuentes (obligatorias):
- Cada afirmación factual lleva su fuente con URL completa, nombre del editor y fecha de
  publicación o de consulta. Prioriza fuentes primarias: webs oficiales de las empresas (páginas
  de carreras y programas), reguladores y organismos públicos (CNMV, Banco de España, Ministerio de
  Justicia, BOE, INE, SEPE, Eurostat), colegios profesionales, informes salariales con nombre
  (Michael Page, Hays, Robert Walters, PageGroup, Spencer Stuart, etc.) y asociaciones del sector.
  Foros, blogs y agregadores solo como "según guías de preparación" y marcados como tales.
- Si no encuentras una fuente primaria, dilo ("no verificado") en vez de suponer. No inventes
  cifras, fechas ni nombres de programas.
- Indica para cada dato si es de España, de Europa o global, y su año.

Restricciones del producto (respétalas en todo el informe):
- No segmentes por curso o año de carrera; describe requisitos tal y como los publica cada
  empresa (titulación, disponibilidad, idiomas).
- No nombres universidades "target" ni hagas rankings de universidades.
- Sueldos: solo rangos por nivel tomados de estudios salariales con nombre, nunca el sueldo de una
  empresa concreta.
- Fechas de procesos: solo si una página oficial las publica para el ciclo 2026-2027; si no,
  escribe "sin fecha oficial publicada" y explica en qué meses suele moverse según fuentes
  secundarias, marcadas como tales.

Estructura del informe (usa exactamente estas secciones):
1. Cómo funciona la industria en España: qué hace, tipos de empresas, tamaño del mercado con
   fuente, cómo gana dinero, tendencias 2025-2026.
2. Empresas: lista de empresas con presencia real en España (sede u oficina), agrupadas por tipo,
   con enlace a su página oficial de carreras o programas para estudiantes.
3. El trabajo: puestos de entrada y su día a día, horas habituales (con fuente), herramientas,
   progresión típica por niveles y tiempos de ascenso.
4. Sueldos: rangos por nivel en España (base y variable) de al menos dos estudios con nombre;
   compara y explica diferencias de metodología.
5. Proceso de selección: canales (prácticas, programas de graduados, off-cycle, candidatura
   directa), fases y pruebas (tests online, casos, entrevistas técnicas y de encaje, assessment
   centres) con ejemplos oficiales cuando existan; calendario como se indica arriba.
6. Preparación: qué conocimientos y habilidades se evalúan; recursos gratuitos o de bajo coste
   de calidad (libros, cursos, guías oficiales), en español e inglés.
7. Personas y perfiles: trayectorias públicas de profesionales en España (solo información que
   ellos mismos publican), qué estudiaron y cómo entraron, sin datos personales sensibles.
8. Preguntas abiertas y desacuerdos entre fuentes: lista de lo que no has podido verificar.

Al final: tabla de todas las fuentes (URL, editor, fecha, tipo: primaria/secundaria) y un
resumen de 10 líneas con lo más útil para un estudiante que empieza hoy.
```

## Industry blocks (paste one after the common block)

### Banca de inversión (refresh of an existing guide)

```text
Industria: banca de inversión en España (M&A, ECM, DCM, financiación estructurada, leveraged
finance; bancos globales con oficina en Madrid, bancos nacionales, boutiques). Céntrate en lo que
haya cambiado en 2025-2026 respecto a lo que ya sabemos: programas de prácticas y de graduados
publicados por cada banco en España, pruebas online actuales (por ejemplo HireVue, tests de
razonamiento), estudios salariales 2026, y el acceso a Londres desde España (visados y derecho a
trabajar tras el Brexit para ciudadanos de la UE, con fuente oficial del Gobierno británico).
```

### Consultoría (refresh)

```text
Industria: consultoría en España: estrategia (MBB y boutiques), consultoría de gestión y
transformación de las Big Four y firmas tecnológicas, y consultoras españolas. Verifica en las
webs oficiales las pruebas actuales (McKinsey Solve, BCG Casey u otras evaluaciones con IA, tests
de Bain, casos escritos), los formatos de entrevista de caso y los programas para estudiantes en
España. Diferencia claramente estrategia, gestión y tecnología en puestos, sueldos y procesos.
```

### Big law (refresh)

```text
Industria: grandes despachos de abogados en España (despachos españoles grandes y despachos
internacionales con oficina en Madrid o Barcelona). Incluye el acceso a la abogacía en España
(máster de acceso, prácticas externas, Examen de Estado: convocatorias y requisitos según el
Ministerio de Justicia y el BOE), programas de prácticas y de becarios de cada despacho, áreas de
práctica, y estudios salariales de asociados por nivel.
```

### Private equity (new guide)

```text
Industria: private equity y venture capital en España (gestoras españolas de mid-market, fondos
paneuropeos con oficina en Madrid, growth y venture). Explica cómo se entra (casi siempre desde
banca de inversión, consultoría o Big Four transaction services, y los pocos programas para
recién graduados que existan), el papel de los headhunters y el "on-cycle" si aplica en Europa,
las pruebas típicas (modelos LBO, casos de inversión, paper LBO) con fuentes, el tamaño del
mercado español (ASCRI / SpainCap, Invest Europe) y estudios salariales con nombre por nivel.
```

### Data science (new guide)

```text
Industria: data science y analítica de datos en España (banca y seguros, consultoría, tecnológicas,
retail, startups y sector público). Distingue data analyst, data scientist, analytics engineer y
machine learning engineer en tareas, requisitos y progresión. Procesos: pruebas técnicas (SQL,
Python, estadística, take-home), entrevistas de producto y de negocio; programas de prácticas y de
graduados publicados en España; certificaciones que de verdad piden las ofertas (con fuentes como
informes de empleo o estudios salariales), y rangos salariales por nivel de estudios con nombre.
```

### Roles de IA (new guide)

```text
Industria: roles de inteligencia artificial en España: ML/AI engineer, applied scientist, research
engineer, AI product manager, forward deployed engineer y solutions engineer en empresas de IA,
tecnológicas, consultoras y empresas que adoptan IA. Explica qué hace cada rol y cómo se entra
desde un grado (portfolio, proyectos, investigación, open source), las pruebas habituales
(entrevistas de código, de diseño de sistemas de ML, de casos de negocio), los programas de
prácticas o residencias publicados por empresas con presencia en España, el marco regulatorio que
afecta al trabajo (Reglamento europeo de IA, AESIA) y rangos salariales por nivel de estudios con
nombre. Señala qué es tendencia pasajera y qué tiene fuentes sólidas.
```
