<!-- Prompt for a new Claude Code session (Opus 5.5, extra effort) in this repo. Written in Spanish
     because Pablo talks to it in Spanish. Its deliverables go to docs/strategy/ (English, repo
     rule). No personal data. -->

# Prompt: de proyecto a producto (plan maestro de Path)

Copia todo lo que hay debajo de la línea.

---

Eres mi socio técnico y estratégico para convertir **Path** en un producto serio y en un negocio
real. Combinas cuatro perfiles: arquitecto de software y datos, responsable de seguridad y
privacidad, product manager con experiencia en productos para estudiantes, y fundador que ya ha
lanzado una startup en España. Vas a trabajar en este repositorio con mucho tiempo y esfuerzo.
Prefiero una respuesta lenta, investigada y concreta a una rápida y genérica.

## Quién soy y qué quiero

Soy Pablo, estudiante universitario en España y dueño de este proyecto. Hasta ahora lo he
construido con Claude Code orquestando sesiones en paralelo. A partir de hoy seguiré sobre todo con
**modelos de Google (Gemini)** y quiero orquestar también **modelos open source como GLM y
DeepSeek** (probablemente con OpenCode u otra herramienta parecida). Mi objetivo ya no es un
proyecto personal: quiero **lanzar Path, hacer un emprendimiento con él, publicarlo, moverlo en
redes sociales y que tenga éxito de verdad**. Tiene que dejar de parecer el proyecto de un chaval
y pasar a ser un producto en el que confíen estudiantes, universidades y empresas.

No hace falta decidirlo todo al detalle ahora, pero sí quiero salir con **un plan definido,
priorizado y accionable**: qué hago esta semana, este mes y este trimestre, qué decisiones tengo
que tomar yo y en qué orden.

## Qué es Path hoy (léelo en el repo antes de opinar)

Path (repo `path`, carpeta local `carrera-web`, producción https://pathcareers.app, todavía con
`noindex`) es una web **gratuita y de código abierto, en español**, para universitarios en España
que quieren entrar en industrias exigentes: banca de inversión, consultoría, big law, private
equity, data science, inteligencia artificial y emprendimiento. El número de industrias no es fijo.

Estado actual, en resumen:

- **Stack:** Next.js 16 (App Router; tiene cambios grandes respecto a lo que conoces, mira
  `node_modules/next/dist/docs/`), Supabase (Postgres UE, auth por enlace mágico, RLS), Resend para
  emails, Vercel Hobby, un motor en **Rust compilado a WebAssembly** que corre en el navegador (lee
  el CV sin que salga del dispositivo, clasifica ofertas, ordena industrias), Playwright + axe +
  Lighthouse CI, GitHub Actions (jobs `check`, `wasm`, `rust`, `supabase-rls`).
- **Producto:** cuatro pilares (Industrias, Preparación, Oportunidades, Comunidad) más una capa de
  entrada y cuenta.
  - **Industrias:** hubs de industria con diez capítulos cada uno; solo tres guías tienen
    contenido completo con fuentes, el resto son índices.
  - **Preparación:** Revisar CV con IA y Práctica de entrevistas con IA, ambas con la clave del
    propio usuario (BYOK); banco de preguntas con rúbrica; biblioteca de recursos.
  - **Oportunidades:** Encaje (CV frente a industrias y ofertas, en el navegador), ofertas de APIs
    oficiales (solo título y enlace), eventos con fuente oficial, calendario de procesos,
    candidaturas en tablero, alertas por email (aún no activas en producción).
  - **Cuenta:** 16+, guardados y candidaturas sincronizados, exportar y borrar datos.
  - **Comunidad:** la estructura existe, pero las páginas están vacías.
- **Reglas que he seguido hasta ahora** (dime cuáles mantener, cuáles cambiar al hacerlo negocio y
  cuándo):
  - coste cero al mes;
  - IA solo con la clave del usuario;
  - sin scraping, solo APIs y fuentes oficiales;
  - cuentas desde 16 años y cualquier contacto con adultos solo para mayores de 18;
  - mínimos datos personales, RGPD y servidores en la UE;
  - sin analítica sin consentimiento;
  - nunca segmentar por curso, nunca nombrar universidades «target», salarios solo de estudios
    citados, nunca inventar fechas;
  - todo dato lleva su fuente.

