/**
 * Client wrapper for the Rust engine (`cw-wasm`). Delegates all parsing and ranking to the shared
 * lazy Web Worker (`@/lib/wasm-worker/client`), falling back to a dynamic main-thread import only
 * when `Worker` is unavailable.
 */
import type { Posting } from "@/lib/generated/Posting";
import type { Profile } from "@/lib/generated/Profile";
import type { Ranked } from "@/lib/generated/Ranked";
import { runParseCv, runRank } from "@/lib/wasm-worker/client";
import type { CvKind } from "@/lib/wasm-worker/protocol";

/** File kind from the name, or null when it is not one we read. */
export function cvKind(fileName: string): CvKind | null {
  const ext = fileName.toLowerCase().split(".").pop();
  return ext === "txt" || ext === "docx" || ext === "pdf" ? ext : null;
}

/** Draft profile from a CV. Throws an Error with the engine's message if the file is unreadable. */
export async function parseCv(bytes: Uint8Array, kind: CvKind): Promise<Profile> {
  return JSON.parse(await runParseCv(bytes, kind)) as Profile;
}

export async function rankPostings(profile: Profile, postings: Posting[]): Promise<Ranked[]> {
  return JSON.parse(await runRank(JSON.stringify(profile), JSON.stringify(postings))) as Ranked[];
}
