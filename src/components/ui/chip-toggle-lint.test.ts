import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint({
  cwd: process.cwd(),
  overrideConfigFile: path.join(process.cwd(), "eslint.config.mjs"),
});

async function lintSnippet(jsxBody: string) {
  const code = `import { Chip } from "@/components/ui/Chip";
export function Demo({ isSaved, title }: { isSaved: boolean; title: string }) {
  return (
    ${jsxBody}
  );
}
`;
  const [result] = await eslint.lintText(code, {
    filePath: path.join(process.cwd(), "src/components/ui/__lint_fixture__.tsx"),
  });
  return (result?.messages ?? []).filter((m) => m.ruleId === "no-restricted-syntax");
}

describe("ESLint Chip toggle label guardrail", () => {
  it("allows static toggle Chip labels and static template ariaLabel", async () => {
    const messages = await lintSnippet(`
      <div>
        <Chip pressed={isSaved} ariaLabel={\`Guardar: \${title}\`}>
          Guardar
        </Chip>
        <Chip pressed={isSaved}>
          <span aria-hidden="true">{isSaved ? "✓" : ""}</span>
          Guardar
        </Chip>
        <Chip ariaLabel={isSaved ? "Quitar" : "Guardar"}>
          {isSaved ? "Guardado" : "Guardar"}
        </Chip>
        <div>
          <span>{isSaved ? "Guardado" : "Guardar"}</span>
          <Chip pressed={isSaved}>Guardar</Chip>
        </div>
      </div>
    `);
    expect(messages).toEqual([]);
  }, 15_000);

  it("blocks <Chip pressed> with conditional ariaLabel after pressed", async () => {
    const messages = await lintSnippet(`
      <Chip
        pressed={isSaved}
        ariaLabel={\`\${isSaved ? "Quitar de guardados" : "Guardar"}: \${title}\`}
      >
        Guardar
      </Chip>
    `);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("<Chip pressed>");
  });

  it("blocks <Chip pressed> with conditional ariaLabel before pressed", async () => {
    const messages = await lintSnippet(`
      <Chip
        ariaLabel={isSaved ? \`Quitar: \${title}\` : \`Guardar: \${title}\`}
        pressed={isSaved}
      >
        Guardar
      </Chip>
    `);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("<Chip pressed>");
  });

  it("blocks <Chip pressed> with direct conditional text children", async () => {
    const messages = await lintSnippet(`
      <Chip pressed={isSaved} ariaLabel={\`Guardar: \${title}\`}>
        {isSaved ? "Guardado" : "Guardar"}
      </Chip>
    `);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("<Chip pressed>");
  });

  it("blocks <Chip pressed> with nested non-aria-hidden conditional text children", async () => {
    const messages = await lintSnippet(`
      <Chip pressed={isSaved}>
        <span>{isSaved ? "Guardado" : "Guardar"}</span>
      </Chip>
    `);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("<Chip pressed>");
  });
});
