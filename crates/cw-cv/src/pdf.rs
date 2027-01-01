//! Minimal, safe, read-only PDF 1.0–2.0 text extractor.
//!
//! Designed for client-side WebAssembly CV extraction:
//! - Safe Rust only (`unsafe_code = "forbid"`).
//! - Zero PDF writing, editing, or password decryption.
//! - Supports classic xref tables, PDF 1.5+ cross-reference streams (with PNG/TIFF predictors),
//!   compressed object streams (`/ObjStm`), incremental `/Prev` updates, hybrid `/XRefStm`,
//!   `FlateDecode` (via `flate2`), `ASCIIHexDecode`, `ASCII85Decode`, `RunLengthDecode`,
//!   `/ToUnicode` CMaps, `WinAnsiEncoding`, `MacRomanEncoding`, `StandardEncoding`,
//!   `PDFDocEncoding`, `/Differences` glyph names, UTF-16BE, text operators (`Tj`, `TJ`, `'`, `"`),
//!   and Form XObjects (`Do`).
//! - Detects `/Encrypt` in the trailer and returns an error message recognized as encrypted.
//! - Enforces `max_bytes` on both stream inflation and extracted text output.

use std::collections::{BTreeMap, HashMap, HashSet};
use std::io::Read;

const MAX_RECURSION_DEPTH: usize = 64;
const MAX_XOBJECT_DEPTH: usize = 16;
const MAX_PREV_HOPS: usize = 64;
const MAX_XREF_ENTRIES: usize = 500_000;

/// Extract plain text from an unencrypted PDF file, enforcing `max_bytes` on both stream
/// inflation and total extracted UTF-8 output.
pub(crate) fn extract_text(bytes: &[u8], max_bytes: usize) -> Result<String, String> {
    let base_offset = find_pdf_header(bytes)?;
    let data = &bytes[base_offset..];
    let mut doc = PdfDoc::parse(data, max_bytes)?;
    doc.extract_all_text()
}

fn find_pdf_header(bytes: &[u8]) -> Result<usize, String> {
    let search_len = bytes.len().min(1024);
    bytes[..search_len]
        .windows(5)
        .position(|w| w == b"%PDF-")
        .ok_or_else(|| "invalid PDF header".to_owned())
}

// ---------------------------------------------------------------------------
// PDF object model
// ---------------------------------------------------------------------------

type PdfDict = Vec<(Vec<u8>, PdfObj)>;

#[derive(Debug, Clone)]
enum PdfObj {
    Null,
    Bool,
    Int(i64),
    Real(f64),
    Name(Vec<u8>),
    Str(Vec<u8>),
    Array(Vec<PdfObj>),
    Dict(PdfDict),
    Stream { dict: PdfDict, data: Vec<u8> },
    Ref(u32, u16),
}

impl PdfObj {
    fn as_i64(&self) -> Option<i64> {
        match self {
            Self::Int(n) => Some(*n),
            _ => None,
        }
    }

    fn as_f64(&self) -> Option<f64> {
        match self {
            Self::Int(n) => Some(*n as f64),
            Self::Real(f) => Some(*f),
            _ => None,
        }
    }

    fn as_name(&self) -> Option<&[u8]> {
        match self {
            Self::Name(n) => Some(n.as_slice()),
            _ => None,
        }
    }

    fn as_array(&self) -> Option<&[PdfObj]> {
        match self {
            Self::Array(a) => Some(a.as_slice()),
            _ => None,
        }
    }

    fn as_dict(&self) -> Option<&PdfDict> {
        match self {
            Self::Dict(d) | Self::Stream { dict: d, .. } => Some(d),
            _ => None,
        }
    }

    fn as_ref(&self) -> Option<(u32, u16)> {
        match self {
            Self::Ref(n, g) => Some((*n, *g)),
            _ => None,
        }
    }
}

fn dict_get<'a>(dict: &'a PdfDict, key: &[u8]) -> Option<&'a PdfObj> {
    dict.iter()
        .rev()
        .find(|(k, _)| k.as_slice() == key)
        .map(|(_, v)| v)
}

fn dict_get_i64(dict: &PdfDict, key: &[u8]) -> Option<i64> {
    dict_get(dict, key).and_then(PdfObj::as_i64)
}

fn dict_get_name<'a>(dict: &'a PdfDict, key: &[u8]) -> Option<&'a [u8]> {
    dict_get(dict, key).and_then(PdfObj::as_name)
}

// ---------------------------------------------------------------------------
// Lexer / Object Parser
// ---------------------------------------------------------------------------

fn is_ws(b: u8) -> bool {
    matches!(b, 0x00 | b'\t' | b'\n' | 0x0C | b'\r' | b' ')
}

fn is_delim(b: u8) -> bool {
    matches!(
        b,
        b'(' | b')' | b'<' | b'>' | b'[' | b']' | b'{' | b'}' | b'/' | b'%'
    )
}

fn hex_val(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

struct Parser<'a> {
    data: &'a [u8],
    pos: usize,
}

impl<'a> Parser<'a> {
    fn new(data: &'a [u8], pos: usize) -> Self {
        Self {
            data,
            pos: pos.min(data.len()),
        }
    }

    fn peek(&self) -> Option<u8> {
        self.data.get(self.pos).copied()
    }

    fn skip_ws_and_comments(&mut self) {
        while let Some(b) = self.peek() {
            if is_ws(b) {
                self.pos += 1;
            } else if b == b'%' {
                self.pos += 1;
                while let Some(c) = self.peek() {
                    self.pos += 1;
                    if c == b'\n' || c == b'\r' {
                        break;
                    }
                }
            } else {
                break;
            }
        }
    }

    fn read_token(&mut self) -> &'a [u8] {
        self.skip_ws_and_comments();
        let start = self.pos;
        while let Some(b) = self.peek() {
            if is_ws(b) || is_delim(b) {
                break;
            }
            self.pos += 1;
        }
        &self.data[start..self.pos]
    }

    fn parse_obj(&mut self, depth: usize) -> Result<PdfObj, String> {
        if depth > MAX_RECURSION_DEPTH {
            return Err("PDF object nesting exceeds maximum depth".to_owned());
        }
        self.skip_ws_and_comments();
        let b = self.peek().ok_or_else(|| "unexpected EOF".to_owned())?;
        match b {
            b'/' => self.parse_name(),
            b'(' => self.parse_literal_string(),
            b'<' => {
                if self.data.get(self.pos + 1) == Some(&b'<') {
                    self.parse_dict_or_stream(depth + 1)
                } else {
                    self.parse_hex_string()
                }
            }
            b'[' => self.parse_array(depth + 1),
            _ => {
                let tok = self.read_token();
                if tok.is_empty() {
                    return Err(format!("unexpected byte 0x{b:02x} at offset {}", self.pos));
                }
                match tok {
                    b"null" => Ok(PdfObj::Null),
                    b"true" | b"false" => Ok(PdfObj::Bool),
                    _ => {
                        if let Ok(n) = parse_ascii_i64(tok) {
                            // Look ahead for indirect reference `N G R`.
                            if n >= 0 {
                                let saved = self.pos;
                                let tok2 = self.read_token();
                                if let Ok(g) = parse_ascii_i64(tok2)
                                    && (0..=u16::MAX as i64).contains(&g)
                                    && self.read_token() == b"R"
                                {
                                    return Ok(PdfObj::Ref(n as u32, g as u16));
                                }
                                self.pos = saved;
                            }
                            Ok(PdfObj::Int(n))
                        } else if let Ok(f) = parse_ascii_f64(tok) {
                            Ok(PdfObj::Real(f))
                        } else {
                            // Unexpected keyword in object position.
                            Err(format!(
                                "unexpected token `{}`",
                                String::from_utf8_lossy(tok)
                            ))
                        }
                    }
                }
            }
        }
    }

    fn parse_name(&mut self) -> Result<PdfObj, String> {
        self.pos += 1; // skip '/'
        let mut out = Vec::new();
        while let Some(b) = self.peek() {
            if is_ws(b) || is_delim(b) {
                break;
            }
            if b == b'#'
                && let (Some(h1), Some(h2)) = (
                    self.data.get(self.pos + 1).copied().and_then(hex_val),
                    self.data.get(self.pos + 2).copied().and_then(hex_val),
                )
            {
                out.push((h1 << 4) | h2);
                self.pos += 3;
            } else {
                out.push(b);
                self.pos += 1;
            }
        }
        Ok(PdfObj::Name(out))
    }

    fn parse_literal_string(&mut self) -> Result<PdfObj, String> {
        self.pos += 1; // skip '('
        let mut out = Vec::new();
        let mut paren_depth: usize = 1;
        while let Some(b) = self.peek() {
            self.pos += 1;
            match b {
                b'(' => {
                    paren_depth += 1;
                    out.push(b'(');
                }
                b')' => {
                    paren_depth -= 1;
                    if paren_depth == 0 {
                        return Ok(PdfObj::Str(out));
                    }
                    out.push(b')');
                }
                b'\\' => {
                    let Some(esc) = self.peek() else {
                        return Err("unterminated escape in literal string".to_owned());
                    };
                    self.pos += 1;
                    match esc {
                        b'n' => out.push(b'\n'),
                        b'r' => out.push(b'\r'),
                        b't' => out.push(b'\t'),
                        b'b' => out.push(0x08),
                        b'f' => out.push(0x0C),
                        b'(' | b')' | b'\\' => out.push(esc),
                        b'\r' => {
                            if self.peek() == Some(b'\n') {
                                self.pos += 1;
                            }
                        }
                        b'\n' => {}
                        b'0'..=b'7' => {
                            let mut val: u16 = (esc - b'0') as u16;
                            for _ in 0..2 {
                                if let Some(d @ b'0'..=b'7') = self.peek() {
                                    val = (val << 3) | (d - b'0') as u16;
                                    self.pos += 1;
                                } else {
                                    break;
                                }
                            }
                            out.push((val & 0xFF) as u8);
                        }
                        other => out.push(other),
                    }
                }
                b'\r' => {
                    if self.peek() == Some(b'\n') {
                        self.pos += 1;
                    }
                    out.push(b'\n');
                }
                other => out.push(other),
            }
        }
        Err("unterminated literal string".to_owned())
    }

    fn parse_hex_string(&mut self) -> Result<PdfObj, String> {
        self.pos += 1; // skip '<'
        let mut out = Vec::new();
        let mut hi: Option<u8> = None;
        while let Some(b) = self.peek() {
            self.pos += 1;
            if b == b'>' {
                if let Some(h) = hi {
                    out.push(h << 4);
                }
                return Ok(PdfObj::Str(out));
            }
            if is_ws(b) {
                continue;
            }
            let nibble = hex_val(b).ok_or_else(|| "invalid hex string".to_owned())?;
            if let Some(h) = hi.take() {
                out.push((h << 4) | nibble);
            } else {
                hi = Some(nibble);
            }
        }
        Err("unterminated hex string".to_owned())
    }

    fn parse_array(&mut self, depth: usize) -> Result<PdfObj, String> {
        self.pos += 1; // skip '['
        let mut items = Vec::new();
        loop {
            self.skip_ws_and_comments();
            match self.peek() {
                Some(b']') => {
                    self.pos += 1;
                    return Ok(PdfObj::Array(items));
                }
                None => return Err("unterminated array".to_owned()),
                Some(_) => items.push(self.parse_obj(depth)?),
            }
        }
    }

    fn parse_dict(&mut self, depth: usize) -> Result<PdfDict, String> {
        self.pos += 2; // skip "<<"
        let mut entries = Vec::new();
        loop {
            self.skip_ws_and_comments();
            if self.data.get(self.pos..self.pos + 2) == Some(b">>") {
                self.pos += 2;
                return Ok(entries);
            }
            if self.pos >= self.data.len() {
                return Err("unterminated dictionary".to_owned());
            }
            let key = match self.parse_obj(depth)? {
                PdfObj::Name(n) => n,
                _ => return Err("dictionary key must be a name".to_owned()),
            };
            let val = self.parse_obj(depth)?;
            entries.push((key, val));
        }
    }

    fn parse_dict_or_stream(&mut self, depth: usize) -> Result<PdfObj, String> {
        let dict = self.parse_dict(depth)?;
        let saved = self.pos;
        if self.read_token() == b"stream" {
            // PDF 1.7 §7.3.8.1: `stream` is followed by CRLF or LF (not lone CR).
            if self.peek() == Some(b'\r') {
                self.pos += 1;
                if self.peek() == Some(b'\n') {
                    self.pos += 1;
                }
            } else if self.peek() == Some(b'\n') {
                self.pos += 1;
            }
            let start = self.pos;
            let end = self.find_stream_end(&dict, start)?;
            let raw = self.data[start..end].to_vec();
            return Ok(PdfObj::Stream { dict, data: raw });
        }
        self.pos = saved;
        Ok(PdfObj::Dict(dict))
    }

    fn find_stream_end(&mut self, dict: &PdfDict, start: usize) -> Result<usize, String> {
        if let Some(len) = dict_get_i64(dict, b"Length")
            && len >= 0
        {
            let len = len as usize;
            if let Some(candidate_end) = start.checked_add(len)
                && candidate_end <= self.data.len()
            {
                let mut probe = Parser::new(self.data, candidate_end);
                if probe.read_token() == b"endstream" {
                    self.pos = probe.pos;
                    return Ok(candidate_end);
                }
            }
        }
        // Fallback: scan for `endstream`.
        let rel = find_subslice(&self.data[start..], b"endstream")
            .ok_or_else(|| "unterminated stream (missing endstream)".to_owned())?;
        let mut end = start + rel;
        self.pos = end + b"endstream".len();
        if end > start && self.data[end - 1] == b'\n' {
            end -= 1;
            if end > start && self.data[end - 1] == b'\r' {
                end -= 1;
            }
        } else if end > start && self.data[end - 1] == b'\r' {
            end -= 1;
        }
        Ok(end)
    }

    fn parse_indirect_object(&mut self) -> Result<(u32, u16, PdfObj), String> {
        let obj_num_tok = self.read_token();
        let gen_num_tok = self.read_token();
        let kw = self.read_token();
        if kw != b"obj" {
            return Err("expected `obj` keyword".to_owned());
        }
        let obj_num = parse_ascii_i64(obj_num_tok)
            .ok()
            .and_then(|v| u32::try_from(v).ok())
            .ok_or_else(|| "invalid object number".to_owned())?;
        let gen_num = parse_ascii_i64(gen_num_tok)
            .ok()
            .and_then(|v| u16::try_from(v).ok())
            .ok_or_else(|| "invalid generation number".to_owned())?;
        let obj = self.parse_obj(0)?;
        Ok((obj_num, gen_num, obj))
    }
}

