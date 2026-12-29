import type { CompanyCardData } from "@/components/companies/CompanyCard";
import { companyLogo, type Company } from "./data";

/** The few fields a card needs, so a list of firms does not carry their whole profiles. */
export function cardData(c: Company): CompanyCardData {
  return {
    slug: c.slug,
    name: c.name,
    kind: c.kind,
    line: c.line,
    logo: companyLogo(c),
    cities: c.cities ?? [],
    entry: Boolean(c.entry?.length),
  };
}
