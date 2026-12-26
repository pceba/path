/**
 * E28: Plain-text + simple HTML renderer for "Path Semanal" with an optional,
 * strictly labelled sponsor block gated behind `NEXT_PUBLIC_SPONSORSHIPS_ENABLED`.
 * Zero images, zero tracking pixels, zero third-party dependencies.
 */
import { type FlagEnv, isSponsorshipsEnabled } from "../src/lib/flags";

export type NewsletterSponsor = {
  sponsor: string;
  title: string;
  summary: string;
  href: string;
  ctaLabel: string;
  startsAt: string;
  expiresAt: string;
};

export type WeeklyIssueBlock = {
  heading: string;
  body: string;
  href?: string;
  linkLabel?: string;
};

export type WeeklyIssueInput = {
  issueNumber: number;
  dateLabel: string;
  subject: string;
  intro: string;
  blocks: readonly WeeklyIssueBlock[];
  unsubscribeUrl: string;
  sponsor?: NewsletterSponsor | null;
};

export type RenderWeeklyOptions = {
  now?: Date | string;
  env?: FlagEnv;
  origin?: string;
};

export type RenderedEmail = {
  subject: string;
  text: string;
  html: string;
  hasSponsor: boolean;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isSafeHttps(href: string): boolean {
  if (!href.startsWith("https://")) return false;
  try {
    return new URL(href).protocol === "https:";
  } catch {
    return false;
  }
}

export function isSponsorActive(
  sponsor: NewsletterSponsor | null | undefined,
  options: RenderWeeklyOptions = {},
): sponsor is NewsletterSponsor {
  if (!sponsor || !isSponsorshipsEnabled(options.env)) return false;
  if (!isSafeHttps(sponsor.href)) return false;
  const nowMs =
    typeof options.now === "string"
      ? Date.parse(options.now)
      : (options.now ?? new Date()).getTime();
  const startMs = Date.parse(sponsor.startsAt);
  const endMs = Date.parse(sponsor.expiresAt);
  if (Number.isNaN(nowMs) || Number.isNaN(startMs) || Number.isNaN(endMs) || startMs >= endMs) {
    return false;
  }
  return nowMs >= startMs && nowMs <= endMs;
}

/**
 * Renders both plain-text and accessible, pixel-free HTML versions of a Path Semanal issue.
 * Sponsored content only appears when the flag is `"true"`, the window is active, and the URL is
 * `https://`, and always carries the visible label "Patrocinado" plus `rel="sponsored noopener noreferrer"`.
 */
export function renderPathSemanal(
  issue: WeeklyIssueInput,
  options: RenderWeeklyOptions = {},
): RenderedEmail {
  const origin = (options.origin ?? "https://pathcareers.app").replace(/\/+$/, "");
  const activeSponsor = isSponsorActive(issue.sponsor, options) ? issue.sponsor : null;

  const textLines: string[] = [
    `PATH SEMANAL #${issue.issueNumber} (${issue.dateLabel})`,
    "",
    issue.intro,
    "",
  ];

  for (const block of issue.blocks) {
    textLines.push(`## ${block.heading}`);
    textLines.push(block.body);
    if (block.href && isSafeHttps(block.href)) {
      textLines.push(`${block.linkLabel ?? "Leer más"}: ${block.href}`);
    }
    textLines.push("");
  }

  if (activeSponsor) {
    textLines.push("----------------------------------------");
    textLines.push(`[Patrocinado] ${activeSponsor.sponsor}`);
    textLines.push(activeSponsor.title);
    textLines.push(activeSponsor.summary);
    textLines.push(`${activeSponsor.ctaLabel}: ${activeSponsor.href}`);
    textLines.push(`Política de patrocinio: ${origin}/legal/patrocinio`);
    textLines.push("----------------------------------------");
    textLines.push("");
  }

  textLines.push("Sin píxeles de apertura ni rastreo de clics.");
  textLines.push(`Darse de baja en un clic: ${issue.unsubscribeUrl}`);

  const blocksHtml = issue.blocks
    .map((block) => {
      const linkHtml =
        block.href && isSafeHttps(block.href)
          ? `<p style="margin:8px 0 0;"><a href="${escapeHtml(block.href)}" style="color:#0f5f5a;font-weight:600;">${escapeHtml(block.linkLabel ?? "Leer más")}</a></p>`
          : "";
      return `<section style="margin:20px 0;padding-top:16px;border-top:1px solid #d9ddd4;"><h2 style="margin:0 0 6px;font-size:18px;color:#141a17;">${escapeHtml(block.heading)}</h2><p style="margin:0;color:#2a332e;line-height:1.55;">${escapeHtml(block.body)}</p>${linkHtml}</section>`;
    })
    .join("");

  const sponsorHtml = activeSponsor
    ? `<aside aria-label="Espacio patrocinado" style="margin:24px 0;padding:16px;border:1px dashed #bfc6bb;border-radius:10px;background:#eceee8;"><p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#141a17;">Patrocinado (${escapeHtml(activeSponsor.sponsor)})</p><h2 style="margin:0 0 6px;font-size:17px;color:#141a17;">${escapeHtml(activeSponsor.title)}</h2><p style="margin:0 0 10px;font-size:14px;color:#2a332e;line-height:1.5;">${escapeHtml(activeSponsor.summary)}</p><p style="margin:0;font-size:14px;"><a href="${escapeHtml(activeSponsor.href)}" rel="sponsored noopener noreferrer" style="color:#0f5f5a;font-weight:600;">${escapeHtml(activeSponsor.ctaLabel)}</a> &nbsp; <a href="${escapeHtml(`${origin}/legal/patrocinio`)}" style="color:#535e57;font-size:12px;">Cómo funciona el patrocinio</a></p></aside>`
    : "";

  const html = [
    '<!doctype html><html lang="es"><head><meta charset="utf-8" /><title>',
    escapeHtml(issue.subject),
    '</title></head><body style="margin:0;padding:24px;background:#f6f7f3;color:#141a17;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;">',
    '<main style="max-width:600px;margin:0 auto;">',
    `<p style="margin:0 0 4px;font-size:12px;color:#535e57;">Path Semanal #${issue.issueNumber} (${escapeHtml(issue.dateLabel)})</p>`,
    `<h1 style="margin:0 0 12px;font-size:24px;line-height:1.2;color:#141a17;">${escapeHtml(issue.subject)}</h1>`,
    `<p style="margin:0 0 16px;color:#2a332e;line-height:1.55;">${escapeHtml(issue.intro)}</p>`,
    blocksHtml,
    sponsorHtml,
    `<footer style="margin-top:24px;padding-top:16px;border-top:1px solid #d9ddd4;font-size:12px;color:#535e57;"><p style="margin:0 0 6px;">Sin píxeles de apertura ni rastreo de clics.</p><p style="margin:0;"><a href="${escapeHtml(issue.unsubscribeUrl)}" style="color:#0f5f5a;">Darse de baja en un clic</a></p></footer>`,
    "</main></body></html>",
  ].join("");

  return {
    subject: issue.subject,
    text: textLines.join("\n"),
    html,
    hasSponsor: activeSponsor !== null,
  };
}