fn parse_ascii_i64(bytes: &[u8]) -> Result<i64, ()> {
    std::str::from_utf8(bytes)
        .map_err(|_| ())?
        .parse::<i64>()
        .map_err(|_| ())
}

fn parse_ascii_f64(bytes: &[u8]) -> Result<f64, ()> {
    let s = std::str::from_utf8(bytes).map_err(|_| ())?;
    if !s
        .bytes()
        .all(|b| b.is_ascii_digit() || matches!(b, b'+' | b'-' | b'.'))
    {
        return Err(());
    }
    let f = s.parse::<f64>().map_err(|_| ())?;
    if f.is_finite() { Ok(f) } else { Err(()) }
}

fn find_subslice(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    if needle.is_empty() || needle.len() > haystack.len() {
        return None;
    }
    haystack.windows(needle.len()).position(|w| w == needle)
}

fn rfind_subslice(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    if needle.is_empty() || needle.len() > haystack.len() {
        return None;
    }
    haystack.windows(needle.len()).rposition(|w| w == needle)
}

// ---------------------------------------------------------------------------
// XRef & Document Loader
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy)]
enum XrefEntry {
    Uncompressed { offset: usize },
    Compressed { objstm: u32, index: usize },
}

struct PdfDoc<'a> {
    data: &'a [u8],
    max_bytes: usize,
    xref: HashMap<u32, XrefEntry>,
    trailer: PdfDict,
    objstm_cache: HashMap<u32, HashMap<usize, PdfObj>>,
}

impl<'a> PdfDoc<'a> {
    fn parse(data: &'a [u8], max_bytes: usize) -> Result<Self, String> {
        let startxref = find_startxref(data)?;
        let mut xref = HashMap::new();
        let mut trailer: Option<PdfDict> = None;
        let mut visited_offsets = HashSet::new();
        let mut pending_offsets = vec![startxref];
        let mut hops = 0;

        while let Some(offset) = pending_offsets.pop() {
            if !visited_offsets.insert(offset) {
                continue;
            }
            hops += 1;
            if hops > MAX_PREV_HOPS {
                return Err("xref /Prev chain exceeds maximum length".to_owned());
            }
            if offset >= data.len() {
                return Err("xref offset out of bounds".to_owned());
            }

            let section_trailer = parse_xref_at(data, offset, max_bytes, &mut xref)?;

            // Check encryption on every trailer in the chain.
            if let Some(enc) = dict_get(&section_trailer, b"Encrypt")
                && !matches!(enc, PdfObj::Null)
            {
                return Err("PDF is encrypted and requires a password".to_owned());
            }

            if let Some(xref_stm) = dict_get_i64(&section_trailer, b"XRefStm")
                && xref_stm >= 0
            {
                pending_offsets.push(xref_stm as usize);
            }
            if let Some(prev) = dict_get_i64(&section_trailer, b"Prev")
                && prev >= 0
            {
                pending_offsets.push(prev as usize);
            }

            if trailer.is_none() {
                trailer = Some(section_trailer);
            }
        }

        let trailer = trailer.ok_or_else(|| "missing PDF trailer".to_owned())?;
        Ok(Self {
            data,
            max_bytes,
            xref,
            trailer,
            objstm_cache: HashMap::new(),
        })
    }

    fn resolve(&mut self, obj: &PdfObj, depth: usize) -> Result<PdfObj, String> {
        if depth > MAX_RECURSION_DEPTH {
            return Err("indirect reference depth exceeded".to_owned());
        }
        match obj {
            PdfObj::Ref(num, _gen) => {
                let loaded = self.load_object(*num)?;
                match loaded {
                    PdfObj::Ref(_, _) => self.resolve(&loaded, depth + 1),
                    other => Ok(other),
                }
            }
            other => Ok(other.clone()),
        }
    }

    fn load_object(&mut self, obj_num: u32) -> Result<PdfObj, String> {
        let Some(&entry) = self.xref.get(&obj_num) else {
            return Ok(PdfObj::Null);
        };
        match entry {
            XrefEntry::Uncompressed { offset } => {
                if offset >= self.data.len() {
                    return Err("object offset out of bounds".to_owned());
                }
                let mut p = Parser::new(self.data, offset);
                let (_, _, obj) = p.parse_indirect_object()?;
                Ok(obj)
            }
            XrefEntry::Compressed { objstm, index } => self.load_from_objstm(objstm, index),
        }
    }

    fn load_from_objstm(&mut self, objstm_num: u32, index: usize) -> Result<PdfObj, String> {
        if !self.objstm_cache.contains_key(&objstm_num) {
            let stm_obj = self.load_object(objstm_num)?;
            let PdfObj::Stream { dict, data } = stm_obj else {
                return Err("object stream is not a stream".to_owned());
            };
            let n = dict_get_i64(&dict, b"N")
                .and_then(|v| usize::try_from(v).ok())
                .ok_or_else(|| "object stream missing /N".to_owned())?;
            let first = dict_get_i64(&dict, b"First")
                .and_then(|v| usize::try_from(v).ok())
                .ok_or_else(|| "object stream missing /First".to_owned())?;
            let decoded = self.decode_stream(&dict, &data)?;
            if first > decoded.len() {
                return Err("object stream /First out of bounds".to_owned());
            }
            let mut header_parser = Parser::new(&decoded[..first], 0);
            let mut entries = Vec::with_capacity(n.min(4096));
            for _ in 0..n {
                let _num = header_parser.read_token();
                let rel_tok = header_parser.read_token();
                let Ok(rel) = parse_ascii_i64(rel_tok) else {
                    break;
                };
                if rel >= 0 {
                    entries.push(rel as usize);
                }
            }
            let mut parsed = HashMap::with_capacity(entries.len());
            for (idx, rel_offset) in entries.into_iter().enumerate() {
                let pos = first.saturating_add(rel_offset);
                if pos < decoded.len() {
                    let mut p = Parser::new(&decoded, pos);
                    if let Ok(o) = p.parse_obj(0) {
                        parsed.insert(idx, o);
                    }
                }
            }
            self.objstm_cache.insert(objstm_num, parsed);
        }
        Ok(self
            .objstm_cache
            .get(&objstm_num)
            .and_then(|m| m.get(&index))
            .cloned()
            .unwrap_or(PdfObj::Null))
    }

    fn decode_stream(&mut self, dict: &PdfDict, raw: &[u8]) -> Result<Vec<u8>, String> {
        let filters = match dict_get(dict, b"Filter") {
            None => Vec::new(),
            Some(obj) => match self.resolve(obj, 0)? {
                PdfObj::Name(n) => vec![n],
                PdfObj::Array(arr) => {
                    let mut out = Vec::with_capacity(arr.len());
                    for item in arr {
                        if let PdfObj::Name(n) = self.resolve(&item, 0)? {
                            out.push(n);
                        }
                    }
                    out
                }
                _ => Vec::new(),
            },
        };
        let parms: Vec<Option<PdfDict>> = match dict_get(dict, b"DecodeParms") {
            None => Vec::new(),
            Some(obj) => match self.resolve(obj, 0)? {
                PdfObj::Dict(d) => vec![Some(d)],
                PdfObj::Array(arr) => {
                    let mut out = Vec::with_capacity(arr.len());
                    for item in arr {
                        match self.resolve(&item, 0)? {
                            PdfObj::Dict(d) => out.push(Some(d)),
                            _ => out.push(None),
                        }
                    }
                    out
                }
                _ => Vec::new(),
            },
        };
        decode_stream_with_filters(raw, &filters, &parms, self.max_bytes)
    }

    fn extract_all_text(&mut self) -> Result<String, String> {
        let root_ref = dict_get(&self.trailer, b"Root")
            .cloned()
            .ok_or_else(|| "missing /Root in trailer".to_owned())?;
        let catalog = self.resolve(&root_ref, 0)?;
        let catalog_dict = catalog
            .as_dict()
            .ok_or_else(|| "/Root is not a dictionary".to_owned())?
            .clone();
        let pages_ref = dict_get(&catalog_dict, b"Pages")
            .cloned()
            .ok_or_else(|| "missing /Pages in catalog".to_owned())?;

        let mut pages = Vec::new();
        let mut visited = HashSet::new();
        self.collect_pages(&pages_ref, None, &mut visited, 0, &mut pages)?;

        let mut out = String::new();
        for (page_idx, page) in pages.into_iter().enumerate() {
            if page_idx > 0 && !out.is_empty() && !out.ends_with('\n') {
                push_text_bounded(&mut out, "\n", self.max_bytes)?;
            }
            self.extract_page_text(&page, &mut out)?;
        }
        Ok(out)
    }

