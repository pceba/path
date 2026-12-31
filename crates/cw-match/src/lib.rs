//! Profile-to-posting ranking, the heart of "tu encaje".
//!
//! Design rules (they are why this crate has no I/O and no clock):
//! - **Pure and deterministic**: the same profile, postings and lexicon always give the same
//!   order. That makes it unit-testable and lets it run unchanged in the browser (WASM).
//! - **Explainable**: every point comes from one named signal and each signal that fired adds a
//!   Spanish reason, so the UI can say *why* a posting is on top. There is no hidden model.
//! - **Honest about what it knows**: a posting only has title, place, level, remote flag and
//!   industry (no description), so skills are matched against the *title* and against the
//!   industry. It is a sort order, not a judgement; the UI should say so.
//!
//! Score = sum of five signals, 0..=100 (integers, so there is no float rounding to reason about):
//!
//! | signal   | max | fires when                                                          |
//! |----------|----:|---------------------------------------------------------------------|
//! | industry |  35 | the posting's industry is one the person picked (first pick = most) |
//! | role     |  30 | the title contains a role the person looks for                      |
//! | skills   |  20 | the title names one of their skills / their skills help in the industry |
//! | location |  10 | the posting is in one of their cities (or remote and they want it)  |
//! | remote   |   5 | the remote/on-site flag agrees with their preference                |
//!
//! A signal the person left empty (no industries, no cities...) is **neutral**: it gives half
//! its points and no reason, so an empty profile does not zero every posting and an unfilled
//! field never punishes anyone.

use cw_classify::{contains_word, norm};
use cw_domain::{Industry, Posting, Profile, RemotePreference};
use cw_lexicon::{Entry, Lexicon};
use serde::{Deserialize, Serialize};
use std::cmp::Ordering;
use std::collections::BinaryHeap;
use std::ops::Range;

const INDUSTRY_MAX: u8 = 35;
const ROLE_MAX: u8 = 30;
const SKILLS_MAX: u8 = 20;
const LOCATION_MAX: u8 = 10;
const REMOTE_MAX: u8 = 5;

/// One ranked posting. It points back into the slice given to [`rank`] by position instead of
/// copying the posting, so the browser can keep its own list and just look entries up.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[cfg_attr(feature = "ts-export", derive(ts_rs::TS), ts(export))]
pub struct Ranked {
    /// Position of the posting in the input slice.
    pub index: usize,
    /// 0..=100. Compare scores only within one ranking.
    pub score: u8,
    /// Spanish sentences, strongest signal first ("coincide: SQL, Python").
    pub reasons: Vec<String>,
}

/// Score of one posting, with its reasons.
pub fn score(profile: &Profile, posting: &Posting, lexicon: &Lexicon) -> (u8, Vec<String>) {
    let mut reasons = Vec::new();
    let mut total = 0;
    total += industry_signal(profile, posting.industry, &mut reasons);
    total += role_signal(profile, &posting.title, &mut reasons);
    total += skills_signal(profile, posting, lexicon, &mut reasons);
    total += location_signal(profile, posting, &mut reasons);
    total += remote_signal(profile, posting, &mut reasons);
    (total, reasons)
}

/// Borrowed view of the profile fields used by the matcher, so callers that already hold those
/// slices (such as `cw-alerts`) can rank without cloning into an owned [`Profile`].
#[derive(Debug, Clone, Copy)]
pub struct ProfileRef<'a> {
    pub industries: &'a [Industry],
    pub roles: &'a [String],
    pub skills: &'a [String],
    pub locations: &'a [String],
    pub remote: RemotePreference,
}

impl<'a> From<&'a Profile> for ProfileRef<'a> {
    fn from(profile: &'a Profile) -> Self {
        Self {
            industries: &profile.industries,
            roles: &profile.roles,
            skills: &profile.skills,
            locations: &profile.locations,
            remote: profile.remote,
        }
    }
}

/// A posting with its normalised title and place precomputed once, for reuse across many profiles.
#[derive(Debug, Clone)]
pub struct PreparedPosting<'a> {
    posting: &'a Posting,
    title_norm: String,
    place_norm: String,
}

impl<'a> PreparedPosting<'a> {
    /// Pre-normalise `posting.title` and its city/location text once using [`cw_classify::norm`].
    pub fn new(posting: &'a Posting) -> Self {
        let title_norm = norm(&posting.title);
        let place_norm = match (posting.city.as_deref(), posting.location.as_deref()) {
            (None, None) => String::new(),
            (Some(city), None) => norm(city),
            (None, Some(loc)) => norm(loc),
            (Some(city), Some(loc)) => norm(&format!("{city} {loc}")),
        };
        Self {
            posting,
            title_norm,
            place_norm,
        }
    }

    /// Borrow the underlying [`Posting`].
    pub const fn posting(&self) -> &'a Posting {
        self.posting
    }
}

/// Rank postings for a profile, best first.
///
/// Ties break on the newer `posted_at` (a posting with no date goes after dated ones), then on
/// the input position, so the order is total and stable.
pub fn rank(profile: &Profile, postings: &[Posting], lexicon: &Lexicon) -> Vec<Ranked> {
    let prepared = PreparedProfile::new(profile.into(), lexicon);
    let mut ranked: Vec<Ranked> = postings
        .iter()
        .enumerate()
        .map(|(index, posting)| {
            let (score, reasons) = prepared.score(posting);
            Ranked {
                index,
                score,
                reasons,
            }
        })
        .collect();
    // `sort_by` is stable, but we compare `index` explicitly anyway so the contract does not
    // silently depend on that. `Option<Timestamp>` orders `None` below any date, which is what
    // puts undated postings last when we compare newest-first.
    ranked.sort_by(|a, b| {
        b.score
            .cmp(&a.score)
            .then_with(|| {
                postings[b.index]
                    .posted_at
                    .cmp(&postings[a.index].posted_at)
            })
            .then_with(|| a.index.cmp(&b.index))
    });
    ranked
}

