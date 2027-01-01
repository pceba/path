//! Read a CV and draft a [`Profile`] from it. Runs in the browser (WASM): the CV bytes never
//! leave the device, and this crate has no I/O of its own, only functions from bytes to values.
//!
//! The draft is a *suggestion*: the person reviews and edits it before anything is matched, so
//! the detector favours precision (only dictionary words from `config/lexicon.yaml`) over
//! guessing. Roles are never inferred (a CV lists past jobs, not what the person wants).

use cw_classify::norm;
use cw_domain::{Industry, Profile};
use cw_lexicon::Lexicon;

/// File kinds the reader accepts.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CvKind {
    Txt,
    Docx,
    Pdf,
}

impl CvKind {
    /// Parse the tag used by the web layer (`"txt"`, `"docx"`, `"pdf"`).
    pub fn parse(tag: &str) -> Option<Self> {
        match tag.to_ascii_lowercase().as_str() {
            "txt" | "text" => Some(Self::Txt),
            "docx" => Some(Self::Docx),
            "pdf" => Some(Self::Pdf),
            _ => None,
        }
    }
}

#[derive(Debug, thiserror::Error, PartialEq, Eq)]
pub enum CvError {
    #[error("unknown CV file kind `{0}`")]
    UnknownKind(String),
    #[error("could not read the {0:?} file: {1}")]
    Unreadable(CvKind, String),
}

/// Upper bound for what we inflate from an untrusted file (a "zip bomb" guard): 20 MB of text is
/// far more than any CV.
const MAX_TEXT_BYTES: usize = 20 * 1024 * 1024;

/// Plain text of a CV file.
pub fn extract_text(bytes: &[u8], kind: CvKind) -> Result<String, CvError> {
    match kind {
        // Lossy: a stray byte in a pasted CV must not make the whole file unreadable.
        CvKind::Txt => Ok(String::from_utf8_lossy(bytes).into_owned()),
        CvKind::Docx => docx_text(bytes).map_err(|e| CvError::Unreadable(kind, e)),
        #[cfg(feature = "pdf")]
        CvKind::Pdf => extract_pdf_text(bytes),
        #[cfg(not(feature = "pdf"))]
        CvKind::Pdf => Err(CvError::Unreadable(
            CvKind::Pdf,
            "PDF extraction is not enabled in this build".to_owned(),
        )),
    }
}

/// A DOCX is a zip whose `word/document.xml` holds the text: `<w:t>` runs inside `<w:p>`
/// paragraphs. We read just that, one line per paragraph.
fn docx_text(bytes: &[u8]) -> Result<String, String> {
    use quick_xml::{Reader, events::Event};
    use std::io::Read;

    let mut archive =
        zip::ZipArchive::new(std::io::Cursor::new(bytes)).map_err(|e| e.to_string())?;
    let file = archive
        .by_name("word/document.xml")
        .map_err(|_| "not a Word document (no word/document.xml)".to_owned())?;
    let mut xml = Vec::new();
    file.take(MAX_TEXT_BYTES as u64)
        .read_to_end(&mut xml)
        .map_err(|e| e.to_string())?;

    let mut reader = Reader::from_reader(xml.as_slice());
    let (mut text, mut in_text) = (String::new(), false);
    loop {
        match reader.read_event().map_err(|e| e.to_string())? {
            Event::Start(e) if e.local_name().as_ref() == "t" => in_text = true,
            Event::End(e) => match e.local_name().as_ref() {
                "t" => in_text = false,
                "p" => text.push('\n'),
                _ => {}
            },
            Event::Empty(e) => match e.local_name().as_ref() {
                "tab" => text.push('\t'),
                "br" => text.push('\n'),
                _ => {}
            },
            Event::Text(t) if in_text => text.push_str(&t.xml10_content()),
            // `&amp;`, `&lt;`... arrive as separate events in this quick-xml version.
            Event::GeneralRef(r) if in_text => match &*r {
                "amp" => text.push('&'),
                "lt" => text.push('<'),
                "gt" => text.push('>'),
                "quot" => text.push('"'),
                "apos" => text.push('\''),
                _ => {}
            },
            Event::Eof => break,
            _ => {}
        }
    }
    Ok(text)
}

/// Text of every page of a PDF. Works for PDFs that carry real text; a scanned image has none,
/// which the caller sees as an empty draft (the UI then asks for a TXT or DOCX).
#[cfg(feature = "pdf")]
pub fn extract_pdf_text(bytes: &[u8]) -> Result<String, CvError> {
    pdf_text(bytes).map_err(|e| CvError::Unreadable(CvKind::Pdf, e))
}