    fn collect_pages(
        &mut self,
        node_ref: &PdfObj,
        inherited_resources: Option<&PdfDict>,
        visited: &mut HashSet<u32>,
        depth: usize,
        out: &mut Vec<PageNode>,
    ) -> Result<(), String> {
        if depth > MAX_RECURSION_DEPTH {
            return Err("page tree exceeds maximum depth".to_owned());
        }
        if let Some((num, _)) = node_ref.as_ref()
            && !visited.insert(num)
        {
            return Ok(());
        }
        let node = self.resolve(node_ref, 0)?;
        let Some(dict) = node.as_dict() else {
            return Ok(());
        };
        let dict = dict.clone();

        let local_resources = match dict_get(&dict, b"Resources") {
            Some(r) => self.resolve(r, 0)?.as_dict().cloned(),
            None => None,
        };
        let effective_resources = local_resources.as_ref().or(inherited_resources);

        match dict_get_name(&dict, b"Type") {
            Some(b"Pages") => {
                if let Some(kids_obj) = dict_get(&dict, b"Kids").cloned()
                    && let PdfObj::Array(kids) = self.resolve(&kids_obj, 0)?
                {
                    for kid in kids {
                        self.collect_pages(&kid, effective_resources, visited, depth + 1, out)?;
                    }
                }
            }
            Some(b"Page") => {
                out.push(PageNode {
                    dict,
                    resources: effective_resources.cloned().unwrap_or_default(),
                });
            }
            _ => {
                // Tolerate missing /Type if /Kids or /Contents is present.
                if let Some(kids_obj) = dict_get(&dict, b"Kids").cloned()
                    && let PdfObj::Array(kids) = self.resolve(&kids_obj, 0)?
                {
                    for kid in kids {
                        self.collect_pages(&kid, effective_resources, visited, depth + 1, out)?;
                    }
                } else if dict_get(&dict, b"Contents").is_some() {
                    out.push(PageNode {
                        dict,
                        resources: effective_resources.cloned().unwrap_or_default(),
                    });
                }
            }
        }
        Ok(())
    }

    fn extract_page_text(&mut self, page: &PageNode, out: &mut String) -> Result<(), String> {
        let Some(contents_obj) = dict_get(&page.dict, b"Contents").cloned() else {
            return Ok(());
        };
        let content_bytes = self.load_contents(&contents_obj)?;
        if content_bytes.is_empty() {
            return Ok(());
        }
        let fonts = self.load_fonts(&page.resources)?;
        self.interpret_content_stream(&content_bytes, &page.resources, &fonts, out, 0)
    }

    fn load_contents(&mut self, obj: &PdfObj) -> Result<Vec<u8>, String> {
        let resolved = self.resolve(obj, 0)?;
        match resolved {
            PdfObj::Stream { dict, data } => self.decode_stream(&dict, &data),
            PdfObj::Array(arr) => {
                let mut combined = Vec::new();
                for item in arr {
                    if let PdfObj::Stream { dict, data } = self.resolve(&item, 0)? {
                        let part = self.decode_stream(&dict, &data)?;
                        if combined.len().saturating_add(part.len()) > self.max_bytes {
                            return Err("content stream exceeds maximum allowed size".to_owned());
                        }
                        if !combined.is_empty() {
                            combined.push(b'\n');
                        }
                        combined.extend_from_slice(&part);
                    }
                }
                Ok(combined)
            }
            _ => Ok(Vec::new()),
        }
    }

    fn load_fonts(&mut self, resources: &PdfDict) -> Result<HashMap<Vec<u8>, FontDecoder>, String> {
        let mut fonts = HashMap::new();
        let Some(font_entry) = dict_get(resources, b"Font") else {
            return Ok(fonts);
        };
        let font_dict_obj = self.resolve(font_entry, 0)?;
        let Some(font_dict) = font_dict_obj.as_dict() else {
            return Ok(fonts);
        };
        for (name, val) in font_dict {
            if let Ok(resolved) = self.resolve(val, 0)
                && let Some(fd) = resolved.as_dict()
            {
                let decoder = self.build_font_decoder(fd)?;
                fonts.insert(name.clone(), decoder);
            }
        }
        Ok(fonts)
    }

    fn build_font_decoder(&mut self, font_dict: &PdfDict) -> Result<FontDecoder, String> {
        let to_unicode = match dict_get(font_dict, b"ToUnicode") {
            Some(obj) => match self.resolve(obj, 0)? {
                PdfObj::Stream { dict, data } => {
                    let decoded = self.decode_stream(&dict, &data)?;
                    Some(ToUnicodeCMap::parse(&decoded))
                }
                _ => None,
            },
            None => None,
        };

        let mut is_identity_cid = false;
        let mut encoding = BaseEncoding::WinAnsi;
        let mut differences: HashMap<u8, String> = HashMap::new();

        if let Some(enc_obj) = dict_get(font_dict, b"Encoding") {
            match self.resolve(enc_obj, 0)? {
                PdfObj::Name(name) => match name.as_slice() {
                    b"WinAnsiEncoding" => encoding = BaseEncoding::WinAnsi,
                    b"MacRomanEncoding" => encoding = BaseEncoding::MacRoman,
                    b"StandardEncoding" => encoding = BaseEncoding::Standard,
                    b"PDFDocEncoding" => encoding = BaseEncoding::PdfDoc,
                    b"Identity-H" | b"Identity-V" => is_identity_cid = true,
                    _ => {}
                },
                PdfObj::Dict(enc_dict) => {
                    if let Some(base) = dict_get_name(&enc_dict, b"BaseEncoding") {
                        encoding = match base {
                            b"MacRomanEncoding" => BaseEncoding::MacRoman,
                            b"StandardEncoding" => BaseEncoding::Standard,
                            b"PDFDocEncoding" => BaseEncoding::PdfDoc,
                            _ => BaseEncoding::WinAnsi,
                        };
                    }
                    if let Some(diff_obj) = dict_get(&enc_dict, b"Differences")
                        && let PdfObj::Array(items) = self.resolve(diff_obj, 0)?
                    {
                        let mut code: u32 = 0;
                        for item in items {
                            match item {
                                PdfObj::Int(n) if n >= 0 => code = n as u32,
                                PdfObj::Name(glyph) => {
                                    if code <= 255
                                        && let Some(ch) = glyph_name_to_str(&glyph)
                                    {
                                        differences.insert(code as u8, ch);
                                    }
                                    code = code.saturating_add(1);
                                }
                                _ => {}
                            }
                        }
                    }
                }
                _ => {}
            }
        }

        Ok(FontDecoder {
            to_unicode,
            encoding,
            differences,
            is_identity_cid,
        })
    }

    fn interpret_content_stream(
        &mut self,
        stream: &[u8],
        resources: &PdfDict,
        fonts: &HashMap<Vec<u8>, FontDecoder>,
        out: &mut String,
        xobj_depth: usize,
    ) -> Result<(), String> {
        let mut p = Parser::new(stream, 0);
        let mut operands: Vec<PdfObj> = Vec::new();
        let mut current_font: Option<Vec<u8>> = None;
        let mut font_stack: Vec<Option<Vec<u8>>> = Vec::new();
        let mut leading: f64 = 0.0;
        let mut tx: f64 = 0.0;
        let mut ty: f64 = 0.0;
        let mut has_pos = false;
        let mut in_text = false;

        loop {
            p.skip_ws_and_comments();
            let Some(b) = p.peek() else {
                break;
            };
            match b {
                b'/' | b'(' | b'<' | b'[' => {
                    if let Ok(obj) = p.parse_obj(0) {
                        operands.push(obj);
                    } else {
                        p.pos += 1;
                    }
                }
                _ => {
                    let tok = p.read_token();
                    if tok.is_empty() {
                        p.pos += 1;
                        continue;
                    }
                    if tok == b"BI" {
                        skip_inline_image(&mut p);
                        operands.clear();
                        continue;
                    }
                    if let Ok(n) = parse_ascii_i64(tok) {
                        operands.push(PdfObj::Int(n));
                        continue;
                    }
                    if let Ok(f) = parse_ascii_f64(tok) {
                        operands.push(PdfObj::Real(f));
                        continue;
                    }
                    match tok {
                        b"true" | b"false" => {
                            operands.push(PdfObj::Bool);
                            continue;
                        }
                        b"null" => {
                            operands.push(PdfObj::Null);
                            continue;
                        }
                        _ => {}
                    }

                    // Operator dispatch
                    match tok {
                        b"q" => {
                            if font_stack.len() < MAX_RECURSION_DEPTH {
                                font_stack.push(current_font.clone());
                            }
                        }
                        b"Q" => {
                            if let Some(saved_font) = font_stack.pop() {
                                current_font = saved_font;
                            }
                        }
                        b"BT" => {
                            in_text = true;
                            tx = 0.0;
                            ty = 0.0;
                        }
                        b"ET" => {
                            in_text = false;
                            if !out.is_empty() && !out.ends_with('\n') && !out.ends_with(' ') {
                                push_text_bounded(out, "\n", self.max_bytes)?;
                            }
                        }
                        b"Tf" => {
                            if operands.len() >= 2
                                && let Some(name) = operands[operands.len() - 2].as_name()
                            {
                                current_font = Some(name.to_vec());
                            }
                        }
                        b"TL" => {
                            if let Some(l) = operands.last().and_then(PdfObj::as_f64) {
                                leading = l;
                            }
                        }
                        b"Td" | b"TD" => {
                            if operands.len() >= 2
                                && let (Some(dx), Some(dy)) = (
                                    operands[operands.len() - 2].as_f64(),
                                    operands[operands.len() - 1].as_f64(),
                                )
                            {
                                if tok == b"TD" {
                                    leading = -dy;
                                }
                                let new_x = tx + dx;
                                let new_y = ty + dy;
                                if in_text && has_pos {
                                    if dy.abs() > 1.0 {
                                        push_line_break(out, self.max_bytes)?;
                                    } else if dx.abs() > 2.0 {
                                        push_space(out, self.max_bytes)?;
                                    }
                                }
                                tx = new_x;
                                ty = new_y;
                                has_pos = true;
                            }
                        }
                        b"Tm" => {
                            if operands.len() >= 6
                                && let (Some(new_x), Some(new_y)) = (
                                    operands[operands.len() - 2].as_f64(),
                                    operands[operands.len() - 1].as_f64(),
                                )
                            {
                                if in_text && has_pos {
                                    if (new_y - ty).abs() > 1.0 {
                                        push_line_break(out, self.max_bytes)?;
                                    } else if (new_x - tx).abs() > 2.0 {
                                        push_space(out, self.max_bytes)?;
                                    }
                                }
                                tx = new_x;
                                ty = new_y;
                                has_pos = true;
                            }
                        }
                        b"T*" => {
                            ty -= leading;
                            if in_text {
                                push_line_break(out, self.max_bytes)?;
                            }
                            has_pos = true;
                        }
                        b"Tj" => {
                            if let Some(PdfObj::Str(bytes)) = operands.last() {
                                let decoded = decode_text_bytes(
                                    bytes,
                                    current_font.as_deref().and_then(|n| fonts.get(n)),
                                );
                                push_text_bounded(out, &decoded, self.max_bytes)?;
                                has_pos = true;
                            }
                        }
                        b"TJ" => {
                            if let Some(PdfObj::Array(arr)) = operands.last() {
                                let decoder = current_font.as_deref().and_then(|n| fonts.get(n));
                                for item in arr {
                                    match item {
                                        PdfObj::Str(bytes) => {
                                            let decoded = decode_text_bytes(bytes, decoder);
                                            push_text_bounded(out, &decoded, self.max_bytes)?;
                                        }
                                        PdfObj::Int(n) if *n <= -150 => {
                                            push_space(out, self.max_bytes)?;
                                        }
                                        PdfObj::Real(f) if *f <= -150.0 => {
                                            push_space(out, self.max_bytes)?;
                                        }
                                        _ => {}
                                    }
                                }
                                has_pos = true;
                            }
                        }
                        b"'" => {
                            ty -= leading;
                            push_line_break(out, self.max_bytes)?;
                            if let Some(PdfObj::Str(bytes)) = operands.last() {
                                let decoded = decode_text_bytes(
                                    bytes,
                                    current_font.as_deref().and_then(|n| fonts.get(n)),
                                );
                                push_text_bounded(out, &decoded, self.max_bytes)?;
                                has_pos = true;
                            }
                        }
                        b"\"" => {
                            ty -= leading;
                            push_line_break(out, self.max_bytes)?;
                            if let Some(PdfObj::Str(bytes)) = operands.last() {
                                let decoded = decode_text_bytes(
                                    bytes,
                                    current_font.as_deref().and_then(|n| fonts.get(n)),
                                );
                                push_text_bounded(out, &decoded, self.max_bytes)?;
                                has_pos = true;
                            }
                        }
                        b"Do" => {
                            if xobj_depth < MAX_XOBJECT_DEPTH
                                && let Some(xobj_name) = operands.last().and_then(PdfObj::as_name)
                            {
                                self.invoke_form_xobject(
                                    xobj_name,
                                    resources,
                                    fonts,
                                    out,
                                    xobj_depth + 1,
                                )?;
                            }
                        }
                        _ => {}
                    }
                    operands.clear();
                }
            }
        }
        Ok(())
    }

