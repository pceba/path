import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ErrorReportLink } from "./ErrorReportLink";

function extractHref(html: string): string {
  const match = html.match(/href="([^"]+)"/);
  const href = match?.[1];
  if (!href) throw new Error(`No href found in rendered HTML: ${html}`);
  return href.replaceAll("&amp;", "&");
}

describe("ErrorReportLink", () => {
  const originalContactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  });

  afterEach(() => {
    if (originalContactEmail === undefined) {
      delete process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    } else {
      process.env.NEXT_PUBLIC_CONTACT_EMAIL = originalContactEmail;
    }
  });

  it("links to /contribuir when no contactEmail is provided or configured", () => {
    const html = renderToStaticMarkup(
      <ErrorReportLink
        pagePath="/industrias/consultoria/sueldos"
        pageTitle="Sueldos en consultoría"
      />,
    );

    expect(html).toContain("¿Has visto un error o un dato desactualizado?");
    expect(html).toContain("Avisar de un error");
    expect(extractHref(html)).toBe("/contribuir");
  });

  it("falls back to /contribuir when contactEmail is whitespace only", () => {
    const html = renderToStaticMarkup(
      <ErrorReportLink
        pagePath="/consejo-editorial"
        pageTitle="Consejo editorial"
        contactEmail="   "
      />,
    );

    expect(extractHref(html)).toBe("/contribuir");
  });

  it("builds a mailto link with encoded subject and body when contactEmail prop is set", () => {
    const html = renderToStaticMarkup(
      <ErrorReportLink
        pagePath="/industrias/consultoria/proceso"
        pageTitle="Proceso de selección"
        contactEmail="errores@pathcareers.app"
      />,
    );

    expect(extractHref(html)).toBe(
      `mailto:errores@pathcareers.app?subject=${encodeURIComponent(
        "Error en Path: Proceso de selección",
      )}&body=${encodeURIComponent("Página: /industrias/consultoria/proceso\n\nQué has encontrado:\n")}`,
    );
  });

  it("uses NEXT_PUBLIC_CONTACT_EMAIL when contactEmail prop is omitted", () => {
    process.env.NEXT_PUBLIC_CONTACT_EMAIL = "contacto@pathcareers.app";

    const html = renderToStaticMarkup(
      <ErrorReportLink pagePath="/consejo-editorial" pageTitle="Consejo editorial" />,
    );

    expect(extractHref(html)).toContain("mailto:contacto@pathcareers.app?");
  });
});
