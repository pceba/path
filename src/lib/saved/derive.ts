import type { SavedItem } from "./types";

/**
 * What «Añadir a candidaturas» sends for a saved posting: the tracker's own draft shape, stage
 * «Me interesa». The tracker only stores `https://` links, so an `http://` posting is added
 * without its link rather than rejected.
 */
export function savedToApplicationDraft(item: Pick<SavedItem, "ref" | "data">) {
  return {
    firm: (item.data.company || item.data.title).slice(0, 120),
    industry: null,
    role: item.data.title.slice(0, 120),
    stage: "interes",
    url: item.ref.startsWith("https://") ? item.ref : null,
  };
}
