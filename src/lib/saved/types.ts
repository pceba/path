/**
 * A saved posting. The same shape lives in two places: a `saved_items` row (signed in) and
 * `localStorage` (signed out), so importing after sign-in is a copy, not a conversion.
 * Only the posting's own link, its title and its company are kept: no description, no CV, no notes.
 */
export type SavedItem = {
  /** Row id (only rows read from the database have one). */
  id?: string;
  kind: "posting";
  /** The posting's link (`Posting.source_url`): the identity, unique per user. */
  ref: string;
  data: { title: string; company: string };
  created_at: string;
};

/** Same limits as the table: `ref` up to 500 characters (migration 20261202120000). */
export const REF_MAX = 500;
export const TITLE_MAX = 200;
export const COMPANY_MAX = 120;

/** Cap per account (and per browser), so a table or a storage entry cannot grow without bound. */
export const MAX_SAVED = 300;
