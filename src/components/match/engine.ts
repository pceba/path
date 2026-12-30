/**
 * Loads the Rust engine (`cw-wasm`) on first use. The dynamic `import()` is what keeps the
 * ~835 KB bundle out of every page except the ones that call this: the bundler splits it into
 * its own chunk. The promise is cached so the module is fetched and compiled only once.
 */
import type { Posting } from "@/lib/generated/Posting";
import type { Profile } from "@/lib/generated/Profile";
import type { Ranked } from "@/lib/generated/Ranked";

type Engine = typeof import("@/lib/wasm/cw_wasm");

let loading: Promise<Engine> | null = null;

function loadEngine(): Promise<Engine> {
  loading ??= import("@/lib/wasm/cw_wasm")
    .then(async (engine) => {
      await engine.default();
      return engine;
    })
    .catch((error: unknown) => {
      loading = null; // let the next call retry (e.g. after a network blip)
      throw error;
    });
  return loading;
}

type CvKind = "txt" | "docx" | "pdf";

/** File kind from the name, or null when it is not one we read. */
export function cvKind(fileName: string): CvKind | null {
  const ext = fileName.toLowerCase().split(".").pop();
  return ext === "txt" || ext === "docx" || ext === "pdf" ? ext : null;
}

/** Draft profile from a CV. Throws an Error with the engine's message if the file is unreadable. */
export async function parseCv(bytes: Uint8Array, kind: CvKind): Promise<Profile> {
  const engine = await loadEngine();
  try {
    return JSON.parse(engine.parse_cv(bytes, kind)) as Profile;
  } catch (error) {
    // wasm-bindgen throws the Rust `String` itself, not an Error.
    throw new Error(typeof error === "string" ? error : "No se ha podido leer el archivo.");
  }
}

const NEUTRAL_SCORE = 51;
const serializedPostings = new WeakMap<Posting[], string>();

/**
 * Whether `profile` activates any ranking signal in `cw-match::score`.
 * Languages and education are kept on the profile for skill gaps / display only.
 */
export function hasActiveCriteria(profile: Profile): boolean {
  return (
    profile.industries.length > 0 ||
    profile.roles.length > 0 ||
    profile.skills.length > 0 ||
    profile.locations.length > 0 ||
    profile.remote !== "any"
  );
}

function postedAtMs(postedAt: string | null): number | null {
  if (!postedAt) return null;
  const ms = Date.parse(postedAt);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Mirrors `cw-match::rank` for a profile with no active criteria: every posting gets the neutral
 * score (51) and no reasons, ordered by `posted_at` descending (undated last), then input index.
 */
function rankNeutral(postings: Posting[]): Ranked[] {
  const items = postings.map((posting, index) => ({
    index,
    ms: postedAtMs(posting.posted_at),
  }));
  items.sort((a, b) => {
    if (a.ms !== b.ms) {
      if (a.ms === null) return 1;
      if (b.ms === null) return -1;
      return b.ms - a.ms;
    }
    return a.index - b.index;
  });
  return items.map(({ index }) => ({ index, score: NEUTRAL_SCORE, reasons: [] }));
}

function stringifyPostings(postings: Posting[]): string {
  let json = serializedPostings.get(postings);
  if (json === undefined) {
    json = JSON.stringify(postings);
    serializedPostings.set(postings, json);
  }
  return json;
}

export async function rankPostings(profile: Profile, postings: Posting[]): Promise<Ranked[]> {
  if (postings.length === 0) return [];
  if (!hasActiveCriteria(profile)) return rankNeutral(postings);
  const engine = await loadEngine();
  return JSON.parse(engine.rank(JSON.stringify(profile), stringifyPostings(postings))) as Ranked[];
}
