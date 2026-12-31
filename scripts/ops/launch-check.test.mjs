import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { runLaunchChecks } from "./launch-check.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const tempDirs = [];

function makeTempRoot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "path-launch-check-"));
  tempDirs.push(dir);
  return dir;
}

function writeFixture(rootDir, relPath, content) {
  const fullPath = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
}

function seedPassingRepo(rootDir) {
  writeFixture(
    rootDir,
    "src/app/(public)/legal/aviso-legal/page.tsx",
    `export default function Page() { return <main>Titular verificado</main>; }\n`,
  );
  for (const slug of ["privacidad", "terminos", "cookies", "accesibilidad", "patrocinio"]) {
    writeFixture(
      rootDir,
      `src/app/(public)/legal/${slug}/page.tsx`,
      `export default function Page() { return <main>${slug}</main>; }\n`,
    );
  }

  writeFixture(
    rootDir,
    "public/.well-known/security.txt",
    "Contact: mailto:seguridad@pathcareers.app\nExpires: 2028-12-31T23:59:59.000Z\n",
  );

  writeFixture(
    rootDir,
    "content/catalog.ts",
    `export const INDUSTRIES = [{ slug: "consultoria", status: "live" }, { slug: "data-science", status: "preparing" }];\n`,
  );
  writeFixture(
    rootDir,
    "content/industrias/consultoria/meta.ts",
    `export const meta = { reviewer: "Ana García (Mck)" };\n`,
  );
  writeFixture(
    rootDir,
    "src/lib/seo/indexing.ts",
    `export const INDEXED_INDUSTRIES = ["consultoria"] as const;\n`,
  );

  writeFixture(
    rootDir,
    "src/components/byok/AiDisclosure.tsx",
    `export function AiDisclosure() { return <p>Estás hablando con una IA: modelo BYOK</p>; }\n`,
  );
  writeFixture(
    rootDir,
    "src/components/practice/ChatPanel.tsx",
    `import { AiDisclosure } from "@/components/byok/AiDisclosure";\nexport function ChatPanel() { return <AiDisclosure />; }\n`,
  );
  writeFixture(
    rootDir,
    "src/components/cv-review/CvReview.tsx",
    `import { AiDisclosure } from "@/components/byok/AiDisclosure";\nexport function CvReview() { return <AiDisclosure />; }\n`,
  );

  writeFixture(
    rootDir,
    "next.config.mjs",
    `const headers = [{ key: "Content-Security-Policy", value: "default-src 'self'; frame-ancestors 'none'" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }]; export default {};\n`,
  );

  writeFixture(
    rootDir,
    "src/app/(public)/consejo-editorial/page.tsx",
    `export default function Page() { return <h1>Consejo editorial</h1>; }\n`,
  );
  writeFixture(
    rootDir,
    "src/app/(public)/empresas/page.tsx",
    `export default function Page() { return <h1>Empresas</h1>; }\n`,
  );
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe("runLaunchChecks", () => {
  it("passes when every check satisfies launch criteria", () => {
    const rootDir = makeTempRoot();
    seedPassingRepo(rootDir);

    const result = runLaunchChecks(rootDir, {}, { strict: true });

    assert.equal(result.ok, true);
    assert.equal(result.checks.length, 7);
    assert.ok(result.checks.every((check) => check.status === "pass"));
  });

  it("warns in normal mode and fails in strict mode for unresolved legal placeholders", () => {
    const rootDir = makeTempRoot();
    seedPassingRepo(rootDir);
    writeFixture(
      rootDir,
      "src/app/(public)/legal/aviso-legal/page.tsx",
      `export default function Page() { return <p>{{CONTROLLER_NAME}} - {{CONTACT_EMAIL}}</p>; }\n`,
    );

    const normalResult = runLaunchChecks(rootDir, {});
    const normalCheck = normalResult.checks.find((c) => c.name === "legal-placeholders");
    assert.equal(normalResult.ok, true);
    assert.equal(normalCheck?.status, "warn");

    const strictResult = runLaunchChecks(rootDir, { LAUNCH_CHECK: "1" });
    const strictCheck = strictResult.checks.find((c) => c.name === "legal-placeholders");
    assert.equal(strictResult.ok, false);
    assert.equal(strictCheck?.status, "fail");

    const resolvedByEnvResult = runLaunchChecks(rootDir, {
      LAUNCH_CHECK: "1",
      NEXT_PUBLIC_CONTROLLER_NAME: "Path",
      NEXT_PUBLIC_CONTACT_EMAIL: "hola@pathcareers.app",
    });
    const envCheck = resolvedByEnvResult.checks.find((c) => c.name === "legal-placeholders");
    assert.equal(resolvedByEnvResult.ok, true);
    assert.equal(envCheck?.status, "pass");
  });

  it("fails when security.txt is expired or missing Contact", () => {
    const rootDir = makeTempRoot();
    seedPassingRepo(rootDir);
    writeFixture(
      rootDir,
      "public/.well-known/security.txt",
      "Contact: mailto:seguridad@pathcareers.app\nExpires: 2020-01-01T00:00:00.000Z\n",
    );

    const result = runLaunchChecks(rootDir, {});
    const secCheck = result.checks.find((c) => c.name === "security-txt");
    assert.equal(result.ok, false);
    assert.equal(secCheck?.status, "fail");
  });

  it("fails when INDEXED_INDUSTRIES includes a preparing or founder-reviewed guide", () => {
    const rootDir = makeTempRoot();
    seedPassingRepo(rootDir);
    writeFixture(
      rootDir,
      "src/lib/seo/indexing.ts",
      `export const INDEXED_INDUSTRIES = ["consultoria", "data-science"] as const;\n`,
    );

    const preparingResult = runLaunchChecks(rootDir, {});
    assert.equal(preparingResult.ok, false);
    assert.equal(preparingResult.checks.find((c) => c.name === "seo-indexing")?.status, "fail");

    writeFixture(
      rootDir,
      "src/lib/seo/indexing.ts",
      `export const INDEXED_INDUSTRIES = ["consultoria"] as const;\n`,
    );
    writeFixture(
      rootDir,
      "content/industrias/consultoria/meta.ts",
      `export const meta = { reviewer: "founder" };\n`,
    );

    const founderNormal = runLaunchChecks(rootDir, {});
    assert.equal(founderNormal.ok, true);
    assert.equal(founderNormal.checks.find((c) => c.name === "seo-indexing")?.status, "warn");

    const founderStrict = runLaunchChecks(rootDir, { LAUNCH_CHECK: "1" });
    assert.equal(founderStrict.ok, false);
    assert.equal(founderStrict.checks.find((c) => c.name === "seo-indexing")?.status, "fail");
  });

  it("fails when AI Act label, legal page, security headers, or punctuation check fails", () => {
    const rootDir = makeTempRoot();
    seedPassingRepo(rootDir);

    writeFixture(rootDir, "src/components/cv-review/CvReview.tsx", `<p>Sin aviso</p>\n`);
    fs.rmSync(path.join(rootDir, "src/app/(public)/legal/patrocinio"), {
      recursive: true,
      force: true,
    });
    writeFixture(rootDir, "next.config.mjs", `export default {};\n`);
    writeFixture(
      rootDir,
      "src/app/(public)/consejo-editorial/page.tsx",
      `export default function Page() { return <p>Dato — con raya</p>; }\n`,
    );

    const result = runLaunchChecks(rootDir, {});
    assert.equal(result.ok, false);
    assert.equal(result.checks.find((c) => c.name === "ai-act-label")?.status, "fail");
    assert.equal(result.checks.find((c) => c.name === "legal-pages")?.status, "fail");
    assert.equal(result.checks.find((c) => c.name === "security-headers")?.status, "fail");
    assert.equal(result.checks.find((c) => c.name === "editorial-punctuation")?.status, "fail");
  });

  it("fails when AiDisclosure.tsx is missing the AI Act label or file", () => {
    const rootDir = makeTempRoot();
    seedPassingRepo(rootDir);

    writeFixture(
      rootDir,
      "src/components/byok/AiDisclosure.tsx",
      `export function AiDisclosure() { return <p>Aviso genérico</p>; }\n`,
    );

    const missingLabelResult = runLaunchChecks(rootDir, {});
    assert.equal(missingLabelResult.ok, false);
    assert.equal(missingLabelResult.checks.find((c) => c.name === "ai-act-label")?.status, "fail");

    fs.rmSync(path.join(rootDir, "src/components/byok/AiDisclosure.tsx"));

    const missingFileResult = runLaunchChecks(rootDir, {});
    assert.equal(missingFileResult.ok, false);
    assert.equal(missingFileResult.checks.find((c) => c.name === "ai-act-label")?.status, "fail");
  });

  it("fails when ChatPanel.tsx does not render <AiDisclosure", () => {
    const rootDir = makeTempRoot();
    seedPassingRepo(rootDir);

    writeFixture(
      rootDir,
      "src/components/practice/ChatPanel.tsx",
      `import { AiDisclosure } from "@/components/byok/AiDisclosure";\nexport function ChatPanel() { return <div />; }\n`,
    );

    const result = runLaunchChecks(rootDir, {});
    assert.equal(result.ok, false);
    assert.equal(result.checks.find((c) => c.name === "ai-act-label")?.status, "fail");
  });

  it("passes in normal mode against the real repository root", () => {
    const result = runLaunchChecks(REPO_ROOT, {});
    assert.equal(result.ok, true);
    assert.equal(result.checks.find((c) => c.name === "ai-act-label")?.status, "pass");
  });
});
