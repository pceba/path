import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { describeRemovals, findNameLine, NO_REMOVALS, redactSections, redactText } from "./redact";
import { EMPTY_SECTIONS } from "./sections";

const LUCIA = readFileSync("e2e/fixtures/cv_lucia_ficticia.txt", "utf8");

describe("redactText", () => {
  it("replaces emails, phones and links with visible placeholders", () => {
    const { text, counts } = redactText(
      "Escríbeme a ana.perez@example.com o llama al +34 612 345 678 · linkedin.com/in/ana-perez · https://ana.dev/cv",
    );
    expect(text).toBe("Escríbeme a [email] o llama al [teléfono] · [enlace] · [enlace]");
    expect(counts).toMatchObject({ email: 1, phone: 1, link: 2 });
  });

  it("recognises Spanish phone shapes", () => {
    for (const phone of ["612345678", "612 34 56 78", "(+34) 612-345-678", "0034 612 345 678"]) {
      expect(redactText(`Tel: ${phone}`).text, phone).toBe("Tel: [teléfono]");
    }
  });

  it("keeps dates, ranges and scores that look like numbers", () => {
    const kept = [
      "Grado en Economía (2021-2025)",
      "Becaria, 2019 2020 2021",
      "Inglés C1, IELTS 7.5",
      "Nota media 8,45 sobre 10",
      "Verano de 2025 · 3 meses",
    ];
    for (const line of kept) expect(redactText(line).text).toBe(line);
  });

  it("removes street lines, identity labels and DNI/NIE", () => {
    const { text, counts } = redactText(
      [
        "Calle de Alcalá 123, 28009 Madrid",
        "Fecha de nacimiento: 01/02/2003",
        "Nacionalidad: española",
        "DNI 12345678Z",
        "Plaza Mayor SL, becaria",
      ].join("\n"),
    );
    expect(text).toBe(["[dirección]", "Plaza Mayor SL, becaria"].join("\n"));
    expect(counts).toMatchObject({ address: 1, id: 3 });
  });

  it("replaces an identity number written inside a sentence", () => {
    expect(redactText("Titular del documento 12345678Z").text).toBe(
      "Titular del documento [documento]",
    );
  });

  it("does not treat a company that starts with a street word as an address", () => {
    expect(redactText("Plaza Mayor SL, becaria de análisis").text).toBe(
      "Plaza Mayor SL, becaria de análisis",
    );
  });

  it("removes the given name wherever it appears, ignoring case", () => {
    const { text, counts } = redactText(
      "Ana Pérez Ruiz\nReferencias de ana pérez ruiz",
      "Ana Pérez Ruiz",
    );
    expect(text).toBe("[nombre]\nReferencias de [nombre]");
    expect(counts.name).toBe(2);
  });

  it("is a no-op on text without personal data", () => {
    const { text, counts } = redactText("Becaria de análisis con SQL y Python.");
    expect(text).toBe("Becaria de análisis con SQL y Python.");
    expect(counts).toEqual(NO_REMOVALS);
  });
});

describe("findNameLine", () => {
  it("takes the first line when it reads like a name, skipping a title line", () => {
    expect(findNameLine("Curriculum Vitae\nLucía Ficticia Martín\nlucia@example.com")).toBe(
      "Lucía Ficticia Martín",
    );
  });
  it("returns null when the first line is not a name", () => {
    expect(findNameLine("lucia@example.com | Madrid")).toBeNull();
    expect(findNameLine("Analista")).toBeNull();
    expect(findNameLine("Soy una estudiante de Economía con ganas de aprender mucho")).toBeNull();
    expect(findNameLine("")).toBeNull();
  });
});

describe("redactSections on the fictional CV", () => {
  const sections = {
    ...EMPTY_SECTIONS,
    other: "LUCIA FICTICIA MARTIN\nlucia.ficticia@example.com | Madrid",
    experience: "Becaria de análisis. Referencia: Lucia Ficticia Martin, tel. 612 345 678.",
  };

  it("removes the name line, the email and the phone, and counts them", () => {
    const { sections: out, counts } = redactSections(sections);
    expect(out.other).toBe("[nombre]\n[email] | Madrid");
    expect(out.experience).toBe("Becaria de análisis. Referencia: [nombre], tel. [teléfono].");
    expect(counts).toMatchObject({ name: 2, email: 1, phone: 1 });
    expect(JSON.stringify(out)).not.toMatch(/Lucia|example\.com|612/i);
  });

  it("leaves the CV's real content alone", () => {
    const { text } = redactText(LUCIA, "LUCIA FICTICIA MARTIN");
    expect(text).toContain("Grado en Economia, Universidad Imaginaria de Navarra (2021-2025)");
    expect(text).toContain("SQL y Python");
    expect(text).not.toContain("example.com");
  });
});

describe("describeRemovals", () => {
  it("lists what was removed, or says nothing was found", () => {
    expect(describeRemovals({ ...NO_REMOVALS, email: 1, phone: 2, name: 1 })).toBe(
      "Quitado: 1 nombre, 1 email, 2 teléfonos.",
    );
    expect(describeRemovals(NO_REMOVALS)).toBe("No hemos encontrado nada que quitar.");
  });
});
