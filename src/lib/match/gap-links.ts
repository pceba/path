import type { Industry } from "@/lib/generated/Industry";

export type ResolvedLink = { href: string; label: string };

/** Key of a skill in the resolved map: `<industry>/<name>`. */
export const gapKey = (industry: Industry, name: string) => `${industry}/${name}`;
