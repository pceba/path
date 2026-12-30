/**
 * Client wrapper for the Rust engine (`cw-wasm`). Delegates all parsing and ranking to the shared
 * lazy Web Worker (`@/lib/wasm-worker/client`), falling back to a dynamic main-thread import only
 * when `Worker` is unavailable.
 */
import { mapWasmError, WasmUserError } from "@/lib/cv-wasm-errors";
import type { Posting } from "@/lib/generated/Posting";
import type { Profile } from "@/lib/generated/Profile";
import type { Ranked } from "@/lib/generated/Ranked";
import { runParseCv, runRank } from "@/lib/wasm-worker/client";
import { SupersededRequestError, type CvKind } from "@/lib/wasm-worker/protocol";

/** File kind from the name, or null when it is not one we read. */
export function cvKind(fileName: string): CvKind | null {
  const ext = fileName.toLowerCase().split(".").pop();
  return ext === "txt" || ext === "docx" || ext === "pdf" ? ext : null;
}

/** Draft profile from a CV. Throws a Spanish WasmUserError if loading or parsing fails. */
export async function parseCv(bytes: Uint8Array, kind: CvKind): Promise<Profile> {
  try {
    return JSON.parse(await runParseCv(bytes, kind)) as Profile;
  } catch (error) {
    throw new WasmUserError(mapWasmError(error, "cv"));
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
  try {
    return JSON.parse(
      await runRank(JSON.stringify(profile), stringifyPostings(postings), postings),
    ) as Ranked[];
  } catch (error) {
    if (error instanceof SupersededRequestError) throw error;
    throw new WasmUserError(mapWasmError(error, "rank"));
  }
}