    fn invoke_form_xobject(
        &mut self,
        name: &[u8],
        parent_resources: &PdfDict,
        parent_fonts: &HashMap<Vec<u8>, FontDecoder>,
        out: &mut String,
        xobj_depth: usize,
    ) -> Result<(), String> {
        let Some(xobjs_entry) = dict_get(parent_resources, b"XObject") else {
            return Ok(());
        };
        let xobjs_resolved = self.resolve(xobjs_entry, 0)?;
        let Some(xobjs_dict) = xobjs_resolved.as_dict() else {
            return Ok(());
        };
        let Some(target) = dict_get(xobjs_dict, name) else {
            return Ok(());
        };
        let PdfObj::Stream { dict, data } = self.resolve(target, 0)? else {
            return Ok(());
        };
        if dict_get_name(&dict, b"Subtype") != Some(b"Form") {
            return Ok(());
        }
        let form_bytes = self.decode_stream(&dict, &data)?;
        let form_resources = match dict_get(&dict, b"Resources") {
            Some(r) => self
                .resolve(r, 0)?
                .as_dict()
                .cloned()
                .unwrap_or_else(|| parent_resources.clone()),
            None => parent_resources.clone(),
        };
        let mut merged_fonts = parent_fonts.clone();
        merged_fonts.extend(self.load_fonts(&form_resources)?);
        self.interpret_content_stream(&form_bytes, &form_resources, &merged_fonts, out, xobj_depth)
    }
}

struct PageNode {
    dict: PdfDict,
    resources: PdfDict,
}

fn push_text_bounded(out: &mut String, s: &str, max_bytes: usize) -> Result<(), String> {
    if out.len().saturating_add(s.len()) > max_bytes {
        return Err("extracted PDF text exceeds maximum allowed size".to_owned());
    }
    out.push_str(s);
    Ok(())
}

fn push_line_break(out: &mut String, max_bytes: usize) -> Result<(), String> {
    if !out.is_empty() && !out.ends_with('\n') {
        push_text_bounded(out, "\n", max_bytes)?;
    }
    Ok(())
}

fn push_space(out: &mut String, max_bytes: usize) -> Result<(), String> {
    if !out.is_empty() && !out.ends_with(' ') && !out.ends_with('\n') {
        push_text_bounded(out, " ", max_bytes)?;
    }
    Ok(())
}

fn skip_inline_image(p: &mut Parser<'_>) {
    // Advance past `ID` operator, then scan for whitespace + `EI` + whitespace/delimiter/EOF.
    while p.pos < p.data.len() {
        let tok = p.read_token();
        if tok == b"ID" {
            // Single whitespace byte separates ID from image data.
            if p.peek().is_some_and(is_ws) {
                p.pos += 1;
            }
            while p.pos + 2 <= p.data.len() {
                if &p.data[p.pos..p.pos + 2] == b"EI" {
                    let prev_ok = p.pos == 0 || is_ws(p.data[p.pos - 1]);
                    let next_ok = p.pos + 2 == p.data.len()
                        || is_ws(p.data[p.pos + 2])
                        || is_delim(p.data[p.pos + 2]);
                    if prev_ok && next_ok {
                        p.pos += 2;
                        return;
                    }
                }
                p.pos += 1;
            }
            return;
        }
        if tok.is_empty() {
            p.pos += 1;
        }
    }
}

// ---------------------------------------------------------------------------
// XRef Parsing (Classic Table + PDF 1.5+ XRef Stream)
// ---------------------------------------------------------------------------

fn find_startxref(data: &[u8]) -> Result<usize, String> {
    let tail_start = data.len().saturating_sub(4096);
    let pos = rfind_subslice(&data[tail_start..], b"startxref")
        .map(|i| tail_start + i)
        .or_else(|| rfind_subslice(data, b"startxref"))
        .ok_or_else(|| "missing startxref".to_owned())?;
    let mut p = Parser::new(data, pos + b"startxref".len());
    let tok = p.read_token();
    let offset = parse_ascii_i64(tok).map_err(|_| "invalid startxref offset".to_owned())?;
    usize::try_from(offset).map_err(|_| "negative startxref offset".to_owned())
}

fn parse_xref_at(
    data: &[u8],
    offset: usize,
    max_bytes: usize,
    xref: &mut HashMap<u32, XrefEntry>,
) -> Result<PdfDict, String> {
    let mut p = Parser::new(data, offset);
    let saved = p.pos;
    let first = p.read_token();
    if first == b"xref" {
        parse_classic_xref(&mut p, xref)
    } else {
        p.pos = saved;
        let (_, _, obj) = p.parse_indirect_object()?;
        let PdfObj::Stream { dict, data: raw } = obj else {
            return Err("invalid xref table or stream".to_owned());
        };
        if dict_get_name(&dict, b"Type") != Some(b"XRef") {
            return Err("expected /Type /XRef on cross-reference stream".to_owned());
        }
        parse_xref_stream(&dict, &raw, max_bytes, xref)?;
        Ok(dict)
    }
}

fn parse_classic_xref(
    p: &mut Parser<'_>,
    xref: &mut HashMap<u32, XrefEntry>,
) -> Result<PdfDict, String> {
    loop {
        let tok = p.read_token();
        if tok == b"trailer" {
            let obj = p.parse_obj(0)?;
            return obj
                .as_dict()
                .cloned()
                .ok_or_else(|| "trailer is not a dictionary".to_owned());
        }
        if tok.is_empty() {
            return Err("unexpected EOF in xref table".to_owned());
        }
        let first_obj = parse_ascii_i64(tok)
            .ok()
            .and_then(|v| u32::try_from(v).ok())
            .ok_or_else(|| "invalid xref subsection start".to_owned())?;
        let count_tok = p.read_token();
        let count = parse_ascii_i64(count_tok)
            .ok()
            .and_then(|v| u32::try_from(v).ok())
            .ok_or_else(|| "invalid xref subsection count".to_owned())?;
        if count as usize > MAX_XREF_ENTRIES {
            return Err("xref table exceeds maximum entry limit".to_owned());
        }
        for i in 0..count {
            let off_tok = p.read_token();
            let _gen_tok = p.read_token();
            let flag_tok = p.read_token();
            if flag_tok == b"n"
                && let Ok(off) = parse_ascii_i64(off_tok)
                && let Ok(off_usize) = usize::try_from(off)
            {
                let obj_num = first_obj.saturating_add(i);
                xref.entry(obj_num)
                    .or_insert(XrefEntry::Uncompressed { offset: off_usize });
            }
        }
    }
}

fn parse_xref_stream(
    dict: &PdfDict,
    raw: &[u8],
    max_bytes: usize,
    xref: &mut HashMap<u32, XrefEntry>,
) -> Result<(), String> {
    let w_arr = dict_get(dict, b"W")
        .and_then(PdfObj::as_array)
        .ok_or_else(|| "xref stream missing /W".to_owned())?;
    if w_arr.len() != 3 {
        return Err("xref stream /W must have 3 elements".to_owned());
    }
    let w0 = w_arr[0]
        .as_i64()
        .and_then(|v| usize::try_from(v).ok())
        .unwrap_or(0);
    let w1 = w_arr[1]
        .as_i64()
        .and_then(|v| usize::try_from(v).ok())
        .unwrap_or(0);
    let w2 = w_arr[2]
        .as_i64()
        .and_then(|v| usize::try_from(v).ok())
        .unwrap_or(0);
    let entry_size = w0 + w1 + w2;
    if entry_size == 0 || w0 > 8 || w1 > 8 || w2 > 8 {
        return Err("invalid xref stream /W widths".to_owned());
    }

    let size = dict_get_i64(dict, b"Size")
        .and_then(|v| u32::try_from(v).ok())
        .ok_or_else(|| "xref stream missing /Size".to_owned())?;

    let mut ranges: Vec<(u32, u32)> = Vec::new();
    if let Some(index_arr) = dict_get(dict, b"Index").and_then(PdfObj::as_array) {
        for pair in index_arr.as_chunks::<2>().0 {
            let start = pair[0]
                .as_i64()
                .and_then(|v| u32::try_from(v).ok())
                .unwrap_or(0);
            let count = pair[1]
                .as_i64()
                .and_then(|v| u32::try_from(v).ok())
                .unwrap_or(0);
            ranges.push((start, count));
        }
    } else {
        ranges.push((0, size));
    }

    let filters = match dict_get(dict, b"Filter") {
        Some(PdfObj::Name(n)) => vec![n.clone()],
        Some(PdfObj::Array(arr)) => arr
            .iter()
            .filter_map(|o| o.as_name().map(ToOwned::to_owned))
            .collect(),
        _ => Vec::new(),
    };
    let parms = match dict_get(dict, b"DecodeParms") {
        Some(PdfObj::Dict(d)) => vec![Some(d.clone())],
        Some(PdfObj::Array(arr)) => arr.iter().map(|o| o.as_dict().cloned()).collect(),
        _ => Vec::new(),
    };
    let decoded = decode_stream_with_filters(raw, &filters, &parms, max_bytes)?;

    let mut pos = 0;
    let mut total_entries = 0usize;
    for (start, count) in ranges {
        for i in 0..count {
            total_entries += 1;
            if total_entries > MAX_XREF_ENTRIES {
                return Err("xref stream exceeds maximum entry limit".to_owned());
            }
            if pos + entry_size > decoded.len() {
                break;
            }
            let f0 = if w0 == 0 {
                1
            } else {
                read_be_uint(&decoded[pos..pos + w0])
            };
            let f1 = read_be_uint(&decoded[pos + w0..pos + w0 + w1]);
            let f2 = read_be_uint(&decoded[pos + w0 + w1..pos + entry_size]);
            pos += entry_size;

            let obj_num = start.saturating_add(i);
            match f0 {
                1 => {
                    xref.entry(obj_num).or_insert(XrefEntry::Uncompressed {
                        offset: f1 as usize,
                    });
                }
                2 => {
                    xref.entry(obj_num).or_insert(XrefEntry::Compressed {
                        objstm: f1 as u32,
                        index: f2 as usize,
                    });
                }
                _ => {}
            }
        }
    }
    Ok(())
}

