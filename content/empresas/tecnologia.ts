import type { Company } from "./types";
import { src, wiki } from "./source";

export const datos: Company[] = [
  {
    slug: "inditex",
    name: "Inditex",
    logo: "inditex",
    aliases: ["Zara"],
    kind: "Gran empresa",
    industries: ["data-science"],
    line: "El mayor grupo de moda del mundo, con sede en Arteixo (A Coruña).",
    bio: [
      {
        text: "Inditex es dueña de Zara, Massimo Dutti, Pull&Bear, Bershka, Stradivarius y Oysho. Vende en más de 7.200 tiendas de 93 mercados.",
        cite: [1],
      },
    ],
    founded: { text: "1985", cite: [2] },
    hq: { text: "Arteixo (A Coruña)", cite: [1] },
    size: { text: "Unas 161.000 personas (2023)", cite: [2] },
    cities: ["A Coruña"],
    tips: [
      "Piensa en problemas de datos del negocio: qué talla enviar a qué tienda o cuándo rebajar un producto.",
      "Su sede está en Galicia. Aclara si te mudarías.",
    ],
    web: "https://www.inditex.com/",
    careers: "https://www.inditexcareers.com/",
    sources: [
      wiki("Inditex", "https://en.wikipedia.org/wiki/Inditex"),
      wiki("Inditex (Q44504)", "https://www.wikidata.org/wiki/Q44504", "Wikidata"),
    ],
  },
  {
    slug: "indra",
    name: "Indra",
    logo: "indra",
    aliases: ["Indra Group", "Minsait", "Indra Sistemas"],
    kind: "Tecnología",
    industries: ["data-science", "consultoria"],
    line: "Grupo tecnológico y de defensa español del IBEX 35.",
    bio: [
      {
        text: "Indra desarrolla sistemas para transporte, defensa, tráfico aéreo, espacio, administraciones públicas, banca, energía y telecomunicaciones. Cotiza en el IBEX 35.",
        cite: [1],
      },
    ],
    founded: { text: "1993", cite: [2] },
    hq: { text: "Alcobendas (Madrid)", cite: [2] },
    size: { text: "Unas 61.000 personas (2024)", cite: [2] },
    cities: ["Madrid"],
    tips: [
      "Elige división antes de aplicar: defensa, tráfico aéreo y consultoría digital son mundos distintos.",
      "Algunos proyectos de defensa pueden pedir requisitos propios. Pregúntalo pronto.",
    ],
    web: "https://www.indragroup.com/",
    careers: "https://www.indragroup.com/es/talento",
    sources: [
      wiki("Indra Sistemas", "https://en.wikipedia.org/wiki/Indra_Sistemas"),
      wiki("Indra Sistemas (Q1661823)", "https://www.wikidata.org/wiki/Q1661823", "Wikidata"),
    ],
  },
  {
    slug: "zalando",
    name: "Zalando",
    logo: "zalando",
    kind: "Tecnología",
    industries: ["data-science"],
    line: "La mayor tienda de moda en línea de Europa.",
    bio: [
      {
        text: "Zalando se fundó en Berlín en 2008. Vende en 30 mercados europeos y tiene 62 millones de usuarios activos. También ofrece logística y marketing a otros comercios.",
        cite: [1],
      },
    ],
    founded: { text: "2008", cite: [1] },
    hq: { text: "Berlín, Alemania", cite: [1] },
    tips: [
      "Practica experimentos A/B: en comercio electrónico salen en casi cualquier entrevista de datos.",
      "Prepara una idea para reducir devoluciones y cómo la medirías.",
    ],
    web: "https://corporate.zalando.com/",
    careers: "https://jobs.zalando.com/",
    sources: [wiki("Zalando", "https://en.wikipedia.org/wiki/Zalando")],
  },
  {
    slug: "bsc-cns",
    name: "Barcelona Supercomputing Center",
    aliases: ["BSC", "BSC-CNS", "Centro Nacional de Supercomputación"],
    kind: "Investigación pública",
    industries: ["inteligencia-artificial", "data-science"],
    line: "El centro nacional de supercomputación, casa del MareNostrum.",
    bio: [
      {
        text: "El BSC-CNS es un centro público de investigación con sede en Barcelona, creado en 2005. Aloja el superordenador MareNostrum.",
        cite: [1, 2],
      },
      {
        text: "Publica vacantes en su AI Institute (modelos de lenguaje, visión, evaluación y ética) y en la BSC AI Factory.",
        cite: [3],
      },
    ],
    founded: { text: "2005", cite: [2] },
    hq: { text: "Barcelona", cite: [1] },
    cities: ["Barcelona"],
    entry: [
      {
        title: "Vacantes en abierto",
        text: "Líneas como AI Institute, Big Data Frameworks o Urban Data Science, en su portal oficial.",
        cite: [3],
      },
    ],
    tips: [
      "Encaja si te planteas un doctorado o te atrae la investigación aplicada.",
      "Lleva un proyecto propio con código público y explica cómo lo evaluaste.",
    ],
    web: "https://www.bsc.es/",
    careers: "https://www.bsc.es/join-us/job-opportunities",
    sources: [
      wiki(
        "Barcelona Supercomputing Center",
        "https://en.wikipedia.org/wiki/Barcelona_Supercomputing_Center",
      ),
      wiki(
        "Barcelona Supercomputing Center (Q1580126)",
        "https://www.wikidata.org/wiki/Q1580126",
        "Wikidata",
      ),
      src(
        "Job opportunities (AI Institute y BSC AI Factory)",
        "BSC-CNS",
        "https://www.bsc.es/join-us/job-opportunities",
        "2026-12-03",
      ),
    ],
  },
];

