/**
 * Pure helpers for the count-up: split a figure like "1.200 €" or "24 %" into a number and the
 * text around it, and format an intermediate value the same way. Returns null when the figure is
 * ambiguous (e.g. "2.5"), in which case it is simply shown as is.
 */
export type CountParts = {
  prefix: string;
  suffix: string;
  target: number;
  decimals: number;
  grouped: boolean;
};

export function parseCount(value: string): CountParts | null {
  const m = /^(\D*?)(\d[\d.,]*)(.*)$/s.exec(value);
  if (!m) return null;
  const [, prefix = "", num = "", suffix = ""] = m;
  if (/[.,]$/.test(num)) return null;

  let grouped = false;
  let decimals = 0;
  let digits = num;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(num)) {
    grouped = true;
    const [int = "", dec = ""] = num.split(",");
    decimals = dec.length;
    digits = int.replaceAll(".", "") + (dec ? `.${dec}` : "");
  } else if (/^\d+,\d{1,2}$/.test(num)) {
    decimals = num.length - num.indexOf(",") - 1;
    digits = num.replace(",", ".");
  } else if (!/^\d+$/.test(num)) {
    return null;
  }
  const target = Number(digits);
  if (!Number.isFinite(target) || target > 1e9) return null;
  return { prefix, suffix, target, decimals, grouped };
}

export function formatCount(p: CountParts, n: number): string {
  const fixed = n.toFixed(p.decimals);
  const [int = "0", dec] = fixed.split(".");
  const intText = p.grouped ? int.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : int;
  return `${p.prefix}${intText}${dec ? `,${dec}` : ""}${p.suffix}`;
}
