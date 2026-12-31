import { INDUSTRY_META } from "../../../content/catalog-meta";
import { Checkbox, Fieldset } from "@/components/ui/Form";
import { normalizeSelectedIndustries } from "@/app/(account)/cuenta/profile-form";
import ui from "./account-ui.module.css";

/**
 * Shared canonical Spanish industry checkboxes for account onboarding and profile editing.
 * Submits repeated `target_industries` form fields with canonical slugs from `INDUSTRY_META`.
 */
export function IndustryCheckboxes({
  selected,
  legend = "Sectores que te interesan",
  hint = "Elige los sectores que quieres seguir.",
}: {
  selected?: readonly string[] | null;
  legend?: string;
  hint?: string;
}) {
  const checked = normalizeSelectedIndustries(selected);

  return (
    <Fieldset legend={legend}>
      {hint ? <p className={ui.fieldsetHint}>{hint}</p> : null}
      <div className={ui.checks}>
        {INDUSTRY_META.map((industry) => (
          <Checkbox
            key={industry.slug}
            name="target_industries"
            value={industry.slug}
            defaultChecked={checked.has(industry.slug)}
          >
            {industry.title}
          </Checkbox>
        ))}
      </div>
    </Fieldset>
  );
}