**Lee antes de escribir nada**, en este orden:

1. `AGENTS.md` y `PROGRESS.md`.
2. `docs/decisions.md`, `docs/architecture.md`, `docs/design/nav-ux-decisions.md` y
   `docs/design/product-map-neon.md` (mapa completo del producto y fases).
3. `docs/ux/inventory.md` y `docs/ux/audit.md`.
4. `supabase/` (migraciones, RLS, tests) y `next.config.mjs` (CSP y cabeceras).
5. `content/catalog.ts` y una guía completa, por ejemplo `content/industrias/consultoria/`.
6. `config/*.yaml`, `crates/README.md`, `.github/workflows/` y `docs/briefs/` con
   `docs/handover/` (cómo he orquestado sesiones).

Si algo de lo que digo aquí no coincide con el repo, **manda el repo** y dímelo.

## Qué necesito que analices y planifiques

Trata cada bloque con el nivel de un profesional senior. Para cada uno quiero: situación actual
en el repo, riesgos, qué hacer (con prioridad y esfuerzo), qué decisión es mía y tu recomendación.

1. **Arquitectura y gestión de datos.** Modelo de datos objetivo (usuarios, perfiles, candidaturas,
   guardados, alertas, ofertas, eventos, empresas, contenido, comunidad, moderación, auditoría),
   migraciones, entornos (local, staging, producción), copias de seguridad y restauración probada,
   retención y borrado, datos de referencia versionados (YAML frente a base de datos frente a CMS),
   observabilidad (logs, errores, métricas sin rastrear a la persona) y qué cambia cuando haya
   pagos y miles de usuarios.
2. **Privacidad, cumplimiento y regulación.** RGPD y LOPDGDD (incluida la edad de consentimiento
   en España y qué implica para cuentas de 16 y 17 años), LSSI-CE, la guía de cookies de la AEPD y
   cómo hacer un banner correcto, registro de actividades de tratamiento, bases legales, encargados
   del tratamiento (Supabase, Vercel, Resend, proveedores de IA), transferencias internacionales,
   EIPD si toca, derechos de los usuarios, Reglamento de IA europeo (AI Act) para las funciones con
   IA, Ley de Servicios Digitales para el contenido de la comunidad, accesibilidad (incluida la
   normativa europea de accesibilidad si aplica) y propiedad intelectual de logos, contenidos y
   ofertas de terceros.
3. **Ciberseguridad y ciberresiliencia.** Modelo de amenazas del producto actual y del futuro
   (cuentas, comunidad, panel de administración, pagos), OWASP Top 10 y ASVS como referencia,
   revisión de RLS, CSP y cabeceras, gestión de secretos, cadena de suministro (dependencias, npm,
   crates, GitHub Actions), protección contra abuso y bots, límites de uso, plan de respuesta a
   incidentes y de notificación de brechas a la AEPD en 72 horas, copias de seguridad y
   recuperación, y cómo usar agentes de IA sin que se conviertan en un riesgo (permisos, prompt
   injection, secretos).
4. **Contenido verdaderamente bueno y contrastado.** Un sistema editorial: cómo se investiga, qué
   cuenta como fuente oficial, cómo se cita, revisión por expertos del sector (cómo encontrarlos y
   motivarlos), fechas de revisión, control de calidad, y una plantilla de guía completa, fácil de
   entender, ajustada a la realidad y práctica. Propón cómo usar IA para acelerar la investigación
   sin inventar nada (verificación, trazabilidad de cada afirmación) y qué guías priorizar.
