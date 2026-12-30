//! Lightweight zero-dependency RFC 3339 UTC timestamp used when the `chrono` feature is disabled
//! (WASM builds), keeping exact chronological ordering and JSON serialization parity.

use serde::{Deserialize, Deserializer, Serialize, Serializer, de};
use std::fmt;
use std::str::FromStr;

/// A UTC instant stored as seconds since the Unix epoch plus subsecond nanoseconds (`0..1_000_000_000`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Timestamp {
    secs: i64,
    nanos: u32,
}

impl FromStr for Timestamp {
    type Err = &'static str;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        parse_rfc3339(s).ok_or("invalid RFC 3339 timestamp")
    }
}

impl fmt::Display for Timestamp {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let days = self.secs.div_euclid(86_400);
        let sod = self.secs.rem_euclid(86_400);
        let (year, month, day) = civil_from_days(days);
        let hour = sod / 3_600;
        let min = (sod % 3_600) / 60;
        let sec = sod % 60;
        if self.nanos == 0 {
            write!(
                f,
                "{year:04}-{month:02}-{day:02}T{hour:02}:{min:02}:{sec:02}Z"
            )
        } else {
            let mut frac = format!("{:09}", self.nanos);
            while frac.ends_with('0') {
                frac.pop();
            }
            write!(
                f,
                "{year:04}-{month:02}-{day:02}T{hour:02}:{min:02}:{sec:02}.{frac}Z"
            )
        }
    }
}

impl Serialize for Timestamp {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.collect_str(self)
    }
}

impl<'de> Deserialize<'de> for Timestamp {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let s = <&str>::deserialize(deserializer)?;
        s.parse().map_err(de::Error::custom)
    }
}

fn parse_digits(bytes: &[u8]) -> Option<u32> {
    if bytes.is_empty() {
        return None;
    }
    let mut val: u32 = 0;
    for &b in bytes {
        if !b.is_ascii_digit() {
            return None;
        }
        val = val.checked_mul(10)?.checked_add(u32::from(b - b'0'))?;
    }
    Some(val)
}

fn is_leap_year(year: i64) -> bool {
    (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}

fn days_in_month(year: i64, month: u32) -> u32 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if is_leap_year(year) {
                29
            } else {
                28
            }
        }
        _ => 0,
    }
}

/// Howard Hinnant's civil-to-days algorithm (days since 1970-01-01).
fn days_from_civil(year: i64, month: u32, day: u32) -> i64 {
    let y = year - i64::from(month <= 2);
    let era = y.div_euclid(400);
    let yoe = y.rem_euclid(400);
    let m = i64::from(month);
    let doy = (153 * (m + if m > 2 { -3 } else { 9 }) + 2) / 5 + i64::from(day) - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146_097 + doe - 719_468
}

/// Inverse of [`days_from_civil`]: returns `(year, month, day)`.
fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = mp + if mp < 10 { 3 } else { -9 };
    let year = y + i64::from(m <= 2);
    (year, m as u32, d as u32)
}

fn parse_rfc3339(s: &str) -> Option<Timestamp> {
    let b = s.as_bytes();
    if b.len() < 20 {
        return None;
    }
    if b[4] != b'-' || b[7] != b'-' || !matches!(b[10], b'T' | b't' | b' ') {
        return None;
    }
    if b[13] != b':' || b[16] != b':' {
        return None;
    }

    let year = i64::from(parse_digits(&b[0..4])?);
    let month = parse_digits(&b[5..7])?;
    let day = parse_digits(&b[8..10])?;
    let hour = parse_digits(&b[11..13])?;
    let min = parse_digits(&b[14..16])?;
    let sec = parse_digits(&b[17..19])?;

    if !(1..=12).contains(&month) || day < 1 || day > days_in_month(year, month) {
        return None;
    }
    if hour > 23 || min > 59 || sec > 60 {
        return None;
    }

    let mut pos = 19;
    let mut nanos: u32 = 0;
    if pos < b.len() && b[pos] == b'.' {
        pos += 1;
        let start = pos;
        let mut scale: u32 = 100_000_000;
        while pos < b.len() && b[pos].is_ascii_digit() {
            if scale > 0 {
                nanos += u32::from(b[pos] - b'0') * scale;
                scale /= 10;
            }
            pos += 1;
        }
        if pos == start {
            return None;
        }
    }

    let offset_secs: i64 = match b.get(pos).copied()? {
        b'Z' | b'z' => {
            if pos + 1 != b.len() {
                return None;
            }
            0
        }
        sign @ (b'+' | b'-') => {
            if pos + 6 != b.len() || b[pos + 3] != b':' {
                return None;
            }
            let oh = parse_digits(&b[pos + 1..pos + 3])?;
            let om = parse_digits(&b[pos + 4..pos + 6])?;
            if oh > 23 || om > 59 {
                return None;
            }
            let total = i64::from(oh) * 3_600 + i64::from(om) * 60;
            if sign == b'+' { total } else { -total }
        }
        _ => return None,
    };

    let days = days_from_civil(year, month, day);
    let secs = days * 86_400 + i64::from(hour) * 3_600 + i64::from(min) * 60 + i64::from(sec)
        - offset_secs;

    Some(Timestamp { secs, nanos })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_and_orders_rfc3339_with_timezone_offsets() {
        let utc: Timestamp = "2026-04-05T12:00:00Z".parse().unwrap();
        let plus2: Timestamp = "2026-04-05T14:00:00+02:00".parse().unwrap();
        let newer: Timestamp = "2026-04-10T08:00:00+02:00".parse().unwrap();
        let older: Timestamp = "2026-04-01T10:00:00Z".parse().unwrap();

        assert_eq!(utc, plus2);
        assert!(older < utc);
        assert!(utc < newer);
        assert_eq!(utc.to_string(), "2026-04-05T12:00:00Z");
    }

    #[test]
    fn parses_fractional_seconds_and_rejects_invalid() {
        let a: Timestamp = "2026-04-05T12:00:00.1Z".parse().unwrap();
        let b: Timestamp = "2026-04-05T12:00:00.123456Z".parse().unwrap();
        assert!(a < b);
        assert_eq!(a.to_string(), "2026-04-05T12:00:00.1Z");
        assert!("not-a-date".parse::<Timestamp>().is_err());
        assert!("2026-02-30T00:00:00Z".parse::<Timestamp>().is_err());
        assert!("2026-04-05T12:00:00".parse::<Timestamp>().is_err());
    }
}