fn read_be_uint(bytes: &[u8]) -> u64 {
    let mut val = 0u64;
    for &b in bytes {
        val = (val << 8) | b as u64;
    }
    val
}

// ---------------------------------------------------------------------------
// Stream Filters & Predictors
// ---------------------------------------------------------------------------

fn decode_stream_with_filters(
    raw: &[u8],
    filters: &[Vec<u8>],
    parms: &[Option<PdfDict>],
    max_bytes: usize,
) -> Result<Vec<u8>, String> {
    if filters.is_empty() {
        if raw.len() > max_bytes {
            return Err("stream exceeds maximum allowed size".to_owned());
        }
        return Ok(raw.to_vec());
    }
    let mut buf = raw.to_vec();
    for (idx, filter) in filters.iter().enumerate() {
        let parm = parms.get(idx).and_then(Option::as_ref);
        buf = match filter.as_slice() {
            b"FlateDecode" | b"Fl" => {
                let inflated = flate_decode(&buf, max_bytes)?;
                if let Some(d) = parm {
                    apply_predictor(&inflated, d, max_bytes)?
                } else {
                    inflated
                }
            }
            b"ASCIIHexDecode" | b"AHx" => ascii_hex_decode(&buf, max_bytes)?,
            b"ASCII85Decode" | b"A85" => ascii85_decode(&buf, max_bytes)?,
            b"RunLengthDecode" | b"RL" => run_length_decode(&buf, max_bytes)?,
            _ => {
                // Unknown filter (e.g. DCTDecode/JPXDecode for images): return empty so we don't
                // crash on image streams if ever touched.
                return Ok(Vec::new());
            }
        };
    }
    Ok(buf)
}

fn flate_decode(input: &[u8], max_bytes: usize) -> Result<Vec<u8>, String> {
    let limit = max_bytes.saturating_add(1) as u64;
    let mut out = Vec::new();
    let res = flate2::read::ZlibDecoder::new(input)
        .take(limit)
        .read_to_end(&mut out);
    if res.is_err() && out.is_empty() {
        // Fallback for non-compliant PDFs with raw deflate stream (no zlib header).
        out.clear();
        flate2::read::DeflateDecoder::new(input)
            .take(limit)
            .read_to_end(&mut out)
            .map_err(|e| format!("FlateDecode error: {e}"))?;
    }
    if out.len() > max_bytes {
        return Err("inflated stream exceeds maximum allowed size".to_owned());
    }
    Ok(out)
}

fn apply_predictor(data: &[u8], parms: &PdfDict, max_bytes: usize) -> Result<Vec<u8>, String> {
    let predictor = dict_get_i64(parms, b"Predictor").unwrap_or(1);
    if predictor <= 1 {
        return Ok(data.to_vec());
    }
    let colors = dict_get_i64(parms, b"Colors").unwrap_or(1).max(1) as usize;
    let bpc = dict_get_i64(parms, b"BitsPerComponent").unwrap_or(8).max(1) as usize;
    let columns = dict_get_i64(parms, b"Columns").unwrap_or(1).max(1) as usize;
    let bpp = (colors * bpc).div_ceil(8).max(1);
    let row_bytes = (columns * colors * bpc).div_ceil(8);
    if row_bytes == 0 {
        return Ok(Vec::new());
    }

    if predictor == 2 {
        // TIFF Predictor 2 (horizontal differencing, 8-bit)
        let mut out = data.to_vec();
        for row in out.chunks_mut(row_bytes) {
            for i in bpp..row.len() {
                row[i] = row[i].wrapping_add(row[i - bpp]);
            }
        }
        return Ok(out);
    }

    if (10..=15).contains(&predictor) {
        let stride = row_bytes + 1;
        let mut out = Vec::with_capacity(data.len());
        let mut prev_row = vec![0u8; row_bytes];
        let mut cur_row = vec![0u8; row_bytes];

        for chunk in data.chunks(stride) {
            if chunk.len() < 2 {
                break;
            }
            let filter = chunk[0];
            let src = &chunk[1..];
            let len = src.len().min(row_bytes);
            cur_row[..len].fill(0);
            for i in 0..len {
                let raw = src[i];
                let left = if i >= bpp { cur_row[i - bpp] } else { 0 };
                let up = prev_row[i];
                let up_left = if i >= bpp { prev_row[i - bpp] } else { 0 };
                cur_row[i] = match filter {
                    0 => raw,
                    1 => raw.wrapping_add(left),
                    2 => raw.wrapping_add(up),
                    3 => raw.wrapping_add(((left as u16 + up as u16) / 2) as u8),
                    4 => raw.wrapping_add(paeth(left, up, up_left)),
                    _ => raw,
                };
            }
            if out.len().saturating_add(len) > max_bytes {
                return Err("predicted stream exceeds maximum allowed size".to_owned());
            }
            out.extend_from_slice(&cur_row[..len]);
            prev_row[..len].copy_from_slice(&cur_row[..len]);
        }
        return Ok(out);
    }

    Ok(data.to_vec())
}

fn paeth(a: u8, b: u8, c: u8) -> u8 {
    let a = a as i32;
    let b = b as i32;
    let c = c as i32;
    let p = a + b - c;
    let pa = (p - a).abs();
    let pb = (p - b).abs();
    let pc = (p - c).abs();
    if pa <= pb && pa <= pc {
        a as u8
    } else if pb <= pc {
        b as u8
    } else {
        c as u8
    }
}

fn ascii_hex_decode(input: &[u8], max_bytes: usize) -> Result<Vec<u8>, String> {
    let mut out = Vec::new();
    let mut hi: Option<u8> = None;
    for &b in input {
        if b == b'>' {
            break;
        }
        if is_ws(b) {
            continue;
        }
        let Some(nibble) = hex_val(b) else {
            return Err("invalid ASCIIHexDecode byte".to_owned());
        };
        if let Some(h) = hi.take() {
            if out.len() >= max_bytes {
                return Err("ASCIIHexDecode stream exceeds maximum allowed size".to_owned());
            }
            out.push((h << 4) | nibble);
        } else {
            hi = Some(nibble);
        }
    }
    if let Some(h) = hi {
        if out.len() >= max_bytes {
            return Err("ASCIIHexDecode stream exceeds maximum allowed size".to_owned());
        }
        out.push(h << 4);
    }
    Ok(out)
}

fn ascii85_decode(input: &[u8], max_bytes: usize) -> Result<Vec<u8>, String> {
    let mut out = Vec::new();
    let mut group = [0u32; 5];
    let mut count = 0usize;
    let mut i = 0usize;
    while i < input.len() {
        let b = input[i];
        i += 1;
        if is_ws(b) {
            continue;
        }
        if b == b'~' {
            break;
        }
        if b == b'z' && count == 0 {
            if out.len().saturating_add(4) > max_bytes {
                return Err("ASCII85Decode stream exceeds maximum allowed size".to_owned());
            }
            out.extend_from_slice(&[0, 0, 0, 0]);
            continue;
        }
        if !(b'!'..=b'u').contains(&b) {
            return Err("invalid ASCII85Decode byte".to_owned());
        }
        group[count] = (b - b'!') as u32;
        count += 1;
        if count == 5 {
            let val = group[0] * 52_200_625
                + group[1] * 614_125
                + group[2] * 7_225
                + group[3] * 85
                + group[4];
            if out.len().saturating_add(4) > max_bytes {
                return Err("ASCII85Decode stream exceeds maximum allowed size".to_owned());
            }
            out.extend_from_slice(&val.to_be_bytes());
            count = 0;
        }
    }
    if count > 1 {
        for slot in &mut group[count..5] {
            *slot = 84;
        }
        let val = group[0] * 52_200_625
            + group[1] * 614_125
            + group[2] * 7_225
            + group[3] * 85
            + group[4];
        let bytes = val.to_be_bytes();
        let emit = count - 1;
        if out.len().saturating_add(emit) > max_bytes {
            return Err("ASCII85Decode stream exceeds maximum allowed size".to_owned());
        }
        out.extend_from_slice(&bytes[..emit]);
    }
    Ok(out)
}

fn run_length_decode(input: &[u8], max_bytes: usize) -> Result<Vec<u8>, String> {
    let mut out = Vec::new();
    let mut i = 0;
    while i < input.len() {
        let len = input[i];
        i += 1;
        if len == 128 {
            break;
        }
        if len < 128 {
            let count = (len as usize) + 1;
            let end = (i + count).min(input.len());
            if out.len().saturating_add(end - i) > max_bytes {
                return Err("RunLengthDecode stream exceeds maximum allowed size".to_owned());
            }
            out.extend_from_slice(&input[i..end]);
            i = end;
        } else if i < input.len() {
            let count = 257 - (len as usize);
            let byte = input[i];
            i += 1;
            if out.len().saturating_add(count) > max_bytes {
                return Err("RunLengthDecode stream exceeds maximum allowed size".to_owned());
            }
            out.resize(out.len() + count, byte);
        }
    }
    Ok(out)
}

// ---------------------------------------------------------------------------
// Font Decoders, ToUnicode CMaps, and Single-Byte Encodings
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy)]
enum BaseEncoding {
    WinAnsi,
    MacRoman,
    Standard,
    PdfDoc,
}

#[derive(Debug, Clone)]
struct FontDecoder {
    to_unicode: Option<ToUnicodeCMap>,
    encoding: BaseEncoding,
    differences: HashMap<u8, String>,
    is_identity_cid: bool,
}

#[derive(Debug, Clone)]
struct CodeSpaceRange {
    len: usize,
    lo: u32,
    hi: u32,
}

#[derive(Debug, Clone, Default)]
struct ToUnicodeCMap {
    codespaces: Vec<CodeSpaceRange>,
    /// Keyed by `(byte_len, code)`.
    map: BTreeMap<(usize, u32), String>,
}