#[cfg(feature = "pdf")]
fn pdf_text(bytes: &[u8]) -> Result<String, String> {
    let doc = lopdf::Document::load_mem(bytes).map_err(|e| e.to_string())?;
    let pages: Vec<u32> = doc.get_pages().keys().copied().collect();
    doc.extract_text_with_limit(&pages, MAX_TEXT_BYTES)
        .map_err(|e| e.to_string())
}

/// Draft a profile from CV text using the dictionaries in `lexicon`.
pub fn detect_profile(text: &str, lexicon: &Lexicon) -> Profile {
    let skills = lexicon.find_skills(text);
    Profile {
        industries: infer_industries(&skills),
        roles: Vec::new(),
        skills: skills.iter().map(|e| e.name.clone()).collect(),
        languages: lexicon
            .find_languages(text)
            .iter()
            .map(|e| e.name.clone())
            .collect(),
        education: education_lines(text, lexicon),
        locations: lexicon
            .find_locations(text)
            .iter()
            .map(|e| e.name.clone())
            .collect(),
        remote: cw_domain::RemotePreference::Any,
    }
}

/// Convenience: bytes to draft profile.
pub fn parse_cv(bytes: &[u8], kind: CvKind, lexicon: &Lexicon) -> Result<Profile, CvError> {
    Ok(detect_profile(&extract_text(bytes, kind)?, lexicon))
}

/// Up to three industries, those that the most detected skills point to (at least two skills
/// each, so one stray "Python" does not tag someone as AI). Ties keep the site's industry order.
fn infer_industries(skills: &[&cw_lexicon::Entry]) -> Vec<Industry> {
    let mut counted: Vec<(Industry, usize)> = Industry::ALL
        .iter()
        .map(|&industry| {
            let n = skills
                .iter()
                .filter(|s| s.industries.contains(&industry))
                .count();
            (industry, n)
        })
        .filter(|&(_, n)| n >= 2)
        .collect();
    // Stable sort: equal counts stay in `Industry::ALL` order.
    counted.sort_by_key(|&(_, n)| std::cmp::Reverse(n));
    counted.into_iter().take(3).map(|(i, _)| i).collect()
}

/// Lines that mention a degree word, trimmed, de-duplicated, at most five and 160 chars each.
fn education_lines(text: &str, lexicon: &Lexicon) -> Vec<String> {
    let mut lines: Vec<String> = Vec::new();
    for line in text.lines().map(str::trim) {
        let line = line.trim_start_matches(['-', '•', '*', ' ']);
        if line.is_empty() || line.chars().count() > 160 || !lexicon.mentions_degree(line) {
            continue;
        }
        if !lines.iter().any(|l| l == line) {
            lines.push(line.to_owned());
        }
    }
    lines.truncate(5);
    lines
}

/// A CV split by its headings, as plain text. Every field is the section body without its
/// heading line; text that belongs to no recognised section (the contact block, projects,
/// volunteering...) goes to `other`. A section the CV does not have is an empty string.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct CvSections {
    pub education: String,
    pub experience: String,
    pub skills: String,
    pub languages: String,
    pub other: String,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Section {
    Education,
    Experience,
    Skills,
    Languages,
    Other,
}

/// Headings we recognise (normalised via [`cw_classify::norm`]), in Spanish and English.
fn known_heading(folded: &str) -> Option<Section> {
    const EDUCATION: &[&str] = &[
        "formacion",
        "formacion academica",
        "educacion",
        "estudios",
        "education",
        "academic background",
    ];
    const EXPERIENCE: &[&str] = &[
        "experiencia",
        "experiencia profesional",
        "experiencia laboral",
        "experiencia previa",
        "practicas",
        "practicas profesionales",
        "trayectoria profesional",
        "experience",
        "work experience",
        "professional experience",
        "internships",
    ];
    const SKILLS: &[&str] = &[
        "habilidades",
        "competencias",
        "competencias tecnicas",
        "habilidades tecnicas",
        "conocimientos",
        "conocimientos informaticos",
        "herramientas",
        "tecnologias",
        "skills",
        "technical skills",
        "tools",
    ];
    const LANGUAGES: &[&str] = &["idiomas", "lenguas", "languages"];
    const OTHER: &[&str] = &[
        "perfil",
        "resumen",
        "objetivo",
        "datos personales",
        "datos de contacto",
        "contacto",
        "proyectos",
        "voluntariado",
        "certificaciones",
        "cursos",
        "premios",
        "publicaciones",
        "intereses",
        "aficiones",
        "extracurriculares",
        "otros",
        "otros datos",
        "informacion adicional",
        "referencias",
        "summary",
        "profile",
        "projects",
        "volunteering",
        "certifications",
        "awards",
        "interests",
        "additional information",
    ];
    if EDUCATION.contains(&folded) {
        Some(Section::Education)
    } else if EXPERIENCE.contains(&folded) {
        Some(Section::Experience)
    } else if SKILLS.contains(&folded) {
        Some(Section::Skills)
    } else if LANGUAGES.contains(&folded) {
        Some(Section::Languages)
    } else if OTHER.contains(&folded) {
        Some(Section::Other)
    } else {
        None
    }
}

