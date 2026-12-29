import type { Company } from "./types";
import { src, wiki } from "./source";

const LSEG = src(
  "PwC lidera el asesoramiento en transacciones en España en 2025 (rankings de LSEG y otros, según PwC)",
  "Forbes España",
  "https://forbes.es/liderazgo/852987/pwc-lidera-el-asesoramiento-en-transacciones-en-espana-en-2025-por-decimocuarto-ano-consecutivo-segun-varios-rankings/",
  "2026-11-27",
);

export const banca: Company[] = [
  {
    slug: "santander-cib",
    name: "Santander CIB",
    logo: "santander",
    aliases: ["Santander", "Banco Santander", "Santander Corporate & Investment Banking", "SCIB"],
    kind: "Banco",
    industries: ["banca-de-inversion"],
    line: "La banca corporativa y de inversión del mayor grupo bancario español.",
    bio: [
      {
        text: "Santander Corporate & Investment Banking es la división de Banco Santander que atiende a grandes empresas e instituciones. El grupo se fundó en 1857 y es el cuarto banco europeo por activos.",
        cite: [1, 2],
      },
      {
        text: "En 2025 figuró con 21 operaciones asesoradas en España en el ranking de LSEG.",
        cite: [5],
      },
    ],
    founded: { text: "1857 (el grupo)", cite: [1] },
    hq: { text: "Santander; sede corporativa en Boadilla del Monte (Madrid)", cite: [1, 3] },
    spain: [
      {
        text: "En 2026 el grupo prevé más de 400 plazas para jóvenes en diez países con Santander Future Talents.",
        cite: [3],
      },
    ],
    cities: ["Madrid"],
    entry: [
      {
        title: "Summer Internship Program",
        text: "Ocho semanas (hasta diez según su portal), para penúltimo curso de grado o primer año de máster.",
        cite: [2, 3],
      },
      {
        title: "Graduate Program",
        text: "Un año en equipos multidisciplinares, para recién graduados. Comparte con el programa de verano 260 plazas entre CIB y Wealth Management.",
        cite: [2, 3],
      },
    ],
    tips: [
      {
        text: "Sus convocatorias abren en agosto y septiembre: ten el CV en inglés listo en julio.",
        cite: [4],
      },
      "Explica por qué banca corporativa y no solo «banca»: productos, clientes y una operación reciente que hayas seguido.",
    ],
    web: "https://www.santandercib.com/",
    careers: "https://www.santandercib.com/about-us/careers/graduates-young-talent",
    sources: [
      wiki("Banco Santander", "https://en.wikipedia.org/wiki/Banco_Santander"),
      src(
        "Graduates & early careers",
        "Santander Corporate & Investment Banking",
        "https://www.santandercib.com/about-us/careers/graduates-young-talent",
        "2026-11-27",
      ),
      src(
        "Santander to make more than 400 job offers to young people in 10 countries",
        "Banco Santander",
        "https://www.santander.com/en/press-room/press-releases/2026/04/santander-to-make-more-than-400-job-offers-to-young-people-in-10-countries",
        "2026-11-27",
      ),
      src(
        "Santander offers over 300 positions for young people looking to launch their career in investment banking",
        "Banco Santander",
        "https://www.santander.com/en/press-room/press-releases/2025/09/santander-offers-over-300-positions-for-young-people-looking-to-launch-their-career-in-investment-banking",
        "2026-11-27",
      ),
      LSEG,
    ],
  },
  {
    slug: "bbva-cib",
    name: "BBVA CIB",
    logo: "bbva",
    aliases: ["BBVA"],
    kind: "Banco",
    industries: ["banca-de-inversion", "data-science"],
    line: "La banca de inversión del segundo mayor banco español.",
    bio: [
      {
        text: "BBVA nació como Banco de Bilbao en 1857. Es el segundo mayor banco de España y tiene peso en México, Sudamérica y Turquía.",
        cite: [1],
      },
      {
        text: "Su área de banca corporativa y de inversión publica un programa internacional para recién graduadas.",
        cite: [2],
      },
    ],
    founded: { text: "1857 (como Banco de Bilbao)", cite: [1] },
    hq: { text: "Bilbao, con oficinas centrales en Madrid", cite: [1] },
    cities: ["Madrid", "Bilbao"],
    entry: [
      {
        title: "Female Graduate Training Program",
        text: "Un año para 20 recién graduadas, con inicio en octubre y rotaciones por varios países, Madrid entre ellos. Solo para mujeres.",
        cite: [2],
      },
    ],
    tips: [
      "Prepara la geografía del grupo: México y Turquía salen en cualquier conversación sobre BBVA.",
      "Si no encajas en el programa de graduadas, mira prácticas del grupo en su web de empleo.",
    ],
    web: "https://www.bbvacib.com/",
    careers: "https://careers.bbva.com/",
    sources: [
      wiki("BBVA", "https://en.wikipedia.org/wiki/BBVA"),
      src(
        "BBVA busca recién graduadas para incorporar a su banca de inversión",
        "BBVA",
        "https://www.bbva.com/es/sostenibilidad/bbva-busca-el-mejor-talento-femenino-recien-graduado-para-incorporar-a-su-banca-de-inversion/",
        "2026-11-27",
      ),
    ],
  },
  {
    slug: "alantra",
    name: "Alantra",
    logo: "alantra",
    kind: "Boutique financiera",
    industries: ["banca-de-inversion", "private-equity"],
    line: "Firma independiente de asesoramiento financiero con programa de analistas en España.",
    bio: [
      {
        text: "Alantra asesora operaciones sin balance comercial propio: gana dinero por aconsejar, no por prestar. En 2025 sumó 29 operaciones en España según LSEG, más que Santander CIB o J.P. Morgan.",
        cite: [2],
      },
    ],
    cities: ["Madrid"],
    entry: [
      {
        title: "Analyst Program",
        text: "El programa de entrada para recién graduados.",
        cite: [1],
      },
      {
        title: "Prácticas largas",
        text: "De seis a doce meses, con inicios repartidos por el año y evaluación al terminar de cara al programa siguiente.",
        cite: [1],
      },
      {
        title: "Prácticas de verano",
        text: "De ocho a diez semanas, para penúltimo curso.",
        cite: [1],
      },
    ],
    tips: [
      "Aquí la modelización pesa desde el primer mes: practica múltiplos y un DCF sencillo.",
      "Las prácticas largas empiezan todo el año: escribe aunque no veas una convocatoria con fecha.",
    ],
    web: "https://www.alantra.com/",
    careers: "https://www.alantra.com/careers/students-graduates/",
    sources: [
      src(
        "Students & Graduates",
        "Alantra",
        "https://www.alantra.com/careers/students-graduates/",
        "2026-11-27",
      ),
      LSEG,
    ],
  },
  {
    slug: "rothschild",
    name: "Rothschild & Co",
    logo: "rothschild",
    aliases: ["Rothschild"],
    kind: "Boutique financiera",
    industries: ["banca-de-inversion"],
    line: "Grupo familiar de asesoramiento financiero con equipo de Global Advisory en Madrid.",
    bio: [
      {
        text: "Rothschild & Co es la cabecera del grupo bancario de la familia Rothschild, con sede en París y Londres. Cubre banca de inversión, reestructuraciones, gestión de activos y banca privada.",
        cite: [1],
      },
      {
        text: "En Madrid trabaja el equipo de Global Advisory: M&A, deuda y reestructuraciones, y renta variable.",
        cite: [2],
      },
    ],
    hq: { text: "París y Londres", cite: [1] },
    spain: [{ text: "Oficina de Global Advisory en Madrid.", cite: [2] }],
    cities: ["Madrid"],
    entry: [
      {
        title: "Graduate 2027, Global Advisory",
        text: "Plaza en Madrid con formación inicial en julio y agosto de 2027.",
        cite: [2],
      },
    ],
    tips: [
      "La reestructuración de deuda es una de sus especialidades: llega sabiendo qué es y para qué sirve.",
      "Es un equipo pequeño. Tu motivación por Madrid y por el asesoramiento puro importa.",
    ],
    web: "https://www.rothschildandco.com/",
    careers: "https://www.rothschildandco.com/en/careers/students-and-graduates/",
    sources: [
      wiki("Rothschild & Co", "https://en.wikipedia.org/wiki/Rothschild_%26_Co"),
      src(
        "Global Advisory - Spain - Madrid - Graduate 2027",
        "Rothschild & Co",
        "https://www.rothschildandco.com/en/careers/students-and-graduates/opportunities/global-advisory-spain-madrid-graduate-2027/",
        "2026-11-27",
      ),
    ],
  },
  {
    slug: "goldman-sachs",
    name: "Goldman Sachs",
    logo: "goldman",
    kind: "Banco",
    industries: ["banca-de-inversion"],
    line: "Uno de los mayores bancos de inversión del mundo por ingresos.",
    bio: [
      {
        text: "Goldman Sachs se fundó en 1869 y tiene su sede en Nueva York. Es uno de los mayores bancos de inversión por ingresos y está considerado una entidad de importancia sistémica.",
        cite: [1],
      },
      {
        text: "En Madrid opera con un equipo de banca de inversión que publica prácticas fuera de ciclo.",
        cite: [2],
      },
    ],
    founded: { text: "1869", cite: [1] },
    hq: { text: "Nueva York, Estados Unidos", cite: [1] },
    cities: ["Madrid"],
    entry: [
      {
        title: "Off-cycle 2027, Investment Banking Classic",
        text: "Prácticas en Madrid fuera de ciclo. La duración depende del programa y de la universidad.",
        cite: [2],
      },
    ],
    tips: [
      {
        text: "Solo admite cuatro combinaciones de negocio y ubicación al año: decide antes de rellenar nada.",
        cite: [2],
      },
      "Prepara las preguntas técnicas en inglés y en voz alta.",
    ],
    web: "https://www.goldmansachs.com/",
    careers: "https://www.goldmansachs.com/careers",
    sources: [
      wiki("Goldman Sachs", "https://en.wikipedia.org/wiki/Goldman_Sachs"),
      src(
        "2027 | EMEA | Madrid | Investment Banking, Classic | Seasonal/Off Cycle Internship",
        "Goldman Sachs",
        "https://higher.gs.com/roles/170833",
        "2026-11-27",
      ),
    ],
  },
  {
    slug: "jp-morgan",
    name: "J.P. Morgan",
    logo: "jpmorgan",
    aliases: ["JPMorgan", "JPMorgan Chase", "JP Morgan"],
    kind: "Banco",
    industries: ["banca-de-inversion"],
    line: "La casa de banca de inversión de JPMorgan Chase, el mayor banco del mundo por capitalización.",
    bio: [
      {
        text: "La casa original la fundó J. P. Morgan en 1871. Hoy es filial de JPMorgan Chase, el banco con mayor capitalización bursátil del mundo.",
        cite: [1],
      },
      {
        text: "En España figuró con 18 operaciones asesoradas en 2025 según LSEG.",
        cite: [2],
      },
    ],
    founded: { text: "1871", cite: [1] },
    hq: { text: "Nueva York, Estados Unidos", cite: [3] },
    tips: [
      "Sigue una operación española en la que hayan participado y practica contarla en dos minutos.",
      {
        text: "Pregunta por horarios sin miedo: en 2024 el banco limitó a 80 horas la semana de sus junior, según Fortune.",
        cite: [4],
      },
    ],
    web: "https://www.jpmorgan.com/",
    careers: "https://www.jpmorganchase.com/careers",
    sources: [
      wiki("J.P. Morgan & Co.", "https://en.wikipedia.org/wiki/J.P._Morgan_%26_Co."),
      LSEG,
      wiki("J.P. Morgan & Co. (Q2633403)", "https://www.wikidata.org/wiki/Q2633403", "Wikidata"),
      src(
        "JPMorgan just capped junior bankers' hours, at 80 per week",
        "Fortune",
        "https://fortune.com/2024/09/12/jpmorgan-cap-junior-bankers-hours/",
        "2026-11-27",
      ),
    ],
  },
  {
    slug: "lazard",
    name: "Lazard",
    logo: "lazard",
    kind: "Boutique financiera",
    industries: ["banca-de-inversion"],
    line: "El mayor banco de inversión independiente del mundo.",
    bio: [
      {
        text: "Lazard se fundó en 1848 y se dedica al asesoramiento financiero y a la gestión de activos, sobre todo para clientes institucionales. Opera en 23 países.",
        cite: [1],
      },
    ],
    founded: { text: "1848", cite: [1] },
    hq: { text: "Nueva York, París y Londres", cite: [1] },
    size: { text: "Unas 3.300 personas (2023)", cite: [2] },
    tips: [
      "Distingue asesoramiento de gestión de activos: son dos negocios con entradas distintas.",
      "Ten preparada tu respuesta a «¿por qué una firma independiente?».",
    ],
    web: "https://www.lazard.com/",
    careers: "https://www.lazard.com/careers/",
    sources: [
      wiki("Lazard", "https://en.wikipedia.org/wiki/Lazard"),
      wiki("Lazard (Q637440)", "https://www.wikidata.org/wiki/Q637440", "Wikidata"),
    ],
  },
  {
    slug: "evercore",
    name: "Evercore",
    logo: "evercore",
    kind: "Boutique financiera",
    industries: ["banca-de-inversion"],
    line: "Banca de inversión independiente centrada en fusiones y adquisiciones.",
    bio: [
      {
        text: "Evercore se fundó en 1995 y asesora en fusiones, adquisiciones, reestructuraciones y salidas a bolsa. Desde entonces ha participado en operaciones por más de 4,7 billones de dólares.",
        cite: [1],
      },
    ],
    founded: { text: "1995", cite: [1] },
    hq: { text: "Nueva York, Estados Unidos", cite: [2] },
    tips: [
      "Es un trabajo muy centrado en M&A: domina las tres formas básicas de valorar una empresa.",
      "Lee una operación reciente en su web y prepara qué habrías preguntado tú.",
    ],
    web: "https://www.evercore.com/",
    careers: "https://www.evercore.com/careers/",
    sources: [
      wiki("Evercore", "https://en.wikipedia.org/wiki/Evercore"),
      wiki("Evercore (Q5416929)", "https://www.wikidata.org/wiki/Q5416929", "Wikidata"),
    ],
  },
];

