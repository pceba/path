import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}", "content/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/components/ui",
              message:
                "Import directly from leaf modules (e.g. '@/components/ui/Page', '@/components/ui/PageHeader', '@/components/ui/Shell') instead of the removed '@/components/ui' barrel.",
            },
            {
              name: "@/components/ui/index",
              message:
                "Import directly from leaf modules (e.g. '@/components/ui/Page', '@/components/ui/PageHeader', '@/components/ui/Shell') instead of the removed '@/components/ui/index' barrel.",
            },
          ],
        },
      ],
    },
  },
  {
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            'JSXOpeningElement[name.type="JSXIdentifier"][name.name=/^(div|span)$/]:has(JSXAttribute[name.name=/^aria-label(ledby)?$/]):not(:has(JSXAttribute[name.name="role"]))',
          message:
            'Generic <div> and <span> elements prohibit aria-label/aria-labelledby without a naming-capable role (WCAG 2.2 SC 4.1.2). Use a semantic element (e.g. <section>, <nav>) or add an explicit role (e.g. role="region", role="group", role="status").',
        },
      ],
    },
  },
  globalIgnores([
    ".claude/**",
    ".next/**",
    "out/**",
    "coverage/**",
    "playwright-report/**",
    "next-env.d.ts",
    "src/lib/wasm/**",
  ]),
]);