/// A heading is a short line of letters only (no digits or sentence punctuation):
/// `FORMACION`, `Idiomas:`, `## Experiencia profesional`. Returns it without decoration.
fn heading_text(line: &str) -> Option<&str> {
    let text = line
        .trim()
        .trim_matches(|c: char| matches!(c, '#' | '*' | '_' | '=' | '-' | ':' | '•' | ' '));
    let plain = text
        .chars()
        .all(|c| c.is_alphabetic() || matches!(c, ' ' | '/' | '&' | '\u{0300}'..='\u{036F}'));
    let short = text.split_whitespace().count() <= 4 && text.chars().count() <= 40;
    (!text.is_empty() && plain && short).then_some(text)
}

/// An unknown title counts as a heading only when it is ALL CAPS and at least two words long:
/// a lone `SQL` or `DCF` inside a skills list is content, not a section.
fn is_all_caps(text: &str) -> bool {
    let letters: Vec<char> = text.chars().filter(|c| c.is_alphabetic()).collect();
    letters.len() >= 8
        && text.split_whitespace().count() >= 2
        && letters.iter().all(|c| c.is_uppercase())
}

/// Split CV text by its headings. Known headings are matched by name; an unknown ALL-CAPS
/// heading after the first one (`PROYECTOS ACADEMICOS`) starts `other` and keeps its title line,
/// so its lines are never glued to the previous section. The name line at the top has no heading
/// before it, so it stays in `other` too.
pub fn cv_sections(text: &str) -> CvSections {
    let mut buckets: [Vec<&str>; 5] = Default::default();
    let slot = |s: Section| match s {
        Section::Education => 0,
        Section::Experience => 1,
        Section::Skills => 2,
        Section::Languages => 3,
        Section::Other => 4,
    };
    let mut current = Section::Other;
    let mut seen_heading = false;
    for line in text.lines() {
        if let Some(title) = heading_text(line) {
            if let Some(section) = known_heading(&norm(title)) {
                current = section;
                seen_heading = true;
                if section == Section::Other {
                    buckets[slot(Section::Other)].push(title);
                }
                continue;
            }
            if seen_heading && is_all_caps(title) {
                current = Section::Other;
                buckets[slot(Section::Other)].push(title);
                continue;
            }
        }
        buckets[slot(current)].push(line);
    }
    let join = |lines: &[&str]| {
        lines
            .iter()
            .map(|l| l.trim_end())
            .collect::<Vec<_>>()
            .join("\n")
            .trim()
            .to_owned()
    };
    CvSections {
        education: join(&buckets[0]),
        experience: join(&buckets[1]),
        skills: join(&buckets[2]),
        languages: join(&buckets[3]),
        other: join(&buckets[4]),
    }
}

/// Convenience: bytes to sections.
pub fn parse_cv_sections(bytes: &[u8], kind: CvKind) -> Result<CvSections, CvError> {
    Ok(cv_sections(&extract_text(bytes, kind)?))
}

#[cfg(test)]
mod tests {
    use super::*;

    const LUCIA: &str = include_str!("../tests/fixtures/cv_lucia_ficticia.txt");

    #[test]
    fn drafts_a_profile_from_a_fictional_cv() {
        let profile = parse_cv(LUCIA.as_bytes(), CvKind::Txt, &Lexicon::bundled()).unwrap();
        for skill in ["SQL", "Python", "Power BI"] {
            assert!(profile.skills.iter().any(|s| s == skill), "{skill}");
        }
        assert_eq!(profile.languages, ["Inglés", "Francés", "Español"]);
        assert_eq!(profile.locations, ["Madrid", "Barcelona"]);
        assert_eq!(profile.education.len(), 2, "{:?}", profile.education);
        assert!(profile.education[0].starts_with("Grado en Economia"));
        assert!(profile.roles.is_empty());
    }

