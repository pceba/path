import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PreferencesForm } from "@/components/alerts/PreferencesForm";
import { NewsletterForm } from "@/components/newsletter/NewsletterForm";
import { Field, Input } from "./Form";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("Field ARIA wiring", () => {
  it("wires aria-describedby for hint and omits aria-invalid when valid", () => {
    const out = html(
      <Field id="f-email" label="Correo" hint="Usa tu correo universitario.">
        <Input id="f-email" type="email" />
      </Field>,
    );
    expect(out).toContain('aria-describedby="f-email-hint"');
    expect(out).toContain('id="f-email-hint"');
    expect(out).not.toContain("aria-invalid");
    expect(out).not.toContain('role="alert"');
  });

  it("wires aria-describedby, aria-invalid, and role=alert when error is set", () => {
    const out = html(
      <Field id="f-firm" label="Empresa *" error="Escribe el nombre de la empresa.">
        <Input id="f-firm" />
      </Field>,
    );
    expect(out).toContain('aria-describedby="f-firm-error"');
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('id="f-firm-error"');
    expect(out).toContain('role="alert"');
    expect(out).toContain("Escribe el nombre de la empresa.");
  });

  it("keeps hint and error simultaneously without overwriting hint", () => {
    const out = html(
      <Field
        id="f-url"
        label="Enlace a la oferta"
        hint="Solo https://"
        error="El enlace debe empezar por https://"
      >
        <Input id="f-url" type="url" />
      </Field>,
    );
    expect(out).toContain('aria-describedby="f-url-error f-url-hint"');
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('id="f-url-error"');
    expect(out).toContain('id="f-url-hint"');
    expect(out).toContain("Solo https://");
    expect(out).toContain("El enlace debe empezar por https://");
  });

  it("deduplicates existing aria-describedby tokens on the child control", () => {
    const out = html(
      <Field id="f-sectors" label="Sectores" hint="Separados por comas." error="Falta un sector.">
        <Input id="f-sectors" aria-describedby="extra-note f-sectors-hint" />
      </Field>,
    );
    expect(out).toContain('aria-describedby="extra-note f-sectors-hint f-sectors-error"');
  });

  it("preserves explicit caller-provided aria-invalid values", () => {
    const out = html(
      <Field id="f-custom" label="Campo" error="Error">
        <Input id="f-custom" aria-invalid={false} />
      </Field>,
    );
    expect(out).toContain('aria-invalid="false"');
    expect(out).not.toContain('aria-invalid="true"');
  });

  it("works with native select, native textarea, and multi-child input + datalist", () => {
    const multi = html(
      <Field id="f-firm" label="Empresa *" error="Obligatorio">
        <Input id="f-firm" list="f-firm-list" />
        <datalist id="f-firm-list">
          <option value="Acme" />
        </datalist>
      </Field>,
    );
    expect(multi).toMatch(/<input[^>]*id="f-firm"[^>]*aria-describedby="f-firm-error"/);
    expect(multi).toMatch(/<input[^>]*id="f-firm"[^>]*aria-invalid="true"/);
    expect(multi).not.toMatch(/<datalist[^>]*aria-describedby/);

    const textareaOut = html(
      <Field id="f-notes" label="Notas" error="Demasiado largo">
        <textarea id="f-notes" />
      </Field>,
    );
    expect(textareaOut).toMatch(/<textarea[^>]*id="f-notes"[^>]*aria-describedby="f-notes-error"/);
    expect(textareaOut).toMatch(/<textarea[^>]*id="f-notes"[^>]*aria-invalid="true"/);

    const selectOut = html(
      <Field id="f-stage" label="Fase" hint="Elige una fase">
        <select id="f-stage">
          <option value="a">A</option>
        </select>
      </Field>,
    );
    expect(selectOut).toMatch(/<select[^>]*id="f-stage"[^>]*aria-describedby="f-stage-hint"/);
  });
});

describe("Form consumers", () => {
  it("PreferencesForm wires aria-describedby on hinted inputs", () => {
    const out = html(
      <PreferencesForm
        action={() => {}}
        initial={{ industries: [], roles: "", skills: "", locations: "", remote: "any" }}
        prefillFromProfile={false}
        submitLabel="Guardar"
      />,
    );
    expect(out).toMatch(/<input[^>]*id="al-roles"[^>]*aria-describedby="al-roles-hint"/);
    expect(out).toMatch(/<input[^>]*id="al-skills"[^>]*aria-describedby="al-skills-hint"/);
    expect(out).toMatch(/<input[^>]*id="al-locations"[^>]*aria-describedby="al-locations-hint"/);
  });

  it("NewsletterForm wires email hint and keeps privacy link outside label", () => {
    const out = html(
      <NewsletterForm enabled industries={[{ slug: "consultoria", label: "Consultoría" }]} />,
    );
    const emailInput = out.match(/<input[^>]*type="email"[^>]*>/)?.[0] ?? "";
    expect(emailInput).toContain('name="email"');
    expect(emailInput).toMatch(/aria-describedby="[^"]+-hint"/);
    // Ensure no <a ...> is nested inside any <label ...>...</label>
    const labels = out.match(/<label\b[^>]*>[\s\S]*?<\/label>/g) ?? [];
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) {
      expect(label).not.toContain("<a ");
    }
    expect(out).toContain('href="/legal/privacidad"');
  });
});