export const capital: Company[] = [
  {
    slug: "nazca-capital",
    name: "Nazca Capital",
    kind: "Private equity",
    industries: ["private-equity"],
    line: "Gestora española especializada en empresas familiares.",
    bio: [
      {
        text: "Nazca lleva 25 años comprando participaciones en compañías familiares españolas, que son más del 90 % de su cartera. Trabaja dos estrategias: pequeña y mediana empresa, y aeroespacio y defensa.",
        cite: [1],
      },
      {
        text: "Declara 10 vehículos levantados, 116 transacciones y más de 1.000 millones de euros bajo gestión.",
        cite: [1],
      },
    ],
    size: { text: "43 profesionales", cite: [1] },
    tips: [
      "Estudia tres participadas y piensa qué cambió cuando entró la gestora: nuevo equipo, compras o salida al exterior.",
      "Los equipos pequeños no abren portales de prácticas: una carta corta y concreta funciona mejor.",
    ],
    web: "https://www.nazca.es/",
    sources: [
      src(
        "Estrategias, cifras y trayectoria",
        "Nazca Capital",
        "https://www.nazca.es/",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "mch-private-equity",
    name: "MCH Private Equity",
    aliases: ["MCH"],
    kind: "Private equity",
    industries: ["private-equity"],
    line: "Firma independiente que invierte en medianas empresas españolas desde 1998.",
    bio: [
      {
        text: "MCH se centra en el middle market español. Su apoyo a las empresas gira en torno a la internacionalización y al crecimiento, propio o mediante compras.",
        cite: [1],
      },
    ],
    founded: { text: "1998", cite: [1] },
    tips: [
      "Repasa cómo crece una empresa mediante compras (build-up): es el tipo de caso que verás.",
      "Mira su cartera y elige una empresa que conozcas como cliente para hablar de ella.",
    ],
    web: "https://mch.es/",
    sources: [
      src(
        "Apoyo activo a medianas empresas",
        "MCH Private Equity",
        "https://mch.es/",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "suma-capital",
    name: "Suma Capital",
    kind: "Private equity",
    industries: ["private-equity"],
    line: "Gestora centrada en transición energética y economía circular.",
    bio: [
      {
        text: "Suma Capital invierte en proyectos y empresas que ayudan a descarbonizar la industria y el transporte. Lleva cerca de dos décadas en la inversión responsable.",
        cite: [1],
      },
    ],
    spain: [{ text: "Oficinas en Barcelona y Madrid, además de París y Milán.", cite: [1] }],
    cities: ["Barcelona", "Madrid"],
    tips: [
      "Prepara un ejemplo de proyecto de energía o de reciclaje y de dónde salen sus ingresos.",
      "Un perfil de ingeniería con nociones de finanzas encaja bien en esta conversación.",
    ],
    web: "https://sumacapital.com/",
    sources: [
      src(
        "Inversión responsable y sostenibilidad",
        "Suma Capital",
        "https://sumacapital.com/",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "eqt",
    name: "EQT",
    logo: "eqt",
    aliases: ["EQT Partners"],
    kind: "Private equity",
    industries: ["private-equity"],
    line: "Gestora sueca, la segunda del mundo en captación de fondos de private equity.",
    bio: [
      {
        text: "EQT se fundó en 1994. Invierte en private equity, infraestructuras, inmobiliario y capital riesgo en Europa, Norteamérica y Asia-Pacífico.",
        cite: [1],
      },
      {
        text: "En 2025 gestionaba 266.000 millones de euros.",
        cite: [1],
      },
    ],
    founded: { text: "1994", cite: [1] },
    hq: { text: "Estocolmo, Suecia", cite: [2] },
    tips: [
      "Conoce la diferencia entre comprar una empresa y comprar una infraestructura: EQT hace las dos cosas.",
      "Los grandes fondos suelen contratar desde banca o consultoría: planifica ese primer paso.",
    ],
    web: "https://eqtgroup.com/",
    careers: "https://eqtgroup.com/about/careers",
    sources: [
      wiki("EQT AB", "https://en.wikipedia.org/wiki/EQT_AB"),
      wiki("EQT Partners (Q1275733)", "https://www.wikidata.org/wiki/Q1275733", "Wikidata"),
    ],
  },
  {
    slug: "cinven",
    name: "Cinven",
    logo: "cinven",
    kind: "Private equity",
    industries: ["private-equity"],
    line: "Fondo europeo de grandes compras, con oficina en Madrid.",
    bio: [
      {
        text: "Cinven se fundó en 1977 y compra empresas europeas y estadounidenses con inversiones de 100 millones de euros o más. En 2024 gestionaba 44.000 millones de euros.",
        cite: [1],
      },
    ],
    founded: { text: "1977", cite: [1] },
    hq: { text: "Londres, Reino Unido", cite: [2] },
    spain: [{ text: "Madrid es una de sus oficinas internacionales.", cite: [1] }],
    cities: ["Madrid"],
    tips: [
      "Practica un LBO sencillo: deuda, caja generada y múltiplo de salida.",
      "Elige un sector y ten opinión sobre qué empresa española compraría un fondo así.",
    ],
    web: "https://www.cinven.com/",
    sources: [
      wiki("Cinven", "https://en.wikipedia.org/wiki/Cinven"),
      wiki("Cinven (Q1092600)", "https://www.wikidata.org/wiki/Q1092600", "Wikidata"),
    ],
  },
  {
    slug: "ardian",
    name: "Ardian",
    logo: "ardian",
    kind: "Private equity",
    industries: ["private-equity"],
    line: "Gestora francesa, una de las mayores de Europa, con oficina en Madrid.",
    bio: [
      {
        text: "Ardian, fundada y dirigida por Dominique Senequier, gestiona más de 200.000 millones de dólares. Invierte de forma directa y también a través de otros fondos, en infraestructuras, deuda privada e inmobiliario.",
        cite: [1],
      },
    ],
    founded: { text: "1996", cite: [2] },
    hq: { text: "París, Francia", cite: [2] },
    spain: [{ text: "Madrid es una de sus dieciséis oficinas.", cite: [1] }],
    cities: ["Madrid"],
    tips: [
      "Aprende qué es un fondo de fondos: es una parte grande de su negocio.",
      "El francés no sobra en una firma con sede en París.",
    ],
    web: "https://www.ardian.com/",
    careers: "https://www.ardian.com/join-us",
    sources: [
      wiki("Ardian (company)", "https://en.wikipedia.org/wiki/Ardian_(company)"),
      wiki("Ardian (Q15214965)", "https://www.wikidata.org/wiki/Q15214965", "Wikidata"),
    ],
  },
  {
    slug: "advent",
    name: "Advent International",
    logo: "advent",
    aliases: ["Advent"],
    kind: "Private equity",
    industries: ["private-equity"],
    line: "Fondo estadounidense de compras de empresas con más de 375 operaciones.",
    bio: [
      {
        text: "Advent se fundó en 1984 y se especializa en comprar empresas en Europa, América y Asia. Ha cerrado más de 375 operaciones en 42 países y gestionaba unos 100.000 millones de dólares en noviembre de 2025.",
        cite: [1],
      },
    ],
    founded: { text: "1984", cite: [1] },
    hq: { text: "Boston, Estados Unidos", cite: [2] },
    size: { text: "Más de 240 profesionales de inversión", cite: [1] },
    tips: [
      "Son pocos inversores para mucho capital: prepara tanto el análisis como la conversación con directivos.",
      "Lee una de sus compras en Europa y resume la tesis en tres frases.",
    ],
    web: "https://www.adventinternational.com/",
    sources: [
      wiki("Advent International", "https://en.wikipedia.org/wiki/Advent_International"),
      wiki("Advent International (Q379801)", "https://www.wikidata.org/wiki/Q379801", "Wikidata"),
    ],
  },
  {
    slug: "apollo",
    name: "Apollo",
    logo: "apollo",
    aliases: ["Apollo Global Management"],
    kind: "Private equity",
    industries: ["private-equity"],
    line: "Gestora de activos alternativos con más de un billón de dólares, sobre todo en crédito.",
    bio: [
      {
        text: "Apollo se fundó en 1990. En 2026 gestiona 1,07 billones de dólares: unos 870.000 millones en crédito y 204.000 millones en capital.",
        cite: [1],
      },
    ],
    founded: { text: "1990", cite: [2] },
    hq: { text: "Nueva York, Estados Unidos", cite: [2] },
    tips: [
      "No es solo private equity: la mayor parte de su dinero está en deuda. Llega sabiendo por qué.",
      "Practica cómo cambia el retorno de una inversión cuando sube el tipo de interés.",
    ],
    web: "https://www.apollo.com/",
    careers: "https://www.apollo.com/careers",
    sources: [
      wiki("Apollo Global Management", "https://en.wikipedia.org/wiki/Apollo_Global_Management"),
      wiki(
        "Apollo Global Management (Q619121)",
        "https://www.wikidata.org/wiki/Q619121",
        "Wikidata",
      ),
    ],
  },
];