/// Candidate entry for bounded top-K selection.
///
/// Ordered best-first (`a < b` when `a` ranks ahead of `b`) so a max-[`BinaryHeap`] keeps the
/// *worst* retained candidate at the root (`peek`) and [`BinaryHeap::into_sorted_vec`] returns
/// the winners in final best-first order.
#[derive(Clone, Copy)]
struct CandidateKey<'a> {
    score: u8,
    index: usize,
    posting: &'a Posting,
}

impl Ord for CandidateKey<'_> {
    fn cmp(&self, other: &Self) -> Ordering {
        other
            .score
            .cmp(&self.score)
            .then_with(|| other.posting.posted_at.cmp(&self.posting.posted_at))
            .then_with(|| self.index.cmp(&other.index))
    }
}

impl PartialOrd for CandidateKey<'_> {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl PartialEq for CandidateKey<'_> {
    fn eq(&self, other: &Self) -> bool {
        self.cmp(other) == Ordering::Equal
    }
}

impl Eq for CandidateKey<'_> {}

/// Rank pre-normalised postings for a profile, keeping at most `limit` candidates with
/// `score >= min_score` in the exact same order and with the exact same reasons as [`rank`].
///
/// Candidates below `min_score` or outside the top `limit` are scored without allocating reason
/// vectors, and selection uses a bounded top-K heap (`O(P log K)`) rather than a full sort.
pub fn rank_top_k_prepared<'p>(
    profile: impl Into<ProfileRef<'p>>,
    postings: &[&PreparedPosting<'_>],
    lexicon: &Lexicon,
    min_score: u8,
    limit: usize,
) -> Vec<Ranked> {
    if limit == 0 || postings.is_empty() {
        return Vec::new();
    }
    let prepared = PreparedProfile::new(profile.into(), lexicon);
    let cap = limit.min(postings.len());
    let mut heap: BinaryHeap<CandidateKey<'_>> = BinaryHeap::with_capacity(cap);

    for (index, item) in postings.iter().enumerate() {
        let score = prepared.score_only_prepared(item);
        if score < min_score {
            continue;
        }
        if heap.len() < limit {
            heap.push(CandidateKey {
                score,
                index,
                posting: item.posting,
            });
        } else if let Some(mut worst) = heap.peek_mut() {
            if score < worst.score {
                continue;
            }
            let candidate = CandidateKey {
                score,
                index,
                posting: item.posting,
            };
            if candidate < *worst {
                *worst = candidate;
            }
        }
    }

    heap.into_sorted_vec()
        .into_iter()
        .map(|entry| {
            let (score, reasons) = prepared.score_prepared(postings[entry.index]);
            debug_assert_eq!(score, entry.score);
            Ranked {
                index: entry.index,
                score,
                reasons,
            }
        })
        .collect()
}

struct PreparedRole<'a> {
    norm: String,
    label: &'a str,
    word_ranges: Vec<Range<usize>>,
}

impl<'a> PreparedRole<'a> {
    fn new(raw: &'a str) -> Option<Self> {
        let norm = norm(raw);
        if norm.is_empty() {
            return None;
        }
        let mut word_ranges = Vec::new();
        let mut start = 0;
        for word in norm.split(' ') {
            let end = start + word.len();
            if word.len() > 3 {
                word_ranges.push(start..end);
            }
            start = end + 1;
        }
        Some(Self {
            norm,
            label: raw.trim(),
            word_ranges,
        })
    }

    fn points(&self, title_norm: &str) -> u8 {
        if contains_word(title_norm, &self.norm) {
            return ROLE_MAX;
        }
        if self.word_ranges.len() < 2 {
            return 0;
        }
        let hits = self
            .word_ranges
            .iter()
            .filter(|r| contains_word(title_norm, &self.norm[r.start..r.end]))
            .count();
        if hits * 2 < self.word_ranges.len() {
            return 0;
        }
        let share = u32::try_from(hits * 80 / self.word_ranges.len()).unwrap_or(0);
        u8::try_from(u32::from(ROLE_MAX) * share / 100).unwrap_or(0)
    }
}

enum PreparedSkill<'a> {
    Known(&'a Entry),
    FreeText { norm: String, label: &'a str },
}

struct PreparedLocation<'a> {
    norm: String,
    label: &'a str,
}

/// Precomputed, normalised profile state shared across every posting in a [`rank`] call.
struct PreparedProfile<'a> {
    industries: &'a [Industry],
    remote: RemotePreference,
    roles: Vec<PreparedRole<'a>>,
    has_skills: bool,
    skills: Vec<PreparedSkill<'a>>,
    locations: Vec<PreparedLocation<'a>>,
}

impl<'a> PreparedProfile<'a> {
    fn new(profile: ProfileRef<'a>, lexicon: &'a Lexicon) -> Self {
        let roles = profile
            .roles
            .iter()
            .filter_map(|r| PreparedRole::new(r))
            .collect();
        let has_skills = !profile.skills.is_empty();
        let skills = profile
            .skills
            .iter()
            .filter_map(|skill| match lexicon.skill_named(skill) {
                Some(entry) => Some(PreparedSkill::Known(entry)),
                None => {
                    let text = norm(skill);
                    if text.is_empty() {
                        None
                    } else {
                        Some(PreparedSkill::FreeText {
                            norm: text,
                            label: skill.trim(),
                        })
                    }
                }
            })
            .collect();
        let locations = profile
            .locations
            .iter()
            .filter_map(|l| {
                let text = norm(l);
                if text.is_empty() {
                    None
                } else {
                    Some(PreparedLocation {
                        norm: text,
                        label: l.trim(),
                    })
                }
            })
            .collect();
        Self {
            industries: profile.industries,
            remote: profile.remote,
            roles,
            has_skills,
            skills,
            locations,
        }
    }

