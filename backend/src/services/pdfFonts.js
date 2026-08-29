const path = require('path');

const FONTS_DIR = path.join(__dirname, '..', 'assets', 'fonts');

const SCRIPT_RANGES = [
  { name: 'Devanagari', regex: /[\u0900-\u097F]/ },
  { name: 'Bengali', regex: /[\u0980-\u09FF]/ },
  { name: 'Gurmukhi', regex: /[\u0A00-\u0A7F]/ },
  { name: 'Gujarati', regex: /[\u0A80-\u0AFF]/ },
  { name: 'Oriya', regex: /[\u0B00-\u0B7F]/ },
  { name: 'Tamil', regex: /[\u0B80-\u0BFF]/ },
  { name: 'Telugu', regex: /[\u0C00-\u0C7F]/ },
  { name: 'Kannada', regex: /[\u0C80-\u0CFF]/ },
  { name: 'Malayalam', regex: /[\u0D00-\u0D7F]/ },
  { name: 'Arabic', regex: /[\u0600-\u06FF\u0750-\u077F]/ },
  { name: 'Hebrew', regex: /[\u0590-\u05FF]/ },
  { name: 'Thai', regex: /[\u0E00-\u0E7F]/ },
  { name: 'JP', regex: /[\u3040-\u30FF\uFF66-\uFF9F]/ },
  { name: 'KR', regex: /[\uAC00-\uD7AF]/ },
  { name: 'SC', regex: /[\u4E00-\u9FFF]/ }
];

// Scripts that rely heavily on GPOS mark-attachment for diacritics/matras.
// fontkit (used internally by PDFKit) has a known crash
// ("Cannot read properties of null (reading 'xCoordinate')") when applying
// mark positioning for certain glyph combinations in these scripts.
// Disabling the 'mark'/'mkmk' OpenType features avoids the crash; text stays
// fully readable, just without the most precise diacritic micro-positioning.
const MARK_SENSITIVE_SCRIPTS = new Set([
  'Devanagari', 'Bengali', 'Gurmukhi', 'Gujarati', 'Oriya',
  'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Arabic', 'Hebrew', 'Thai'
]);

const FONT_FILES = {
  Latin: { regular: 'NotoSans-Regular.ttf', bold: 'NotoSans-Bold.ttf' },
  Devanagari: { regular: 'NotoSansDevanagari-Regular.ttf', bold: 'NotoSansDevanagari-Bold.ttf' },
  Bengali: { regular: 'NotoSansBengali-Regular.ttf', bold: 'NotoSansBengali-Bold.ttf' },
  Telugu: { regular: 'NotoSansTelugu-Regular.ttf', bold: 'NotoSansTelugu-Bold.ttf' },
  Tamil: { regular: 'NotoSansTamil-Regular.ttf', bold: 'NotoSansTamil-Bold.ttf' },
  Kannada: { regular: 'NotoSansKannada-Regular.ttf', bold: 'NotoSansKannada-Bold.ttf' },
  Malayalam: { regular: 'NotoSansMalayalam-Regular.ttf', bold: 'NotoSansMalayalam-Bold.ttf' },
  Gujarati: { regular: 'NotoSansGujarati-Regular.ttf', bold: 'NotoSansGujarati-Bold.ttf' },
  Gurmukhi: { regular: 'NotoSansGurmukhi-Regular.ttf', bold: 'NotoSansGurmukhi-Bold.ttf' },
  Oriya: { regular: 'NotoSansOriya-Regular.ttf', bold: 'NotoSansOriya-Bold.ttf' },
  Arabic: { regular: 'NotoSansArabic-Regular.ttf', bold: 'NotoSansArabic-Bold.ttf' },
  Hebrew: { regular: 'NotoSansHebrew-Regular.ttf', bold: 'NotoSansHebrew-Bold.ttf' },
  Thai: { regular: 'NotoSansThai-Regular.ttf', bold: 'NotoSansThai-Bold.ttf' },
  JP: { regular: 'NotoSansJP-Regular.ttf', bold: 'NotoSansJP-Bold.ttf' },
  KR: { regular: 'NotoSansKR-Regular.ttf', bold: 'NotoSansKR-Bold.ttf' },
  SC: { regular: 'NotoSansSC-Regular.ttf', bold: 'NotoSansSC-Bold.ttf' }
};

function registerFonts(doc) {
  for (const [script, files] of Object.entries(FONT_FILES)) {
    doc.registerFont(`${script}-Regular`, path.join(FONTS_DIR, files.regular));
    doc.registerFont(`${script}-Bold`, path.join(FONTS_DIR, files.bold));
  }
}

function detectScript(text) {
  if (!text) return 'Latin';
  const str = String(text);
  for (const { name, regex } of SCRIPT_RANGES) {
    if (regex.test(str)) return name;
  }
  return 'Latin';
}

// Sets the correct font for the given text/weight. Returns the detected
// script so the caller can also apply the right text() options (see
// getTextOptions below) to avoid the fontkit mark-positioning crash.
function useFontFor(doc, text, weight = 'regular') {
  const script = detectScript(text);
  const suffix = weight === 'bold' ? 'Bold' : 'Regular';
  doc.font(`${script}-${suffix}`);
  return script;
}

// Options to pass as the third argument to doc.text() alongside dynamic
// (user-supplied) text, to avoid the fontkit GPOS crash on mark-sensitive
// scripts. Spread this into the options object, e.g.:
//   const script = useFontFor(doc, title, 'regular');
//   doc.text(title, { width: 480, ...getTextOptions(script) });
function getTextOptions(script) {
  if (MARK_SENSITIVE_SCRIPTS.has(script)) {
    return { features: { mark: false, mkmk: false } };
  }
  return {};
}

module.exports = { registerFonts, detectScript, useFontFor, getTextOptions, FONT_FILES };