    #[test]
    fn industries_need_two_skills_and_are_capped_at_three() {
        let lexicon = Lexicon::bundled();
        assert!(
            detect_profile("Solo Python", &lexicon)
                .industries
                .is_empty()
        );
        let profile = detect_profile("SQL, Python, estadistica, Power BI", &lexicon);
        assert!(!profile.industries.is_empty() && profile.industries.len() <= 3);
        assert!(profile.industries.contains(&Industry::DataScience));
    }

    #[test]
    fn a_founder_cv_is_drafted_as_entrepreneurship_first() {
        let cv = "Cofundador de una startup de logística (2024-2025)
                  Validación de clientes con 40 entrevistas, MVP en tres meses.
                  Pitch a inversores en un demo day; ronda de fundraising con business angels.
                  Excel, SQL.";
        let profile = detect_profile(cv, &Lexicon::bundled());
        assert_eq!(
            profile.industries.first(),
            Some(&Industry::Entrepreneurship)
        );
        for skill in ["Emprendimiento", "Validación de clientes", "MVP"] {
            assert!(profile.skills.iter().any(|s| s == skill), "{skill}");
        }
    }

    #[test]
    fn empty_and_unrelated_text_gives_an_empty_draft() {
        let profile = detect_profile("Me gusta el senderismo.", &Lexicon::bundled());
        assert_eq!(profile, Profile::default());
    }

    #[test]
    fn txt_with_invalid_bytes_is_still_read() {
        let text = extract_text(b"SQL \xff Madrid", CvKind::Txt).unwrap();
        assert!(text.contains("SQL") && text.contains("Madrid"));
    }

    #[test]
    fn kind_tags_and_unsupported_formats() {
        assert_eq!(CvKind::parse("PDF"), Some(CvKind::Pdf));
        assert_eq!(CvKind::parse("rtf"), None);
    }

    #[test]
    fn broken_files_are_errors_not_panics() {
        assert!(matches!(
            extract_text(b"%PDF-1.4 garbage", CvKind::Pdf),
            Err(CvError::Unreadable(CvKind::Pdf, _))
        ));
        assert!(matches!(
            extract_text(b"not a zip", CvKind::Docx),
            Err(CvError::Unreadable(CvKind::Docx, _))
        ));
    }

    /// Build a DOCX in memory from plain lines (a real DOCX has more parts; we read only one).
    fn docx_from(lines: &[&str]) -> Vec<u8> {
        use std::io::Write;
        let body: String = lines
            .iter()
            .map(|l| {
                format!(
                    "<w:p><w:r><w:t>{}</w:t></w:r></w:p>",
                    l.replace('&', "&amp;")
                )
            })
            .collect();
        let xml = format!(
            "<?xml version=\"1.0\"?><w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body>{body}</w:body></w:document>"
        );
        let mut zip = zip::ZipWriter::new(std::io::Cursor::new(Vec::new()));
        zip.start_file(
            "word/document.xml",
            zip::write::SimpleFileOptions::default(),
        )
        .unwrap();
        zip.write_all(xml.as_bytes()).unwrap();
        zip.finish().unwrap().into_inner()
    }

    /// Build a one-page PDF whose lines are drawn with the standard Helvetica font.
    #[cfg(feature = "pdf")]
    fn pdf_from(lines: &[&str]) -> Vec<u8> {
        use lopdf::content::{Content, Operation};
        use lopdf::{Document, Object, Stream, dictionary};
        let mut doc = Document::with_version("1.5");
        let pages_id = doc.new_object_id();
        let font_id = doc.add_object(dictionary! {
            "Type" => "Font", "Subtype" => "Type1", "BaseFont" => "Helvetica",
        });
        let resources_id = doc.add_object(dictionary! {
            "Font" => dictionary! { "F1" => font_id },
        });
        let mut ops = vec![
            Operation::new("BT", vec![]),
            Operation::new("Tf", vec!["F1".into(), 12.into()]),
            Operation::new("Td", vec![50.into(), 750.into()]),
            Operation::new("TL", vec![14.into()]),
        ];
        for line in lines {
            ops.push(Operation::new("Tj", vec![Object::string_literal(*line)]));
            ops.push(Operation::new("T*", vec![]));
        }
        ops.push(Operation::new("ET", vec![]));
        let content = Content { operations: ops };
        let content_id = doc.add_object(Stream::new(dictionary! {}, content.encode().unwrap()));
        let page_id = doc.add_object(dictionary! {
            "Type" => "Page", "Parent" => pages_id, "Contents" => content_id,
            "Resources" => resources_id,
            "MediaBox" => vec![0.into(), 0.into(), 595.into(), 842.into()],
        });
        doc.objects.insert(
            pages_id,
            Object::Dictionary(dictionary! {
                "Type" => "Pages", "Kids" => vec![page_id.into()], "Count" => 1,
            }),
        );
        let catalog_id = doc.add_object(dictionary! { "Type" => "Catalog", "Pages" => pages_id });
        doc.trailer.set("Root", catalog_id);
        let mut out = Vec::new();
        doc.save_to(&mut out).unwrap();
        out
    }