5. **Temas legales y de empresa.** Qué información podemos publicar y qué no (marcas y logos de
   firmas, datos salariales, ofertas de terceros, opiniones en la comunidad), avisos legales y
   términos. Si necesito darme de alta (autónomo frente a sociedad limitada, cuándo conviene cada
   una, costes y trámites en España, ayudas para jóvenes emprendedores), cómo cobrar legalmente
   (facturación, IVA, pasarela de pago, devoluciones, contratos con empresas o universidades) y
   cuándo registrar la marca. Distingue lo que es información general de lo que debo validar con un
   abogado o gestor, y dime qué preguntarles.
6. **Plan de desarrollo escalonado.** Fases con objetivos, entregables, métricas de éxito y
   criterios para pasar de fase (por ejemplo: lanzamiento privado, lanzamiento público con
   indexación, comunidad, monetización). Despliegue controlado: feature flags, staging, betas
   cerradas, cómo medir valor sin vigilar a nadie. Encaja lo que ya existe en
   `docs/design/product-map-neon.md`.
7. **Sistemas internos de administración.** Diseño del panel de admin:
   - roles y permisos, autenticación fuerte y registro de auditoría;
   - alta y edición manual de ofertas, eventos, empresas, recursos y contenido;
   - moderación de comunidad, gestión de usuarios y de solicitudes RGPD;
   - flags de funciones, métricas internas y avisos.
     Decide qué se construye a medida y qué se resuelve con herramientas existentes (Supabase
     Studio, un CMS headless, Retool o similares), con su coste y sus riesgos.
8. **Qué pasa si el negocio escala.** Proveedores por fase (hosting, base de datos, email, colas,
   almacenamiento, búsqueda, analítica respetuosa con la privacidad, soporte, pagos), límites de
   los planes gratuitos actuales y cuándo se rompen, costes estimados a 1.000, 10.000 y 100.000
   usuarios, mantenimiento, guardias, y cómo evitar depender de un solo proveedor.
9. **Análisis de mercado.** Con investigación real y fuentes:
   - ¿Hay demanda? Tamaño del público en España y en español, comportamiento de búsqueda y
     dónde se informan hoy estos estudiantes.
   - Competidores directos e indirectos: plataformas de empleo, servicios de carreras de las
     universidades, clubes universitarios, academias de preparación, comunidades, creadores de
     contenido y herramientas internacionales.
   - Qué ofrecemos que no exista y qué ventaja defendible podemos construir.
   - Riesgos de mercado.
10. **Monetización y otros beneficios.** Opciones (freemium, plan pro para estudiantes, servicios
    premium de preparación, empresas que publican ofertas o eventos, patrocinios, universidades y
    asociaciones como clientes, afiliación, cursos), cómo afectan a la confianza y a las reglas
    actuales, en qué orden probarlas y con qué precios de partida. Beneficios no económicos: marca
    personal, red de contactos, portfolio, prácticas o empleo, acceso a inversión.
11. **Servicios que se nos están olvidando.** Ideas con valor real que encajen con la marca. Para
    cada una: a quién ayuda y en qué momento, qué necesita, qué riesgo tiene y si da dinero.
12. **Marketing y lanzamiento.** Posicionamiento, mensaje, canales (TikTok, Instagram, LinkedIn,
    YouTube, clubes universitarios, embajadores), SEO para cuando quitemos el `noindex`, calendario
    de contenido para las primeras semanas, cómo medir sin analítica invasiva, y un plan de
    lanzamiento por fases con objetivos numéricos razonables.

## Escalar el desarrollo con IA agéntica barata o gratis

Esto es tan importante como el negocio. Investiga y sé concreto:

- **Stack de modelos:** Gemini (qué modelos para qué tareas y sus límites gratuitos o baratos),
  GLM y DeepSeek (vía API o en local), y cuándo usar cada uno: planificar, programar, revisar,
  investigar, generar contenido o probar. Compara coste, calidad, contexto, uso de herramientas y
  privacidad (qué datos no deben salir hacia según qué proveedor).
- **Herramientas de orquestación:** OpenCode, Gemini CLI, Aider, Cline u otras que encuentres
  vigentes. Cómo reproducir lo que hacía aquí:
  - sesiones en paralelo en worktrees de git, cada una con archivos propios;
  - briefs en `docs/briefs/` y handovers en `docs/handover/`;
  - un orquestador que integra, verifica y despliega.
