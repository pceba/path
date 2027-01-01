//! Company name and alias matching for followed-employer alerts.
//!
//! Mirrors the normalisation rules in `src/lib/companies/match.ts` (`companyKey` and `candidates`)
//! and knows the curated alias groups from `content/empresas/` so following a company by slug,
//! canonical name, or alias matches postings published under any of its known variants.

use std::collections::HashSet;

const NOISE_SUFFIXES: &[&str] = &[
    "espana", "spain", "iberia", "sl", "slu", "slp", "sa", "sau", "se", "ag", "inc", "llp", "ltd",
    "plc", "group", "grupo", "abogados",
];

/// Curated alias groups from `content/empresas/` (slug, canonical name, and aliases).
const ALIAS_GROUPS: &[&[&str]] = &[
    &["mckinsey", "McKinsey & Company", "McKinsey"],
    &[
        "bcg",
        "Boston Consulting Group",
        "BCG",
        "Boston Consulting Group (BCG)",
    ],
    &["bain", "Bain & Company", "Bain"],
    &[
        "deloitte",
        "Deloitte",
        "Deloitte España",
        "Monitor Deloitte",
    ],
    &["ey", "EY", "EY España", "Ernst & Young", "EY-Parthenon"],
    &["kpmg", "KPMG", "KPMG España"],
    &["pwc", "PwC", "PwC España", "PricewaterhouseCoopers"],
    &["accenture", "Accenture", "Accenture España"],
    &["capgemini", "Capgemini", "Capgemini España"],
    &["mistral-ai", "Mistral AI", "Mistral"],
    &["nvidia", "NVIDIA", "Nvidia"],
    &["inditex", "Inditex", "Zara"],
    &["indra", "Indra", "Indra Group", "Minsait", "Indra Sistemas"],
    &[
        "bsc-cns",
        "Barcelona Supercomputing Center",
        "BSC",
        "BSC-CNS",
        "Centro Nacional de Supercomputación",
    ],
    &["mch-private-equity", "MCH Private Equity", "MCH"],
    &["eqt", "EQT", "EQT Partners"],
    &["advent", "Advent International", "Advent"],
    &["apollo", "Apollo", "Apollo Global Management"],
    &[
        "santander-cib",
        "Santander CIB",
        "Santander",
        "Banco Santander",
        "Santander Corporate & Investment Banking",
        "SCIB",
    ],
    &["bbva-cib", "BBVA CIB", "BBVA"],
    &["rothschild", "Rothschild & Co", "Rothschild"],
    &[
        "jp-morgan",
        "J.P. Morgan",
        "JPMorgan",
        "JPMorgan Chase",
        "JP Morgan",
    ],
    &[
        "gomez-acebo-pombo",
        "Gómez-Acebo & Pombo",
        "GA_P",
        "Gomez-Acebo & Pombo",
    ],
    &[
        "ao-shearman",
        "A&O Shearman",
        "A&O Shearman (España)",
        "Allen & Overy",
    ],
    &["latham-watkins", "Latham & Watkins", "Latham"],
    &["nauta-capital", "Nauta Capital", "Nauta"],
];

fn fold_char(c: char) -> char {
    match c {
        'á' | 'à' | 'ä' | 'â' | 'ã' | 'å' | 'Á' | 'À' | 'Ä' | 'Â' | 'Ã' | 'Å' => 'a',
        'é' | 'è' | 'ë' | 'ê' | 'É' | 'È' | 'Ë' | 'Ê' => 'e',
        'í' | 'ì' | 'ï' | 'î' | 'Í' | 'Ì' | 'Ï' | 'Î' => 'i',
        'ó' | 'ò' | 'ö' | 'ô' | 'õ' | 'Ó' | 'Ò' | 'Ö' | 'Ô' | 'Õ' => 'o',
        'ú' | 'ù' | 'ü' | 'û' | 'Ú' | 'Ù' | 'Ü' | 'Û' => 'u',
        'ñ' | 'Ñ' => 'n',
        'ç' | 'Ç' => 'c',
        _ => c.to_ascii_lowercase(),
    }
}

/// Accent-free, lower-case, single-spaced company key without trailing legal form or country.
pub fn company_key(name: &str) -> String {
    let mut raw = String::with_capacity(name.len() + 8);
    let mut last_space = true;
    for ch in name.chars() {
        if ch == '&' {
            if !last_space {
                raw.push(' ');
            }
            raw.push_str("and ");
            last_space = true;
            continue;
        }
        let folded = fold_char(ch);
        if folded.is_ascii_alphanumeric() {
            raw.push(folded);
            last_space = false;
        } else if !last_space {
            raw.push(' ');
            last_space = true;
        }
    }
    let mut words: Vec<&str> = raw.split_whitespace().collect();
    while let Some(&last) = words.last() {
        if words.len() > 1 && NOISE_SUFFIXES.contains(&last) {
            words.pop();
        } else {
            break;
        }
    }
    words.join(" ")
}

/// Try the full string, without parenthetical text, and the parenthetical text itself.
pub fn candidates(name: &str) -> Vec<String> {
    let mut out = Vec::with_capacity(3);
    let whole = company_key(name);
    if !whole.is_empty() {
        out.push(whole);
    }
    if let (Some(open), Some(close)) = (name.find('('), name.find(')'))
        && open < close
    {
        let without = format!("{} {}", &name[..open], &name[close + 1..]);
        let key_without = company_key(&without);
        if !key_without.is_empty() && !out.contains(&key_without) {
            out.push(key_without);
        }
        let inside = company_key(&name[open + 1..close]);
        if !inside.is_empty() && !out.contains(&inside) {
            out.push(inside);
        }
    }
    out
}

/// Per-recipient lookup set of normalised followed-company keys (including known aliases).
pub struct FollowedMatcher {
    keys: HashSet<String>,
}

impl FollowedMatcher {
    pub fn new(followed: &[String]) -> Option<Self> {
        if followed.is_empty() {
            return None;
        }
        let mut keys = HashSet::new();
        for entry in followed {
            for key in candidates(entry) {
                keys.insert(key);
            }
        }
        if keys.is_empty() {
            return None;
        }
        // Expand any matched alias group so slug, canonical name, and aliases all resolve together.
        for group in ALIAS_GROUPS {
            let group_keys: Vec<String> = group.iter().flat_map(|s| candidates(s)).collect();
            if group_keys.iter().any(|k| keys.contains(k)) {
                for k in group_keys {
                    keys.insert(k);
                }
            }
        }
        Some(Self { keys })
    }

    pub fn matches(&self, posting_company: &str) -> bool {
        candidates(posting_company)
            .iter()
            .any(|k| self.keys.contains(k))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalises_accents_ampersands_and_noise_suffixes() {
        assert_eq!(company_key("Gómez-Acebo & Pombo"), "gomez acebo and pombo");
        assert_eq!(company_key("Deloitte España SL"), "deloitte");
        assert_eq!(company_key("McKinsey & Company"), "mckinsey and company");
    }

    #[test]
    fn matches_names_slugs_and_aliases() {
        let m = FollowedMatcher::new(&["bcg".into(), "McKinsey & Company".into(), "pwc".into()])
            .unwrap();
        assert!(m.matches("Boston Consulting Group"));
        assert!(m.matches("BCG"));
        assert!(m.matches("Boston Consulting Group (BCG)"));
        assert!(m.matches("McKinsey"));
        assert!(m.matches("PricewaterhouseCoopers"));
        assert!(!m.matches("Bain & Company"));
    }
}
