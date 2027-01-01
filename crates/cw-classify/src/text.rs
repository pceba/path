//! Text helpers shared by every rule: accent-free normalisation and whole-word matching.

/// True for Unicode combining diacritical marks so decomposed inputs (`a` + `\u{0301}`)
/// normalise identically to precomposed inputs (`á`).
fn is_combining_mark(c: char) -> bool {
    matches!(
        c,
        '\u{0300}'..='\u{036F}'
            | '\u{1AB0}'..='\u{1AFF}'
            | '\u{1DC0}'..='\u{1DFF}'
            | '\u{20D0}'..='\u{20FF}'
            | '\u{FE20}'..='\u{FE2F}'
    )
}

/// Fold precomposed Latin letters with diacritics (Latin-1 Supplement and Latin Extended-A)
/// to their lowercase ASCII base letter, matching NFKD + combining-mark stripping.
fn fold_latin(c: char) -> Option<char> {
    Some(match c {
        'À' | 'Á' | 'Â' | 'Ã' | 'Ä' | 'Å' | 'à' | 'á' | 'â' | 'ã' | 'ä' | 'å' | 'Ā' | 'ā' | 'Ă'
        | 'ă' | 'Ą' | 'ą' => 'a',
        'Ç' | 'ç' | 'Ć' | 'ć' | 'Ĉ' | 'ĉ' | 'Ċ' | 'ċ' | 'Č' | 'č' => 'c',
        'Ď' | 'ď' => 'd',
        'È' | 'É' | 'Ê' | 'Ë' | 'è' | 'é' | 'ê' | 'ë' | 'Ē' | 'ē' | 'Ĕ' | 'ĕ' | 'Ė' | 'ė' | 'Ę'
        | 'ę' | 'Ě' | 'ě' => 'e',
        'Ĝ' | 'ĝ' | 'Ğ' | 'ğ' | 'Ġ' | 'ġ' | 'Ģ' | 'ģ' => 'g',
        'Ĥ' | 'ĥ' => 'h',
        'Ì' | 'Í' | 'Î' | 'Ï' | 'ì' | 'í' | 'î' | 'ï' | 'Ĩ' | 'ĩ' | 'Ī' | 'ī' | 'Ĭ' | 'ĭ' | 'Į'
        | 'į' | 'İ' => 'i',
        'Ĵ' | 'ĵ' => 'j',
        'Ķ' | 'ķ' => 'k',
        'Ĺ' | 'ĺ' | 'Ļ' | 'ļ' | 'Ľ' | 'ľ' => 'l',
        'Ñ' | 'ñ' | 'Ń' | 'ń' | 'Ņ' | 'ņ' | 'Ň' | 'ň' => 'n',
        'Ò' | 'Ó' | 'Ô' | 'Õ' | 'Ö' | 'ò' | 'ó' | 'ô' | 'õ' | 'ö' | 'Ō' | 'ō' | 'Ŏ' | 'ŏ' | 'Ő'
        | 'ő' => 'o',
        'Ŕ' | 'ŕ' | 'Ŗ' | 'ŗ' | 'Ř' | 'ř' => 'r',
        'Ś' | 'ś' | 'Ŝ' | 'ŝ' | 'Ş' | 'ş' | 'Š' | 'š' => 's',
        'Ţ' | 'ţ' | 'Ť' | 'ť' => 't',
        'Ù' | 'Ú' | 'Û' | 'Ü' | 'ù' | 'ú' | 'û' | 'ü' | 'Ũ' | 'ũ' | 'Ū' | 'ū' | 'Ŭ' | 'ŭ' | 'Ů'
        | 'ů' | 'Ű' | 'ű' | 'Ų' | 'ų' => 'u',
        'Ŵ' | 'ŵ' => 'w',
        'Ý' | 'ý' | 'ÿ' | 'Ÿ' | 'Ŷ' | 'ŷ' => 'y',
        'Ź' | 'ź' | 'Ż' | 'ż' | 'Ž' | 'ž' => 'z',
        _ => return None,
    })
}