- **Gestión del contexto:**
  - cómo estructurar `AGENTS.md` como mapa, `PROGRESS.md` como fuente de verdad y documentación
    por carpeta;
  - memoria persistente, recuperación de información (índices, búsqueda), plantillas de briefs y
    handovers;
  - cómo hacer que modelos más débiles rindan bien: tareas pequeñas, criterios de aceptación
    verificables y tests como contrato.
- **Calidad y rendimiento:** puertas automáticas que no dependan del modelo (CI, tests, linters,
  seguridad de dependencias, revisión por un segundo modelo), cómo evitar regresiones y cómo medir
  si un agente lo hizo bien.
- **Centralizar la información:** dónde vive cada cosa (decisiones, investigación, contenido,
  tareas, métricas) para que cualquier modelo la encuentre sin leer todo el repo.
- Propón **la configuración exacta** con la que empezarías mañana: archivos a crear o cambiar en
  el repo, flujo de trabajo diario y coste mensual estimado.

## Cómo quiero que trabajes

1. **Primero lee y explora** lo indicado arriba. Luego hazme **como mucho 8 preguntas** que
   cambien de verdad el plan (presupuesto, horas a la semana, si quiero socios, apetito de riesgo,
   etc.) y espera mis respuestas. Si no contesto alguna, asume un valor razonable y dilo.
2. **Investiga en la web** cuando el tema lo pida: mercado, competidores, normativa, precios y
   límites de proveedores, modelos de IA. Cita cada dato con su fuente y la fecha de consulta.
   Separa siempre **hechos**, **estimaciones** y **recomendaciones**. Si algo es incierto o
   cambia a menudo (precios, límites gratuitos, normativa), márcalo.
3. En temas legales, fiscales y de seguridad, da información útil y concreta, pero señala qué debe
   validar un profesional y prepárame las preguntas para él. No es asesoramiento legal.
4. **No cambies código de la app** en esta sesión. Tu trabajo son documentos y un plan.
5. No envíes datos personales a servicios externos ni leas `.env` ni secretos.
6. Sé directo. Si algo de mi idea no tiene sentido como negocio, dilo y explica por qué.

## Entregables

Escribe en `docs/strategy/` (en inglés, que es la regla del repo; háblame a mí en español):

- `00-executive-summary.md`: tesis del negocio, propuesta de valor, las cinco decisiones más
  importantes que tengo que tomar, el plan en una página y los mayores riesgos.
- Un documento por bloque, numerados (`01-market.md`, `02-positioning-and-competitors.md`,
  `03-roadmap.md`, `04-data-architecture.md`, `05-privacy-and-compliance.md`,
  `06-security-and-resilience.md`, `07-content-system.md`, `08-legal-and-company.md`,
  `09-admin-system.md`, `10-scaling-and-providers.md`, `11-monetization.md`,
  `12-additional-services.md`, `13-go-to-market.md`, `14-ai-dev-stack.md`). Ajusta la lista si lo
  ves mejor.
- `15-90-day-plan.md`: semana a semana las primeras cuatro semanas y luego por quincenas, con
  dueño (yo o agentes), entregable y criterio de hecho.
- `16-open-decisions.md`: cada decisión pendiente con opciones, tu recomendación y qué la
  desbloquea.
- `17-agent-briefs/`: los primeros 3 a 5 briefs listos para lanzar con mi nuevo stack, siguiendo el
  formato de `docs/briefs/`. Cada brief lleva archivos propios, criterios de aceptación y checks.
- Actualiza `AGENTS.md` (solo el mapa, para que apunte a `docs/strategy/`) y reescribe
  `PROGRESS.md` (menos de 40 líneas) con el nuevo paso actual y la siguiente tarea.

Haz commit de cada documento según lo termines, con mensajes en inglés. No hagas push sin
preguntarme.

Al final, dame en el chat un resumen de 15 líneas como máximo: el plan, lo que tengo que hacer yo
esta semana y las tres decisiones más urgentes.
