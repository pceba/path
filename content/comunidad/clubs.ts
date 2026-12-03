import type { IndustrySlug } from "../catalog";

export type ClubEntry = {
  slug: string;
  name: string;
  university: string;
  city: string;
  industries: IndustrySlug[];
  officialUrl: string;
  summary: string;
  verifiedAt: string;
  nextReview: string;
};

/**
 * Verified directory of university student clubs and associations in Spain.
 * Kept empty until the first clubs complete verification for the 2027 launch.
 */
export const CLUBS: readonly ClubEntry[] = [];
