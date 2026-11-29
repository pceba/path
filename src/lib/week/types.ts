import type { Industry } from "@/lib/generated/Industry";
import type { StepId } from "@/lib/onboarding/state";
import type { Programme } from "@/lib/calendar/types";
import type { Application } from "@/lib/tracker/types";

/**
 * The tracker fields the week needs. Rows read from Supabase on `/cuenta` carry fewer columns than
 * the full `Application`, so everything beyond the core is optional.
 */
export type WeekApplication = Pick<
  Application,
  "id" | "firm" | "stage" | "next_step" | "next_step_on"
> &
  Partial<Pick<Application, "industry" | "role" | "updated_at">>;

/** What the saved Encaje profile tells the week (never the CV text). */
export interface WeekProfile {
  industries: readonly Industry[];
  skills: readonly string[];
}

export interface WeekInput {
  applications: readonly WeekApplication[];
  /** Calendar programmes; only rows with a published `opens` / `closes` date can produce actions. */
  programmes: readonly Programme[];
  /** Onboarding steps already done (ticked by hand or detected from this browser). */
  onboardingDone: readonly StepId[];
  /** `null` when the visitor never saved an Encaje profile. */
  profile: WeekProfile | null;
}

export type WeekActionKind =
  | "overdue"
  | "due"
  | "programme-closes"
  | "programme-opens"
  | "stale"
  | "undated"
  | "onboarding"
  | "profile"
  | "offers";

export interface WeekAction {
  /** Stable for the same cause, so a "done" toggle survives reloads within the week. */
  id: string;
  kind: WeekActionKind;
  title: string;
  /** One line: why this is on the list. */
  why: string;
  href: string;
  /** Button text for the link. */
  cta: string;
  /** `href` leaves the site (an official page): open it with the usual external-link cues. */
  external: boolean;
  /** ISO date the action is anchored to, when it has one. */
  dueOn: string | null;
}

/** At most this many actions per week: a short list is one you finish. */
export const MAX_ACTIONS = 5;