/// Lowercase, accent-free, single-spaced.
///
/// Folds precomposed Latin diacritics (`á` → `a`, `ñ` → `n`) and drops Unicode combining
/// marks (`a` + `\u{0301}` → `a`) while collapsing whitespace in a single pass, so the rule
/// word `españa` and the posting text `Espana` meet without shipping NFKD tables in WASM.
pub fn norm(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut pending_space = false;

    for c in text.chars() {
        if c.is_whitespace() {
            if !out.is_empty() {
                pending_space = true;
            }
            continue;
        }
        if is_combining_mark(c) {
            continue;
        }
        if pending_space {
            out.push(' ');
            pending_space = false;
        }
        if c.is_ascii() {
            out.push(c.to_ascii_lowercase());
        } else if let Some(folded) = fold_latin(c) {
            out.push(folded);
        } else {
            out.extend(c.to_lowercase());
        }
    }

    out
}

/// A "word character" for boundary checks: letters, digits and `_` (what `\w` means in regexes).
fn is_word_char(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

/// True when `needle` occurs in `haystack` as a whole word or phrase: the characters right
/// before and after the match must not be word characters.
///
/// Both arguments must already be normalised with [`norm`]. We do this by hand instead of with
/// a regex because the `regex` crate has no look-around, and a hand loop is easier to read.
pub fn contains_word(haystack: &str, needle: &str) -> bool {
    if needle.is_empty() {
        return false;
    }
    let mut from = 0;
    while let Some(offset) = haystack[from..].find(needle) {
        let start = from + offset;
        let end = start + needle.len();
        let before_ok = haystack[..start]
            .chars()
            .next_back()
            .is_none_or(|c| !is_word_char(c));
        let after_ok = haystack[end..]
            .chars()
            .next()
            .is_none_or(|c| !is_word_char(c));
        if before_ok && after_ok {
            return true;
        }
        // Resume one character after the start so overlapping candidates are not skipped.
        from = start + haystack[start..].chars().next().map_or(1, char::len_utf8);
    }
    false
}

/// Capitalise the first letter of every word and lowercase the rest (`"las palmas"` →
/// `"Las Palmas"`), the way Python's `str.title()` does. Used for the stored city name.
pub fn title_case(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut in_word = false;
    for c in text.chars() {
        if c.is_alphabetic() {
            if in_word {
                out.extend(c.to_lowercase());
            } else {
                out.extend(c.to_uppercase());
            }
            in_word = true;
        } else {
            out.push(c);
            in_word = false;
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn norm_removes_accents_case_and_extra_spaces() {
        assert_eq!(
            norm("  Prácticas   de INGENIERÍA "),
            "practicas de ingenieria"
        );
        assert_eq!(norm("España"), "espana");
        assert_eq!(norm("A Coruña"), "a coruna");
        assert_eq!(norm(""), "");
        assert_eq!(norm("   \t\n\u{00A0}  "), "");
    }

    #[test]
    fn norm_folds_precomposed_latin_letters_and_preserves_punctuation() {
        assert_eq!(
            norm("ÀÁÂÃÄÅ àáâãäå Çç ÈÉÊË èéêë ÌÍÎÏ ìíîï Ññ ÒÓÔÕÖ òóôõö ÙÚÛÜ ùúûü ÝýÿŸ"),
            "aaaaaa aaaaaa cc eeee eeee iiii iiii nn ooooo ooooo uuuu uuuu yyyy"
        );
        assert_eq!(
            norm("  C++ / M&A, Jr. (Full-Stack) — 2027!  "),
            "c++ / m&a, jr. (full-stack) — 2027!"
        );
    }

    #[test]
    fn norm_strips_decomposed_combining_marks() {
        // Decomposed NFD forms match precomposed NFC forms identically.
        assert_eq!(norm("Pra\u{0301}cticas"), norm("Prácticas"));
        assert_eq!(norm("Espan\u{0303}a"), norm("España"));
        assert_eq!(norm("Bilingu\u{0308}e"), norm("Bilingüe"));
        assert_eq!(norm("Franc\u{0327}ais"), norm("Français"));
        assert_eq!(
            norm("FORMA\u{0301}CIO\u{0301}N   ACADE\u{0301}MICA"),
            "formacion academica"
        );
        // Standalone combining marks adjacent to whitespace do not create stray spaces.
        assert_eq!(
            norm("\u{0301}  hola \u{0301}  mundo  \u{0308}"),
            "hola mundo"
        );
    }

    #[test]
    fn norm_collapses_unicode_whitespace() {
        assert_eq!(
            norm("\t\n  Madrid\u{00A0}\u{00A0}España \r\n\t remoto  "),
            "madrid espana remoto"
        );
    }

    #[test]
    fn norm_matches_nfkd_reference_across_european_languages() {
        // Expected values generated from reference Unicode NFKD + combining-class==0 + lowercase +
        // whitespace collapse across Spanish, Catalan, French, German, Portuguese, and English
        // job-posting and CV strings.
        let cases: &[(&str, &str)] = &[
            // Spanish (precomposed and decomposed)
            (
                "Prácticas de Ingeniería Económica en A Coruña, España (Bilingüe)",
                "practicas de ingenieria economica en a coruna, espana (bilingue)",
            ),
            (
                "Pra\u{0301}cticas de Ingenieri\u{0301}a Econo\u{0301}mica en A Corun\u{0303}a, Espan\u{0303}a (Bilingu\u{0308}e)",
                "practicas de ingenieria economica en a coruna, espana (bilingue)",
            ),
            (
                "Análisis de Datos, Estadística y Valoración de Empresas - Madrid/Málaga",
                "analisis de datos, estadistica y valoracion de empresas - madrid/malaga",
            ),
            (
                "FORMACIÓN ACADÉMICA: Grado en Administración y Dirección de Empresas (ADE)",
                "formacion academica: grado en administracion y direccion de empresas (ade)",
            ),
            // Catalan
            (
                "Pràctiques d'Enginyeria Informàtica - Universitat Politècnica de Catalunya (Barcelona)",
                "practiques d'enginyeria informatica - universitat politecnica de catalunya (barcelona)",
            ),
            (
                "Anàlisi financera i gestió d'operacions a València i Castelló",
                "analisi financera i gestio d'operacions a valencia i castello",
            ),
            // French
            (
                "Stage Ingénieur Données & Stratégie - École Polytechnique, Île-de-France (Français courant)",
                "stage ingenieur donnees & strategie - ecole polytechnique, ile-de-france (francais courant)",
            ),
            (
                "Développeur Full-Stack, Modélisation financière, Résumé & Expérience à Genève",
                "developpeur full-stack, modelisation financiere, resume & experience a geneve",
            ),
            // German (ß stays ß under NFKD)
            (
                "Praktikum Datenanalyse & Unternehmensberatung - München, Zürich, Düsseldorf",
                "praktikum datenanalyse & unternehmensberatung - munchen, zurich, dusseldorf",
            ),
            (
                "Prüfung, Geschäftsführung & Größe (Straße, Überprüfung)",
                "prufung, geschaftsfuhrung & große (straße, uberprufung)",
            ),
            // Portuguese
            (
                "Estágio em Ciência de Dados, Finanças e Gestão - São Paulo, Lisboa, João Pessoa",
                "estagio em ciencia de dados, financas e gestao - sao paulo, lisboa, joao pessoa",
            ),
            (
                "Formação Académica: Economia, Programação e Estatística Aplicada",
                "formacao academica: economia, programacao e estatistica aplicada",
            ),
            // English
            (
                "Junior Quantitative Analyst (C++ / Python, M&A) - Resume & Café",
                "junior quantitative analyst (c++ / python, m&a) - resume & cafe",
            ),
            (
                "Graduate Software Engineer, New Grad 2027 (Remote, Europe)",
                "graduate software engineer, new grad 2027 (remote, europe)",
            ),
        ];

        for &(input, expected) in cases {
            assert_eq!(norm(input), expected, "input: {input:?}");
        }
    }

    #[test]
    fn whole_word_matching_respects_boundaries() {
        assert!(contains_word("junior data analyst", "junior"));
        assert!(contains_word("jr. developer", "jr"));
        assert!(contains_word("marketing intern", "intern"));
        assert!(!contains_word("internal tools engineer", "intern"));
        assert!(!contains_word("janalyst", "analyst"));
        assert!(!contains_word("analyst_2", "analyst"));
        assert!(contains_word("junior-analyst", "analyst"));
        assert!(contains_word(
            "graduate programme 2027",
            "graduate programme"
        ));
    }

    #[test]
    fn a_later_occurrence_can_still_match() {
        assert!(contains_word("internal intern", "intern"));
    }

    #[test]
    fn title_case_matches_python() {
        assert_eq!(title_case("madrid"), "Madrid");
        assert_eq!(title_case("las palmas"), "Las Palmas");
        assert_eq!(title_case("a coruña"), "A Coruña");
        assert_eq!(
            title_case("santa cruz de tenerife"),
            "Santa Cruz De Tenerife"
        );
    }
}