impl ToUnicodeCMap {
    fn parse(bytes: &[u8]) -> Self {
        let mut cmap = Self::default();
        let mut p = Parser::new(bytes, 0);
        let mut mode = CMapSection::None;

        loop {
            p.skip_ws_and_comments();
            let Some(b) = p.peek() else {
                break;
            };
            match mode {
                CMapSection::None => {
                    if b == b'<' || b == b'[' || b == b'(' || b == b'/' {
                        let _ = p.parse_obj(0);
                    } else {
                        let tok = p.read_token();
                        if tok.is_empty() {
                            p.pos += 1;
                            continue;
                        }
                        match tok {
                            b"begincodespacerange" => mode = CMapSection::CodeSpace,
                            b"beginbfchar" => mode = CMapSection::BfChar,
                            b"beginbfrange" => mode = CMapSection::BfRange,
                            _ => {}
                        }
                    }
                }
                CMapSection::CodeSpace => {
                    if b != b'<' {
                        let tok = p.read_token();
                        if tok == b"endcodespacerange" || tok.is_empty() {
                            mode = CMapSection::None;
                        }
                        continue;
                    }
                    let Ok(PdfObj::Str(lo_bytes)) = p.parse_hex_string() else {
                        mode = CMapSection::None;
                        continue;
                    };
                    p.skip_ws_and_comments();
                    let Ok(PdfObj::Str(hi_bytes)) = p.parse_hex_string() else {
                        mode = CMapSection::None;
                        continue;
                    };
                    if !lo_bytes.is_empty()
                        && lo_bytes.len() == hi_bytes.len()
                        && lo_bytes.len() <= 4
                    {
                        cmap.codespaces.push(CodeSpaceRange {
                            len: lo_bytes.len(),
                            lo: read_be_uint(&lo_bytes) as u32,
                            hi: read_be_uint(&hi_bytes) as u32,
                        });
                    }
                }
                CMapSection::BfChar => {
                    if b != b'<' {
                        let tok = p.read_token();
                        if tok == b"endbfchar" || tok.is_empty() {
                            mode = CMapSection::None;
                        }
                        continue;
                    }
                    let Ok(PdfObj::Str(src)) = p.parse_hex_string() else {
                        mode = CMapSection::None;
                        continue;
                    };
                    p.skip_ws_and_comments();
                    let Ok(PdfObj::Str(dst)) = p.parse_hex_string() else {
                        mode = CMapSection::None;
                        continue;
                    };
                    if !src.is_empty() && src.len() <= 4 {
                        let code = read_be_uint(&src) as u32;
                        cmap.map.insert((src.len(), code), decode_utf16be(&dst));
                    }
                }
                CMapSection::BfRange => {
                    if b != b'<' {
                        let tok = p.read_token();
                        if tok == b"endbfrange" || tok.is_empty() {
                            mode = CMapSection::None;
                        }
                        continue;
                    }
                    let Ok(PdfObj::Str(lo_bytes)) = p.parse_hex_string() else {
                        mode = CMapSection::None;
                        continue;
                    };
                    p.skip_ws_and_comments();
                    let Ok(PdfObj::Str(hi_bytes)) = p.parse_hex_string() else {
                        mode = CMapSection::None;
                        continue;
                    };
                    p.skip_ws_and_comments();
                    if lo_bytes.is_empty() || lo_bytes.len() != hi_bytes.len() || lo_bytes.len() > 4
                    {
                        let _ = p.parse_obj(0);
                        continue;
                    }
                    let len = lo_bytes.len();
                    let lo = read_be_uint(&lo_bytes) as u32;
                    let hi = read_be_uint(&hi_bytes) as u32;
                    // Guard against huge malicious bfrange spans.
                    let span = hi.saturating_sub(lo).min(65_535);
                    match p.peek() {
                        Some(b'<') => {
                            if let Ok(PdfObj::Str(mut dst)) = p.parse_hex_string() {
                                for offset in 0..=span {
                                    cmap.map.insert((len, lo + offset), decode_utf16be(&dst));
                                    increment_utf16be_bytes(&mut dst);
                                }
                            }
                        }
                        Some(b'[') => {
                            if let Ok(PdfObj::Array(arr)) = p.parse_array(0) {
                                for (offset, item) in arr.into_iter().enumerate() {
                                    if offset as u32 > span {
                                        break;
                                    }
                                    if let PdfObj::Str(dst) = item {
                                        cmap.map.insert(
                                            (len, lo + offset as u32),
                                            decode_utf16be(&dst),
                                        );
                                    }
                                }
                            }
                        }
                        _ => {
                            let _ = p.parse_obj(0);
                        }
                    }
                }
            }
        }
        cmap
    }

    fn decode(&self, bytes: &[u8]) -> String {
        let mut out = String::new();
        let mut i = 0;
        while i < bytes.len() {
            let mut matched = false;
            if !self.codespaces.is_empty() {
                for cs in &self.codespaces {
                    if i + cs.len <= bytes.len() {
                        let code = read_be_uint(&bytes[i..i + cs.len]) as u32;
                        if code >= cs.lo && code <= cs.hi {
                            if let Some(s) = self.map.get(&(cs.len, code)) {
                                out.push_str(s);
                            } else if let Some(ch) = char::from_u32(code)
                                && !ch.is_control()
                            {
                                out.push(ch);
                            }
                            i += cs.len;
                            matched = true;
                            break;
                        }
                    }
                }
            }
            if !matched {
                // Try 2-byte then 1-byte direct lookup if codespace didn't match.
                if i + 2 <= bytes.len() {
                    let code2 = u16::from_be_bytes([bytes[i], bytes[i + 1]]) as u32;
                    if let Some(s) = self.map.get(&(2, code2)) {
                        out.push_str(s);
                        i += 2;
                        continue;
                    }
                }
                let code1 = bytes[i] as u32;
                if let Some(s) = self.map.get(&(1, code1)) {
                    out.push_str(s);
                } else {
                    out.push(decode_winansi_byte(bytes[i]));
                }
                i += 1;
            }
        }
        out
    }
}

#[derive(Clone, Copy)]
enum CMapSection {
    None,
    CodeSpace,
    BfChar,
    BfRange,
}

fn increment_utf16be_bytes(bytes: &mut [u8]) {
    let len = bytes.len();
    if len >= 2 {
        let last = u16::from_be_bytes([bytes[len - 2], bytes[len - 1]]).wrapping_add(1);
        let [hi, lo] = last.to_be_bytes();
        bytes[len - 2] = hi;
        bytes[len - 1] = lo;
    } else if len == 1 {
        bytes[0] = bytes[0].wrapping_add(1);
    }
}

fn decode_utf16be(bytes: &[u8]) -> String {
    let slice = if bytes.starts_with(&[0xFE, 0xFF]) {
        &bytes[2..]
    } else {
        bytes
    };
    if slice.len() == 1 {
        return char::from(slice[0]).to_string();
    }
    let units: Vec<u16> = slice
        .as_chunks::<2>()
        .0
        .iter()
        .map(|&c| u16::from_be_bytes(c))
        .collect();
    char::decode_utf16(units)
        .map(|r| r.unwrap_or('\u{FFFD}'))
        .filter(|&c| c != '\0')
        .collect()
}

fn decode_text_bytes(bytes: &[u8], font: Option<&FontDecoder>) -> String {
    if bytes.is_empty() {
        return String::new();
    }
    if let Some(f) = font {
        if let Some(cmap) = &f.to_unicode {
            return cmap.decode(bytes);
        }
        if bytes.starts_with(&[0xFE, 0xFF]) {
            return decode_utf16be(bytes);
        }
        if f.is_identity_cid && bytes.len().is_multiple_of(2) {
            return decode_utf16be(bytes);
        }
        let mut out = String::with_capacity(bytes.len());
        for &b in bytes {
            if let Some(diff) = f.differences.get(&b) {
                out.push_str(diff);
            } else {
                let ch = match f.encoding {
                    BaseEncoding::WinAnsi => decode_winansi_byte(b),
                    BaseEncoding::MacRoman => decode_macroman_byte(b),
                    BaseEncoding::Standard => decode_standard_byte(b),
                    BaseEncoding::PdfDoc => decode_pdfdoc_byte(b),
                };
                if ch != '\0' {
                    out.push(ch);
                }
            }
        }
        return out;
    }
    if bytes.starts_with(&[0xFE, 0xFF]) {
        return decode_utf16be(bytes);
    }
    bytes
        .iter()
        .map(|&b| decode_winansi_byte(b))
        .filter(|&c| c != '\0')
        .collect()
}

// ---------------------------------------------------------------------------
// Single-Byte Encoding Tables (0x80..=0xFF)
// ---------------------------------------------------------------------------

fn decode_winansi_byte(b: u8) -> char {
    if b < 0x80 {
        return b as char;
    }
    // Windows-1252 (WinAnsiEncoding) 0x80..=0x9F; 0xA0..=0xFF matches Unicode U+00A0..=U+00FF.
    const WIN1252_80_9F: [char; 32] = [
        '\u{20AC}', '\u{0081}', '\u{201A}', '\u{0192}', '\u{201E}', '\u{2026}', '\u{2020}',
        '\u{2021}', '\u{02C6}', '\u{2030}', '\u{0160}', '\u{2039}', '\u{0152}', '\u{008D}',
        '\u{017D}', '\u{008F}', '\u{0090}', '\u{2018}', '\u{2019}', '\u{201C}', '\u{201D}',
        '\u{2022}', '\u{2013}', '\u{2014}', '\u{02DC}', '\u{2122}', '\u{0161}', '\u{203A}',
        '\u{0153}', '\u{009D}', '\u{017E}', '\u{0178}',
    ];
    if b < 0xA0 {
        WIN1252_80_9F[(b - 0x80) as usize]
    } else {
        b as char
    }
}

fn decode_pdfdoc_byte(b: u8) -> char {
    if b < 0x80 {
        return b as char;
    }
    // PDFDocEncoding 0x80..=0x9F; 0xA0..=0xFF matches Unicode except 0xA0 = Euro.
    const PDFDOC_80_9F: [char; 32] = [
        '\u{2022}', '\u{2020}', '\u{2021}', '\u{2026}', '\u{2014}', '\u{2013}', '\u{0192}',
        '\u{2044}', '\u{2039}', '\u{203A}', '\u{2212}', '\u{2030}', '\u{201E}', '\u{201C}',
        '\u{201D}', '\u{2018}', '\u{2019}', '\u{201A}', '\u{2122}', '\u{FB01}', '\u{FB02}',
        '\u{0141}', '\u{0152}', '\u{0160}', '\u{0178}', '\u{017D}', '\u{0131}', '\u{0142}',
        '\u{0153}', '\u{0161}', '\u{017E}', '\u{FFFD}',
    ];
    if b < 0xA0 {
        PDFDOC_80_9F[(b - 0x80) as usize]
    } else if b == 0xA0 {
        '\u{20AC}'
    } else {
        b as char
    }
}

fn decode_macroman_byte(b: u8) -> char {
    if b < 0x80 {
        return b as char;
    }
    const MACROMAN_80_FF: [char; 128] = [
        '\u{00C4}', '\u{00C5}', '\u{00C7}', '\u{00C9}', '\u{00D1}', '\u{00D6}', '\u{00DC}',
        '\u{00E1}', '\u{00E0}', '\u{00E2}', '\u{00E4}', '\u{00E3}', '\u{00E5}', '\u{00E7}',
        '\u{00E9}', '\u{00E8}', '\u{00EA}', '\u{00EB}', '\u{00ED}', '\u{00EC}', '\u{00EE}',
        '\u{00EF}', '\u{00F1}', '\u{00F3}', '\u{00F2}', '\u{00F4}', '\u{00F6}', '\u{00F5}',
        '\u{00FA}', '\u{00F9}', '\u{00FB}', '\u{00FC}', '\u{2020}', '\u{00B0}', '\u{00A2}',
        '\u{00A3}', '\u{00A7}', '\u{2022}', '\u{00B6}', '\u{00DF}', '\u{00AE}', '\u{00A9}',
        '\u{2122}', '\u{00B4}', '\u{00A8}', '\u{2260}', '\u{00C6}', '\u{00D8}', '\u{221E}',
        '\u{00B1}', '\u{2264}', '\u{2265}', '\u{00A5}', '\u{00B5}', '\u{2202}', '\u{2211}',
        '\u{220F}', '\u{03C0}', '\u{222B}', '\u{00AA}', '\u{00BA}', '\u{03A9}', '\u{00E6}',
        '\u{00F8}', '\u{00BF}', '\u{00A1}', '\u{00AC}', '\u{221A}', '\u{0192}', '\u{2248}',
        '\u{2206}', '\u{00AB}', '\u{00BB}', '\u{2026}', '\u{00A0}', '\u{00C0}', '\u{00C3}',
        '\u{00D5}', '\u{0152}', '\u{0153}', '\u{2013}', '\u{2014}', '\u{201C}', '\u{201D}',
        '\u{2018}', '\u{2019}', '\u{00F7}', '\u{25CA}', '\u{00FF}', '\u{0178}', '\u{2044}',
        '\u{20AC}', '\u{2039}', '\u{203A}', '\u{FB01}', '\u{FB02}', '\u{2021}', '\u{00B7}',
        '\u{201A}', '\u{201E}', '\u{2030}', '\u{00C2}', '\u{00CA}', '\u{00C1}', '\u{00CB}',
        '\u{00C8}', '\u{00CD}', '\u{00CE}', '\u{00CF}', '\u{00CC}', '\u{00D3}', '\u{00D4}',
        '\u{F8FF}', '\u{00D2}', '\u{00DA}', '\u{00DB}', '\u{00D9}', '\u{0131}', '\u{02C6}',
        '\u{02DC}', '\u{00AF}', '\u{02D8}', '\u{02D9}', '\u{02DA}', '\u{00B8}', '\u{02DD}',
        '\u{02DB}', '\u{02C7}',
    ];
    MACROMAN_80_FF[(b - 0x80) as usize]
}