    fn score(&self, posting: &Posting) -> (u8, Vec<String>) {
        let mut reasons = Vec::new();
        let mut total = 0;
        total += self.industry_signal(posting.industry, &mut reasons);
        let title_norm = if !self.roles.is_empty() || !self.skills.is_empty() {
            Some(norm(&posting.title))
        } else {
            None
        };
        total += self.role_signal(title_norm.as_deref(), &mut reasons);
        total += self.skills_signal(posting, title_norm.as_deref(), &mut reasons);
        total += self.location_signal(posting, &mut reasons);
        total += self.remote_signal(posting, &mut reasons);
        (total, reasons)
    }

    /// Compute only the numeric score for a pre-normalised posting without allocating reasons.
    fn score_only_prepared(&self, prepared: &PreparedPosting<'_>) -> u8 {
        let posting = prepared.posting;
        let mut total = 0;
        total += self.industry_signal_points(posting.industry);
        total += self.role_signal_points(&prepared.title_norm);
        total += self.skills_signal_points(posting, &prepared.title_norm);
        total += self.location_signal_points(posting, &prepared.place_norm);
        total += self.remote_signal_points(posting);
        total
    }

    /// Compute score and Spanish reasons for a pre-normalised posting without re-normalising.
    fn score_prepared(&self, prepared: &PreparedPosting<'_>) -> (u8, Vec<String>) {
        let posting = prepared.posting;
        let mut reasons = Vec::new();
        let mut total = 0;
        total += self.industry_signal(posting.industry, &mut reasons);
        total += self.role_signal(Some(&prepared.title_norm), &mut reasons);
        total += self.skills_signal(posting, Some(&prepared.title_norm), &mut reasons);
        total += self.location_signal_prepared(posting, &prepared.place_norm, &mut reasons);
        total += self.remote_signal(posting, &mut reasons);
        (total, reasons)
    }

    fn industry_signal_points(&self, industry: Industry) -> u8 {
        if self.industries.is_empty() {
            return neutral(INDUSTRY_MAX);
        }
        let Some(position) = self.industries.iter().position(|&i| i == industry) else {
            return 0;
        };
        let penalty = u8::try_from(position).unwrap_or(u8::MAX).saturating_mul(5);
        INDUSTRY_MAX.saturating_sub(penalty).max(15)
    }

    fn role_signal_points(&self, title_norm: &str) -> u8 {
        if self.roles.is_empty() {
            return neutral(ROLE_MAX);
        }
        let mut best = 0;
        for role in &self.roles {
            let points = role.points(title_norm);
            if points > best {
                best = points;
            }
        }
        best
    }

    fn skills_signal_points(&self, posting: &Posting, title_norm: &str) -> u8 {
        if !self.has_skills {
            return neutral(SKILLS_MAX);
        }
        let mut named: [&str; 2] = [""; 2];
        let mut named_len = 0usize;
        let mut helpful: [&str; 2] = [""; 2];
        let mut helpful_len = 0usize;
        for skill in &self.skills {
            if named_len == 2 && helpful_len == 2 {
                break;
            }
            match skill {
                PreparedSkill::Known(entry) => {
                    let name = entry.name.as_str();
                    if entry.found_in(&posting.title, title_norm) {
                        if named_len < 2 && !named[..named_len].contains(&name) {
                            named[named_len] = name;
                            named_len += 1;
                        }
                    } else if entry.industries.contains(&posting.industry)
                        && helpful_len < 2
                        && !helpful[..helpful_len].contains(&name)
                    {
                        helpful[helpful_len] = name;
                        helpful_len += 1;
                    }
                }
                PreparedSkill::FreeText { norm: text, label } => {
                    if named_len < 2
                        && !named[..named_len].contains(label)
                        && contains_word(title_norm, text)
                    {
                        named[named_len] = label;
                        named_len += 1;
                    }
                }
            }
        }
        let strong = u8::try_from(named_len).unwrap_or(2) * 8;
        let weak = u8::try_from(helpful_len).unwrap_or(2) * 2;
        (strong + weak).min(SKILLS_MAX)
    }

    fn location_signal_points(&self, posting: &Posting, place_norm: &str) -> u8 {
        if posting.remote && self.remote == RemotePreference::Remote {
            return LOCATION_MAX;
        }
        if self.locations.is_empty() {
            return neutral(LOCATION_MAX);
        }
        if place_norm.is_empty() {
            return 0;
        }
        if self
            .locations
            .iter()
            .any(|l| contains_word(place_norm, &l.norm))
        {
            LOCATION_MAX
        } else {
            0
        }
    }

    fn remote_signal_points(&self, posting: &Posting) -> u8 {
        match (self.remote, posting.remote) {
            (RemotePreference::Any, _) => neutral(REMOTE_MAX),
            (RemotePreference::Remote, true) | (RemotePreference::Onsite, false) => REMOTE_MAX,
            _ => 0,
        }
    }

    fn location_signal_prepared(
        &self,
        posting: &Posting,
        place_norm: &str,
        reasons: &mut Vec<String>,
    ) -> u8 {
        if posting.remote && self.remote == RemotePreference::Remote {
            reasons.push("ubicación: en remoto".to_owned());
            return LOCATION_MAX;
        }
        if self.locations.is_empty() {
            return neutral(LOCATION_MAX);
        }
        if place_norm.is_empty() {
            return 0;
        }
        let hit = self
            .locations
            .iter()
            .find(|l| contains_word(place_norm, &l.norm));
        match hit {
            Some(city) => {
                reasons.push(format!("ubicación: {}", city.label));
                LOCATION_MAX
            }
            None => 0,
        }
    }

