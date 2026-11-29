// Generated from config/skills.yaml and config/lexicon.yaml by skills.test.ts. Do not edit.
export const SKILLS_DATA = {
  sources: [
    {
      id: "ib-trabajo",
      label: "Banca de inversión: el trabajo",
      href: "/industrias/banca-de-inversion/el-trabajo",
    },
    {
      id: "ib-proceso",
      label: "Banca de inversión: proceso de selección",
      href: "/industrias/banca-de-inversion/proceso",
    },
    {
      id: "consulting-trabajo",
      label: "Consultoría: el trabajo",
      href: "/industrias/consultoria/el-trabajo",
    },
    {
      id: "consulting-proceso",
      label: "Consultoría: proceso de selección",
      href: "/industrias/consultoria/proceso",
    },
    {
      id: "biglaw-funciona",
      label: "Derecho (Big Law): cómo funciona",
      href: "/industrias/big-law/como-funciona",
    },
    {
      id: "biglaw-proceso",
      label: "Derecho (Big Law): proceso de selección",
      href: "/industrias/big-law/proceso",
    },
    {
      id: "notes-pe",
      label: "Notas de investigación sobre capital privado (guía en preparación)",
    },
    {
      id: "notes-roles",
      label: "Notas de investigación sobre roles de datos e IA (guía en preparación)",
    },
  ],
  industries: {
    consulting: {
      status: "reviewed",
      reviewed: "2026-11-27",
      expected: [
        {
          name: "Excel",
          kind: "skill",
          why: "El trabajo diario incluye hacer números en hojas de cálculo.",
          source: "consulting-trabajo",
          link: {
            kind: "page",
            industry: "consultoria",
            page: "el-trabajo",
          },
          terms: ["Excel", "microsoft excel", "excel avanzado"],
        },
        {
          name: "Resolución de problemas",
          kind: "skill",
          why: "Estructurar problemas es la base del trabajo y de los casos.",
          source: "consulting-trabajo",
          link: {
            kind: "page",
            industry: "consultoria",
            page: "caso-practico",
          },
          terms: ["Resolución de problemas", "problem solving", "resolucion de problemas"],
        },
        {
          name: "Casos de consultoría",
          kind: "skill",
          why: "El proceso de selección incluye entrevistas de caso.",
          source: "consulting-proceso",
          link: {
            kind: "prep",
            slug: "entrevistas-de-caso",
          },
          terms: [
            "Casos de consultoría",
            "case interview",
            "case interviews",
            "casos practicos",
            "case study",
            "case competition",
          ],
        },
      ],
    },
    "investment-banking": {
      status: "reviewed",
      reviewed: "2026-11-27",
      expected: [
        {
          name: "Valoración de empresas",
          kind: "skill",
          why: "El trabajo usa flujos descontados y comparables.",
          source: "ib-trabajo",
          link: {
            kind: "prep",
            slug: "pruebas-de-modelizacion",
          },
          terms: [
            "Valoración de empresas",
            "valoracion",
            "valuation",
            "dcf",
            "discounted cash flow",
            "flujos de caja descontados",
            "valoracion de empresas",
          ],
        },
        {
          name: "Modelización financiera",
          kind: "skill",
          why: "Construir y mantener modelos financieros es una de las tareas del analista.",
          source: "ib-trabajo",
          link: {
            kind: "prep",
            slug: "pruebas-de-modelizacion",
          },
          terms: [
            "Modelización financiera",
            "financial modelling",
            "financial modeling",
            "modelizacion financiera",
            "modelado financiero",
          ],
        },
        {
          name: "LBO",
          kind: "skill",
          why: "Las valoraciones basadas en LBO forman parte del trabajo del analista.",
          source: "ib-trabajo",
          link: {
            kind: "prep",
            slug: "pruebas-de-modelizacion",
          },
          terms: ["LBO"],
        },
        {
          name: "Contabilidad",
          kind: "skill",
          why: "En las entrevistas se evalúa cómo se enlazan resultados, balance y caja.",
          source: "ib-proceso",
          link: {
            kind: "page",
            industry: "banca-de-inversion",
            page: "proceso",
          },
          terms: ["Contabilidad", "accounting", "contabilidad financiera"],
        },
        {
          name: "Inglés",
          kind: "language",
          why: "Una de las ofertas citadas pide inglés y español.",
          source: "ib-proceso",
          link: {
            kind: "page",
            industry: "banca-de-inversion",
            page: "proceso",
          },
          terms: ["Inglés", "english", "ingles", "toefl", "ielts"],
        },
      ],
    },
    "big-law": {
      status: "reviewed",
      reviewed: "2026-11-27",
      expected: [
        {
          name: "Inglés",
          kind: "language",
          why: "El primer filtro incluye una prueba de inglés y parte de la entrevista es en inglés.",
          source: "biglaw-proceso",
          link: {
            kind: "page",
            industry: "big-law",
            page: "proceso",
          },
          terms: ["Inglés", "english", "ingles", "toefl", "ielts"],
        },
        {
          name: "Derecho mercantil",
          kind: "skill",
          why: "Las operaciones se reparten entre áreas como corporate, financiero y fiscal.",
          source: "biglaw-funciona",
          link: {
            kind: "page",
            industry: "big-law",
            page: "como-funciona",
          },
          terms: [
            "Derecho mercantil",
            "derecho de sociedades",
            "derecho societario",
            "corporate law",
            "commercial law",
          ],
        },
        {
          name: "Derecho fiscal",
          kind: "skill",
          why: "Una compra grande suele llevar también al equipo fiscal.",
          source: "biglaw-funciona",
          link: {
            kind: "page",
            industry: "big-law",
            page: "como-funciona",
          },
          terms: ["Derecho fiscal", "derecho tributario", "tax law"],
        },
        {
          name: "Derecho laboral",
          kind: "skill",
          why: "Una compra grande suele llevar también al equipo laboral.",
          source: "biglaw-funciona",
          link: {
            kind: "page",
            industry: "big-law",
            page: "como-funciona",
          },
          terms: ["Derecho laboral", "employment law", "labour law"],
        },
      ],
    },
    "private-equity": {
      status: "provisional",
      reviewed: "2026-11-29",
      expected: [
        {
          name: "Modelización financiera",
          kind: "skill",
          why: "Las rondas finales suelen incluir un test de modelización con tiempo limitado.",
          source: "notes-pe",
          link: {
            kind: "prep",
            slug: "pruebas-de-modelizacion",
          },
          terms: [
            "Modelización financiera",
            "financial modelling",
            "financial modeling",
            "modelizacion financiera",
            "modelado financiero",
          ],
        },
        {
          name: "LBO",
          kind: "skill",
          why: "El test de modelización habitual es un LBO, a veces en papel.",
          source: "notes-pe",
          link: {
            kind: "prep",
            slug: "pruebas-de-modelizacion",
          },
          terms: ["LBO"],
        },
        {
          name: "Valoración de empresas",
          kind: "skill",
          why: "Es la base del test de modelización y de valorar cada operación.",
          source: "notes-pe",
          link: {
            kind: "prep",
            slug: "pruebas-de-modelizacion",
          },
          terms: [
            "Valoración de empresas",
            "valoracion",
            "valuation",
            "dcf",
            "discounted cash flow",
            "flujos de caja descontados",
            "valoracion de empresas",
          ],
        },
      ],
    },
    "data-science": {
      status: "provisional",
      reviewed: "2026-11-29",
      expected: [
        {
          name: "SQL",
          kind: "skill",
          why: "Las entrevistas técnicas suelen incluir consultas, con funciones de ventana.",
          source: "notes-roles",
          link: {
            kind: "prep",
            slug: "entrevistas-tecnicas",
          },
          terms: ["SQL"],
        },
        {
          name: "Estadística",
          kind: "skill",
          why: "La experimentación y la inferencia son una de las especialidades del puesto.",
          source: "notes-roles",
          link: {
            kind: "prep",
            slug: "entrevistas-tecnicas",
          },
          terms: ["Estadística", "statistics", "estadistica"],
        },
        {
          name: "Python",
          kind: "skill",
          why: "Es el lenguaje habitual para análisis y modelos.",
          source: "notes-roles",
          link: {
            kind: "prep",
            slug: "entrevistas-tecnicas",
          },
          terms: ["Python"],
        },
      ],
    },
    ai: {
      status: "provisional",
      reviewed: "2026-11-29",
      expected: [
        {
          name: "Python",
          kind: "skill",
          why: "Es el lenguaje habitual para construir y evaluar sistemas de IA.",
          source: "notes-roles",
          link: {
            kind: "prep",
            slug: "entrevistas-tecnicas",
          },
          terms: ["Python"],
        },
        {
          name: "Machine learning",
          kind: "skill",
          why: "Aparece en varias familias de puestos (ingeniería de ML, aplicada).",
          source: "notes-roles",
          link: {
            kind: "prep",
            slug: "entrevistas-tecnicas",
          },
          terms: ["Machine learning", "aprendizaje automatico", "ml"],
        },
        {
          name: "LLM",
          kind: "skill",
          why: "Los puestos de IA aplicada trabajan con modelos de lenguaje.",
          source: "notes-roles",
          link: {
            kind: "prep",
            slug: "entrevistas-tecnicas",
          },
          terms: ["LLM", "llms", "large language models", "modelos de lenguaje"],
        },
      ],
    },
  },
};
