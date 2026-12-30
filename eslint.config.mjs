import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: [
      "src/app/**/layout.tsx",
      "src/app/not-found.tsx",
      "src/components/next-step/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/components/ui",
              message:
                "Import directly from leaf modules (e.g. '@/components/ui/Shell') instead of the '@/components/ui' barrel in shared layouts and footer bands.",
            },
            {
              name: "@/components/ui/index",
              message:
                "Import directly from leaf modules (e.g. '@/components/ui/Shell') instead of the '@/components/ui' barrel in shared layouts and footer bands.",
            },
          ],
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
