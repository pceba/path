/**
 * Icon geometry on a 24 px grid. Pure data, so the same shapes render in the DOM (`Icon`) and
 * inside Satori (OG images). Strokes are 1.75 px, round caps and joins, `currentColor`.
 */
export type IconShape = {
  d: string;
  /** Solid shape (dots, half discs): filled with `currentColor`, no stroke. */
  fill?: true;
};

export const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const dot = (cx: number, cy: number, r = 1.4): IconShape => ({ d: circle(cx, cy, r), fill: true });
const line = (d: string): IconShape => ({ d });

/** Tools first, then states and controls. */
export const ICON_NAMES = [
  "fit",
  "diagnostic",
  "tracker",
  "offers",
  "alerts",
  "practice",
  "calendar",
  "success",
  "warning",
  "info",
  "empty",
  "search",
  "filter",
  "external",
  "bookmark",
  "drag",
  "close",
  "menu",
  "chevron-down",
  "type-guide",
  "type-web",
  "type-cases",
  "type-book",
  "type-course",
  "type-podcast",
  "type-newsletter",
  "type-community",
  "danger",
  "check",
  "bookmark-filled",
  "copy",
  "download",
  "link",
  "focus",
  "brackets",
  "brackets-off",
  "grid",
  "arrow-right",
  "briefcase",
  "network",
  "chart",
  "layers",
  "bank",
  "scale",
  "rocket",
  "building",
  "pin",
  "users",
  "clock",
  "euro",
  "flag",
  "cap",
  "cv",
  "gym",
  "question",
  "study",
  "pen",
  "mail",
  "map",
  "route",
  "spark",
] as const;
export type IconName = (typeof ICON_NAMES)[number];

/** Spanish names, for the gallery and for callers that pass a `title`. */
export const ICON_LABELS: Record<IconName, string> = {
  fit: "Encaje",
  diagnostic: "Diagnóstico",
  tracker: "Candidaturas",
  offers: "Ofertas",
  alerts: "Alertas",
  practice: "Práctica",
  calendar: "Calendario",
  success: "Hecho",
  warning: "Aviso",
  info: "Información",
  empty: "Vacío",
  search: "Buscar",
  filter: "Filtrar",
  external: "Enlace externo",
  bookmark: "Guardar",
  drag: "Arrastrar",
  close: "Cerrar",
  menu: "Menú",
  "chevron-down": "Desplegar",
  "type-guide": "Guía",
  "type-web": "Web oficial",
  "type-cases": "Casos",
  "type-book": "Libro",
  "type-course": "Curso",
  "type-podcast": "Podcast",
  "type-newsletter": "Newsletter",
  "type-community": "Comunidad",
  danger: "Peligro",
  check: "Comprobado",
  "bookmark-filled": "Guardado",
  copy: "Copiar",
  download: "Descargar",
  link: "Enlace",
  focus: "Modo foco",
  brackets: "Mostrar citas",
  "brackets-off": "Ocultar citas",
  grid: "Industrias",
  "arrow-right": "Siguiente",
  briefcase: "Consultoría",
  network: "Inteligencia artificial",
  chart: "Datos",
  layers: "Private equity",
  bank: "Banca",
  scale: "Derecho",
  rocket: "Emprendimiento",
  building: "Empresa",
  pin: "Ubicación",
  users: "Personas",
  clock: "Tiempo",
  euro: "Sueldo",
  flag: "Meta",
  cap: "Estudios",
  cv: "CV",
  gym: "Ejercicios",
  question: "Preguntas",
  study: "Mi estudio",
  pen: "Contribuir",
  mail: "Email",
  map: "Mapa",
  route: "Ruta",
  spark: "Destacado",
};