    fn industry_signal(&self, industry: Industry, reasons: &mut Vec<String>) -> u8 {
        if self.industries.is_empty() {
            return neutral(INDUSTRY_MAX);
        }
        let Some(position) = self.industries.iter().position(|&i| i == industry) else {
            return 0;
        };
        reasons.push(format!("sector: {}", industry_label(industry)));
        let penalty = u8::try_from(position).unwrap_or(u8::MAX).saturating_mul(5);
        INDUSTRY_MAX.saturating_sub(penalty).max(15)
    }

    fn role_signal(&self, title_norm: Option<&str>, reasons: &mut Vec<String>) -> u8 {
        if self.roles.is_empty() {
            return neutral(ROLE_MAX);
        }
        let title_norm = title_norm.unwrap_or_default();
        let mut best: Option<(u8, &str)> = None;
        for role in &self.roles {
            let points = role.points(title_norm);
            if points > best.map_or(0, |(p, _)| p) {
                best = Some((points, role.label));
            }
        }
        match best {
            Some((points, label)) => {
                reasons.push(format!("puesto: «{label}»"));
                points
            }
            None => 0,
        }
    }

    fn skills_signal(
        &self,
        posting: &Posting,
        title_norm: Option<&str>,
        reasons: &mut Vec<String>,
    ) -> u8 {
        if !self.has_skills {
            return neutral(SKILLS_MAX);
        }
        let title_norm = title_norm.unwrap_or_default();
        let mut named: Vec<String> = Vec::new();
        let mut helpful: Vec<String> = Vec::new();
        for skill in &self.skills {
            match skill {
                PreparedSkill::Known(entry) => {
                    if entry.found_in(&posting.title, title_norm) {
                        push_unique(&mut named, entry.name.clone());
                    } else if entry.industries.contains(&posting.industry) {
                        push_unique(&mut helpful, entry.name.clone());
                    }
                }
                PreparedSkill::FreeText { norm: text, label } => {
                    if contains_word(title_norm, text) {
                        push_unique(&mut named, (*label).to_owned());
                    }
                }
            }
        }
        let strong = u8::try_from(named.len().min(2)).unwrap_or(2) * 8;
        let weak = u8::try_from(helpful.len().min(2)).unwrap_or(2) * 2;
        if !named.is_empty() {
            reasons.push(format!("coincide: {}", named.join(", ")));
        }
        if !helpful.is_empty() {
            reasons.push(format!(
                "tus habilidades sirven en {}: {}",
                industry_label(posting.industry),
                helpful.join(", ")
            ));
        }
        (strong + weak).min(SKILLS_MAX)
    }

    fn location_signal(&self, posting: &Posting, reasons: &mut Vec<String>) -> u8 {
        if posting.remote && self.remote == RemotePreference::Remote {
            reasons.push("ubicación: en remoto".to_owned());
            return LOCATION_MAX;
        }
        if self.locations.is_empty() {
            return neutral(LOCATION_MAX);
        }
        let place = match (posting.city.as_deref(), posting.location.as_deref()) {
            (None, None) => return 0,
            (Some(city), None) => norm(city),
            (None, Some(loc)) => norm(loc),
            (Some(city), Some(loc)) => norm(&format!("{city} {loc}")),
        };
        let hit = self
            .locations
            .iter()
            .find(|l| contains_word(&place, &l.norm));
        match hit {
            Some(city) => {
                reasons.push(format!("ubicación: {}", city.label));
                LOCATION_MAX
            }
            None => 0,
        }
    }

    fn remote_signal(&self, posting: &Posting, reasons: &mut Vec<String>) -> u8 {
        match (self.remote, posting.remote) {
            (RemotePreference::Any, _) => neutral(REMOTE_MAX),
            (RemotePreference::Remote, true) => {
                reasons.push("se puede hacer en remoto".to_owned());
                REMOTE_MAX
            }
            (RemotePreference::Onsite, false) => {
                reasons.push("presencial, como prefieres".to_owned());
                REMOTE_MAX
            }
            _ => 0,
        }
    }
}

/// Spanish name of an industry, for reasons. (The site's page titles live in `content/`; this is
/// only the short noun used mid-sentence.)
pub const fn industry_label(industry: Industry) -> &'static str {
    match industry {
        Industry::Consulting => "consultoría",
        Industry::Ai => "inteligencia artificial",
        Industry::DataScience => "ciencia de datos",
        Industry::PrivateEquity => "private equity",
        Industry::InvestmentBanking => "banca de inversión",
        Industry::BigLaw => "derecho de los grandes despachos",
        Industry::Entrepreneurship => "emprendimiento",
    }
}

/// Half of a signal's points, rounded up: what an unfilled field earns.
const fn neutral(max: u8) -> u8 {
    max.div_ceil(2)
}

fn industry_signal(profile: &Profile, industry: Industry, reasons: &mut Vec<String>) -> u8 {
    if profile.industries.is_empty() {
        return neutral(INDUSTRY_MAX);
    }
    let Some(position) = profile.industries.iter().position(|&i| i == industry) else {
        return 0;
    };
    reasons.push(format!("sector: {}", industry_label(industry)));
    // First pick earns everything; each later pick loses 5 points, never below 15, so any
    // chosen industry still outranks an unchosen one.
    let penalty = u8::try_from(position).unwrap_or(u8::MAX).saturating_mul(5);
    INDUSTRY_MAX.saturating_sub(penalty).max(15)
}

