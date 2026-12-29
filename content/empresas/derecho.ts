import type { Company } from "./types";
import { src, wiki } from "./source";

export const derecho: Company[] = [
  {
    slug: "uria-menendez",
    name: "Uría Menéndez",
    logo: "uria",
    kind: "Despacho español",
    industries: ["big-law"],
    line: "Uno de los grandes despachos españoles, con selección abierta todo el año.",
    bio: [
      {
        text: "Uría Menéndez se fundó en 1946 y tiene su sede en Madrid. Factura unos 243 millones de euros y es el tercer despacho español por cifra de negocio según El País.",
        cite: [1],
      },
    ],
    founded: { text: "1946", cite: [1] },
    hq: { text: "Madrid", cite: [1] },
    spain: [{ text: "Oficinas en Barcelona, Bilbao, Madrid y Valencia.", cite: [2] }],
    cities: ["Madrid", "Barcelona", "Bilbao", "Valencia"],
    entry: [
      {
        title: "Prácticas de verano",
        text: "Para penúltimo curso de Derecho.",
        cite: [2],
      },
      {
        title: "Prácticas de grado",
        text: "Para último curso.",
        cite: [2],
      },
      {
        title: "Máster de acceso y colegiación",
        text: "Prácticas externas del máster y colaboración como abogado una vez colegiado.",
        cite: [2],
      },
    ],
    tips: [
      {
        text: "El proceso está abierto todo el año: aplica cuando tengas las notas, sin esperar a una fecha.",
        cite: [2],
      },
      {
        text: "Colabora con el concurso de juicios de ELSA Spain: participar es una buena historia para la entrevista.",
        cite: [3],
      },
    ],
    web: "https://www.uria.com/",
    careers: "https://www.uria.com/es/talento/proceso",
    sources: [
      wiki("Uría Menéndez", "https://es.wikipedia.org/wiki/Ur%C3%ADa_Men%C3%A9ndez"),
      src(
        "Proceso de selección",
        "Uría Menéndez",
        "https://www.uria.com/es/talento/proceso",
        "2026-12-03",
      ),
      src(
        "Uría Menéndez participa en la ELSA Spain Moot Court Competition",
        "Uría Menéndez",
        "https://www.uria.com/en/prensa/1299-uria-menendez-participa-en-la-quinta-edicion-de-la-elsa-spain-moot-court-competition-esmcc-como-despacho-colaborador",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "cuatrecasas",
    name: "Cuatrecasas",
    kind: "Despacho español",
    industries: ["big-law"],
    line: "Gran despacho ibérico, pionero en usar IA generativa en el trabajo diario.",
    bio: [
      {
        text: "Cuatrecasas cubre arbitraje, competencia, mercantil, mercados de capitales, M&A y cumplimiento, entre otras áreas.",
        cite: [2],
      },
      {
        text: "Con Harvey creó CELIA, un asistente de IA para redactar escritos y analizar documentos. Más de cien abogados lo probaron en el piloto y el despacho exige revisar todo lo que genera.",
        cite: [2],
      },
    ],
    entry: [
      {
        title: "Prácticas de grado",
        text: "En los últimos cursos, durante el curso o en verano.",
        cite: [1],
      },
      {
        title: "Prácticas del Máster de Acceso",
        text: "Con opción de entrar como graduado y, tras el examen, como asociado júnior.",
        cite: [1],
      },
      {
        title: "Departamentos de organización",
        text: "Prácticas en recursos humanos, tecnología o comunicación, también si no estudias Derecho.",
        cite: [1],
      },
    ],
    tips: [
      "Prepara una opinión sobre qué puede y qué no puede hacer la IA en un despacho.",
      "Si no estudias Derecho, mira sus departamentos de organización.",
    ],
    web: "https://www.cuatrecasas.com/",
    careers: "https://www.cuatrecasas.com/es/spain/unete/programas-de-practicas",
    sources: [
      src(
        "Programas de prácticas",
        "Cuatrecasas",
        "https://www.cuatrecasas.com/es/spain/unete/programas-de-practicas",
        "2026-12-03",
      ),
      src(
        "Cuatrecasas sella una alianza estratégica con Harvey para implantar la IA generativa",
        "Cuatrecasas",
        "https://www.cuatrecasas.com/es/spain/art/cuatrecasas-sella-una-alianza-estrategica-con-harvey-para-implantar-la-ia-generativa",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "garrigues",
    name: "Garrigues",
    kind: "Despacho español",
    industries: ["big-law"],
    line: "Despacho español fundado en 1941, entre los mayores de Europa continental.",
    bio: [
      {
        text: "Garrigues tiene oficinas en España, Portugal, Londres, Nueva York y otros nueve países. En 2015 era el segundo despacho de Europa continental por facturación.",
        cite: [1],
      },
    ],
    founded: { text: "1941", cite: [1] },
    tips: [
      "No hemos podido abrir su página de empleo: confirma programas y plazos en su web.",
      "Compara su oferta de formación con la de Uría y Cuatrecasas antes de decidir.",
    ],
    web: "https://www.garrigues.com/",
    sources: [wiki("Garrigues (law firm)", "https://en.wikipedia.org/wiki/Garrigues_(law_firm)")],
  },
  {
    slug: "perez-llorca",
    name: "Pérez-Llorca",
    logo: "perezllorca",
    kind: "Despacho español",
    industries: ["big-law"],
    line: "Despacho con rotación de quince meses y plan de formación de dos años.",
    bio: [
      {
        text: "Pérez-Llorca trabaja en España, Portugal y México, donde en julio de 2024 completó su fusión con González Calvillo.",
        cite: [1],
      },
    ],
    hq: { text: "Madrid", cite: [2] },
    cities: ["Madrid"],
    entry: [
      {
        title: "Abogado júnior con rotación",
        text: "Quince meses por tres equipos, cinco en cada uno, y dos años de formación en el plan TESEO.",
        cite: [3],
      },
      {
        title: "Posgrado o LL.M. en Estados Unidos",
        text: "Ayuda total o parcial cuando el interés es mutuo.",
        cite: [3],
      },
    ],
    tips: [
      { text: "La rotación es su sello: piensa qué tres áreas elegirías y por qué.", cite: [3] },
      "Pregunta por las condiciones del plan para financiar un LL.M.",
    ],
    web: "https://www.perezllorca.com/",
    careers: "https://www.perezllorca.com/talento/",
    sources: [
      wiki("Pérez-Llorca", "https://en.wikipedia.org/wiki/P%C3%A9rez-Llorca"),
      wiki("Pérez-Llorca (Q30905412)", "https://www.wikidata.org/wiki/Q30905412", "Wikidata"),
      src(
        "Talento: por qué somos únicos",
        "Pérez-Llorca",
        "https://www.perezllorca.com/es-mx/talento/",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "gomez-acebo-pombo",
    name: "Gómez-Acebo & Pombo",
    logo: "gap",
    aliases: ["GA_P", "Gomez-Acebo & Pombo"],
    kind: "Despacho español",
    industries: ["big-law"],
    line: "Despacho español de tamaño medio-grande con prácticas de verano.",
    bio: [
      {
        text: "Lo fundaron en 1971 Ignacio Gómez-Acebo y Fernando Pombo. Suma más de 500 profesionales, de los que unos 300 son abogados y más de 60, socios.",
        cite: [1],
      },
    ],
    founded: { text: "1971", cite: [1] },
    hq: { text: "Madrid", cite: [1] },
    size: { text: "Más de 500 profesionales", cite: [1] },
    spain: [
      {
        text: "Oficinas en Madrid, Barcelona, Bilbao, Valencia y Vigo.",
        cite: [1],
      },
    ],
    cities: ["Madrid", "Barcelona", "Bilbao", "Valencia", "Vigo"],
    entry: [
      {
        title: "Prácticas de verano",
        text: "Para grado o doble grado en penúltimo o último año.",
        cite: [2],
      },
    ],
    tips: [
      {
        text: "Tiene oficina en Vigo y Bilbao: buena opción si no quieres mudarte a Madrid.",
        cite: [1],
      },
      "Explica qué te atrae de un despacho de este tamaño frente a uno más grande.",
    ],
    web: "https://ga-p.com/",
    careers: "https://ga-p.com/empleo/practicas-de-verano/",
    sources: [
      wiki("Gómez-Acebo & Pombo", "https://es.wikipedia.org/wiki/G%C3%B3mez-Acebo_%26_Pombo"),
      src(
        "Prácticas de verano",
        "Gómez-Acebo & Pombo",
        "https://ga-p.com/empleo/practicas-de-verano/",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "ao-shearman",
    name: "A&O Shearman",
    logo: "aoshearman",
    aliases: ["A&O Shearman (España)", "Allen & Overy"],
    kind: "Despacho internacional",
    industries: ["big-law"],
    line: "Despacho global con programa de verano y training contract en Madrid.",
    bio: [
      {
        text: "Nació en 2024 de la fusión entre Allen & Overy, del Magic Circle londinense, y la neoyorquina Shearman & Sterling. Reúne a casi 4.000 abogados en 49 oficinas.",
        cite: [1],
      },
      {
        text: "En Madrid cubre mercantil y M&A, financiero, mercado de capitales, litigación, proyectos, laboral, fiscal, competencia y público.",
        cite: [2],
      },
    ],
    founded: { text: "2024 (fusión)", cite: [1] },
    size: { text: "Casi 4.000 abogados en 49 oficinas", cite: [1] },
    cities: ["Madrid"],
    entry: [
      {
        title: "Vacation scheme",
        text: "En junio y julio, para 12 a 15 estudiantes que rotan por las áreas del despacho. Se solicita de febrero a abril.",
        cite: [2],
      },
      {
        title: "Training contract",
        text: "Se solicita desde septiembre del año en que empiezas el máster. El proceso acaba en diciembre.",
        cite: [2],
      },
    ],
    tips: [
      {
        text: "Publica lo que busca: buen expediente, inglés alto, visión comercial y pensamiento lateral. Ten un ejemplo para cada uno.",
        cite: [2],
      },
      {
        text: "Tiene una guía abierta de carreras jurídicas: úsala para preparar el assessment day.",
        cite: [2],
      },
    ],
    web: "https://www.aoshearman.com/",
    careers: "https://www.aoshearman.com/careers/spain/students-and-graduates",
    sources: [
      wiki("A&O Shearman", "https://en.wikipedia.org/wiki/A%26O_Shearman"),
      src(
        "Students and graduates (Spain)",
        "A&O Shearman",
        "https://www.aoshearman.com/careers/spain/students-and-graduates",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "freshfields",
    name: "Freshfields",
    logo: "freshfields",
    kind: "Despacho internacional",
    industries: ["big-law"],
    line: "Despacho británico del Magic Circle con prácticas en Madrid todo el año.",
    bio: [
      {
        text: "Freshfields tiene su sede en Londres y 33 oficinas en 17 jurisdicciones. Asesora a empresas, entidades financieras y gobiernos.",
        cite: [1],
      },
    ],
    hq: { text: "Londres, Reino Unido", cite: [1] },
    cities: ["Madrid"],
    entry: [
      {
        title: "Prácticas en Madrid",
        text: "Extracurriculares de dos años o curriculares de un año. La solicitud está abierta todo el año.",
        cite: [2],
      },
    ],
    tips: [
      "Dos años de prácticas es mucho tiempo: pregunta qué pasa al terminar.",
      "El inglés jurídico se evalúa. Practica resumir una sentencia en inglés.",
    ],
    web: "https://www.freshfields.com/",
    careers: "https://www.freshfields.com/en/your-career/spain/legal-services/graduates",
    sources: [
      wiki("Freshfields", "https://en.wikipedia.org/wiki/Freshfields"),
      src(
        "Graduates (Spain)",
        "Freshfields",
        "https://www.freshfields.com/en/your-career/spain/legal-services/graduates",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "linklaters",
    name: "Linklaters",
    logo: "linklaters",
    kind: "Despacho internacional",
    industries: ["big-law"],
    line: "Despacho del Magic Circle fundado en 1838, fuerte en mercantil y financiero.",
    bio: [
      {
        text: "Linklaters reúne a unos 3.100 abogados en 30 oficinas de 20 países. En el ejercicio 2024-25 ingresó 2.320 millones de libras.",
        cite: [1],
      },
    ],
    founded: { text: "1838", cite: [1] },
    hq: { text: "Londres, Reino Unido", cite: [1] },
    size: { text: "Unos 3.100 abogados en 30 oficinas", cite: [1] },
    tips: [
      "Repasa M&A y financiación: son sus áreas más conocidas.",
      "Aún no hemos verificado sus programas en España. Confirma vías y plazos en su web de empleo.",
    ],
    web: "https://www.linklaters.com/",
    careers: "https://careers.linklaters.com/",
    sources: [wiki("Linklaters", "https://en.wikipedia.org/wiki/Linklaters")],
  },
  {
    slug: "clifford-chance",
    name: "Clifford Chance",
    logo: "cliffordchance",
    kind: "Despacho internacional",
    industries: ["big-law"],
    line: "Despacho londinense del Magic Circle que recibe a estudiantes del Máster de Acceso en Madrid.",
    bio: [
      {
        text: "Clifford Chance era en 2022-2023 el tercer despacho británico por ingresos, con 2.040 millones de libras.",
        cite: [1],
      },
    ],
    hq: { text: "Londres, Reino Unido", cite: [1] },
    cities: ["Madrid"],
    entry: [
      {
        title: "Prácticas del Máster de Acceso",
        text: "Convocatoria en Madrid para quien cursa el máster en 2027/2028.",
        cite: [2],
      },
    ],
    tips: [
      "Si vas a hacer el Máster de Acceso, busca sus prácticas antes de elegir universidad.",
      "Lee dos noticias de operaciones del equipo de Madrid antes de la entrevista.",
    ],
    web: "https://www.cliffordchance.com/",
    careers: "https://jobs.cliffordchance.com/es",
    sources: [
      wiki("Clifford Chance", "https://en.wikipedia.org/wiki/Clifford_Chance"),
      src(
        "Prácticas de Máster de Acceso a la Abogacía 2028 (Madrid)",
        "Clifford Chance",
        "https://jobs.cliffordchance.com/es",
        "2026-12-03",
      ),
    ],
  },
  {
    slug: "latham-watkins",
    name: "Latham & Watkins",
    logo: "latham",
    aliases: ["Latham"],
    kind: "Despacho internacional",
    industries: ["big-law"],
    line: "El segundo despacho del mundo por ingresos.",
    bio: [
      {
        text: "Latham se fundó en Los Ángeles en 1934. En 2026 tiene más de 3.500 abogados en 31 oficinas de 14 países.",
        cite: [1],
      },
    ],
    founded: { text: "1934", cite: [1] },
    size: { text: "Más de 3.500 abogados en 31 oficinas", cite: [1] },
    tips: [
      "En los despachos estadounidenses los equipos suelen ser pequeños: pregunta con quién trabajarías.",
      "Aún no hemos verificado sus programas en España. Confirma vías y plazos en su web de empleo.",
    ],
    web: "https://www.lw.com/",
    careers: "https://www.lwcareers.com/en/",
    sources: [wiki("Latham & Watkins", "https://en.wikipedia.org/wiki/Latham_%26_Watkins")],
  },
];
