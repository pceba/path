import type { CompanySource } from "./types";

/** The day the basic facts were read from the Wikipedia and Wikidata public APIs. */
export const FACTS_READ = "2026-12-29";

export const src = (
  title: string,
  publisher: string,
  url: string,
  accessed: string = FACTS_READ,
): CompanySource => ({ title, publisher, url, accessed });

export const wiki = (title: string, url: string, publisher = "Wikipedia"): CompanySource =>
  src(title, publisher, url);