fn role_signal(profile: &Profile, title: &str, reasons: &mut Vec<String>) -> u8 {
    let roles: Vec<&String> = profile
        .roles
        .iter()
        .filter(|r| !norm(r).is_empty())
        .collect();
    if roles.is_empty() {
        return neutral(ROLE_MAX);
    }
    let title_norm = norm(title);
    let mut best: Option<(u8, &str)> = None;
    for role in roles {
        let points = role_points(&norm(role), &title_norm);
        if points > best.map_or(0, |(p, _)| p) {
            best = Some((points, role.as_str()));
        }
    }
    match best {
        Some((points, role)) => {
            reasons.push(format!("puesto: «{}»", role.trim()));
            points
        }
        None => 0,
    }
}

/// Points for one role against one title (both already normalised).
/// - the whole phrase appears as words in the title: all the points;
/// - otherwise, if at least half of the role's meaningful words appear, a proportional share,
///   capped at 80% so a partial match never ties a full one. One word alone never counts, so a
///   single filler word cannot match.
fn role_points(role: &str, title: &str) -> u8 {
    if contains_word(title, role) {
        return ROLE_MAX;
    }
    // Words of 3 letters or fewer ("de", "en", "of") carry no meaning for this purpose.
    let words: Vec<&str> = role.split_whitespace().filter(|w| w.len() > 3).collect();
    if words.len() < 2 {
        return 0;
    }
    let hits = words.iter().filter(|w| contains_word(title, w)).count();
    if hits * 2 < words.len() {
        return 0;
    }
    let share = u32::try_from(hits * 80 / words.len()).unwrap_or(0);
    u8::try_from(u32::from(ROLE_MAX) * share / 100).unwrap_or(0)
}

fn skills_signal(
    profile: &Profile,
    posting: &Posting,
    lexicon: &Lexicon,
    reasons: &mut Vec<String>,
) -> u8 {
    if profile.skills.is_empty() {
        return neutral(SKILLS_MAX);
    }
    // The person's skills, resolved to canonical dictionary entries when they are known
    // ("sql " -> SQL); unknown free-text skills are matched literally against the title.
    let title_norm = norm(&posting.title);
    let in_title = lexicon.find_skills(&posting.title);
    let mut named: Vec<String> = Vec::new();
    let mut helpful: Vec<String> = Vec::new();
    for skill in &profile.skills {
        match lexicon.skill_named(skill) {
            Some(entry) => {
                if in_title.iter().any(|e| e.name == entry.name) {
                    push_unique(&mut named, entry.name.clone());
                } else if entry.industries.contains(&posting.industry) {
                    push_unique(&mut helpful, entry.name.clone());
                }
            }
            None => {
                let text = norm(skill);
                if !text.is_empty() && contains_word(&title_norm, &text) {
                    push_unique(&mut named, skill.trim().to_owned());
                }
            }
        }
    }
    // Naming a skill in the title is strong evidence (8 each, up to 16); skills that merely
    // help in the industry are weak evidence (2 each, up to 4).
    let strong = u8::try_from(named.len().min(2)).unwrap_or(2) * 8;
    let weak = u8::try_from(helpful.len().min(2)).unwrap_or(2) * 2;
    if !named.is_empty() {
        reasons.push(format!("coincide: {}", named.join(", ")));
    }
    if !helpful.is_empty() {
        reasons.push(format!(
            "tus habilidades sirven en {}: {}",
            industry_label(posting.industry),
            helpful.join(", ")
        ));
    }
    (strong + weak).min(SKILLS_MAX)
}

fn push_unique(list: &mut Vec<String>, item: String) {
    if !list.contains(&item) {
        list.push(item);
    }
}

fn location_signal(profile: &Profile, posting: &Posting, reasons: &mut Vec<String>) -> u8 {
    // Someone who wants remote work is served by a remote posting wherever it is based.
    if posting.remote && profile.remote == RemotePreference::Remote {
        reasons.push("ubicación: en remoto".to_owned());
        return LOCATION_MAX;
    }
    if profile.locations.iter().all(|l| norm(l).is_empty()) {
        return neutral(LOCATION_MAX);
    }
    let place = norm(&format!(
        "{} {}",
        posting.city.as_deref().unwrap_or_default(),
        posting.location.as_deref().unwrap_or_default()
    ));
    let hit = profile
        .locations
        .iter()
        .find(|l| !norm(l).is_empty() && contains_word(&place, &norm(l)));
    match hit {
        Some(city) => {
            reasons.push(format!("ubicación: {}", city.trim()));
            LOCATION_MAX
        }
        None => 0,
    }
}

fn remote_signal(profile: &Profile, posting: &Posting, reasons: &mut Vec<String>) -> u8 {
    match (profile.remote, posting.remote) {
        (RemotePreference::Any, _) => neutral(REMOTE_MAX),
        (RemotePreference::Remote, true) => {
            reasons.push("se puede hacer en remoto".to_owned());
            REMOTE_MAX
        }
        (RemotePreference::Onsite, false) => {
            reasons.push("presencial, como prefieres".to_owned());
            REMOTE_MAX
        }
        _ => 0,
    }
}

#[cfg(all(test, feature = "jiff"))]
mod tests {
    use super::*;
    use cw_domain::{Level, Source};
    use jiff::Timestamp;

    fn posting(title: &str, industry: Industry) -> Posting {
        Posting {
            source: Source::Greenhouse,
            external_id: title.to_owned(),
            source_url: "https://example.com".into(),
            company: "Acme".into(),
            title: title.to_owned(),
            location: Some("Madrid, Spain".into()),
            city: Some("Madrid".into()),
            remote: false,
            level: Level::Analyst,
            industry,
            posted_at: None,
        }
    }

    fn lexicon() -> Lexicon {
        Lexicon::bundled()
    }

    fn s(items: &[&str]) -> Vec<String> {
        items.iter().map(|i| (*i).to_owned()).collect()
    }

