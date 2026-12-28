/**
 * Verified active-recall concept checks for the four core chapters (`como-funciona`,
 * `subsectores`, `sueldos`, `proceso`) across all seven industries.
 *
 * Factual discipline: every prompt and key answer is derived strictly from facts already
 * published and cited in the corresponding `content/industrias/<slug>/<chapter>.mdx` file.
 */

import type { IndustrySlug, SectionSlug } from "../../../content/catalog";

export type QuickCheckItem = {
  id: string;
  industrySlug: IndustrySlug;
  chapterSlug: SectionSlug;
  prompt: string;
  answer: string;
};

export const QUICK_CHECKS: readonly QuickCheckItem[] = [
  /* ---------------------------------------------------------------- Consultoría */
  {
    id: "consultoria-como-funciona",
    industrySlug: "consultoria",
    chapterSlug: "como-funciona",
    prompt:
      "Según la AEC (2025), ¿qué peso tiene el primer empleo en las contrataciones júniores de consultoría en España y qué tres grandes modelos de firma conviven?",
    answer:
      "El 72 % de las contrataciones júniores corresponde al primer empleo (en un sector de 298.000 profesionales y 23.635 millones de euros en 2025). Conviven tres modelos principales: estrategia (MBB y afines), Big Four multidisciplinares y consultoría tecnológica e implementación.",
  },
  {
    id: "consultoria-subsectores",
    industrySlug: "consultoria",
    chapterSlug: "subsectores",
    prompt:
      "¿Cómo divide el XIX Convenio colectivo estatal las áreas técnicas y de consultoría, y cómo cambia la vía de entrada entre estrategia y Big Four o tecnología?",
    answer:
      "El XIX Convenio distingue el Área 3 (software y sistemas), el Área 4 (consultoría de negocio, tecnológica, nube, datos e IA) y el Área 5 (ciberseguridad). Estrategia evalúa con entrevistas de caso y programas específicos, mientras Big Four y tecnología priorizan prácticas curriculares, de verano y programas júniores.",
  },
  {
    id: "consultoria-sueldos",
    industrySlug: "consultoria",
    chapterSlug: "sueldos",
    prompt:
      "¿Qué reflejan exactamente las tablas salariales del XIX Convenio en el BOE para 2026-2027 y qué cláusula puede afectar a futuras subidas?",
    answer:
      "Fijan el mínimo legal bruto anual en 14 pagas (en 2026, E2 parte de 18.210,40 € en Área 4 y 17.819,00 € en Área 3), no los sueldos reales de mercado. Además, el artículo 7 permite compensar y absorber subidas de convenio con mejoras voluntarias ya abonadas por la empresa.",
  },
  {
    id: "consultoria-proceso",
    industrySlug: "consultoria",
    chapterSlug: "proceso",
    prompt:
      "¿Cuál es la diferencia clave en el uso permitido de IA entre preparar una candidatura y hacer pruebas online en firmas como BCG, Bain y McKinsey?",
    answer:
      "BCG y McKinsey permiten usar IA para pulir el CV o practicar (BCG pide transparencia y nunca reemplazar tu pensamiento), pero tanto Bain (en Sova o TestGorilla) como McKinsey prohíben estrictamente usar IA en pruebas digitales o generar respuestas en directo.",
  },

  /* ---------------------------------------------------------------- Inteligencia artificial */
  {
    id: "ia-como-funciona",
    industrySlug: "inteligencia-artificial",
    chapterSlug: "como-funciona",
    prompt:
      "¿Qué tres tipos de entorno concentran el trabajo en IA en España y qué organismo público supervisa su uso ético y normativo?",
    answer:
      "Consultoras tecnológicas y de negocio (las de la AEC concentran el 67 % del sector TI español), centros públicos de supercomputación e investigación como el BSC-CNS, y empresas de producto o equipos internos. La supervisión ética y normativa en España corresponde a la AESIA.",
  },
  {
    id: "ia-subsectores",
    industrySlug: "inteligencia-artificial",
    chapterSlug: "subsectores",
    prompt:
      "¿Qué cuatro familias de puestos estructuran la IA en España y qué líneas de investigación documenta el AI Institute del BSC-CNS?",
    answer:
      "IA aplicada (AI Engineer), ML Engineering, investigación aplicada y MLOps / gobierno de IA. El AI Institute del BSC-CNS organiza sus vacantes en Applied Intelligence, Computer Vision, Language Modelling, Single and Multi Agent Research Team, Trustworthiness and Evaluation, y Responsibility and Ethics.",
  },
  {
    id: "ia-sueldos",
    industrySlug: "inteligencia-artificial",
    chapterSlug: "sueldos",
    prompt:
      "En el XIX Convenio TIC (BOE 2026-2027), ¿qué mínimo legal anual en 14 pagas fija el nivel E2 de Área 3 y qué compensación mínima existe para teletrabajo al 100 %?",
    answer:
      "El nivel de entrada E2 del Área 3 (software y sistemas) parte de 17.819,00 € brutos anuales en 2026 (18.353,57 € en 2027), con paso automático a E1 tras tres años efectivos. El teletrabajo regular al 100 % tiene una compensación mínima de 18,21 € brutos al mes en 2026 (18,76 € en 2027).",
  },
  {
    id: "ia-proceso",
    industrySlug: "inteligencia-artificial",
    chapterSlug: "proceso",
    prompt:
      "¿Qué regla práctica conviene seguir sobre herramientas de IA durante un proceso técnico de IA según lo que publican firmas como BCG y Bain?",
    answer:
      "Asumir que en pruebas cronometradas y entrevistas en directo cualquier asistente está prohibido salvo permiso explícito: Bain prohíbe IA, grabaciones o transcripción en sus evaluaciones digitales, mientras BCG admite usarla al preparar la candidatura con transparencia y nunca como sustituto de tu pensamiento.",
  },

  /* ---------------------------------------------------------------- Data science */
  {
    id: "ds-como-funciona",
    industrySlug: "data-science",
    chapterSlug: "como-funciona",
    prompt:
      "¿En qué se diferencian un equipo de datos centralizado y uno embebido en producto para un perfil junior?",
    answer:
      "En un equipo centralizado trabajas junto a perfiles sénior de datos que revisan tu SQL, estadística y Python, aunque algo más lejos de las decisiones de negocio. En un equipo embebido ves de cerca el impacto en producto y experimentos, pero si eres la única persona de datos tendrás menos corrección técnica profunda.",
  },
  {
    id: "ds-subsectores",
    industrySlug: "data-science",
    chapterSlug: "subsectores",
    prompt:
      "¿Qué distingue a un Analytics Engineer de un Data Scientist de producto y de un Data Engineer?",
    answer:
      "El Analytics Engineer modela tablas limpias, documentadas y probadas en el data warehouse para unificar definiciones; el Data Scientist de producto diseña tests A/B, estima impacto causal y construye modelos predictivos; el Data Engineer diseña pipelines de ingesta, arquitectura en la nube y disponibilidad a escala.",
  },
  {
    id: "ds-sueldos",
    industrySlug: "data-science",
    chapterSlug: "sueldos",
    prompt:
      "¿Qué diferencia hay entre el mínimo legal de entrada (E2) del Área 3 y del Área 4 en el XIX Convenio para 2026, y qué garantiza su cláusula de SMI?",
    answer:
      "En 2026, el mínimo bruto anual en 14 pagas en E2 es de 17.819,00 € en Área 3 (software y sistemas) y 18.210,40 € en Área 4 (consultoría). La cláusula de garantía actualiza al SMI cualquier nivel afectado asegurando al menos 80 € de separación entre niveles profesionales.",
  },
  {
    id: "ds-proceso",
    industrySlug: "data-science",
    chapterSlug: "proceso",
    prompt:
      "¿Qué formato de prueba práctica documenta Bain para determinados perfiles técnicos y analíticos, y qué cuatro pilares suelen evaluarse en Data Science?",
    answer:
      "Bain documenta un reto práctico para casa (take-home challenge) con un plazo habitual de tres días y presentación posterior. En conjunto, los procesos evalúan SQL realista, Python y estadística aplicada, experimentación y criterio de negocio para convertir los números en una recomendación clara.",
  },

  /* ---------------------------------------------------------------- Private equity */
  {
    id: "pe-como-funciona",
    industrySlug: "private-equity",
    chapterSlug: "como-funciona",
    prompt:
      "¿Qué exige la Ley 22/2014 en España a una entidad de capital-riesgo (ECR) y qué rentabilidad histórica registró el sector según EY-Parthenon y SpainCap (2025)?",
    answer:
      "Exige autorización de la CNMV y mantener al menos el 60 % del activo computable en el coeficiente obligatorio de inversión (con patrimonio mínimo de 1.650.000 € en FCR o 1.200.000 € de capital en SCR). Entre 2006 y 2024 (187 fondos), la TIR neta agregada fue del 11,1 % y el TVPI de 1,6x.",
  },
  {
    id: "pe-subsectores",
    industrySlug: "private-equity",
    chapterSlug: "subsectores",
    prompt:
      "Según el estudio de EY-Parthenon y SpainCap (2025), ¿qué TIR neta marca cada gran estrategia (Private Equity, Venture Capital y fondos sostenibles artículos 8 y 9 SFDR)?",
    answer:
      "Los fondos de Private Equity registran una TIR neta del 11,6 %, los de Venture Capital un 8,9 % y los fondos sostenibles clasificados como artículos 8 y 9 SFDR alcanzan un 15,2 %.",
  },
  {
    id: "pe-sueldos",
    industrySlug: "private-equity",
    chapterSlug: "sueldos",
    prompt:
      "¿Qué estimación salarial recoge Michael Page 2026 para Analista y Asociado en Private Equity en España, y cómo tributa el carried interest según la Ley 28/2022?",
    answer:
      "Michael Page 2026 estima 35-55K € base (+10-40 % bonus) para Analista y 55-75K € (+20-50 % bonus) para Asociado, sin incluir carry. La Ley 28/2022 (DA 53ª LIRPF) califica el carried interest como rendimiento del trabajo y permite integrarlo al 50 % si se cumplen los requisitos legales.",
  },
  {
    id: "pe-proceso",
    industrySlug: "private-equity",
    chapterSlug: "proceso",
    prompt:
      "¿Cómo suele estructurarse la contratación de Private Equity en España frente a un programa directo europeo como el de Warburg Pincus?",
    answer:
      "En España la mayoría de procesos son fuera de ciclo (off-cycle) al abrirse una vacante en un equipo pequeño, mientras programas directos como el Europe Analyst Programme de Warburg Pincus siguen un calendario anual publicado (apertura en agosto, entrevistas en septiembre y octubre, Superday en octubre e incorporación el agosto siguiente) y culminan habitualmente con un test de modelización LBO.",
  },

  /* ---------------------------------------------------------------- Banca de inversión */
  {
    id: "ib-como-funciona",
    industrySlug: "banca-de-inversion",
    chapterSlug: "como-funciona",
    prompt:
      "¿En qué se diferencia un grupo de producto de un grupo de sector en banca de inversión, y por qué ventas y trading es otro trabajo?",
    answer:
      "Los grupos de producto (M&A, ECM, DCM, reestructuraciones) ejecutan un tipo concreto de operación, mientras los de sector llevan la relación con los clientes de esa industria; una operación suele juntar a ambos. Ventas y trading (Global Markets) compra y vende valores al ritmo diario del mercado, no por calendario de operaciones corporativas.",
  },
  {
    id: "ib-subsectores",
    industrySlug: "banca-de-inversion",
    chapterSlug: "subsectores",
    prompt:
      "¿Qué distingue a una boutique independiente de un banco CIB global y del área de transacciones de una Big Four en España?",
    answer:
      "La boutique independiente ofrece asesoramiento puro sin prestar capital con balance propio; el banco CIB combina asesoramiento con balance para conceder financiación y colocar emisiones; y las Big Four lideran el volumen por número de operaciones en España, pero dentro de transacciones conviven el asesoramiento en M&A y la due diligence financiera.",
  },
  {
    id: "ib-sueldos",
    industrySlug: "banca-de-inversion",
    chapterSlug: "sueldos",
    prompt:
      "Según el estudio de Michael Page 2026 para España, ¿qué rangos estima para un Analista en M&A nacional frente a M&A internacional, y qué limitaciones tiene el dato?",
    answer:
      "Estima 45–50K € base (+10–30 % bonus) en M&A nacional y 50–65K € (+20–40 % bonus) en M&A internacional. Son estimaciones no auditadas, no precisan si la base es bruta o neta ni reflejan un mal año, y no equivalen a lo que paga una firma concreta.",
  },
  {
    id: "ib-proceso",
    industrySlug: "banca-de-inversion",
    chapterSlug: "proceso",
    prompt:
      "¿Qué límite de candidaturas aplica Goldman Sachs en sus prácticas fuera de ciclo y qué métodos de valoración cita Rothschild como parte del trabajo del analista?",
    answer:
      "Goldman Sachs permite presentarse a un máximo de cuatro combinaciones de negocio y ubicación por año (las demás se retiran solas). Rothschild señala que el trabajo del analista incluye valoración por flujos descontados, comparables de cotizadas y de transacciones, y valoraciones basadas en LBO.",
  },

  /* ---------------------------------------------------------------- Big Law */
  {
    id: "biglaw-como-funciona",
    industrySlug: "big-law",
    chapterSlug: "como-funciona",
    prompt:
      "¿Qué cuatro pasos legales exige España para ejercer como abogado en un despacho de negocios y qué peso tienen las prácticas externas en el Máster de Acceso?",
    answer:
      "Grado en Derecho, Máster de Acceso a la Abogacía (cuyas prácticas externas suponen la mitad de su contenido), Examen de Estado de aptitud profesional y colegiación como ejerciente.",
  },
  {
    id: "biglaw-subsectores",
    industrySlug: "big-law",
    chapterSlug: "subsectores",
    prompt:
      "¿Necesitas elegir especialidad jurídica el primer día en Big Law, y qué cuatro categorías de empleador distingue el estudio de Signium con la UFV?",
    answer:
      "No necesariamente: Pérez-Llorca rota a sus nuevas incorporaciones por tres equipos durante los primeros quince meses (cinco meses en cada uno) y A&O Shearman organiza su programa de verano con rotaciones por todas sus áreas. Signium y la UFV distinguen despachos nacionales, despachos internacionales, divisiones legales de Big Four y boutiques.",
  },
  {
    id: "biglaw-sueldos",
    industrySlug: "big-law",
    chapterSlug: "sueldos",
    prompt:
      "Según el XXI estudio de Signium y la UFV (datos de 2025), ¿cuál es la retribución media total de un Becario y de un Júnior (1-3 años), y por qué hay que leerla con cautela?",
    answer:
      "Registra una media bruta anual de 18.276 € para Becario y 46.026 € para Júnior (43.410 € fijos más 2.616 € variables). Hay que leerla con cautela porque mezcla despachos nacionales, internacionales, divisiones legales de Big Four y boutiques sobre más de 7.000 profesionales.",
  },
  {
    id: "biglaw-proceso",
    industrySlug: "big-law",
    chapterSlug: "proceso",
    prompt:
      "En el examen de acceso a la abogacía de 2026 (Orden PJC/298/2026), ¿cómo se calcula la nota final y cómo puntúan los errores en el test?",
    answer:
      "La nota final pondera el 70 % de la prueba estatal (50 preguntas comunes en dos horas y 25 específicas en una hora) y el 30 % de la nota del máster, exigiendo un 5 sobre 10 para el apto. Cada acierto suma un punto, cada error resta un tercio y las preguntas sin responder no cuentan.",
  },

  /* ---------------------------------------------------------------- Emprendimiento */
  {
    id: "emp-como-funciona",
    industrySlug: "emprendimiento",
    chapterSlug: "como-funciona",
    prompt:
      "¿Qué requisitos básicos exige la Ley 28/2022 (Ley de Startups) para certificar una empresa emergente en ENISA y qué tipo de Impuesto sobre Sociedades habilita?",
    answer:
      "Antigüedad máxima de cinco años (siete en biotecnología, energía o industria), menos de 10 millones de euros de facturación anual, sede o establecimiento en España, al menos el 60 % de la plantilla con contrato laboral en España, sin dividendos y no cotizada. Habilita un Impuesto sobre Sociedades del 15 % durante los primeros cuatro ejercicios positivos.",
  },
  {
    id: "emp-subsectores",
    industrySlug: "emprendimiento",
    chapterSlug: "subsectores",
    prompt:
      "¿Qué instrumentos específicos ofrece la Ley 28/2022 a startups en sectores regulados (como fintech o salud digital) y qué ventana de antigüedad da a las deep tech?",
    answer:
      "Permite solicitar licencias de prueba temporales de hasta un año (advirtiendo por escrito al usuario), promueve sandboxes regulatorios e impulsa la compra pública innovadora. Además, amplía hasta siete años la ventana de antigüedad para empresas de base tecnológica en sectores como biotecnología, energía o industria.",
  },
  {
    id: "emp-sueldos",
    industrySlug: "emprendimiento",
    chapterSlug: "sueldos",
    prompt:
      "¿Qué ventajas fiscales y de cuotas introduce la Ley 28/2022 para stock options, autocartera en SL y emprendedores en pluriactividad?",
    answer:
      "Eleva la exención en IRPF por entrega de acciones o ejercicio de opciones de 12.000 € a 50.000 € anuales, habilita hasta un 20 % de autocartera en SL emergentes para planes de retribución, y bonifica al 100 % la cuota mínima de autónomos hasta tres años si emprendes en pluriactividad.",
  },
  {
    id: "emp-proceso",
    industrySlug: "emprendimiento",
    chapterSlug: "proceso",
    prompt:
      "¿Qué plazos y aranceles fija la Ley 28/2022 al crear una SL emergente con estatutos tipo por CIRCE (capital inferior a 3.100 €) y cuánto tiene ENISA para certificarla?",
    answer:
      "Fija 60 € de notario y 40 € de registro (con publicación en el BORME exenta) y calificación registral en 6 horas hábiles (frente a 5 días hábiles sin estatutos tipo). Una vez recibida la solicitud completa, ENISA dispone de tres meses para resolver la certificación.",
  },
];

/** Returns all active-recall checks associated with a specific industry chapter. */
export function getQuickChecksForChapter(
  industrySlug: string,
  chapterSlug: string,
): QuickCheckItem[] {
  return QUICK_CHECKS.filter(
    (item) => item.industrySlug === industrySlug && item.chapterSlug === chapterSlug,
  );
}