fn decode_standard_byte(b: u8) -> char {
    match b {
        0x27 => '\u{2019}',
        0x60 => '\u{2018}',
        0xA1 => '\u{00A1}',
        0xA2 => '\u{00A2}',
        0xA3 => '\u{00A3}',
        0xA4 => '\u{2044}',
        0xA5 => '\u{00A5}',
        0xA6 => '\u{0192}',
        0xA7 => '\u{00A7}',
        0xA8 => '\u{00A4}',
        0xA9 => '\'',
        0xAA => '\u{201C}',
        0xAB => '\u{00AB}',
        0xAC => '\u{2039}',
        0xAD => '\u{203A}',
        0xAE => '\u{FB01}',
        0xAF => '\u{FB02}',
        0xB1 => '\u{2013}',
        0xB2 => '\u{2020}',
        0xB3 => '\u{2021}',
        0xB4 => '\u{00B7}',
        0xB6 => '\u{00B6}',
        0xB7 => '\u{2022}',
        0xB8 => '\u{201A}',
        0xB9 => '\u{201E}',
        0xBA => '\u{201D}',
        0xBB => '\u{00BB}',
        0xBC => '\u{2026}',
        0xBD => '\u{2030}',
        0xBF => '\u{00BF}',
        0xD0 => '\u{2014}',
        0xE1 => '\u{00C6}',
        0xE3 => '\u{00AA}',
        0xE8 => '\u{0141}',
        0xE9 => '\u{00D8}',
        0xEA => '\u{0152}',
        0xEB => '\u{00BA}',
        0xF1 => '\u{00E6}',
        0xF5 => '\u{0131}',
        0xF8 => '\u{0142}',
        0xF9 => '\u{00F8}',
        0xFA => '\u{0153}',
        0xFB => '\u{00DF}',
        _ => decode_winansi_byte(b),
    }
}

