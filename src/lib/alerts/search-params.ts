import { CITIES } from "@/lib/postings/types";
import { ALERT_INDUSTRIES, toUiIndustry } from "./industries";
import { LIMITS, splitList } from "./validate";

export type AlertOrigin = "calendario" | "ofertas";

export interface AlertQueryContext {
  origin: AlertOrigin | null;
  /** Canonical Spanish UI slug (e.g. "consultoria"). */
  industry: string | null;
  /** Canonical city value from CITIES (e.g. "Madrid", "Malaga"). */
  city: string | null;
  remote: boolean;
  /** Sanitized role/keyword string (<= LIMITS.item chars, valid under splitList). */
  role: string | null;
}

type RawSearchParams = Record<string, string | string[] | undefined>;

const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function sanitizeOrigin(raw: string | undefined): AlertOrigin | null {
  if (raw === "calendario" || raw === "ofertas") return raw;
  return null;
}

function sanitizeCity(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const match = CITIES.find((c) => c.value === trimmed || c.label === trimmed);
  return match ? match.value : null;
}

function sanitizeRole(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > LIMITS.item || CONTROL_CHARS_RE.test(trimmed)) return null;
  const items = splitList(trimmed);
  if (items.length === 0 || items.length > LIMITS.roles) return null;
  if (items.some((item) => item.length > LIMITS.item)) return null;
  return trimmed;
}

function sanitizeContext(raw: {
  origin?: string;
  industry?: string;
  city?: string;
  remote?: string;
  role?: string;
}): AlertQueryContext {
  return {
    origin: sanitizeOrigin(raw.origin),
    industry: raw.industry ? toUiIndustry(raw.industry.trim()) : null,
    city: sanitizeCity(raw.city),
    remote: raw.remote === "1",
    role: sanitizeRole(raw.role),
  };
}

/** Parses and validates alert prefill query parameters from Next.js `searchParams`. */
export function parseAlertSearchParams(params: RawSearchParams): AlertQueryContext {
  return sanitizeContext({
    origin: firstParam(params.origen),
    industry: firstParam(params.industria),
    city: firstParam(params.ciudad),
    remote: firstParam(params.remoto),
    role: firstParam(params.puesto),
  });
}

function formText(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  return typeof value === "string" ? value : undefined;
}

/** Parses and validates alert prefill hidden fields carried through Step 1 `FormData`. */
export function parseAlertFormData(formData: FormData): AlertQueryContext {
  return sanitizeContext({
    origin: formText(formData, "origen"),
    industry: formText(formData, "industria"),
    city: formText(formData, "ciudad"),
    remote: formText(formData, "remoto"),
    role: formText(formData, "puesto"),
  });
}

/** Serializes validated alert context into URLSearchParams for links and redirects. */
export function toAlertSearchParams(ctx: AlertQueryContext): URLSearchParams {
  const params = new URLSearchParams();
  if (ctx.origin) params.set("origen", ctx.origin);
  if (ctx.industry) params.set("industria", ctx.industry);
  if (ctx.city) params.set("ciudad", ctx.city);
  if (ctx.remote) params.set("remoto", "1");
  if (ctx.role) params.set("puesto", ctx.role);
  return params;
}

/** True when at least one search filter criterion from `/ofertas` is present. */
export function hasOfferCriteria(ctx: AlertQueryContext): boolean {
  return Boolean(ctx.industry || ctx.city || ctx.remote || ctx.role);
}

/** Display label for a canonical `CITIES` value (e.g. "Malaga" -> "Málaga"). */
export function alertCityLabel(city: string | null): string | null {
  if (!city) return null;
  return CITIES.find((c) => c.value === city)?.label ?? null;
}

/** Human-readable Spanish labels summarizing the active prefill criteria. */
export function formatAlertCriteria(ctx: AlertQueryContext): string[] {
  const parts: string[] = [];
  if (ctx.industry) {
    const label = ALERT_INDUSTRIES.find((i) => i.ui === ctx.industry)?.label;
    if (label) parts.push(label);
  }
  const cityLabel = alertCityLabel(ctx.city);
  if (cityLabel) parts.push(cityLabel);
  if (ctx.remote) parts.push("Solo remoto");
  if (ctx.role) parts.push(ctx.role);
  return parts;
}
