/**
 * A followed employer. Same shape in `saved_items` (`kind = 'company'`) and in `localStorage`
 * (`path.followed.v1`), so importing after sign-in is a copy, not a conversion.
 * Only the company slug, name and kind are kept (GDPR data minimisation).
 */
export type FollowedCompany = {
  /** Row id (only rows read from the database have one). */
  id?: string;
  kind: "company";
  /** The company slug from `COMPANIES`: unique per user. */
  ref: string;
  data: { name: string; kind: string };
  created_at: string;
};

export const FOLLOWED_STORAGE_KEY = "path.followed.v1";
export const MAX_FOLLOWED = 100;
export const COMPANY_NAME_MAX = 120;
export const COMPANY_KIND_MAX = 80;
export const COMPANY_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
