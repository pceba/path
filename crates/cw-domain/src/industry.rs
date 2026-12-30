use serde::{Deserialize, Serialize};

/// The industries the engine covers (`docs/roadmap.md`; Entrepreneurship joined the original six
/// later, `docs/briefs/engine_emprendimiento.md`). A posting outside all of them is dropped by the
/// classifier, so there is deliberately no `Other` variant: an untagged posting cannot exist
/// downstream.
///
/// The serialised names are kebab-case (`data-science`, `private-equity`...) and are also what
/// the `postings.industry` column stores. The site's slug for `Entrepreneurship` is
/// `emprendimiento` (see `content/catalog.ts`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[cfg_attr(feature = "ts-export", derive(ts_rs::TS), ts(export))]
#[serde(rename_all = "kebab-case")]
pub enum Industry {
    Consulting,
    Ai,
    DataScience,
    PrivateEquity,
    InvestmentBanking,
    BigLaw,
    Entrepreneurship,
}

impl Industry {
    /// Every industry, in the order the site lists them.
    pub const ALL: [Self; 7] = [
        Self::Consulting,
        Self::Ai,
        Self::DataScience,
        Self::PrivateEquity,
        Self::InvestmentBanking,
        Self::BigLaw,
        Self::Entrepreneurship,
    ];

    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Consulting => "consulting",
            Self::Ai => "ai",
            Self::DataScience => "data-science",
            Self::PrivateEquity => "private-equity",
            Self::InvestmentBanking => "investment-banking",
            Self::BigLaw => "big-law",
            Self::Entrepreneurship => "entrepreneurship",
        }
    }
}

impl std::fmt::Display for Industry {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.as_str())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serde_names_match_as_str() {
        for industry in Industry::ALL {
            let json = serde_json::to_string(&industry).unwrap();
            assert_eq!(json, format!("\"{}\"", industry.as_str()));
            assert_eq!(serde_json::from_str::<Industry>(&json).unwrap(), industry);
        }
    }

    #[test]
    fn the_old_taxonomy_is_gone() {
        for old in ["banking", "tech", "industrial", "marketing", "other"] {
            assert!(serde_json::from_str::<Industry>(&format!("\"{old}\"")).is_err());
        }
    }
}
