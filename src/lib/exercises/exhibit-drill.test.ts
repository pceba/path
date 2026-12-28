import { describe, expect, it } from "vitest";
import {
  checkExhibitAnswer,
  EXHIBIT_SECTOR_LABELS,
  EXHIBIT_SECTORS,
  EXHIBITS,
  filterExhibits,
  type Exhibit,
  type ExhibitOptionId,
} from "./exhibit-drill";

function collectUserStrings(exhibit: Exhibit): string[] {
  const strings = [
    exhibit.sectorLabel,
    exhibit.title,
    exhibit.subtitle,
    exhibit.question,
    exhibit.synthesis,
    exhibit.followUp,
    ...exhibit.options.map((o) => o.text),
  ];

  if (exhibit.kind === "bars") {
    strings.push(
      exhibit.bars.caption,
      exhibit.bars.primaryMetric.label,
      exhibit.bars.primaryMetric.unit,
      exhibit.bars.secondaryMetric.label,
      exhibit.bars.secondaryMetric.unit,
      ...exhibit.bars.items.flatMap((item) => [item.label, item.primaryLabel, item.secondaryLabel]),
    );
  } else {
    strings.push(
      exhibit.table.caption,
      exhibit.table.regionLabel,
      ...exhibit.table.columns.map((col) => col.label),
      ...exhibit.table.rows.flatMap((row) => [...row.cells]),
    );
  }

  return strings;
}

describe("exhibit-drill dataset", () => {
  it("contains 10 unique exhibits with balanced coverage across sectors and formats", () => {
    expect(EXHIBITS).toHaveLength(10);

    const ids = new Set(EXHIBITS.map((e) => e.id));
    expect(ids.size).toBe(10);

    const barExhibits = EXHIBITS.filter((e) => e.kind === "bars");
    const tableExhibits = EXHIBITS.filter((e) => e.kind === "table");
    expect(barExhibits.length).toBeGreaterThanOrEqual(4);
    expect(tableExhibits.length).toBeGreaterThanOrEqual(4);
  });

  it("ensures every exhibit has 4 unique options and a valid correctId", () => {
    for (const exhibit of EXHIBITS) {
      expect(exhibit.sectorLabel).toBe(EXHIBIT_SECTOR_LABELS[exhibit.sector]);
      expect(exhibit.options).toHaveLength(4);

      const optionIds = exhibit.options.map((o) => o.id);
      expect(new Set(optionIds).size).toBe(4);
      expect(optionIds).toContain(exhibit.correctId);

      for (const option of exhibit.options) {
        expect(option.text.trim().length).toBeGreaterThan(20);
      }

      expect(exhibit.synthesis.trim().length).toBeGreaterThan(40);
      expect(exhibit.followUp.trim().length).toBeGreaterThan(20);
    }
  });

  it("has valid numeric bar ranges and aligned table rows", () => {
    for (const exhibit of EXHIBITS) {
      if (exhibit.kind === "bars") {
        const { primaryMetric, secondaryMetric, items } = exhibit.bars;
        expect(primaryMetric.max).toBeGreaterThan(0);
        expect(secondaryMetric.max).toBeGreaterThan(0);
        expect(items.length).toBeGreaterThanOrEqual(3);

        for (const item of items) {
          expect(Number.isFinite(item.primary)).toBe(true);
          expect(item.primary).toBeGreaterThan(0);
          expect(item.primary).toBeLessThanOrEqual(primaryMetric.max);
          expect(Number.isFinite(item.secondary)).toBe(true);
          expect(item.secondary).toBeGreaterThan(0);
          expect(item.secondary).toBeLessThanOrEqual(secondaryMetric.max);
          expect(item.primaryLabel.length).toBeGreaterThan(0);
          expect(item.secondaryLabel.length).toBeGreaterThan(0);
        }
      } else {
        const { columns, rows } = exhibit.table;
        expect(columns.length).toBeGreaterThanOrEqual(3);
        expect(rows.length).toBeGreaterThanOrEqual(3);

        for (const row of rows) {
          expect(row.cells).toHaveLength(columns.length);
          for (const cell of row.cells) {
            expect(cell.trim().length).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it("contains zero em dashes or middle dots in any user-facing string", () => {
    const allStrings = [
      ...EXHIBIT_SECTORS.map((s) => s.label),
      ...Object.values(EXHIBIT_SECTOR_LABELS),
      ...EXHIBITS.flatMap(collectUserStrings),
    ];

    for (const text of allStrings) {
      expect(text, `banned punctuation in: ${text}`).not.toMatch(/[—·]/);
    }
  });
});

describe("filterExhibits", () => {
  it("returns all 10 exhibits for todos and filters cleanly by each sector", () => {
    expect(filterExhibits("todos")).toHaveLength(10);

    const consulting = filterExhibits("consultoria");
    const finance = filterExhibits("finanzas");
    const dataAi = filterExhibits("datos-ia");

    expect(consulting).toHaveLength(4);
    expect(finance).toHaveLength(3);
    expect(dataAi).toHaveLength(3);

    expect(consulting.every((e) => e.sector === "consultoria")).toBe(true);
    expect(finance.every((e) => e.sector === "finanzas")).toBe(true);
    expect(dataAi.every((e) => e.sector === "datos-ia")).toBe(true);
  });
});

describe("checkExhibitAnswer", () => {
  it("grades correct and incorrect answers accurately for every exhibit", () => {
    const allIds: readonly ExhibitOptionId[] = ["a", "b", "c", "d"];

    for (const exhibit of EXHIBITS) {
      const right = checkExhibitAnswer(exhibit, exhibit.correctId);
      expect(right).toEqual({
        correct: true,
        selectedId: exhibit.correctId,
        correctId: exhibit.correctId,
      });

      const wrongId = allIds.find((id) => id !== exhibit.correctId)!;
      const wrong = checkExhibitAnswer(exhibit, wrongId);
      expect(wrong).toEqual({
        correct: false,
        selectedId: wrongId,
        correctId: exhibit.correctId,
      });
    }
  });
});