    #[test]
    fn splits_the_fictional_cv_into_sections() {
        let s = cv_sections(LUCIA);
        assert!(s.education.starts_with("Grado en Economia"), "{s:?}");
        assert!(s.education.contains("Master en Finanzas"));
        assert!(s.experience.starts_with("Becaria de analisis"), "{s:?}");
        assert!(s.experience.contains("Power BI"));
        assert!(s.languages.starts_with("Ingles (C1"), "{s:?}");
        assert!(s.skills.is_empty(), "this CV has no skills section");
        // The contact block comes before any heading: it is "other", never mixed into a section.
        assert!(s.other.contains("LUCIA FICTICIA MARTIN") && s.other.contains("example.com"));
        assert!(!s.education.contains("example.com"));
    }

    #[test]
    fn headings_match_without_accents_case_or_decoration() {
        let text = "Nombre\n## Formación académica\nGrado\n**IDIOMAS:**\nInglés\nSKILLS\nSQL\nPROYECTOS ACADEMICOS\nTFG de finanzas\nExperiencia Profesional\nBecario";
        let s = cv_sections(text);
        assert_eq!(s.education, "Grado");
        assert_eq!(s.languages, "Inglés");
        assert_eq!(s.skills, "SQL");
        assert_eq!(s.experience, "Becario");
        assert!(s.other.contains("PROYECTOS ACADEMICOS") && s.other.contains("TFG de finanzas"));
    }

    #[test]
    fn headings_match_with_decomposed_combining_marks_and_extra_spaces() {
        let text = "Nombre\nFormacio\u{0301}n   acade\u{0301}mica\nGrado en Economi\u{0301}a\nPra\u{0301}cticas  profesionales\nBecario";
        let s = cv_sections(text);
        assert_eq!(s.education, "Grado en Economi\u{0301}a");
        assert_eq!(s.experience, "Becario");
    }

    #[test]
    fn sentences_and_unknown_titles_are_not_headings() {
        // A sentence with a heading word stays in its section; no heading at all means all `other`.
        let s =
            cv_sections("Experiencia\nTrabajé en experiencia de cliente.\nSkills de venta, SQL");
        assert_eq!(
            s.experience,
            "Trabajé en experiencia de cliente.\nSkills de venta, SQL"
        );
        let none = cv_sections("Solo un párrafo.\nOtra línea.");
        assert_eq!(none.other, "Solo un párrafo.\nOtra línea.");
        assert_eq!(cv_sections(""), CvSections::default());
    }

    #[test]
    fn docx_gives_the_same_sections_as_txt() {
        let lines: Vec<&str> = LUCIA.lines().collect();
        let from_docx = parse_cv_sections(&docx_from(&lines), CvKind::Docx).unwrap();
        assert_eq!(from_docx, cv_sections(LUCIA));
    }

    #[test]
    fn docx_and_pdf_give_the_same_draft_as_txt() {
        let lexicon = Lexicon::bundled();
        let lines: Vec<&str> = LUCIA.lines().collect();
        let from_txt = detect_profile(LUCIA, &lexicon);
        let from_docx = parse_cv(&docx_from(&lines), CvKind::Docx, &lexicon).unwrap();
        assert_eq!(from_docx, from_txt);
        // PDF text extraction keeps the words but not our exact line structure, so compare the
        // dictionary-driven fields only.
        #[cfg(feature = "pdf")]
        {
            let pdf_bytes = pdf_from(&lines);
            let from_pdf = parse_cv(&pdf_bytes, CvKind::Pdf, &lexicon).unwrap();
            assert_eq!(from_pdf.skills, from_txt.skills);
            assert_eq!(from_pdf.languages, from_txt.languages);
            assert_eq!(from_pdf.locations, from_txt.locations);

            let extracted = extract_pdf_text(&pdf_bytes).unwrap();
            assert!(extracted.contains("SQL") && extracted.contains("Madrid"));
        }
    }
}
