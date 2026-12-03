/** DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE. */
import type { Metadata } from "next";
import { SponsorshipBody } from "../../../../../content/legal/sponsorship";
import { LegalDoc } from "../LegalDoc";
import { LEGAL_DATES, OTHER_LEGAL_VERSIONS } from "../versions";

export const metadata: Metadata = {
  title: "Política de patrocinio e independencia editorial",
  description:
    "Reglas de patrocinio y muro editorial de Path: etiquetado, contexto y cero venta de datos.",
};

export default function Page() {
  return (
    <LegalDoc
      kicker="Legal"
      title="Política de patrocinio e independencia editorial"
      version={OTHER_LEGAL_VERSIONS.sponsorship}
      date={LEGAL_DATES.sponsorship}
    >
      <SponsorshipBody />
    </LegalDoc>
  );
}
