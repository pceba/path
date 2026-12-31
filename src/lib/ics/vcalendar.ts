export interface VAlarm {
  /** RFC-5545 duration trigger (e.g. `"-P1D"` for one day before). */
  trigger: string;
  description: string;
}

export interface AllDayEvent {
  uid: string;
  /** Inclusive start date in ISO `YYYY-MM-DD` format. */
  startDate: string;
  /** Inclusive end date in ISO `YYYY-MM-DD` format; defaults to `startDate`. */
  endDateInclusive?: string;
  summary: string;
  location?: string;
  description?: string;
  url?: string;
  alarm?: VAlarm;
}

export interface VCalendarOptions {
  prodId: string;
  calendarName?: string;
  stamp?: Date;
}

/** Escapes RFC-5545 TEXT values and strips bare carriage returns to prevent line injection. */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n")
    .replace(/\r/g, "");
}

/** Strips CR and LF characters from URI values to prevent RFC-5545 line injection. */
export function escapeUri(value: string): string {
  return value.replace(/[\r\n]/g, "");
}

/** Converts an ISO `YYYY-MM-DD` date string to RFC-5545 `YYYYMMDD` format. */
export function compactDate(iso: string): string {
  return iso.replace(/-/g, "");
}

/** Advances an ISO `YYYY-MM-DD` date by one day in UTC (for exclusive `DTEND;VALUE=DATE`). */
export function nextDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Formats a UTC `Date` as an RFC-5545 `DTSTAMP` (`YYYYMMDDTHHMMSSZ`). */
export function formatStamp(stamp: Date): string {
  return stamp
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

/**
 * Serializes all-day events into an RFC-5545 `VCALENDAR` document using CRLF line endings.
 */
export function buildVCalendar(events: readonly AllDayEvent[], options: VCalendarOptions): string {
  const dtstamp = formatStamp(options.stamp ?? new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${options.prodId}`,
    "CALSCALE:GREGORIAN",
    ...(options.calendarName ? [`X-WR-CALNAME:${escapeText(options.calendarName)}`] : []),
  ];

  for (const event of events) {
    const endExclusive = nextDay(event.endDateInclusive ?? event.startDate);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.uid}`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${compactDate(event.startDate)}`,
      `DTEND;VALUE=DATE:${compactDate(endExclusive)}`,
      `SUMMARY:${escapeText(event.summary)}`,
      ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
      ...(event.description ? [`DESCRIPTION:${escapeText(event.description)}`] : []),
      ...(event.url ? [`URL:${escapeUri(event.url)}`] : []),
      ...(event.alarm
        ? [
            "BEGIN:VALARM",
            "ACTION:DISPLAY",
            `TRIGGER:${escapeUri(event.alarm.trigger)}`,
            `DESCRIPTION:${escapeText(event.alarm.description)}`,
            "END:VALARM",
          ]
        : []),
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