    #[test]
    fn empty_profile_is_neutral_and_silent() {
        let (points, reasons) = score(
            &Profile::default(),
            &posting("Analyst", Industry::Consulting),
            &lexicon(),
        );
        assert_eq!(points, 18 + 15 + 10 + 5 + 3);
        assert!(reasons.is_empty());
    }

    #[test]
    fn industry_order_is_a_preference() {
        let profile = Profile {
            industries: vec![Industry::Ai, Industry::Consulting],
            ..Profile::default()
        };
        let first = industry_signal(&profile, Industry::Ai, &mut Vec::new());
        let second = industry_signal(&profile, Industry::Consulting, &mut Vec::new());
        let other = industry_signal(&profile, Industry::BigLaw, &mut Vec::new());
        assert_eq!((first, second, other), (35, 30, 0));
    }

    #[test]
    fn industry_reason_is_in_spanish() {
        let profile = Profile {
            industries: vec![Industry::DataScience],
            ..Profile::default()
        };
        let mut reasons = Vec::new();
        industry_signal(&profile, Industry::DataScience, &mut reasons);
        assert_eq!(reasons, ["sector: ciencia de datos"]);
    }

    #[test]
    fn role_full_phrase_beats_partial_and_none() {
        let full = role_points("data scientist", &norm("Junior Data Scientist"));
        let partial = role_points(
            "analista financiero inversiones",
            &norm("Analista Financiero"),
        );
        let none = role_points("data scientist", &norm("Paralegal"));
        assert_eq!(full, 30);
        assert!(partial > 0 && partial < full, "partial = {partial}");
        assert_eq!(none, 0);
    }

    #[test]
    fn role_ignores_accents_and_case() {
        let profile = Profile {
            roles: s(&["Analista de Inversión"]),
            ..Profile::default()
        };
        let mut reasons = Vec::new();
        let points = role_signal(&profile, "ANALISTA DE INVERSION, Madrid", &mut reasons);
        assert_eq!(points, 30);
        assert_eq!(reasons, ["puesto: «Analista de Inversión»"]);
    }

    #[test]
    fn skills_named_in_title_are_reported() {
        let profile = Profile {
            skills: s(&["sql", "Python", "Valoración"]),
            ..Profile::default()
        };
        let p = posting("Data Analyst (SQL, Python)", Industry::DataScience);
        let mut reasons = Vec::new();
        let points = skills_signal(&profile, &p, &lexicon(), &mut reasons);
        assert_eq!(reasons[0], "coincide: SQL, Python");
        assert!(points >= 16, "points = {points}");
    }

    #[test]
    fn skills_that_help_in_the_industry_earn_a_little() {
        let profile = Profile {
            skills: s(&["Python"]),
            ..Profile::default()
        };
        let p = posting("Analyst", Industry::DataScience);
        let mut reasons = Vec::new();
        let points = skills_signal(&profile, &p, &lexicon(), &mut reasons);
        assert_eq!(points, 2);
        assert_eq!(
            reasons,
            ["tus habilidades sirven en ciencia de datos: Python"]
        );
    }

    #[test]
    fn unknown_free_text_skill_matches_the_title_literally() {
        let profile = Profile {
            skills: s(&["Cobol"]),
            ..Profile::default()
        };
        let mut reasons = Vec::new();
        let p = posting("Cobol Developer", Industry::Ai);
        assert_eq!(skills_signal(&profile, &p, &lexicon(), &mut reasons), 8);
        assert_eq!(reasons, ["coincide: Cobol"]);
    }

    #[test]
    fn location_matches_city_and_reports_the_users_spelling() {
        let profile = Profile {
            locations: s(&["Barcelona", "Madrid"]),
            ..Profile::default()
        };
        let mut reasons = Vec::new();
        let p = posting("Analyst", Industry::Consulting);
        assert_eq!(location_signal(&profile, &p, &mut reasons), 10);
        assert_eq!(reasons, ["ubicación: Madrid"]);
        let mut elsewhere = p;
        elsewhere.city = Some("Valencia".into());
        elsewhere.location = Some("Valencia, Spain".into());
        assert_eq!(location_signal(&profile, &elsewhere, &mut Vec::new()), 0);
    }

    #[test]
    fn remote_posting_satisfies_location_for_remote_seekers() {
        let profile = Profile {
            locations: s(&["Madrid"]),
            remote: RemotePreference::Remote,
            ..Profile::default()
        };
        let mut p = posting("Analyst", Industry::Consulting);
        p.remote = true;
        p.city = None;
        p.location = Some("Remote - EMEA".into());
        let mut reasons = Vec::new();
        assert_eq!(location_signal(&profile, &p, &mut reasons), 10);
        assert_eq!(reasons, ["ubicación: en remoto"]);
    }

    #[test]
    fn remote_preference_signal() {
        let mut remote = posting("A", Industry::Ai);
        remote.remote = true;
        let onsite = posting("A", Industry::Ai);
        let wants = |remote| Profile {
            remote,
            ..Profile::default()
        };
        let pts = |profile: &Profile, p: &Posting| remote_signal(profile, p, &mut Vec::new());
        assert_eq!(pts(&wants(RemotePreference::Remote), &remote), 5);
        assert_eq!(pts(&wants(RemotePreference::Remote), &onsite), 0);
        assert_eq!(pts(&wants(RemotePreference::Onsite), &onsite), 5);
        assert_eq!(pts(&wants(RemotePreference::Onsite), &remote), 0);
        assert_eq!(pts(&wants(RemotePreference::Any), &remote), 3);
    }

