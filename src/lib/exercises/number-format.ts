/**
 * Lightweight zero-dependency Spanish number formatting and parsing helpers.
 * Kept separate from `math-drill.ts` so simulators and small islands avoid bundling question banks.
 */

export function roundClean(value: number, decimals = 4): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Formats a number in crisp Spanish notation (dot thousands grouping for 4+ digits,
 * decimal comma, no trailing decimal zeros).
 */
export function formatSpanishNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return "0";
  const sign = value < 0 ? "-" : "";
  const abs = roundClean(Math.abs(value), maxDecimals);
  const fixed = abs.toFixed(maxDecimals);
  const [rawInt = "0", rawDec = ""] = fixed.split(".");
  const dec = rawDec.replace(/0+$/, "");
  const intGrouped = rawInt.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return dec ? `${sign}${intGrouped},${dec}` : `${sign}${intGrouped}`;
}

/**
 * Parses a user-entered number in Spanish or English decimal format.
 * Supports decimal comma ("7,2"), decimal dot ("7.2"), Spanish thousand dots ("4.000", "1.250,5"),
 * space thousand separators ("4 000"), leading +/-, and trailing "%" or "€".
 */
export function parseSpanishNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Strip optional trailing unit markers "%" or "€" (and spaces right before them).
  let cleaned = trimmed.replace(/\s*(?:€|%)\s*$/u, "").trim();
  if (!cleaned) return null;

  // Remove space between leading sign and first digit if any ("- 15" -> "-15").
  cleaned = cleaned.replace(/^([+-])\s+/, "$1");

  // Collapse space thousand groups ("4 000", "1 250 000,5").
  if (/^[+-]?\d{1,3}(?: \d{3})+(?:[.,]\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/ /g, "");
  }

  // Reject any unexpected characters or strings without digits.
  if (!/^[+-]?[\d.,]+$/.test(cleaned) || !/\d/.test(cleaned)) {
    return null;
  }

  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");
  let normalized = cleaned;

  if (hasComma && hasDot) {
    const lastComma = cleaned.lastIndexOf(",");
    const lastDot = cleaned.lastIndexOf(".");
    if (lastComma > lastDot) {
      // Spanish format: 1.250,5
      const [intPart, decPart, extra] = cleaned.split(",");
      if (extra !== undefined || !intPart || !decPart) return null;
      if (!/^[+-]?\d{1,3}(?:\.\d{3})+$/.test(intPart)) return null;
      if (!/^\d+$/.test(decPart)) return null;
      normalized = `${intPart.replace(/\./g, "")}.${decPart}`;
    } else {
      // English format: 1,250.5
      const [intPart, decPart, extra] = cleaned.split(".");
      if (extra !== undefined || !intPart || !decPart) return null;
      if (!/^[+-]?\d{1,3}(?:,\d{3})+$/.test(intPart)) return null;
      if (!/^\d+$/.test(decPart)) return null;
      normalized = `${intPart.replace(/,/g, "")}.${decPart}`;
    }
  } else if (hasComma) {
    const commaCount = (cleaned.match(/,/g) ?? []).length;
    if (commaCount > 1) {
      if (!/^[+-]?\d{1,3}(?:,\d{3})+$/.test(cleaned)) return null;
      normalized = cleaned.replace(/,/g, "");
    } else {
      const [intPart, decPart] = cleaned.split(",");
      if (!intPart || !decPart || !/^[+-]?\d+$/.test(intPart) || !/^\d+$/.test(decPart)) {
        return null;
      }
      normalized = `${intPart}.${decPart}`;
    }
  } else if (hasDot) {
    const dotCount = (cleaned.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      if (!/^[+-]?\d{1,3}(?:\.\d{3})+$/.test(cleaned)) return null;
      normalized = cleaned.replace(/\./g, "");
    } else if (/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(cleaned)) {
      // Spanish thousand separator (e.g. "4.000", "12.500").
      // Values like "0.125" keep the decimal dot because the integer part is 0.
      normalized = cleaned.replace(/\./g, "");
    } else {
      const [intPart, decPart] = cleaned.split(".");
      if (!intPart || !decPart || !/^[+-]?\d+$/.test(intPart) || !/^\d+$/.test(decPart)) {
        return null;
      }
      normalized = `${intPart}.${decPart}`;
    }
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}
