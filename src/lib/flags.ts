/**
 * Feature flags for staged launches. Every flag defaults to off unless enabled
 * with the exact `"true"` string in the environment.
 */

export type FlagEnv = Readonly<Record<string, string | undefined>>;

/**
 * Controls whether sponsored placements render on public pages (E20).
 * Default is `false`. Only the exact string `"true"` enables sponsorships.
 */
export function isSponsorshipsEnabled(env?: FlagEnv): boolean {
  const value = env
    ? env.NEXT_PUBLIC_SPONSORSHIPS_ENABLED
    : process.env.NEXT_PUBLIC_SPONSORSHIPS_ENABLED;
  return value === "true";
}
