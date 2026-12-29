import type { Company } from "./types";
import { src, wiki } from "./source";

const IE_BIG4 = src(
  "Las Big 4: vías de entrada (prácticas, internships de verano, curriculares)",
  "IE Business School",
  "https://www.ie.edu/uncover-ie/es/las-big-4-ie-business-school/",
  "2026-12-03",
);
const CONSULTANCY_EU = src(
  "Spain's top 10 strategy and management consulting firms for graduates",
  "Consultancy.eu",
  "https://www.consultancy.eu/news/7425/spains-top-10-strategy-and-management-consulting-firms-for-graduates",
  "2026-12-03",
);
const FORBES_MA = src(
  "PwC lidera el asesoramiento en transacciones en España en 2025 (rankings de LSEG y otros, según PwC)",
  "Forbes España",
  "https://forbes.es/liderazgo/852987/pwc-lidera-el-asesoramiento-en-transacciones-en-espana-en-2025-por-decimocuarto-ano-consecutivo-segun-varios-rankings/",
  "2026-11-27",
);

export const consultoria: Company[] = [
  {
    slug: "mckinsey",
    name: "McKinsey & Company",
    logo: "mckinsey",
    aliases: ["McKinsey"],
    kind: "Consultoría estratégica",
    industries: ["consultoria", "data-science"],
    line: "La mayor y más antigua de las tres grandes consultoras de estrategia (MBB).",
    bio: [
      {
        text: "McKinsey asesora a empresas, gobiernos y otras organizaciones sobre estrategia y gestión, sobre todo en finanzas y operaciones. La fundó James O. McKinsey en 1926.",
        cite: [1],
      },
      {
        text: "Junto con BCG y Bain forma el grupo que en el sector se llama MBB. Es la más antigua y la más grande de las tres.",
        cite: [1],
      },
    ],
    founded: { text: "1926", cite: [1] },
    hq: { text: "Nueva York, Estados Unidos", cite: [2] },
    size: { text: "Unas 40.000 personas en el mundo (2026)", cite: [2] },
    spain: [{ text: "Tiene oficinas en Madrid y Barcelona.", cite: [3] }],
    cities: ["Madrid", "Barcelona"],
    entry: [
      {
        title: "Business Analyst Intern (Tech & AI)",
        text: "Prácticas en el perfil de analista con foco en tecnología e inteligencia artificial.",
        cite: [4],
      },
    ],
    tips: [
      {
        text: "Prepara el caso en voz alta y la entrevista de experiencia personal por separado: la firma explica las dos en su página de entrevistas.",
        cite: [5],
      },
      "Lleva dos historias propias de liderazgo o de conflicto con detalle: qué hiciste tú y qué cambió.",
    ],
    web: "https://www.mckinsey.com/",
    careers: "https://www.mckinsey.com/careers",
    sources: [
      wiki("McKinsey & Company", "https://en.wikipedia.org/wiki/McKinsey_%26_Company"),
      wiki("McKinsey & Company (Q310207)", "https://www.wikidata.org/wiki/Q310207", "Wikidata"),
      CONSULTANCY_EU,
      src(
        "Business Analyst Intern, Tech & AI",
        "McKinsey & Company",
        "https://www.mckinsey.com/careers/search-jobs/jobs/businessanalystintern-techai-110126",
        "2026-12-03",
      ),
      src(
        "Interviewing at McKinsey",
        "McKinsey & Company",
        "https://www.mckinsey.com/careers/interviewing",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "bcg",
    name: "Boston Consulting Group",
    logo: "bcg",
    aliases: ["BCG", "Boston Consulting Group (BCG)"],
    kind: "Consultoría estratégica",
    industries: ["consultoria", "inteligencia-artificial", "data-science"],
    line: "Consultora de estrategia global, con unidades propias de tecnología e IA.",
    bio: [
      {
        text: "BCG es una de las tres grandes consultoras de estrategia, con McKinsey y Bain. Se fundó en 1963 y tiene su sede en Boston.",
        cite: [1],
      },
      {
        text: "Además de la consultoría clásica, en España trabajan BCG X, BCG Digital Ventures y BCG Platinion, los equipos que construyen producto, datos y tecnología.",
        cite: [2],
      },
    ],
    founded: { text: "1963", cite: [1] },
    hq: { text: "Boston, Estados Unidos", cite: [1] },
    spain: [
      { text: "Más de 600 personas entre las oficinas de Madrid y Barcelona.", cite: [2] },
      {
        text: "Celebró en junio de 2026 la octava edición de su BCG Women's Boot Camp Spain.",
        cite: [3],
      },
    ],
    cities: ["Madrid", "Barcelona"],
    entry: [
      {
        title: "Prácticas",
        text: "De dos a tres meses, para último curso de grado o máster. La solicitud está abierta todo el año.",
        cite: [2],
      },
      {
        title: "Associate",
        text: "El puesto de entrada para quien termina la carrera.",
        cite: [2],
      },
      {
        title: "BCG Women's Boot Camp Spain",
        text: "Programa para mujeres estudiantes de grado o máster de cualquier universidad española.",
        cite: [3],
      },
    ],
    tips: [
      {
        text: "Decide antes de aplicar si te interesa la consultoría generalista o un perfil técnico: su página del proceso explica cada paso.",
        cite: [4],
      },
      {
        text: "Lee sus normas sobre el uso de IA en la candidatura antes de escribir la carta.",
        cite: [5],
      },
    ],
    web: "https://www.bcg.com/",
    careers: "https://careers.bcg.com/global/en/locations/spain",
    sources: [
      wiki("Boston Consulting Group", "https://en.wikipedia.org/wiki/Boston_Consulting_Group"),
      src(
        "Jobs in Spain",
        "Boston Consulting Group",
        "https://careers.bcg.com/global/en/locations/spain",
        "2026-12-03",
      ),
      src(
        "BCG Women's Boot Camp Spain (VIII edición)",
        "Boston Consulting Group",
        "https://www.bcg.com/press/17april2026-impulsa-la-viii-edicion-del-bcg-womens-boot-camp-spain-para-acercar-la-consultoria-estrategica-al-talento-femenino",
        "2026-12-03",
      ),
      src(
        "BCG interview process",
        "Boston Consulting Group",
        "https://careers.bcg.com/global/en/interview-process",
        "2026-12-03",
      ),
      src(
        "Using AI in your application process",
        "Boston Consulting Group",
        "https://careers.bcg.com/global/en/careers-in-ai/using-ai-application-process",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "bain",
    name: "Bain & Company",
    logo: "bain",
    aliases: ["Bain"],
    kind: "Consultoría estratégica",
    industries: ["consultoria", "private-equity"],
    line: "Consultora de estrategia, la tercera de las MBB, muy ligada al private equity.",
    bio: [
      {
        text: "Bain asesora a empresas, administraciones y entidades sin ánimo de lucro. La fundó en 1973 Bill Bain, antiguo vicepresidente de BCG, con un grupo de compañeros.",
        cite: [1],
      },
      {
        text: "En 1984 separó su negocio de inversión en Bain Capital, que hoy es una gestora distinta.",
        cite: [1],
      },
    ],
    founded: { text: "1973", cite: [1] },
    hq: { text: "Boston, Estados Unidos", cite: [1] },
    size: { text: "Unas 19.000 personas en el mundo (2026)", cite: [2] },
    spain: [
      {
        text: "Oficina en Madrid desde 1994 (calle de Velázquez 86D), integrada con Lisboa en Bain Iberia.",
        cite: [3],
      },
    ],
    cities: ["Madrid"],
    entry: [
      {
        title: "Prácticas",
        text: "Para grado y posgrado, desde unos pocos días hasta un verano completo.",
        cite: [4],
      },
    ],
    tips: [
      {
        text: "Practica la prueba en línea: Bain publica qué formatos usa (Sova y TestGorilla) y qué herramientas no permite.",
        cite: [5],
      },
      {
        text: "Su página de preparación incluye casos de ejemplo. Haz al menos uno con cronómetro.",
        cite: [6],
      },
    ],
    web: "https://www.bain.com/",
    careers: "https://www.bain.com/es/careers/",
    sources: [
      wiki("Bain & Company", "https://en.wikipedia.org/wiki/Bain_%26_Company"),
      wiki("Bain & Company (Q764850)", "https://www.wikidata.org/wiki/Q764850", "Wikidata"),
      src(
        "Oficina de Madrid",
        "Bain & Company",
        "https://www.bain.com/es-es/offices/madrid/",
        "2026-12-03",
      ),
      src(
        "Estudiantes (prácticas de unos días a un verano completo)",
        "Bain & Company",
        "https://bain.com/es-cl/careers/work-with-us/students/",
        "2026-12-03",
      ),
      src(
        "Digital assessment",
        "Bain & Company",
        "https://www.bain.com/careers/hiring-process/digital-assessment/",
        "2026-12-03",
      ),
      src(
        "Interview Preparation",
        "Bain & Company",
        "https://www.bain.com/careers/interview-prep/",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "oliver-wyman",
    name: "Oliver Wyman",
    logo: "oliverwyman",
    kind: "Consultoría estratégica",
    industries: ["consultoria"],
    line: "Consultora de gestión fuerte en servicios financieros y riesgo.",
    bio: [
      {
        text: "La fundaron en Nueva York en 1984 Alex Oliver y Bill Wyman, dos antiguos socios de Booz Allen Hamilton. Forma parte de Marsh McLennan, el grupo de seguros y riesgos.",
        cite: [1],
      },
      {
        text: "En España publica especialidades en consultoría actuarial, sostenibilidad, digital, finanzas, riesgo, reestructuraciones y fusiones y adquisiciones.",
        cite: [2],
      },
    ],
    founded: { text: "1984", cite: [1] },
    hq: { text: "Nueva York, Estados Unidos", cite: [1] },
    size: { text: "Más de 5.000 profesionales en más de 60 oficinas", cite: [1] },
    spain: [
      {
        text: "Oficinas en Madrid (paseo de la Castellana 216) y Barcelona (avenida Diagonal 575).",
        cite: [2, 3],
      },
    ],
    cities: ["Madrid", "Barcelona"],
    entry: [
      {
        title: "International Mentorship Program",
        text: "En Madrid, de septiembre a diciembre: de tres a cuatro meses con reuniones individuales y preparación de entrevistas. Para penúltimo y último curso de grado o máster, con foco en perfiles STEM y cuantitativos.",
        cite: [4],
      },
    ],
    tips: [
      "El programa de mentoría cerró su edición de 2026 a principios de septiembre: si te interesa, apúntalo en agosto.",
      "Repasa cálculo mental y nociones de banca y seguros: son su terreno natural.",
    ],
    web: "https://www.oliverwyman.com/",
    careers: "https://www.oliverwyman.com/careers.html",
    sources: [
      wiki("Oliver Wyman", "https://en.wikipedia.org/wiki/Oliver_Wyman"),
      src(
        "Oficina de Madrid",
        "Oliver Wyman",
        "https://www.oliverwyman.com/our-expertise/global-locations/europe-middle-east-africa/spain/madrid.html",
        "2026-12-03",
      ),
      src(
        "Oficina de Barcelona",
        "Oliver Wyman",
        "https://www.oliverwyman.com/our-expertise/global-locations/europe-middle-east-africa/spain/barcelona.html",
        "2026-12-03",
      ),
      src(
        "International Mentorship Program: Spain",
        "Oliver Wyman",
        "https://www.oliverwyman.com/careers/recruiting-events/international-mentorship-program/spain.html",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "deloitte",
    name: "Deloitte",
    logo: "deloitte",
    aliases: ["Deloitte España", "Monitor Deloitte"],
    kind: "Big Four",
    industries: ["consultoria", "banca-de-inversion", "data-science", "inteligencia-artificial"],
    line: "La mayor red de servicios profesionales del mundo: auditoría, consultoría, fiscal y transacciones.",
    bio: [
      {
        text: "Deloitte es la mayor red de servicios profesionales por ingresos y por número de empleados, y una de las Big Four junto a EY, KPMG y PwC. La fundó William Welch Deloitte en Londres en 1845.",
        cite: [1],
      },
      {
        text: "En España asesoró 65 operaciones de compraventa de empresas en 2025, según el ranking de LSEG que difundió PwC.",
        cite: [4],
      },
    ],
    founded: { text: "1845", cite: [1] },
    hq: { text: "Londres, Reino Unido", cite: [1] },
    size: { text: "Unas 345.000 personas en el mundo (2021)", cite: [2] },
    entry: [
      {
        title: "Glow Up",
        text: "Su programa de prácticas, con seguimiento de un tutor desde el primer día y formación en Deloitte University EMEA. Incluye líneas de analítica avanzada y estrategia tecnológica.",
        cite: [3],
      },
    ],
    tips: [
      "Elige área antes de aplicar: auditoría, consultoría, fiscal y transacciones tienen procesos y trabajos distintos.",
      "The Monitor Challenge, su concurso de estrategia por equipos, sirve para practicar un caso real. Mira la edición en Eventos.",
    ],
    web: "https://www.deloitte.com/es/es.html",
    careers: "https://www.deloitte.com/es/es/careers.html",
    sources: [
      wiki("Deloitte", "https://en.wikipedia.org/wiki/Deloitte"),
      wiki("Deloitte (Q491748)", "https://www.wikidata.org/wiki/Q491748", "Wikidata"),
      src(
        "Glow Up: programa de prácticas",
        "Deloitte España",
        "https://www.deloitte.com/es/es/careers/programa-de-practicas-glow-up.html",
        "2026-12-03",
      ),
      FORBES_MA,
    ],
  },
  {
    slug: "ey",
    name: "EY",
    logo: "ey",
    aliases: ["EY España", "Ernst & Young", "EY-Parthenon"],
    kind: "Big Four",
    industries: ["consultoria", "banca-de-inversion", "data-science", "inteligencia-artificial"],
    line: "Big Four con auditoría, consultoría, fiscal y legal, y estrategia y transacciones.",
    bio: [
      {
        text: "EY, antes Ernst & Young, es una red internacional que da servicios de auditoría, fiscalidad, tecnología, consultoría y transacciones. Es una de las Big Four.",
        cite: [1],
      },
      {
        text: "En España su mayor puerta de entrada es auditoría: en la promoción junior de 2023 supuso el 54 % de las incorporaciones, frente a un 25 % en consultoría, un 13 % en fiscal y legal y un 8 % en estrategia y transacciones.",
        cite: [2],
      },
    ],
    hq: { text: "Londres, Reino Unido", cite: [3] },
    spain: [
      {
        text: "15 oficinas y más de 5.600 profesionales en octubre de 2023.",
        cite: [2],
      },
      {
        text: "De 556 incorporaciones junior ese año, el 60 % fue a Madrid y más del 24 % a Barcelona.",
        cite: [2],
      },
    ],
    cities: ["Madrid", "Barcelona"],
    entry: [
      {
        title: "Incorporación junior",
        text: "Sobre todo desde grados de Economía, Ingeniería y Derecho, con el programa de acogida Onboarding EY.",
        cite: [2],
      },
    ],
    tips: [
      "Si buscas M&A, pregunta por EY-Parthenon y no por «consultoría»: son equipos distintos.",
      "Ten clara la diferencia entre asesorar una operación y revisar cuentas antes de una compra (due diligence).",
    ],
    web: "https://www.ey.com/es_es",
    careers: "https://www.ey.com/es_es/careers",
    sources: [
      wiki("EY (Ernst & Young)", "https://en.wikipedia.org/wiki/Ernst_%26_Young"),
      src(
        "EY incorpora más de 550 nuevos profesionales en 15 oficinas de España (2023)",
        "EY España",
        "https://www.ey.com/es_es/newsroom/2023/10/ey-incorpora-mas-550-nuevos-profesionales-15-oficinas-espana",
        "2026-12-03",
      ),
      IE_BIG4,
    ],
  },
  {
    slug: "kpmg",
    name: "KPMG",
    logo: "kpmg",
    aliases: ["KPMG España"],
    kind: "Big Four",
    industries: ["consultoria", "banca-de-inversion", "data-science"],
    line: "Big Four con 20 oficinas en España y un centro tecnológico propio en Madrid.",
    bio: [
      {
        text: "KPMG es una red de firmas de auditoría, fiscalidad y consultoría. El nombre son las iniciales de Klynveld Peat Marwick Goerdeler y nació de la fusión de 1987 entre KMG y Peat Marwick.",
        cite: [1],
      },
      {
        text: "En España cubre auditoría, estrategia, digitalización, riesgos, sostenibilidad, fiscal, legal y transacciones.",
        cite: [2],
      },
    ],
    founded: { text: "1987 (fusión)", cite: [1] },
    size: { text: "Unas 275.000 personas en 145 países (dic. 2024)", cite: [1] },
    spain: [
      {
        text: "20 oficinas. La sede está en Madrid (paseo de la Castellana 259C) y en Barcelona ocupa la Torre Realia.",
        cite: [2],
      },
      { text: "Cuenta con un centro tecnológico, One Tech Madrid.", cite: [2] },
    ],
    cities: ["Madrid", "Barcelona"],
    entry: [
      {
        title: "Estudiantes y recién graduados",
        text: "Tiene una sección propia en su web de empleo. No publica fechas.",
        cite: [3],
      },
    ],
    tips: [
      "Con 20 oficinas, puede haber plaza cerca de casa: indica en qué ciudades trabajarías.",
      "Para perfiles técnicos, pregunta por One Tech Madrid.",
    ],
    web: "https://kpmg.com/es/es.html",
    careers: "https://www.kpmg.com/es/es/carreras.html",
    sources: [
      wiki("KPMG", "https://en.wikipedia.org/wiki/KPMG"),
      src(
        "Oficinas de KPMG en España",
        "KPMG España",
        "https://www.kpmg.com/es/es/sobre-kpmg/oficinas.html",
        "2026-12-03",
      ),
      src(
        "Estudiantes y recién graduados",
        "KPMG España",
        "https://www.kpmg.com/es/es/carreras/estudiantes-recien-graduados.html",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "pwc",
    name: "PwC",
    logo: "pwc",
    aliases: ["PwC España", "PricewaterhouseCoopers"],
    kind: "Big Four",
    industries: ["consultoria", "banca-de-inversion"],
    line: "Segunda red de servicios profesionales del mundo y muy activa en transacciones en España.",
    bio: [
      {
        text: "PricewaterhouseCoopers es la segunda mayor red de servicios profesionales y una de las Big Four. Opera en 136 países con algo menos de 370.000 personas.",
        cite: [1],
      },
      {
        text: "En España figura primera por número de operaciones de M&A asesoradas en 2025 (134, según LSEG). El dato lo difunde la propia PwC y cuenta operaciones, no su tamaño.",
        cite: [2],
      },
    ],
    founded: { text: "1998 (fusión)", cite: [3] },
    hq: { text: "Londres, Reino Unido", cite: [1] },
    size: { text: "Algo menos de 370.000 personas (ejercicio 2026)", cite: [1] },
    tips: [
      "Si te atrae el M&A, su equipo de transacciones cierra muchas operaciones de tamaño medio: prepara valoración básica y lectura de cuentas.",
      "Comprueba en la oferta si el puesto es de asesoramiento o de due diligence.",
    ],
    web: "https://www.pwc.es/",
    careers: "https://www.pwc.es/es/carrera-profesional.html",
    sources: [
      wiki("PwC", "https://en.wikipedia.org/wiki/PwC"),
      FORBES_MA,
      wiki("PwC (Q488048)", "https://www.wikidata.org/wiki/Q488048", "Wikidata"),
    ],
  },
  {
    slug: "accenture",
    name: "Accenture",
    logo: "accenture",
    aliases: ["Accenture España"],
    kind: "Consultoría tecnológica",
    industries: ["consultoria", "data-science", "inteligencia-artificial"],
    line: "Consultora tecnológica global que abre la puerta a universitarios y a FP superior.",
    bio: [
      {
        text: "Accenture ofrece servicios de tecnología y de consultoría de gestión a clientes en 120 países. Tiene la sede en Dublín.",
        cite: [1],
      },
      {
        text: "En España, su área de Consulting trabaja análisis, mejora de procesos, estrategia organizacional y gestión del cambio, y combina desarrollo de software con métodos cuantitativos.",
        cite: [3],
      },
    ],
    founded: { text: "1989", cite: [1] },
    hq: { text: "Dublín, Irlanda", cite: [1] },
    size: { text: "Unas 779.000 personas en el mundo (2025)", cite: [2] },
    entry: [
      {
        title: "Prácticas e incorporación temprana",
        text: "Para estudiantes, recién graduados universitarios y titulados de ciclo superior de FP, con formación continua y certificaciones técnicas.",
        cite: [3],
      },
    ],
    tips: [
      "Lee bien la descripción: «consultor» puede significar negocio, integración de software o datos.",
      "Pregunta por las certificaciones del itinerario y por el tipo de proyecto del primer año.",
    ],
    web: "https://www.accenture.com/es-es",
    careers: "https://www.accenture.com/es-es/careers",
    sources: [
      wiki("Accenture", "https://en.wikipedia.org/wiki/Accenture"),
      wiki("Accenture (Q338825)", "https://www.wikidata.org/wiki/Q338825", "Wikidata"),
      src(
        "Prácticas en Accenture",
        "Accenture España",
        "https://www.accenture.com/es-es/careers/life-at-accenture/internships-careers",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "capgemini",
    name: "Capgemini",
    logo: "capgemini",
    aliases: ["Capgemini España"],
    kind: "Consultoría tecnológica",
    industries: ["consultoria", "data-science", "inteligencia-artificial"],
    line: "Consultora tecnológica francesa con un programa de prácticas telemáticas en España.",
    bio: [
      {
        text: "Capgemini es una multinacional francesa de consultoría y servicios informáticos con sede en París, fundada por Serge Kampf.",
        cite: [1],
      },
      {
        text: "Trabaja en nube, datos, inteligencia artificial, software e ingeniería digital, y en España colabora con más de 100 centros de estudio.",
        cite: [3],
      },
    ],
    founded: { text: "1967", cite: [2] },
    hq: { text: "París, Francia", cite: [1] },
    size: { text: "Unas 337.000 personas en el mundo (2024)", cite: [2] },
    entry: [
      {
        title: "Elige Futuro",
        text: "Para segundo ciclo de grado, máster, ciclos formativos y recién graduados. Prácticas telemáticas con ayuda al estudio, horario flexible y mentoría.",
        cite: [3],
      },
    ],
    tips: [
      "Hacen sesiones informativas en línea sobre Elige Futuro: apúntate antes de enviar el CV.",
      "Si eres mujer y buscas un perfil técnico, mira sus Women Talent Days.",
    ],
    web: "https://www.capgemini.com/es-es/",
    careers: "https://www.capgemini.com/es-es/talento/",
    sources: [
      wiki("Capgemini", "https://en.wikipedia.org/wiki/Capgemini"),
      wiki("Capgemini (Q1034621)", "https://www.wikidata.org/wiki/Q1034621", "Wikidata"),
      src(
        "Programa de talento junior: Elige futuro",
        "Capgemini España",
        "https://www.capgemini.com/es-es/talento/carreras-profesionales/elige-futuro/",
        "2026-12-03",
      ),
    ],
  },
];