    #[test]
    fn rank_orders_by_score_then_recency_then_position() {
        let profile = Profile {
            industries: vec![Industry::Consulting],
            ..Profile::default()
        };
        let mut old = posting("Analyst A", Industry::Consulting);
        old.posted_at = Some("2026-01-01T00:00:00Z".parse::<Timestamp>().unwrap());
        let mut new = posting("Analyst B", Industry::Consulting);
        new.posted_at = Some("2026-06-01T00:00:00Z".parse::<Timestamp>().unwrap());
        let undated = posting("Analyst C", Industry::Consulting);
        let wrong_industry = posting("Analyst D", Industry::BigLaw);
        let postings = [old, wrong_industry, undated, new];
        let order: Vec<usize> = rank(&profile, &postings, &lexicon())
            .iter()
            .map(|r| r.index)
            .collect();
        // Same score for 0, 2, 3: newest first, undated last; the other industry is last.
        assert_eq!(order, [3, 0, 2, 1]);
    }

    #[test]
    fn rank_is_deterministic_and_explains_itself() {
        let profile = Profile {
            industries: vec![Industry::DataScience, Industry::Ai],
            roles: s(&["data analyst"]),
            skills: s(&["SQL", "Python"]),
            locations: s(&["Madrid"]),
            remote: RemotePreference::Any,
            ..Profile::default()
        };
        let postings = [
            posting("Paralegal", Industry::BigLaw),
            posting("Junior Data Analyst - SQL, Python", Industry::DataScience),
        ];
        let first = rank(&profile, &postings, &lexicon());
        assert_eq!(first, rank(&profile, &postings, &lexicon()));
        assert_eq!(first[0].index, 1);
        assert_eq!(first[0].score, 35 + 30 + 16 + 10 + 3);
        assert_eq!(
            first[0].reasons,
            [
                "sector: ciencia de datos",
                "puesto: «data analyst»",
                "coincide: SQL, Python",
                "ubicación: Madrid"
            ]
        );
        assert!(first[1].score < first[0].score);
    }

    #[test]
    fn a_founder_profile_ranks_entrepreneurship_first() {
        let profile = Profile {
            industries: vec![Industry::Entrepreneurship, Industry::Consulting],
            roles: s(&["venture builder"]),
            skills: s(&["Validación de clientes", "Pitch a inversores"]),
            locations: s(&["Madrid"]),
            remote: RemotePreference::Any,
            ..Profile::default()
        };
        let postings = [
            posting("Junior Consultant", Industry::Consulting),
            posting("Junior Venture Builder", Industry::Entrepreneurship),
            posting("Paralegal", Industry::BigLaw),
        ];
        let ranked = rank(&profile, &postings, &lexicon());
        assert_eq!(ranked[0].index, 1);
        assert_eq!(ranked[0].reasons[0], "sector: emprendimiento");
        assert_eq!(ranked[1].index, 0);
        assert_eq!(ranked[2].index, 2);
        // A skill that helps in the industry is explained even when the title does not name it.
        assert!(
            ranked[0]
                .reasons
                .iter()
                .any(|r| r.starts_with("tus habilidades sirven en emprendimiento"))
        );
    }

    #[test]
    fn rank_prepared_profile_matches_single_posting_score_across_cases() {
        let lexicon = lexicon();

        let mut remote_posting = posting("Senior R & Cobol Developer", Industry::DataScience);
        remote_posting.remote = true;
        remote_posting.city = None;
        remote_posting.location = Some("Remote - Europe".into());
        remote_posting.posted_at = Some("2026-07-01T00:00:00Z".parse::<Timestamp>().unwrap());

        let mut partial_role_posting = posting(
            "Analista Financiero (DCF, r, sap)",
            Industry::InvestmentBanking,
        );
        partial_role_posting.city = Some("Barcelona".into());
        partial_role_posting.location = Some("Barcelona, Spain".into());
        partial_role_posting.posted_at = Some("2026-05-01T00:00:00Z".parse::<Timestamp>().unwrap());

        let mut exact_skill_posting =
            posting("Junior Consultant - SAP, SQL, SAS", Industry::Consulting);
        exact_skill_posting.city = None;
        exact_skill_posting.location = None;

        let postings = [
            posting("Junior Data Analyst - SQL, Python", Industry::DataScience),
            remote_posting,
            partial_role_posting,
            exact_skill_posting,
            posting("Abogado Junior", Industry::BigLaw),
        ];

        let profiles = [
            // Empty profile
            Profile::default(),
            // Whitespace-only fields
            Profile {
                roles: s(&["   ", ""]),
                skills: s(&["   "]),
                locations: s(&["  "]),
                ..Profile::default()
            },
            // Partial role match + known skills (aliases & accents) + exact skills + free-text
            Profile {
                industries: vec![Industry::DataScience, Industry::InvestmentBanking],
                roles: s(&["  Analista Financiero Inversiones ", "Data Scientist"]),
                skills: s(&["  sql ", "SQL", "Estadistica", "r", "SAP", "Cobol", "cobol"]),
                locations: s(&["  Barcelona ", "Madrid"]),
                remote: RemotePreference::Onsite,
                ..Profile::default()
            },
            // Remote seeker with remote locations
            Profile {
                industries: vec![Industry::Consulting, Industry::DataScience],
                roles: s(&["Developer"]),
                skills: s(&["dcf", "SAS", "Cobol"]),
                locations: s(&["Madrid"]),
                remote: RemotePreference::Remote,
                ..Profile::default()
            },
        ];

        for (case_idx, profile) in profiles.iter().enumerate() {
            let actual = rank(profile, &postings, &lexicon);
            let mut expected: Vec<Ranked> = postings
                .iter()
                .enumerate()
                .map(|(index, p)| {
                    let (score, reasons) = score(profile, p, &lexicon);
                    Ranked {
                        index,
                        score,
                        reasons,
                    }
                })
                .collect();
            expected.sort_by(|a, b| {
                b.score
                    .cmp(&a.score)
                    .then_with(|| {
                        postings[b.index]
                            .posted_at
                            .cmp(&postings[a.index].posted_at)
                    })
                    .then_with(|| a.index.cmp(&b.index))
            });
            assert_eq!(
                actual, expected,
                "parity mismatch on profile case {case_idx}"
            );
        }
    }

