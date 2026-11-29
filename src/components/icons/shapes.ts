/**
 * Icon geometry on a 24 px grid. Pure data, so the same shapes render in the DOM (`Icon`) and
 * inside Satori (OG images). Strokes are 1.5 px, round caps and joins, `currentColor`.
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

/** Tools first (same names `ToolIcon` always had), then states and controls. */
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
  "theme",
  "chevron-down",
  "type-guide",
  "type-web",
  "type-cases",
  "type-book",
  "type-course",
  "type-podcast",
  "type-newsletter",
  "type-community",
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
  theme: "Tema",
  "chevron-down": "Desplegar",
  "type-guide": "Guía",
  "type-web": "Web oficial",
  "type-cases": "Casos",
  "type-book": "Libro",
  "type-course": "Curso",
  "type-podcast": "Podcast",
  "type-newsletter": "Newsletter",
  "type-community": "Comunidad",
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
  theme: [line(circle(12, 12, 8.5)), { d: "M12 3.5a8.5 8.5 0 0 1 0 17z", fill: true }],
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
};
