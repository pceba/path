import { describe, expect, it } from "vitest";
import {
  buildVCalendar,
  compactDate,
  escapeText,
  escapeUri,
  formatStamp,
  nextDay,
} from "./vcalendar";

describe("vcalendar helpers", () => {
  it("escapes backslashes, semicolons, commas, LF/CRLF, and strips bare CR", () => {
    expect(escapeText("A\\B; C, D\nE\r\nF\rG")).toBe("A\\\\B\\; C\\, D\\nE\\nFG");
  });

  it("strips CR and LF characters from URIs", () => {
    expect(escapeUri("https://example.org/a\r\nBEGIN:VALARM\nX\rY")).toBe(
      "https://example.org/aBEGIN:VALARMXY",
    );
  });

  it("compacts ISO dates and advances UTC dates across month, leap-day, and year boundaries", () => {
    expect(compactDate("2026-12-31")).toBe("20261231");
    expect(nextDay("2026-01-31")).toBe("2026-02-01");
    expect(nextDay("2026-02-28")).toBe("2026-03-01");
    expect(nextDay("2028-02-28")).toBe("2028-02-29");
    expect(nextDay("2028-02-29")).toBe("2028-03-01");
    expect(nextDay("2026-12-31")).toBe("2027-01-01");
  });

  it("formats UTC DTSTAMP without separators or milliseconds", () => {
    expect(formatStamp(new Date("2026-12-02T10:05:09.123Z"))).toBe("20261202T100509Z");
  });
});

describe("buildVCalendar", () => {
  const stamp = new Date("2026-12-02T10:00:00Z");

  it("emits a valid empty VCALENDAR with optional X-WR-CALNAME", () => {
    const withName = buildVCalendar([], {
      prodId: "-//Path//Test//ES",
      calendarName: "Path, Test; 2027\r\nFeed\rX",
      stamp,
    });
    expect(withName).toBe(
      [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Path//Test//ES",
        "CALSCALE:GREGORIAN",
        "X-WR-CALNAME:Path\\, Test\\; 2027\\nFeedX",
        "END:VCALENDAR",
      ].join("\r\n") + "\r\n",
    );

    const withoutName = buildVCalendar([], { prodId: "-//Path//Test//ES", stamp });
    expect(withoutName).not.toContain("X-WR-CALNAME:");
    expect(withoutName.endsWith("\r\n")).toBe(true);
  });

  it("serializes single-day and multi-day all-day events with exclusive DTEND", () => {
    const ics = buildVCalendar(
      [
        {
          uid: "one@path",
          startDate: "2026-12-31",
          summary: "Fin de año",
        },
        {
          uid: "multi@path",
          startDate: "2027-02-26",
          endDateInclusive: "2027-02-28",
          summary: "Hackathon, A; B",
          location: "A Coruña, ES",
          description: "Línea 1\r\nLínea 2\rX",
          url: "https://example.org/h\r\nBEGIN:VALARM\nTRIGGER:PT0S",
        },
      ],
      { prodId: "-//Path//Test//ES", stamp },
    );

    const lines = ics.split("\r\n");
    expect(lines.every((line) => !line.includes("\r") && !line.includes("\n"))).toBe(true);
    expect(lines).toContain("DTSTART;VALUE=DATE:20261231");
    expect(lines).toContain("DTEND;VALUE=DATE:20270101");
    expect(lines).toContain("DTSTART;VALUE=DATE:20270226");
    expect(lines).toContain("DTEND;VALUE=DATE:20270301");
    expect(lines).toContain("SUMMARY:Hackathon\\, A\\; B");
    expect(lines).toContain("LOCATION:A Coruña\\, ES");
    expect(lines).toContain("DESCRIPTION:Línea 1\\nLínea 2X");
    expect(lines).toContain("URL:https://example.org/hBEGIN:VALARMTRIGGER:PT0S");
    expect(lines).not.toContain("BEGIN:VALARM");
    expect(lines).not.toContain("TRIGGER:PT0S");
    expect(lines.filter((line) => line === "BEGIN:VEVENT")).toHaveLength(2);
    expect(lines.filter((line) => line.startsWith("LOCATION:"))).toHaveLength(1);
    expect(lines.filter((line) => line.startsWith("DESCRIPTION:"))).toHaveLength(1);
    expect(lines.filter((line) => line.startsWith("URL:"))).toHaveLength(1);
  });

  it("serializes optional VALARM blocks and defends against CR/LF injection", () => {
    const ics = buildVCalendar(
      [
        {
          uid: "alarm@path",
          startDate: "2026-12-10",
          summary: "Entrevista",
          alarm: {
            trigger: "-P1D\r\nTRIGGER:PT0S",
            description: "Recordatorio, mañana; 09:00\r\nEND:VALARM\rX",
          },
        },
      ],
      { prodId: "-//Path//Test//ES", stamp },
    );

    const lines = ics.split("\r\n");
    expect(lines.every((line) => !line.includes("\r") && !line.includes("\n"))).toBe(true);
    expect(lines).toContain("BEGIN:VALARM");
    expect(lines).toContain("ACTION:DISPLAY");
    expect(lines).toContain("TRIGGER:-P1DTRIGGER:PT0S");
    expect(lines).toContain("DESCRIPTION:Recordatorio\\, mañana\\; 09:00\\nEND:VALARMX");
    expect(lines).toContain("END:VALARM");
    expect(lines).not.toContain("TRIGGER:PT0S");
    expect(lines.filter((line) => line === "END:VALARM")).toHaveLength(1);
  });
});