export const ICON_SHAPES: Record<IconName, IconShape[]> = {
  fit: [
    line(circle(12, 12, 8)),
    line(circle(12, 12, 3.5)),
    line("M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"),
  ],
  diagnostic: [
    line(circle(12, 12, 8.5)),
    line("M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2.9-1.2 1.8"),
    dot(12, 16.8),
  ],
  tracker: [
    line(
      "M5 4h2.5A1.5 1.5 0 0 1 9 5.5v13A1.5 1.5 0 0 1 7.5 20H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 4z",
    ),
    line(
      "M11.25 4h2.5a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-2.5a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 11.25 4z",
    ),
    line(
      "M17.5 4H19a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 19 17h-1.5A1.5 1.5 0 0 1 16 15.5v-10A1.5 1.5 0 0 1 17.5 4z",
    ),
  ],
  offers: [line("M9 6h11M9 12h11M9 18h11"), dot(4.5, 6), dot(4.5, 12), dot(4.5, 18)],
  alerts: [line("M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15z"), line("M10 21h4")],
  practice: [line("M4 5.5h16v10H12l-4.5 4v-4H4z"), line("M8 10.5h8")],
  calendar: [line("M4 6.5h16V20H4z"), line("M4 10.5h16M8.5 4v4M15.5 4v4")],
  success: [line(circle(12, 12, 8.5)), line("M8.3 12.3l2.7 2.7 4.8-5.2")],
  warning: [line("M12 4L21 19.5H3z"), line("M12 10v4"), dot(12, 16.8)],
  info: [line(circle(12, 12, 8.5)), line("M12 11v5"), dot(12, 7.9)],
  empty: [
    line("M4 13l2-7h12l2 7v5.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"),
    line("M4 13h4.5l1 2h5l1-2H20"),
  ],
  search: [line(circle(11, 11, 6.5)), line("M20 20l-4.4-4.4")],
  filter: [line("M4 6.5h16M7 12h10M10 17.5h4")],
  external: [
    line("M14 4h6v6M20 4l-9 9"),
    line("M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"),
  ],
  bookmark: [line("M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z")],
  drag: [dot(9, 6), dot(15, 6), dot(9, 12), dot(15, 12), dot(9, 18), dot(15, 18)],
  close: [line("M6 6l12 12M18 6L6 18")],
  menu: [line("M4 7h16M4 12h16M4 17h16")],
  "chevron-down": [line("M6 9.5l6 6 6-6")],
  "type-guide": [line("M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"), line("M9 9h6M9 13h6")],
  "type-web": [line(circle(12, 12, 9)), line("M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18")],
  "type-cases": [
    line("M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"),
    line("M8 12l3 3 5-6"),
  ],
  "type-book": [line("M5 5a2 2 0 0 1 2-2h12v16H7a2 2 0 0 0-2 2z"), line("M5 21V5")],
  "type-course": [line("M3 9l9-5 9 5-9 5z"), line("M7 11.5V16c3 2 7 2 10 0v-4.5")],
  "type-podcast": [
    line("M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z"),
    line("M5 11a7 7 0 0 0 14 0M12 18v3"),
  ],
  "type-newsletter": [
    line("M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"),
    line("M3 8l9 6 9-6"),
  ],
  "type-community": [
    line(circle(9, 9, 3)),
    line(circle(17, 10, 2.3)),
    line("M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M15.5 15c3 0 5.5 1.2 5.5 4"),
  ],
  danger: [line(circle(12, 12, 8.5)), line("M12 7.5v5"), dot(12, 16.5)],
  check: [line("M4.5 12.5l5 5 10-10.5")],
  "bookmark-filled": [
    line("M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"),
    { d: "M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z", fill: true },
  ],
  copy: [
    line(
      "M9 9h10a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 20.5H9A1.5 1.5 0 0 1 7.5 19v-8.5A1.5 1.5 0 0 1 9 9z",
    ),
    line("M6 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v1"),
  ],
  download: [line("M12 4v11m0 0-4-4m4 4 4-4"), line("M4 19h16")],
  link: [
    line("M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"),
    line("M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"),
  ],
  focus: [line("M4 9V5h4M16 5h4v4M20 15v4h-4M8 19H4v-4")],
  brackets: [line("M9 5H6v14h3M15 5h3v14h-3")],
  "brackets-off": [line("M9 5H6v14h3M15 5h3v14h-3"), line("M19 5L5 19")],
  grid: [
    line(
      "M4 5.5A1.5 1.5 0 0 1 5.5 4h4A1.5 1.5 0 0 1 11 5.5v4A1.5 1.5 0 0 1 9.5 11h-4A1.5 1.5 0 0 1 4 9.5z",
    ),
    line(
      "M13 5.5A1.5 1.5 0 0 1 14.5 4h4A1.5 1.5 0 0 1 20 5.5v4A1.5 1.5 0 0 1 18.5 11h-4A1.5 1.5 0 0 1 13 9.5z",
    ),
    line(
      "M4 14.5A1.5 1.5 0 0 1 5.5 13h4A1.5 1.5 0 0 1 11 14.5v4A1.5 1.5 0 0 1 9.5 20h-4A1.5 1.5 0 0 1 4 18.5z",
    ),
    line(
      "M13 14.5A1.5 1.5 0 0 1 14.5 13h4A1.5 1.5 0 0 1 20 14.5v4A1.5 1.5 0 0 1 18.5 20h-4A1.5 1.5 0 0 1 13 18.5z",
    ),
  ],
  "arrow-right": [line("M5 12h14M13 6l6 6-6 6")],
  briefcase: [
    line(
      "M5 8h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 8z",
    ),
    line("M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8M3.5 12.5h17M12 11.5v2"),
  ],
  network: [
    line(circle(12, 5.5, 2)),
    line(circle(5.5, 17, 2)),
    line(circle(18.5, 17, 2)),
    line(circle(12, 13, 2)),
    line("M12 7.5V11M10.3 14.1l-3 1.9M13.7 14.1l3 1.9"),
  ],
  chart: [line("M4 4v16h16"), line("M8 16v-4M12 16V8M16 16v-6")],
  layers: [
    line("M12 4l8.5 4.5L12 13 3.5 8.5z"),
    line("M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"),
  ],
  bank: [line("M3.5 9.5L12 4.5l8.5 5zM4 20h16M6 9.5V17M10 9.5V17M14 9.5V17M18 9.5V17M5 17h14")],
  scale: [
    line("M12 4v16M8 20h8M5 7h14"),
    line("M5 7l-2.5 6a2.6 2.6 0 0 0 5 0zM19 7l-2.5 6a2.6 2.6 0 0 0 5 0z"),
  ],
  rocket: [
    line("M12 3c3 2.2 4.5 5.2 4.5 9L14.5 15.5h-5L7.5 12C7.5 8.2 9 5.2 12 3z"),
    line(circle(12, 9.5, 1.5)),
    line("M7.6 11.5 5 14.5v3l3.5-2M16.4 11.5 19 14.5v3l-3.5-2M12 18v3"),
  ],
  building: [
    line(
      "M5 20.5V5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 15 5v15.5M15 9.5h2.5A1.5 1.5 0 0 1 19 11v9.5M3.5 20.5h17",
    ),
    line("M8.5 7.5h3M8.5 11h3M8.5 14.5h3M10 20.5V18"),
  ],
  pin: [
    line("M12 21c4.3-4.3 6.5-7.7 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 13.3 7.7 16.7 12 21z"),
    line(circle(12, 10.5, 2.3)),
  ],
  users: [
    line(circle(9, 8.5, 3)),
    line(
      "M3.5 19c0-3 2.4-5 5.5-5s5.5 2 5.5 5M15.5 5.8a3 3 0 0 1 0 5.4M17 14.3c2.1.6 3.5 2.3 3.5 4.7",
    ),
  ],
  clock: [line(circle(12, 12, 8.5)), line("M12 7v5l3.3 2")],
  euro: [line("M18 6.5A7 7 0 1 0 18 17.5M3.5 10.3h9M3.5 13.7h8")],
  flag: [line("M6 21V4M6 5h11.5l-2 3.5 2 3.5H6")],
  cap: [
    line("M2.5 9.5L12 5l9.5 4.5L12 14z"),
    line("M6.5 11.5V16c3 2.3 8 2.3 11 0v-4.5M21.5 9.5V15"),
  ],
  cv: [
    line("M7 3.5h7L18.5 8v11A1.5 1.5 0 0 1 17 20.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z"),
    line(circle(10, 9, 1.5)),
    line("M8.5 13.5h7M8.5 17h5"),
  ],
  gym: [line("M8 12h8M6 7.5v9M18 7.5v9M3.5 10v4M20.5 10v4")],
  question: [
    line(
      "M5.5 4.5h13A1.5 1.5 0 0 1 20 6v9a1.5 1.5 0 0 1-1.5 1.5H12L8 20v-3.5H5.5A1.5 1.5 0 0 1 4 15V6a1.5 1.5 0 0 1 1.5-1.5z",
    ),
    line("M10.2 8.7a1.9 1.9 0 1 1 2.7 1.7c-.6.3-.9.7-.9 1.3"),
    dot(12, 13.7, 0.9),
  ],
  study: [line(circle(12, 12, 8.5)), line(circle(12, 12, 4.5)), dot(12, 12, 1.5)],
  pen: [
    line("M4 20l1-4.5L16 4.5a1.8 1.8 0 0 1 2.6 0l.9.9a1.8 1.8 0 0 1 0 2.6L8.5 19z"),
    line("M14 6.5l3.5 3.5"),
  ],
  mail: [
    line(
      "M5 5.5h14A1.5 1.5 0 0 1 20.5 7v10a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17V7A1.5 1.5 0 0 1 5 5.5z",
    ),
    line("M4 7l8 6 8-6"),
  ],
  map: [line("M3.5 6.5L9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20zM9 4v13.5M15 6.5V20")],
  route: [
    line(circle(6, 18, 2)),
    line(circle(18, 6, 2)),
    line("M8 18h6.5a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6H16"),
  ],
  spark: [line("M12 3.5l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2z")],
};
