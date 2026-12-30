/** The announcement currently on air. Change the id to show a new one to people who dismissed the old. */
export const ANNOUNCEMENT_ID = "tracker";
export const ANNOUNCEMENT_KEY = "path.announcement.v1";

/** True when the stored value says this announcement was dismissed. Never throws on odd input. */
export function isDismissed(raw: string | null | undefined, id: string = ANNOUNCEMENT_ID): boolean {
  if (!raw) return false;
  try {
    const parsed: unknown = JSON.parse(raw);
    return (
      typeof parsed === "object" &&
      parsed !== null &&
      Array.isArray((parsed as { dismissed?: unknown }).dismissed) &&
      (parsed as { dismissed: unknown[] }).dismissed.includes(id)
    );
  } catch {
    return false;
  }
}

/** The value to store after dismissing `id`, keeping earlier dismissals. */
export function withDismissed(
  raw: string | null | undefined,
  id: string = ANNOUNCEMENT_ID,
): string {
  let list: string[] = [];
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    const found = (parsed as { dismissed?: unknown } | null)?.dismissed;
    if (Array.isArray(found)) list = found.filter((x): x is string => typeof x === "string");
  } catch {
    // Corrupt value: start again.
  }
  if (!list.includes(id)) list.push(id);
  return JSON.stringify({ dismissed: list.slice(-10) });
}

/** Strips trailing slashes while preserving "/" so route comparisons are consistent. */
export function normalizePathname(path: string | null | undefined): string {
  if (!path) return "";
  return path.replace(/\/+$/, "") || "/";
}

/** True when `path` is the announcement's own destination (exact or nested route). */
export function isAnnouncementSelfRoute(path: string | null | undefined, target: string): boolean {
  const normalizedPath = normalizePathname(path);
  const normalizedTarget = normalizePathname(target);
  if (!normalizedPath || !normalizedTarget) return false;
  return normalizedPath === normalizedTarget || normalizedPath.startsWith(`${normalizedTarget}/`);
}

/**
 * Runs inline in the HTML, before the bar is painted: a person who already dismissed it never sees
 * it flash (and the page never shifts). Mirrors `isDismissed`; kept tiny on purpose.
 */
export const EARLY_SCRIPT = `try{var v=JSON.parse(localStorage.getItem(${JSON.stringify(ANNOUNCEMENT_KEY)})||"null");if(v&&Array.isArray(v.dismissed)&&v.dismissed.indexOf(${JSON.stringify(ANNOUNCEMENT_ID)})>-1)document.documentElement.setAttribute("data-announcement","off")}catch(e){}`;
