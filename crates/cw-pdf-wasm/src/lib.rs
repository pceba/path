//! Browser-facing PDF text extraction surface of the engine, compiled to WebAssembly with
//! `wasm-pack`.
//!
//! Lazily loaded only when a user uploads a PDF CV on `/encaje` or `/preparacion/cv/revisar`,
//! keeping PDF parsing out of the default `cw_cv_wasm` bundle.
//!
//! Privacy: nothing here touches the network or storage. The PDF bytes stay in WASM memory for
//! the duration of the call.

use wasm_bindgen::prelude::*;

/// Extract plain text from a PDF file. Returns the extracted UTF-8 text; throws a `string` error
/// if the file cannot be read (preserving `CvError::Unreadable(CvKind::Pdf, ...)` phrasing).
#[wasm_bindgen]
pub fn extract_pdf_text(bytes: &[u8]) -> Result<String, String> {
    run_extract_pdf_text(bytes)
}

fn run_extract_pdf_text(bytes: &[u8]) -> Result<String, String> {
    cw_cv::extract_pdf_text(bytes).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn broken_pdf_returns_unreadable_pdf_error_string() {
        let err = run_extract_pdf_text(b"%PDF-1.4 garbage").unwrap_err();
        assert!(
            err.contains("could not read the Pdf file"),
            "unexpected error: {err}"
        );
    }

    #[test]
    fn encrypted_pdf_returns_encryption_error_string() {
        let pdf = b"%PDF-1.7\n\
            1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n\
            2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n\
            3 0 obj\n<< /Filter /Standard /V 2 /R 3 >>\nendobj\n\
            xref\n0 4\n\
            0000000000 65535 f \n\
            0000000009 00000 n \n\
            0000000058 00000 n \n\
            0000000109 00000 n \n\
            trailer\n<< /Size 4 /Root 1 0 R /Encrypt 3 0 R >>\n\
            startxref\n158\n%%EOF\n";
        let err = run_extract_pdf_text(pdf).unwrap_err();
        assert!(
            err.contains("could not read the Pdf file")
                && err.to_ascii_lowercase().contains("encrypt"),
            "unexpected error: {err}"
        );
    }
}
