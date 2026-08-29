const categoriesRepo = require('../db/repositories/categoriesRepo');
const samplesRepo = require('../db/repositories/samplesRepo');

const LANGUAGE_NAMES = {
  en: 'English', 'en-orig': 'English', hi: 'Hindi', ta: 'Tamil', te: 'Telugu',
  kn: 'Kannada', ml: 'Malayalam', mr: 'Marathi', bn: 'Bengali', gu: 'Gujarati',
  pa: 'Punjabi', ur: 'Urdu', es: 'Spanish', fr: 'French', de: 'German',
  pt: 'Portuguese', 'pt-BR': 'Portuguese (Brazil)', ar: 'Arabic', zh: 'Chinese',
  'zh-Hans': 'Chinese (Simplified)', 'zh-Hant': 'Chinese (Traditional)',
  ja: 'Japanese', ko: 'Korean', ru: 'Russian', it: 'Italian', tr: 'Turkish',
  nl: 'Dutch', pl: 'Polish', vi: 'Vietnamese', th: 'Thai', id: 'Indonesian',
  'es-419': 'Spanish (Latin America)'
};

function languageName(code) {
  if (!code) return null;
  return LANGUAGE_NAMES[code] || code;
}

function countWords(text) {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function median(numbers) {
  if (numbers.length === 0) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function mostCommon(values) {
  const filtered = values.filter(Boolean);
  if (filtered.length === 0) return null;
  const counts = {};
  for (const v of filtered) counts[v] = (counts[v] || 0) + 1;
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return { value: sorted[0][0], agreement: sorted[0][1], total: filtered.length };
}

function detectSampleLanguage(sample) {
  if (sample.language) return sample.language;
  if (sample.manual_captions_languages?.length > 0) return sample.manual_captions_languages[0];
  if (sample.auto_captions_languages?.includes('en-orig')) return 'en-orig';
  return null;
}

function formatDuration(seconds) {
  if (!seconds) return null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins} min`;
  return `${mins}m ${secs}s`;
}

function buildFieldResult(values, { unit = '', formatFn = null } = {}) {
  const valid = values.filter(v => v !== null && v !== undefined && v !== 0);
  if (valid.length === 0) {
    return { value: null, display: null, sample_count: 0, confidence: 'none', min: null, max: null };
  }
  const med = median(valid);
  const min = Math.min(...valid);
  const max = Math.max(...valid);
  const confidence = valid.length >= 3 ? 'good' : valid.length === 2 ? 'low' : 'very_low';
  return {
    value: med,
    display: formatFn ? formatFn(med) : med,
    sample_count: valid.length,
    confidence,
    min,
    max,
    min_display: formatFn ? formatFn(min) : min,
    max_display: formatFn ? formatFn(max) : max,
    unit
  };
}

async function computeAutoSuggestions(clientId) {
  const categories = await categoriesRepo.getCategoriesForClient(clientId);
  let allEffectiveSamples = [];

  for (const cat of categories) {
    const rawSamples = await samplesRepo.getSamplesForCategory(cat.id);
    const samples = rawSamples.map(samplesRepo.toEffectiveView);
    allEffectiveSamples = allEffectiveSamples.concat(
      samples.filter(s => s.extraction_status === 'success').map(s => s.effective)
    );
  }

  if (allEffectiveSamples.length === 0) {
    return { hasSamples: false, message: 'No successfully analyzed samples yet. Add YouTube samples first.' };
  }

  const verticalSamples = allEffectiveSamples.filter(s => s.orientation === 'vertical');
  const horizontalSamples = allEffectiveSamples.filter(s => s.orientation === 'horizontal');

  const languageCodes = allEffectiveSamples.map(detectSampleLanguage);
  const languageResult = mostCommon(languageCodes);

  const hashtagCounts = allEffectiveSamples.map(s => (s.hashtags || []).length);
  const keywordCounts = allEffectiveSamples.map(s => (s.tags || []).length);
  const descriptorWordCounts = allEffectiveSamples.map(s => countWords(s.description));

  const verticalDurations = verticalSamples.map(s => s.duration_seconds);
  const horizontalDurations = horizontalSamples.map(s => s.duration_seconds);

  return {
    hasSamples: true,
    total_samples_analyzed: allEffectiveSamples.length,
    vertical_samples_found: verticalSamples.length,
    horizontal_samples_found: horizontalSamples.length,
    note: verticalSamples.length === 0
      ? 'No vertical/Shorts samples found — vertical duration cannot be suggested. Add a YouTube Shorts sample to get this.'
      : horizontalSamples.length === 0
      ? 'No horizontal samples found — horizontal duration cannot be suggested.'
      : 'Vertical and horizontal durations are calculated separately based on each sample\'s actual orientation.',
    fields: {
      language: languageResult
        ? {
            value: languageName(languageResult.value),
            code: languageResult.value,
            sample_count: languageResult.total,
            agreement: languageResult.agreement,
            confidence: languageResult.agreement >= 3 ? 'good' : languageResult.agreement === 2 ? 'low' : 'very_low'
          }
        : { value: null, sample_count: 0, confidence: 'none' },
      vertical_duration: buildFieldResult(verticalDurations, { unit: 's', formatFn: formatDuration }),
      horizontal_duration: buildFieldResult(horizontalDurations, { unit: 's', formatFn: formatDuration }),
      hashtag_count: buildFieldResult(hashtagCounts),
      keyword_count: buildFieldResult(keywordCounts),
      descriptor_word_count: buildFieldResult(descriptorWordCounts, { unit: 'words' })
    }
  };
}

module.exports = { computeAutoSuggestions };

