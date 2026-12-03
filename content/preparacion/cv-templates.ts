/**
 * Plain-text, ATS-safe CV and cover letter templates for /preparacion/cv.
 * All names, universities, companies and contact details are fictional placeholders.
 * Kept free of em dashes and middle dots to match Path's copy conventions.
 */

export type CvTemplateId = "cv-es" | "cv-en" | "carta-es";

export type CvTemplate = {
  id: CvTemplateId;
  tabLabel: string;
  title: string;
  badge: string;
  whenToUse: string;
  filename: string;
  /** BCP 47 language code for the template body (WCAG 3.1.2 Language of Parts). */
  lang: "es" | "en";
  content: string;
};

export const CV_TEMPLATES: readonly CvTemplate[] = [
  {
    id: "cv-es",
    tabLabel: "CV en español",
    title: "CV en español (1 página, estudiante o recién graduado)",
    badge: "1 página, España",
    whenToUse:
      "Úsala para prácticas y puestos junior en España cuando la oferta esté en español. Pégala en Google Docs, Word o LaTeX en una sola columna y exporta siempre a PDF con texto seleccionable.",
    filename: "plantilla-cv-es.txt",
    lang: "es",
    content: `NOMBRE APELLIDOS
Ciudad, España | +34 600 000 000 | nombre.apellidos@ejemplo.com | linkedin.com/in/nombre-apellidos

FORMACIÓN ACADÉMICA
Universidad de ejemplo, Ciudad                                     Sept 2022 - Jun 2026 (esperado)
Grado en [Nombre del grado]
- Nota media: [X,X / 10] (inclúyela solo si refuerza tu candidatura)
- Asignaturas relevantes: [3 o 4 materias ligadas directamente al puesto]
- Intercambio académico: [Universidad de destino, País] (Semestre de otoño 2025)

EXPERIENCIA
Empresa o institución de ejemplo, Ciudad                           Jun 2025 - Ago 2025
Becario/a en [Área o equipo]
- [Verbo de acción] [qué hiciste] con [herramienta o método], logrando [resultado medible].
- Automaticé el informe semanal de ventas en Excel y SQL, reduciendo la preparación de 4 h a 45 min.
- Analicé datos de 120 clientes activos y resumí 3 recomendaciones de retención para la reunión mensual.

Organización o negocio local, Ciudad                               Oct 2024 - May 2025
[Puesto a tiempo parcial o voluntariado]
- Coordiné turnos y cierre de caja de un equipo de 4 personas en fines de semana de alta demanda.
- Atendí a clientes en español e inglés resolviendo incidencias de pedido en el momento.

ACTIVIDADES Y PROYECTOS
Asociación universitaria de [tema], Universidad de ejemplo         Oct 2023 - Actualidad
Responsable de [eventos / análisis / comunicación]
- Organicé 3 talleres prácticos con 120 asistentes y cerré la colaboración de 5 ponentes externos.

Trabajo de fin de grado o proyecto propio: [Título breve]          Feb 2025 - Jun 2025
- Diseñé un modelo en Python sobre datos públicos de demanda eléctrica (error medio del 7 %).

IDIOMAS Y HERRAMIENTAS
- Idiomas: Español (nativo), Inglés (C1, titulación oficial si aplica), [Tercer idioma (B2)].
- Herramientas: Excel avanzado (tablas dinámicas, búsqueda, macros), PowerPoint, SQL, Python (pandas).
- Intereses: [2 o 3 intereses concretos y verificables que aporten conversación real].`,
  },
  {
    id: "cv-en",
    tabLabel: "CV en inglés",
    title: "CV in English (1 page, international consulting & finance format)",
    badge: "1 página, internacional",
    whenToUse:
      "Úsala para procesos en inglés, oficinas en Londres o firmas internacionales. Sin foto, sin fecha de nacimiento y en una sola página estricta.",
    filename: "plantilla-cv-en.txt",
    lang: "en",
    content: `FIRST LAST
City, Spain (open to relocation) | +34 600 000 000 | first.last@example.com | linkedin.com/in/first-last

EDUCATION
Example University, City, Spain                                    Sep 2022 - Jun 2026 (Expected)
BSc / BA in [Degree Title]
- GPA: [X.X / 10] (Top [X]% of cohort, if officially documented)
- Relevant coursework: [Corporate Finance, Econometrics, Algorithms, Commercial Law]
- Exchange semester: [Host University, Country] (Autumn 2025)

EXPERIENCE
Example Firm, City                                                 Jun 2025 - Aug 2025
Summer Intern, [Team or Practice]
- [Action verb] [specific analysis or deliverable] using [tool], resulting in [quantified impact].
- Built a weekly KPI tracker in Excel and SQL for 15 product lines, cutting manual reporting time by 60%.
- Prepared 12 client-ready slides benchmarking 8 European peers on revenue growth and operating margin.

Example Organisation, City                                         Oct 2024 - May 2025
[Part-time Role or Research Assistant]
- Cleaned and validated a survey dataset of 1,400 responses in Python, identifying 3 pricing segments.
- Co-authored the methodology annex for an internal working paper alongside 2 faculty researchers.

EXTRACURRICULARS & LEADERSHIP
University [Consulting / Finance / Tech / Law] Society             Oct 2023 - Present
[VP of Events / Team Lead]
- Led a 6-student committee running 4 hands-on workshops attended by 180 undergraduates.
- Managed a EUR 2,500 annual budget and secured venue support from 2 local partners.

Independent Project: [Short Project Title]                         Feb 2025 - May 2025
- Published a reproducible notebook comparing 3 forecasting models on public energy data (GitHub link).

SKILLS & LANGUAGES
- Languages: Spanish (Native), English (Fluent, C1), [Third language (Intermediate, B2)]
- Technical: Excel (modelling, pivot tables), PowerPoint, SQL, Python (pandas, scikit-learn), Git
- Interests: [2 or 3 specific, concrete interests rather than generic labels]`,
  },
  {
    id: "carta-es",
    tabLabel: "Carta de presentación",
    title: "Carta de presentación o correo de candidatura (español)",
    badge: "3 párrafos, español",
    whenToUse:
      "Úsala cuando el formulario pida carta de motivación o cuando envíes tu candidatura por correo electrónico. Tres párrafos breves: encaje con el puesto, dos pruebas concretas y cierre directo.",
    filename: "plantilla-carta-es.txt",
    lang: "es",
    content: `Asunto: Candidatura para [Nombre del puesto o programa] - Nombre Apellidos

Hola [Nombre de la persona o equipo de selección de Empresa]:

Me presento al programa de [Nombre del puesto o prácticas] en [Nombre de la empresa] porque [motivo concreto y verificable: área, tipo de proyectos o problema que te interesa y relación directa con tu formación actual en Grado o Máster].

En el último año he puesto en práctica estas habilidades en dos situaciones concretas. Primero, durante [prácticas, proyecto o asociación], [verbo de acción, tarea realizada y resultado medible]. Segundo, en [otra experiencia, trabajo parcial o TFG], [verbo de acción, problema resuelto e impacto demostrable]. En ambos casos aprendí a trabajar con plazos exigentes y a traducir análisis en decisiones claras.

Adjunto mi CV en una página con el detalle de mi formación y experiencia. Estoy disponible para realizar las pruebas del proceso o ampliar cualquier punto en una entrevista a partir de [fecha o disponibilidad].

Gracias por tu tiempo.

Un saludo,
Nombre Apellidos
+34 600 000 000 | nombre.apellidos@ejemplo.com | linkedin.com/in/nombre-apellidos`,
  },
];
