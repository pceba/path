import { companyByName, companyHref, companyLogo } from "@/lib/companies/data";
import type { Firm } from "../../../../content/industrias/consultoria/firms";
import { FirmsExplorer } from "./FirmsExplorer";

/**
 * What the guides import. Finds each firm's profile on the server, so the browser only gets a logo
 * and a link per row, never the profiles' text.
 */
export function FirmsTable({ firms }: { firms: Firm[] }) {
  const rows = firms.map((firm) => {
    const company = companyByName(firm.name);
    return {
      ...firm,
      logo: company ? companyLogo(company) : null,
      href: company ? companyHref(company.slug) : null,
    };
  });
  return <FirmsExplorer firms={rows} />;
}