/// Map common Adobe Glyph List names (Latin, Spanish diacritics, punctuation, ligatures,
/// `uniXXXX` / `uXXXXX`) to Unicode strings for `/Differences` arrays.
fn glyph_name_to_str(name: &[u8]) -> Option<String> {
    let s = std::str::from_utf8(name).ok()?;
    let base = s.split('.').next().unwrap_or(s);
    if base.len() == 1 {
        return Some(base.to_owned());
    }
    if let Some(hex) = base.strip_prefix("uni")
        && hex.len() >= 4
        && hex.len().is_multiple_of(4)
    {
        let mut out = String::new();
        for chunk in hex.as_bytes().as_chunks::<4>().0 {
            let h = std::str::from_utf8(chunk).ok()?;
            let code = u32::from_str_radix(h, 16).ok()?;
            out.push(char::from_u32(code)?);
        }
        return Some(out);
    }
    if let Some(hex) = base.strip_prefix('u')
        && (4..=6).contains(&hex.len())
        && hex.bytes().all(|b| b.is_ascii_hexdigit())
        && let Ok(code) = u32::from_str_radix(hex, 16)
        && let Some(ch) = char::from_u32(code)
    {
        return Some(ch.to_string());
    }
    let mapped = match base {
        "space" | "nbspace" => " ",
        "exclam" => "!",
        "quotedbl" => "\"",
        "numbersign" => "#",
        "dollar" => "$",
        "percent" => "%",
        "ampersand" => "&",
        "quotesingle" => "'",
        "parenleft" => "(",
        "parenright" => ")",
        "asterisk" => "*",
        "plus" => "+",
        "comma" => ",",
        "hyphen" | "minus" | "sfthyphen" => "-",
        "period" => ".",
        "slash" => "/",
        "zero" => "0",
        "one" => "1",
        "two" => "2",
        "three" => "3",
        "four" => "4",
        "five" => "5",
        "six" => "6",
        "seven" => "7",
        "eight" => "8",
        "nine" => "9",
        "colon" => ":",
        "semicolon" => ";",
        "less" => "<",
        "equal" => "=",
        "greater" => ">",
        "question" => "?",
        "at" => "@",
        "bracketleft" => "[",
        "backslash" => "\\",
        "bracketright" => "]",
        "asciicircum" => "^",
        "underscore" => "_",
        "grave" => "`",
        "braceleft" => "{",
        "bar" => "|",
        "braceright" => "}",
        "asciitilde" => "~",
        // Spanish & Western European Latin letters
        "Agrave" => "À",
        "Aacute" => "Á",
        "Acircumflex" => "Â",
        "Atilde" => "Ã",
        "Adieresis" => "Ä",
        "Aring" => "Å",
        "AE" => "Æ",
        "Ccedilla" => "Ç",
        "Egrave" => "È",
        "Eacute" => "É",
        "Ecircumflex" => "Ê",
        "Edieresis" => "Ë",
        "Igrave" => "Ì",
        "Iacute" => "Í",
        "Icircumflex" => "Î",
        "Idieresis" => "Ï",
        "Ntilde" => "Ñ",
        "Ograve" => "Ò",
        "Oacute" => "Ó",
        "Ocircumflex" => "Ô",
        "Otilde" => "Õ",
        "Odieresis" => "Ö",
        "Oslash" => "Ø",
        "Ugrave" => "Ù",
        "Uacute" => "Ú",
        "Ucircumflex" => "Û",
        "Udieresis" => "Ü",
        "Yacute" => "Ý",
        "agrave" => "à",
        "aacute" => "á",
        "acircumflex" => "â",
        "atilde" => "ã",
        "adieresis" => "ä",
        "aring" => "å",
        "ae" => "æ",
        "ccedilla" => "ç",
        "egrave" => "è",
        "eacute" => "é",
        "ecircumflex" => "ê",
        "edieresis" => "ë",
        "igrave" => "ì",
        "iacute" => "í",
        "icircumflex" => "î",
        "idieresis" => "ï",
        "ntilde" => "ñ",
        "ograve" => "ò",
        "oacute" => "ó",
        "ocircumflex" => "ô",
        "otilde" => "õ",
        "odieresis" => "ö",
        "oslash" => "ø",
        "ugrave" => "ù",
        "uacute" => "ú",
        "ucircumflex" => "û",
        "udieresis" => "ü",
        "yacute" => "ý",
        "ydieresis" => "ÿ",
        "germandbls" => "ß",
        // Punctuation & symbols
        "exclamdown" => "¡",
        "questiondown" => "¿",
        "guillemotleft" => "«",
        "guillemotright" => "»",
        "ordfeminine" => "ª",
        "ordmasculine" => "º",
        "degree" => "°",
        "Euro" => "€",
        "sterling" => "£",
        "yen" => "¥",
        "cent" => "¢",
        "section" => "§",
        "copyright" => "©",
        "registered" => "®",
        "trademark" => "™",
        "plusminus" => "±",
        "periodcentered" => "·",
        "bullet" => "•",
        "endash" => "–",
        "emdash" => "—",
        "ellipsis" => "…",
        "quoteleft" => "‘",
        "quoteright" => "’",
        "quotedblleft" => "“",
        "quotedblright" => "”",
        "quotesinglbase" => "‚",
        "quotedblbase" => "„",
        // Ligatures
        "fi" => "fi",
        "fl" => "fl",
        "ff" => "ff",
        "ffi" => "ffi",
        "ffl" => "ffl",
        _ => return None,
    };
    Some(mapped.to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn flate_compress(data: &[u8]) -> Vec<u8> {
        let mut enc = flate2::write::ZlibEncoder::new(Vec::new(), flate2::Compression::default());
        enc.write_all(data).unwrap();
        enc.finish().unwrap()
    }

    /// Assemble a valid classic-xref PDF from `(obj_num, body)` pairs and a trailer body.
    fn build_classic_pdf(
        version: &str,
        objects: &[(u32, Vec<u8>)],
        trailer_extra: &str,
    ) -> Vec<u8> {
        let mut pdf = Vec::new();
        pdf.extend_from_slice(format!("%PDF-{version}\n").as_bytes());
        let max_num = objects.iter().map(|(n, _)| *n).max().unwrap_or(0);
        let mut offsets = vec![0usize; (max_num + 1) as usize];
        for (num, body) in objects {
            offsets[*num as usize] = pdf.len();
            pdf.extend_from_slice(format!("{num} 0 obj\n").as_bytes());
            pdf.extend_from_slice(body);
            pdf.extend_from_slice(b"\nendobj\n");
        }
        let xref_offset = pdf.len();
        pdf.extend_from_slice(format!("xref\n0 {}\n", max_num + 1).as_bytes());
        pdf.extend_from_slice(b"0000000000 65535 f \n");
        for off in &offsets[1..] {
            if *off == 0 {
                pdf.extend_from_slice(b"0000000000 65535 f \n");
            } else {
                pdf.extend_from_slice(format!("{off:010} 00000 n \n").as_bytes());
            }
        }
        pdf.extend_from_slice(
            format!(
                "trailer\n<< /Size {} /Root 1 0 R {trailer_extra} >>\nstartxref\n{xref_offset}\n%%EOF\n",
                max_num + 1
            )
            .as_bytes(),
        );
        pdf
    }

    #[test]
    fn extracts_flate_stream_and_winansi_spanish_diacritics() {
        // WinAnsi bytes: Formación académica, Español, Bilingüe, ¡Hola! ¿Qué tal?
        let mut content = Vec::new();
        content
            .extend_from_slice(b"BT /F1 12 Tf 50 750 Td 14 TL (Formaci\xf3n acad\xe9mica) Tj T* ");
        content.extend_from_slice(b"(Espa\xf1ol y Biling\xfce) Tj T* ");
        content.extend_from_slice(b"(\xa1Hola! \xbfQu\xe9 tal?) Tj ET");
        let compressed = flate_compress(&content);
        let mut stream_obj = format!(
            "<< /Filter /FlateDecode /Length {} >>\nstream\n",
            compressed.len()
        )
        .into_bytes();
        stream_obj.extend_from_slice(&compressed);
        stream_obj.extend_from_slice(b"\nendstream");

        let pdf = build_classic_pdf(
            "1.7",
            &[
                (1, b"<< /Type /Catalog /Pages 2 0 R >>".to_vec()),
                (2, b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>".to_vec()),
                (
                    3,
                    b"<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>".to_vec(),
                ),
                (
                    4,
                    b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>".to_vec(),
                ),
                (5, stream_obj),
            ],
            "",
        );

        let text = extract_text(&pdf, 1024 * 1024).unwrap();
        assert!(text.contains("Formación académica"), "{text}");
        assert!(text.contains("Español y Bilingüe"), "{text}");
        assert!(text.contains("¡Hola! ¿Qué tal?"), "{text}");
    }

    #[test]
    fn extracts_pdf_2_0_tounicode_cmap_with_bfchar_and_bfrange() {
        let cmap = b"/CIDInit /ProcSet findresource begin\n\
            12 dict begin begincmap\n\
            1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n\
            3 beginbfchar\n\
            <0001> <00F1>\n\
            <0002> <00E9>\n\
            <0003> <00660069>\n\
            endbfchar\n\
            2 beginbfrange\n\
            <0010> <0012> <0041>\n\
            <0020> <0022> [<00C1> <00D1> <00DC>]\n\
            endbfrange\n\
            endcmap end end";
        let cmap_stream = format!(
            "<< /Length {} >>\nstream\n{}\nendstream",
            cmap.len(),
            std::str::from_utf8(cmap).unwrap()
        );
        // <0001><0002><0003> -> "ñéfi"; <0010><0011><0012> -> "ABC"; <0020><0021><0022> -> "ÁÑÜ"
        let content =
            b"BT /F1 11 Tf [<000100020003> -250 <001000110012> -200 <002000210022>] TJ ET";
        let content_stream = format!(
            "<< /Length {} >>\nstream\n{}\nendstream",
            content.len(),
            std::str::from_utf8(content).unwrap()
        );

        let pdf = build_classic_pdf(
            "2.0",
            &[
                (1, b"<< /Type /Catalog /Pages 2 0 R >>".to_vec()),
                (2, b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>".to_vec()),
                (
                    3,
                    b"<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /Contents 6 0 R >>".to_vec(),
                ),
                (
                    4,
                    b"<< /Type /Font /Subtype /Type0 /Encoding /Identity-H /ToUnicode 5 0 R >>".to_vec(),
                ),
                (5, cmap_stream.into_bytes()),
                (6, content_stream.into_bytes()),
            ],
            "",
        );

        let text = extract_text(&pdf, 1024 * 1024).unwrap();
        assert!(text.contains("ñéfi ABC ÁÑÜ"), "{text}");
    }

    #[test]
    fn extracts_xref_stream_with_png_predictor_and_object_stream() {
        // Build a PDF 1.5 with:
        // Obj 1 (in ObjStm 5, idx 0): Catalog
        // Obj 2 (in ObjStm 5, idx 1): Pages
        // Obj 3 (in ObjStm 5, idx 2): Page
        // Obj 4 (uncompressed stream): Page Contents
        // Obj 5 (uncompressed stream): ObjStm containing 1, 2, 3
        // Obj 6 (uncompressed stream): XRef stream with PNG Up predictor (Predictor 12)
        let mut pdf = b"%PDF-1.5\n".to_vec();

        let content = b"BT /F1 12 Tf (Madrid y Barcelona) Tj ET";
        let content_z = flate_compress(content);
        let off4 = pdf.len();
        pdf.extend_from_slice(
            format!(
                "4 0 obj\n<< /Filter /FlateDecode /Length {} >>\nstream\n",
                content_z.len()
            )
            .as_bytes(),
        );
        pdf.extend_from_slice(&content_z);
        pdf.extend_from_slice(b"\nendstream\nendobj\n");

        let obj1 = b"<< /Type /Catalog /Pages 2 0 R >>";
        let obj2 = b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>";
        let obj3 = b"<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>";
        let header = format!(
            "1 0 2 {} 3 {} ",
            obj1.len() + 1,
            obj1.len() + 1 + obj2.len() + 1
        );
        let first = header.len();
        let mut objstm_plain = header.into_bytes();
        objstm_plain.extend_from_slice(obj1);
        objstm_plain.push(b' ');
        objstm_plain.extend_from_slice(obj2);
        objstm_plain.push(b' ');
        objstm_plain.extend_from_slice(obj3);
        let objstm_z = flate_compress(&objstm_plain);
        let off5 = pdf.len();
        pdf.extend_from_slice(
            format!(
                "5 0 obj\n<< /Type /ObjStm /N 3 /First {first} /Filter /FlateDecode /Length {} >>\nstream\n",
                objstm_z.len()
            )
            .as_bytes(),
        );
        pdf.extend_from_slice(&objstm_z);
        pdf.extend_from_slice(b"\nendstream\nendobj\n");

        let off6 = pdf.len();
        // XRef entries for objects 0..7 with /W [1 2 1] (4 bytes per row).
        let rows: [[u8; 4]; 7] = [
            [0, 0, 0, 255],
            [2, 0, 5, 0],
            [2, 0, 5, 1],
            [2, 0, 5, 2],
            [1, (off4 >> 8) as u8, (off4 & 0xFF) as u8, 0],
            [1, (off5 >> 8) as u8, (off5 & 0xFF) as u8, 0],
            [1, (off6 >> 8) as u8, (off6 & 0xFF) as u8, 0],
        ];
        // Apply PNG Up filter (filter byte = 2) to each row.
        let mut png_encoded = Vec::new();
        let mut prev = [0u8; 4];
        for row in rows {
            png_encoded.push(2);
            for i in 0..4 {
                png_encoded.push(row[i].wrapping_sub(prev[i]));
            }
            prev = row;
        }
        let xref_z = flate_compress(&png_encoded);
        pdf.extend_from_slice(
            format!(
                "6 0 obj\n<< /Type /XRef /Size 7 /Root 1 0 R /W [1 2 1] /Filter /FlateDecode /DecodeParms << /Predictor 12 /Columns 4 >> /Length {} >>\nstream\n",
                xref_z.len()
            )
            .as_bytes(),
        );
        pdf.extend_from_slice(&xref_z);
        pdf.extend_from_slice(b"\nendstream\nendobj\n");
        pdf.extend_from_slice(format!("startxref\n{off6}\n%%EOF\n").as_bytes());

        let text = extract_text(&pdf, 1024 * 1024).unwrap();
        assert!(text.contains("Madrid y Barcelona"), "{text}");
    }

    #[test]
    fn decodes_macroman_pdfdoc_differences_utf16be_quotes_and_form_xobject() {
        // Test ', ", MacRoman, PDFDoc, /Differences, UTF-16BE BOM, and Form XObject Do.
        let content = b"BT /F1 12 Tf 14 TL (Espa\x96a) Tj (\xfe\xff\x00P\x00y\x00t\x00h\x00o\x00n) ' 0 0 (SQL) \" /F2 12 Tf (\x80\x81) Tj /F3 12 Tf (\xa0) Tj ET /Fm1 Do";
        let content_stream = format!("<< /Length {} >>\nstream\n", content.len());
        let mut obj5 = content_stream.into_bytes();
        obj5.extend_from_slice(content);
        obj5.extend_from_slice(b"\nendstream");

        let form_content = b"BT /F1 12 Tf (Canva Form Text) Tj ET";
        let mut obj9 = format!(
            "<< /Type /XObject /Subtype /Form /Length {} >>\nstream\n",
            form_content.len()
        )
        .into_bytes();
        obj9.extend_from_slice(form_content);
        obj9.extend_from_slice(b"\nendstream");

        let pdf = build_classic_pdf(
            "1.4",
            &[
                (1, b"<< /Type /Catalog /Pages 2 0 R >>".to_vec()),
                // Resources inherited from /Pages
                (
                    2,
                    b"<< /Type /Pages /Kids [3 0 R] /Count 1 /Resources << /Font << /F1 6 0 R /F2 7 0 R /F3 8 0 R >> /XObject << /Fm1 9 0 R >> >> >>".to_vec(),
                ),
                (3, b"<< /Type /Page /Parent 2 0 R /Contents 5 0 R >>".to_vec()),
                (5, obj5),
                (
                    6,
                    b"<< /Type /Font /Subtype /Type1 /Encoding /MacRomanEncoding >>".to_vec(),
                ),
                (
                    7,
                    b"<< /Type /Font /Subtype /Type1 /Encoding << /BaseEncoding /WinAnsiEncoding /Differences [128 /aacute /ntilde] >> >>".to_vec(),
                ),
                (
                    8,
                    b"<< /Type /Font /Subtype /Type1 /Encoding /PDFDocEncoding >>".to_vec(),
                ),
                (9, obj9),
            ],
            "",
        );

        let text = extract_text(&pdf, 1024 * 1024).unwrap();
        assert!(text.contains("España"), "{text}");
        assert!(text.contains("Python"), "{text}");
        assert!(text.contains("SQL"), "{text}");
        assert!(text.contains("áñ"), "{text}");
        assert!(text.contains('€'), "{text}");
        assert!(text.contains("Canva Form Text"), "{text}");
    }

    #[test]
    fn scanned_image_pdf_without_text_returns_empty_string() {
        let content = b"q 595 0 0 842 0 0 cm /Im1 Do Q";
        let content_stream = format!(
            "<< /Length {} >>\nstream\n{}\nendstream",
            content.len(),
            std::str::from_utf8(content).unwrap()
        );
        let pdf = build_classic_pdf(
            "1.4",
            &[
                (1, b"<< /Type /Catalog /Pages 2 0 R >>".to_vec()),
                (2, b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>".to_vec()),
                (
                    3,
                    b"<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>".to_vec(),
                ),
                (4, content_stream.into_bytes()),
            ],
            "",
        );
        let text = extract_text(&pdf, 1024 * 1024).unwrap();
        assert!(text.trim().is_empty(), "expected empty text, got: {text:?}");
    }

    #[test]
    fn detects_encrypted_pdf_in_trailer() {
        let pdf = build_classic_pdf(
            "1.7",
            &[
                (1, b"<< /Type /Catalog /Pages 2 0 R >>".to_vec()),
                (2, b"<< /Type /Pages /Kids [] /Count 0 >>".to_vec()),
                (3, b"<< /Filter /Standard /V 2 /R 3 /Length 128 >>".to_vec()),
            ],
            "/Encrypt 3 0 R",
        );
        let err = extract_text(&pdf, 1024 * 1024).unwrap_err();
        assert!(
            err.to_ascii_lowercase().contains("encrypt"),
            "expected encryption keyword in error: {err}"
        );
    }

    #[test]
    fn enforces_max_bytes_on_zip_bomb_and_text_output() {
        // 1. Zip bomb: 64 KB of 'A' compressed to ~100 bytes, tested against a 1 KB limit.
        let big = vec![b'A'; 65_536];
        let compressed = flate_compress(&big);
        let mut stream_obj = format!(
            "<< /Filter /FlateDecode /Length {} >>\nstream\n",
            compressed.len()
        )
        .into_bytes();
        stream_obj.extend_from_slice(&compressed);
        stream_obj.extend_from_slice(b"\nendstream");

        let bomb_pdf = build_classic_pdf(
            "1.4",
            &[
                (1, b"<< /Type /Catalog /Pages 2 0 R >>".to_vec()),
                (2, b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>".to_vec()),
                (
                    3,
                    b"<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>".to_vec(),
                ),
                (4, stream_obj),
            ],
            "",
        );
        let err = extract_text(&bomb_pdf, 1024).unwrap_err();
        assert!(err.contains("maximum allowed size"), "{err}");

        // 2. Output text limit: uncompressed small content exceeding a tiny limit.
        let content = b"BT (01234567890123456789) Tj ET";
        let obj4 = format!(
            "<< /Length {} >>\nstream\n{}\nendstream",
            content.len(),
            std::str::from_utf8(content).unwrap()
        );
        let text_pdf = build_classic_pdf(
            "1.4",
            &[
                (1, b"<< /Type /Catalog /Pages 2 0 R >>".to_vec()),
                (2, b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>".to_vec()),
                (
                    3,
                    b"<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>".to_vec(),
                ),
                (4, obj4.into_bytes()),
            ],
            "",
        );
        let err = extract_text(&text_pdf, 10).unwrap_err();
        assert!(err.contains("maximum allowed size"), "{err}");
    }

    #[test]
    fn rejects_malformed_and_cyclic_pdfs_without_panicking() {
        assert!(extract_text(b"not a pdf", 1024).is_err());
        assert!(extract_text(b"%PDF-1.4\nstartxref\n999999\n%%EOF", 1024).is_err());

        // Cyclic /Pages tree must not stack-overflow.
        let cyclic = build_classic_pdf(
            "1.4",
            &[
                (1, b"<< /Type /Catalog /Pages 2 0 R >>".to_vec()),
                (2, b"<< /Type /Pages /Kids [2 0 R] /Count 1 >>".to_vec()),
            ],
            "",
        );
        assert_eq!(extract_text(&cyclic, 1024).unwrap(), "");
    }
}
