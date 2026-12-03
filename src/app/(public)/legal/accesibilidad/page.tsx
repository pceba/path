/** DRAFTED WITH AI, TO BE CHECKED BY PABLO. NOT LEGAL ADVICE. */
import type { Metadata } from "next";
import { AccessibilityBody } from "../../../../../content/legal/accessibility";
import { LegalDoc } from "../LegalDoc";
import { LEGAL_DATES, OTHER_LEGAL_VERSIONS } from "../versions";

export const metadata: Metadata = {
  title: "Declaración de accesibilidad",
  description:
    "Compromiso de accesibilidad de Path (WCAG 2.2 AA), limitaciones conocidas y canal para reportar barreras.",
};

export default function Page() {
  return (
    <LegalDoc
      kicker="Legal"
      title="Declaración de accesibilidad"
      version={OTHER_LEGAL_VERSIONS.accessibility}
      date={LEGAL_DATES.accessibility}
    >
      <AccessibilityBody />
    </LegalDoc>
  );
}