export const ia: Company[] = [
  {
    slug: "openai",
    name: "OpenAI",
    logo: "openai",
    kind: "Laboratorio de IA",
    industries: ["inteligencia-artificial"],
    line: "La empresa detrás de ChatGPT y de los modelos GPT.",
    bio: [
      {
        text: "OpenAI desarrolla modelos de lenguaje, imagen y código. El lanzamiento de ChatGPT en noviembre de 2022 aceleró el uso masivo de la IA generativa.",
        cite: [1],
      },
    ],
    founded: { text: "2015", cite: [2] },
    hq: { text: "San Francisco, Estados Unidos", cite: [1] },
    size: { text: "Unas 4.500 personas (2026)", cite: [2] },
    tips: [
      "Un proyecto que use modelos de lenguaje y mida bien sus errores vale más que una lista de cursos.",
      "Comprueba en cada oferta la ubicación y el permiso de trabajo.",
    ],
    web: "https://openai.com/",
    careers: "https://openai.com/careers/",
    sources: [
      wiki("OpenAI", "https://en.wikipedia.org/wiki/OpenAI"),
      wiki("OpenAI (Q21708200)", "https://www.wikidata.org/wiki/Q21708200", "Wikidata"),
    ],
  },
  {
    slug: "anthropic",
    name: "Anthropic",
    logo: "anthropic",
    kind: "Laboratorio de IA",
    industries: ["inteligencia-artificial"],
    line: "Empresa de IA que desarrolla los modelos Claude.",
    bio: [
      {
        text: "Anthropic la fundaron en 2021 antiguos miembros de OpenAI, entre ellos los hermanos Daniela y Dario Amodei, por desacuerdos sobre la seguridad de la IA. Su producto principal es Claude.",
        cite: [1],
      },
    ],
    founded: { text: "2021", cite: [1] },
    hq: { text: "San Francisco, Estados Unidos", cite: [1] },
    size: { text: "Unas 2.500 personas (2026)", cite: [2] },
    tips: [
      "Lee algo de su investigación publicada y prepara una pregunta concreta.",
      "Comprueba en cada oferta la ubicación y el permiso de trabajo.",
    ],
    web: "https://www.anthropic.com/",
    careers: "https://www.anthropic.com/careers",
    sources: [
      wiki("Anthropic", "https://en.wikipedia.org/wiki/Anthropic"),
      wiki("Anthropic (Q116758847)", "https://www.wikidata.org/wiki/Q116758847", "Wikidata"),
    ],
  },
  {
    slug: "mistral-ai",
    name: "Mistral AI",
    logo: "mistral",
    aliases: ["Mistral"],
    kind: "Laboratorio de IA",
    industries: ["inteligencia-artificial"],
    line: "El laboratorio francés de modelos de lenguaje, referencia europea.",
    bio: [
      {
        text: "Mistral se fundó en París en 2023 y publica sus propios modelos de lenguaje. Se ha beneficiado del impulso europeo a la soberanía digital.",
        cite: [1],
      },
    ],
    founded: { text: "2023", cite: [1] },
    hq: { text: "París, Francia", cite: [1] },
    size: { text: "Unas 1.000 personas (2026)", cite: [2] },
    tips: [
      "Prueba uno de sus modelos abiertos en un proyecto propio antes de aplicar.",
      "Trabajar en la UE te ahorra el visado: tenlo en cuenta frente a Estados Unidos.",
    ],
    web: "https://mistral.ai/",
    careers: "https://mistral.ai/careers",
    sources: [
      wiki("Mistral AI", "https://en.wikipedia.org/wiki/Mistral_AI"),
      wiki("Mistral AI (Q119718658)", "https://www.wikidata.org/wiki/Q119718658", "Wikidata"),
    ],
  },
  {
    slug: "hugging-face",
    name: "Hugging Face",
    logo: "huggingface",
    kind: "Tecnología",
    industries: ["inteligencia-artificial"],
    line: "La plataforma donde se comparten modelos y datos de IA.",
    bio: [
      {
        text: "Hugging Face permite compartir modelos y conjuntos de datos, y mantiene bibliotecas abiertas como Transformers. En agosto de 2026 acordó su compra por Nvidia.",
        cite: [1],
      },
    ],
    founded: { text: "2016", cite: [2] },
    hq: { text: "Nueva York, Estados Unidos", cite: [1] },
    size: { text: "Unas 250 personas (2025)", cite: [2] },
    tips: [
      "Tu perfil público cuenta: sube un modelo o un conjunto de datos bien documentado.",
      "Contribuir a una de sus bibliotecas abiertas es la mejor carta de presentación.",
    ],
    web: "https://huggingface.co/",
    careers: "https://apply.workable.com/huggingface/",
    sources: [
      wiki("Hugging Face", "https://en.wikipedia.org/wiki/Hugging_Face"),
      wiki("Hugging Face (Q108943604)", "https://www.wikidata.org/wiki/Q108943604", "Wikidata"),
    ],
  },
  {
    slug: "cohere",
    name: "Cohere",
    logo: "cohere",
    kind: "Laboratorio de IA",
    industries: ["inteligencia-artificial"],
    line: "Modelos de lenguaje para empresas de sectores regulados.",
    bio: [
      {
        text: "Cohere la fundaron en 2019 Aidan Gomez, Ivan Zhang y Nick Frosst. Vende modelos y productos de IA a finanzas, sanidad, industria, energía y sector público. En abril de 2026 compró la alemana Aleph Alpha.",
        cite: [1],
      },
    ],
    founded: { text: "2019", cite: [1] },
    hq: { text: "Toronto, Canadá", cite: [1] },
    tips: [
      "Prepara un caso de uso para un banco o un hospital y qué riesgos tendría.",
      "Tiene oficinas en París y Londres: mira qué puestos se ofrecen en Europa.",
    ],
    web: "https://cohere.com/",
    careers: "https://cohere.com/careers",
    sources: [wiki("Cohere", "https://en.wikipedia.org/wiki/Cohere")],
  },
  {
    slug: "nvidia",
    name: "NVIDIA",
    logo: "nvidia",
    aliases: ["Nvidia"],
    kind: "Tecnología",
    industries: ["inteligencia-artificial", "data-science"],
    line: "Fabrica los chips con los que se entrena la mayoría de la IA.",
    bio: [
      {
        text: "Nvidia diseña procesadores gráficos (GPU), sistemas en chip y las herramientas para programarlos. Empezó en los videojuegos y hoy es una de las mayores empresas del mundo por capitalización.",
        cite: [1],
      },
    ],
    founded: { text: "1993", cite: [1] },
    hq: { text: "Santa Clara, Estados Unidos", cite: [1] },
    size: { text: "Unas 42.000 personas (2026)", cite: [2] },
    tips: [
      "Aprende lo básico de programación paralela: por qué una GPU acelera una multiplicación de matrices.",
      "Hay perfiles más allá del chip: soporte a clientes, software y soluciones.",
    ],
    web: "https://www.nvidia.com/es-es/",
    careers: "https://www.nvidia.com/en-us/about-nvidia/careers/",
    sources: [
      wiki("Nvidia", "https://en.wikipedia.org/wiki/Nvidia"),
      wiki("Nvidia (Q182477)", "https://www.wikidata.org/wiki/Q182477", "Wikidata"),
    ],
  },
];

