/**
 * Zero-tracking share text formatters for organic word-of-mouth on WhatsApp and LinkedIn.
 * Plain text only, no UTM parameters, no cookies, no user-identifying data.
 */

export const PUBLIC_ORIGIN = "https://pathcareers.app";

export type DiagnosticShareInput = {
  topLabel: string;
  secondLabel: string;
  origin?: string;
};

export function formatDiagnosticShareText({
  topLabel,
  secondLabel,
  origin = PUBLIC_ORIGIN,
}: DiagnosticShareInput): string {
  const base = origin.replace(/\/+$/, "");
  return [
    `He hecho el diagnóstico de industrias de Path (2 min): mis áreas más cercanas son ${topLabel} y ${secondLabel}.`,
    `Gratis y sin cuenta en ${base}/diagnostico`,
  ].join("\n");
}

export type ExhibitShareInput = {
  correct: number;
  total: number;
  sectorLabel: string;
  timedMode: boolean;
  origin?: string;
};

export function formatExhibitShareText({
  correct,
  total,
  sectorLabel,
  timedMode,
  origin = PUBLIC_ORIGIN,
}: ExhibitShareInput): string {
  const base = origin.replace(/\/+$/, "");
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const modeNote = timedMode ? " (Sprint 90 s)" : "";
  return [
    `He completado una ronda de Exhibit Drill en Path: ${correct}/${total} aciertos (${pct} %) en ${sectorLabel}${modeNote}.`,
    `Entrena interpretación de gráficos, tablas y cálculo rápido gratis y sin cuenta en ${base}/preparacion/ejercicios`,
  ].join("\n");
}