    #[test]
    fn rank_top_k_prepared_matches_rank_across_ties_dates_profiles_and_accents() {
        let lexicon = lexicon();
        let ts_old = Some("2026-01-10T09:00:00Z".parse::<Timestamp>().unwrap());
        let ts_mid = Some("2026-05-15T12:00:00Z".parse::<Timestamp>().unwrap());
        let ts_new = Some("2026-09-20T18:30:00Z".parse::<Timestamp>().unwrap());

        let mut p0 = posting(
            "ANALISTA DE INVERSION (SQL, Python)",
            Industry::InvestmentBanking,
        );
        p0.city = Some("A Coruña".into());
        p0.location = Some("A Coruña, España".into());
        p0.posted_at = ts_mid;

        let mut p1 = posting(
            "Analista de Inversión (SQL, Python)",
            Industry::InvestmentBanking,
        );
        p1.city = Some("A Coruna".into());
        p1.location = Some("Galicia".into());
        p1.posted_at = ts_mid; // exact tie with p0 -> index 0 must beat index 1

        let mut p2 = posting(
            "Analista de Inversión (SQL, Python)",
            Industry::InvestmentBanking,
        );
        p2.city = Some("A Coruña".into());
        p2.location = None;
        p2.posted_at = ts_new; // newer than p0/p1

        let mut p3 = posting(
            "Analista de Inversión (SQL, Python)",
            Industry::InvestmentBanking,
        );
        p3.city = None;
        p3.location = Some("A Coruña, Spain".into());
        p3.posted_at = None; // undated -> after dated ties

        let mut p4 = posting(
            "Senior R & Cobol Developer - Estadística",
            Industry::DataScience,
        );
        p4.remote = true;
        p4.city = None;
        p4.location = Some("Remote - EMEA".into());
        p4.posted_at = ts_old;

        let mut p5 = posting("Junior Consultant - SAP, SQL, SAS", Industry::Consulting);
        p5.city = None;
        p5.location = None;
        p5.posted_at = ts_new;

        let mut p6 = posting("Analista Financiero (DCF, r, sap)", Industry::Consulting);
        p6.city = Some("Málaga".into());
        p6.location = Some("Málaga, España".into());
        p6.posted_at = ts_old;

        let mut p7 = posting("Abogado Junior", Industry::BigLaw);
        p7.city = Some("   ".into());
        p7.location = None;
        p7.posted_at = None;

        let mut p8 = posting(
            "Data Scientist (Python, SQL, Estadistica)",
            Industry::DataScience,
        );
        p8.remote = true;
        p8.city = Some("San Sebastián".into());
        p8.location = Some("País Vasco".into());
        p8.posted_at = ts_mid;

        let postings = [p0, p1, p2, p3, p4, p5, p6, p7, p8];
        let prepared: Vec<PreparedPosting<'_>> =
            postings.iter().map(PreparedPosting::new).collect();
        let prepared_refs: Vec<&PreparedPosting<'_>> = prepared.iter().collect();

        let profiles = [
            Profile::default(),
            Profile {
                roles: s(&["   ", ""]),
                skills: s(&["   "]),
                locations: s(&["  "]),
                ..Profile::default()
            },
            Profile {
                industries: vec![Industry::InvestmentBanking, Industry::Consulting],
                roles: s(&["Analista de Inversión", "Analista Financiero Inversiones"]),
                skills: s(&["  sql ", "SQL", "Python", "DCF", "Cobol", "cobol"]),
                locations: s(&["A Coruña", "Malaga"]),
                remote: RemotePreference::Onsite,
                ..Profile::default()
            },
            Profile {
                industries: vec![Industry::DataScience, Industry::Ai],
                roles: s(&["Data Scientist", "Developer"]),
                skills: s(&["Estadística", "r", "SAP", "SAS", "Cobol"]),
                locations: s(&["San Sebastian"]),
                remote: RemotePreference::Remote,
                ..Profile::default()
            },
            Profile {
                industries: vec![Industry::BigLaw],
                roles: s(&["Paralegal"]),
                skills: s(&["Derecho mercantil"]),
                locations: s(&["Madrid"]),
                remote: RemotePreference::Any,
                ..Profile::default()
            },
        ];

        for (case_idx, profile) in profiles.iter().enumerate() {
            let full = rank(profile, &postings, &lexicon);
            let borrowed = ProfileRef {
                industries: &profile.industries,
                roles: &profile.roles,
                skills: &profile.skills,
                locations: &profile.locations,
                remote: profile.remote,
            };

            for &(min_score, limit) in &[
                (0, 0),
                (0, 1),
                (50, 2),
                (50, 3),
                (50, 10),
                (0, postings.len()),
                (0, postings.len() + 5),
                (101, 10),
            ] {
                let expected: Vec<Ranked> = full
                    .iter()
                    .filter(|r| r.score >= min_score)
                    .take(limit)
                    .cloned()
                    .collect();

                let actual_from_profile =
                    rank_top_k_prepared(profile, &prepared_refs, &lexicon, min_score, limit);
                let actual_from_ref =
                    rank_top_k_prepared(borrowed, &prepared_refs, &lexicon, min_score, limit);

                assert_eq!(
                    actual_from_profile, expected,
                    "top-k mismatch for profile {case_idx} (min_score={min_score}, limit={limit})"
                );
                assert_eq!(
                    actual_from_ref, expected,
                    "ProfileRef mismatch for profile {case_idx} (min_score={min_score}, limit={limit})"
                );
            }
        }

        assert!(rank_top_k_prepared(&Profile::default(), &[], &lexicon, 50, 10).is_empty());
    }
}