export const startups: Company[] = [
  {
    slug: "lanzadera",
    name: "Lanzadera",
    kind: "Aceleradora",
    industries: ["emprendimiento"],
    line: "La aceleradora de Marina de Empresas, en Valencia.",
    bio: [
      {
        text: "Lanzadera acelera startups desde 2013 y declara más de 2.000 empresas apoyadas. Comparte ecosistema con la escuela EDEM y la sociedad de inversión Angels.",
        cite: [1],
      },
    ],
    founded: { text: "2013", cite: [1] },
    hq: { text: "Valencia", cite: [1] },
    cities: ["Valencia"],
    entry: [
      {
        title: "Open Days",
        text: "Sesiones abiertas donde los fundadores cuentan cómo construyen su empresa.",
        cite: [1],
      },
    ],
    tips: [
      "Si quieres trabajar en una startup, su cartera es una buena lista de empresas a las que escribir.",
      "Si quieres montar la tuya, ve a un Open Day antes de pedir plaza.",
    ],
    web: "https://lanzadera.es/",
    sources: [src("Aceleradora de empresas", "Lanzadera", "https://lanzadera.es/", "2026-12-03")],
  },
  {
    slug: "glovo",
    name: "Glovo",
    logo: "glovo",
    kind: "Tecnología",
    industries: ["emprendimiento", "data-science"],
    line: "La startup de reparto nacida en Barcelona, hoy de Delivery Hero.",
    bio: [
      {
        text: "Glovo la fundaron en 2015 Oscar Pierre y Sacha Michaud. Conecta a clientes con comercios y repartidores para llevar comida, compra y otros productos.",
        cite: [1],
      },
      {
        text: "Desde julio de 2022 su accionista mayoritario es la alemana Delivery Hero.",
        cite: [1],
      },
    ],
    founded: { text: "2015", cite: [1] },
    hq: { text: "Barcelona", cite: [1] },
    cities: ["Barcelona"],
    tips: [
      "Haz números de un pedido: comisión, reparto, promoción y margen. Es la pregunta clásica.",
      "Conoce el debate laboral del reparto en España y ten una opinión informada.",
    ],
    web: "https://about.glovoapp.com/",
    careers: "https://careers.glovoapp.com/",
    sources: [wiki("Glovo", "https://en.wikipedia.org/wiki/Glovo")],
  },
  {
    slug: "samaipata",
    name: "Samaipata",
    kind: "Venture capital",
    industries: ["emprendimiento", "private-equity"],
    line: "Fondo paneuropeo que invierte en startups tecnológicas en fase temprana.",
    bio: [
      {
        text: "Samaipata nació en 2016. Gestiona 210 millones de euros y ha respaldado a 45 compañías en cinco mercados europeos. Reúne cada año a sus inversores en Madrid.",
        cite: [1],
      },
    ],
    founded: { text: "2016", cite: [1] },
    tips: [
      "Elige una de sus participadas y explica por qué invertirías hoy, o por qué no.",
      "Su cartera también sirve para encontrar startups que contratan.",
    ],
    web: "https://www.samaipata.vc/",
    sources: [
      src(
        "Venture capital en Europa y Madrid",
        "Samaipata",
        "https://www.samaipata.vc/",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "adara-ventures",
    name: "Adara Ventures",
    kind: "Venture capital",
    industries: ["emprendimiento", "private-equity"],
    line: "Capital riesgo en tecnología profunda e infraestructura de datos.",
    bio: [
      {
        text: "Adara suma 20 años de trayectoria, 60 compañías respaldadas y 12 salidas. Gestiona 350 millones de euros e invierte entre 500.000 euros y 5 millones en la primera ronda.",
        cite: [1],
      },
      { text: "El 75 % de su cartera está en Europa y el 25 % en América.", cite: [1] },
    ],
    tips: [
      "Un perfil técnico que sepa explicar negocio destaca en un fondo de tecnología profunda.",
      "Prepara un mercado que conozcas y qué startup falta en él.",
    ],
    web: "https://www.adara.vc/",
    sources: [
      src("Deep tech venture capital", "Adara Ventures", "https://www.adara.vc/", "2026-12-03"),
    ],
  },
  {
    slug: "nauta-capital",
    name: "Nauta Capital",
    aliases: ["Nauta"],
    kind: "Venture capital",
    industries: ["emprendimiento", "private-equity"],
    line: "Fondo de software para empresas con oficina en Barcelona.",
    bio: [
      {
        text: "Nauta invierte en fases tempranas de software B2B: productos con efecto de red, tecnología para sectores concretos y tecnología profunda.",
        cite: [1],
      },
    ],
    spain: [{ text: "Oficina en Barcelona (avenida Diagonal 593).", cite: [1] }],
    cities: ["Barcelona"],
    tips: [
      "Aprende las métricas de un negocio de software: ingresos recurrentes, bajas y coste de captar un cliente.",
      "Haz el simulador de emprendimiento de Path antes de la entrevista.",
    ],
    web: "https://www.nautacapital.com/",
    sources: [
      src(
        "Early-stage B2B software VC",
        "Nauta Capital",
        "https://www.nautacapital.com/",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "seedcamp",
    name: "Seedcamp",
    logo: "seedcamp",
    kind: "Venture capital",
    industries: ["emprendimiento"],
    line: "Fondo europeo de primera ronda, inversor temprano en Revolut y Wise.",
    bio: [
      {
        text: "Seedcamp se lanzó en Londres en mayo de 2007. En 2026 su cartera supera las 550 empresas, con nombres como Revolut, Wise, UiPath o Pleo.",
        cite: [1],
      },
    ],
    founded: { text: "2007", cite: [1] },
    hq: { text: "Londres, Reino Unido", cite: [1] },
    tips: [
      "Sus participadas contratan en toda Europa: es un buen mapa para buscar tu primera startup.",
      "Si fundas, prepara el problema y el equipo antes que la presentación.",
    ],
    web: "https://seedcamp.com/",
    sources: [wiki("Seedcamp", "https://en.wikipedia.org/wiki/Seedcamp")],
  },
  {
    slug: "techstars",
    name: "Techstars",
    logo: "techstars",
    kind: "Aceleradora",
    industries: ["emprendimiento"],
    line: "Aceleradora estadounidense con capital y mentores para startups que empiezan.",
    bio: [
      {
        text: "Techstars se fundó en 2006. Ofrece dinero, mentores y apoyo a emprendedores en fase temprana.",
        cite: [1],
      },
    ],
    founded: { text: "2006", cite: [1] },
    hq: { text: "Nueva York, Estados Unidos", cite: [1] },
    tips: [
      "Practica explicar tu idea en una frase: es lo primero que pide cualquier aceleradora.",
      "Antes de aceptar, entiende qué parte de la empresa cedes a cambio.",
    ],
    web: "https://www.techstars.com/",
    sources: [wiki("Techstars", "https://en.wikipedia.org/wiki/Techstars")],
  },
];
