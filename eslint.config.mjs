import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const ARIA_PRESSED_EL =
  'JSXElement:has(JSXOpeningElement > JSXAttribute[name.name="aria-pressed"]):not(:has(JSXElement JSXElement > JSXOpeningElement > JSXAttribute[name.name="aria-pressed"]))';
const CHIP_PRESSED_EL =
  'JSXElement[openingElement.name.type="JSXIdentifier"][openingElement.name.name="Chip"]:has(JSXOpeningElement[name.name="Chip"] > JSXAttribute[name.name="pressed"])';
const ARIA_HIDDEN_EL =
  'JSXElement:has(JSXOpeningElement > JSXAttribute[name.name="aria-hidden"][value.value="true"]):not(:has(JSXElement JSXElement > JSXOpeningElement > JSXAttribute[name.name="aria-hidden"][value.value="true"]))';
const CONDITIONAL_TEXT =
  'ConditionalExpression:matches([consequent.raw=/^["\']/], [alternate.raw=/^["\']/], [consequent.type="TemplateLiteral"], [alternate.type="TemplateLiteral"])';
const ARIA_PRESSED_LABEL_MESSAGE =
  "Do not combine aria-pressed with conditional accessible label text (WCAG 2.2 SC 4.1.2). Remove aria-pressed to use a dynamic action-button label, or keep a static accessible name.";
const CHIP_PRESSED_LABEL_MESSAGE =
  "Do not combine <Chip pressed> with conditional ariaLabel or conditional text children (WCAG 2.2 SC 4.1.2 / SC 2.5.3). Keep a static label and rely on pressed / aria-pressed to convey state.";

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
            'JSXOpeningElement[name.type="JSXIdentifier"][name.name=/^(div|span|code|pre)$/]:has(JSXAttribute[name.name=/^aria-label(ledby)?$/]):not(:has(JSXAttribute[name.name="role"]))',
          message:
            'Elements <div>, <span>, <code>, and <pre> prohibit aria-label/aria-labelledby without a naming-capable role (WCAG 2.2 SC 4.1.2). Use a semantic element (e.g. <section>, <nav>) or add an explicit role (e.g. role="region", role="group", role="status").',
        },
        {
          selector:
            'JSXOpeningElement[name.type="JSXIdentifier"][name.name="fieldset"]:has(JSXAttribute[name.name="aria-invalid"]):not(:has(JSXAttribute[name.name="role"]:matches([value.value="radiogroup"], [value.expression.value="radiogroup"])))',
          message:
            'Do not set aria-invalid on <fieldset> without role="radiogroup" (WAI-ARIA 1.2 / WCAG 2.2 SC 4.1.2). Add role="radiogroup" for radio groups, or place aria-invalid on each erroneous form control (e.g. CheckboxQuestion).',
        },
        {
          selector:
            'JSXAttribute[name.name="aria-pressed"] ~ JSXAttribute[name.name="aria-label"] ConditionalExpression',
          message: ARIA_PRESSED_LABEL_MESSAGE,
        },
        {
          selector:
            'JSXAttribute[name.name="aria-label"]:has(ConditionalExpression) ~ JSXAttribute[name.name="aria-pressed"]',
          message: ARIA_PRESSED_LABEL_MESSAGE,
        },
        {
          selector: `${ARIA_PRESSED_EL} > JSXExpressionContainer > ${CONDITIONAL_TEXT}`,
          message: ARIA_PRESSED_LABEL_MESSAGE,
        },
        {
          selector: `${ARIA_PRESSED_EL} JSXElement:not(${ARIA_HIDDEN_EL}) > JSXExpressionContainer > ${CONDITIONAL_TEXT}`,
          message: ARIA_PRESSED_LABEL_MESSAGE,
        },
        {
          selector:
            'JSXOpeningElement[name.type="JSXIdentifier"][name.name="Chip"] > JSXAttribute[name.name="pressed"] ~ JSXAttribute[name.name="ariaLabel"] ConditionalExpression',
          message: CHIP_PRESSED_LABEL_MESSAGE,
        },
        {
          selector:
            'JSXOpeningElement[name.type="JSXIdentifier"][name.name="Chip"] > JSXAttribute[name.name="ariaLabel"]:has(ConditionalExpression) ~ JSXAttribute[name.name="pressed"]',
          message: CHIP_PRESSED_LABEL_MESSAGE,
        },
        {
          selector: `${CHIP_PRESSED_EL} > JSXExpressionContainer > ${CONDITIONAL_TEXT}`,
          message: CHIP_PRESSED_LABEL_MESSAGE,
        },
        {
          selector: `${CHIP_PRESSED_EL} JSXElement:not(${ARIA_HIDDEN_EL}) > JSXExpressionContainer > ${CONDITIONAL_TEXT}`,
          message: CHIP_PRESSED_LABEL_MESSAGE,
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
