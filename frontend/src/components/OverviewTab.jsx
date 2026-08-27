import { useState, useEffect } from 'react';
import { api } from '../api/client';

const CONFIDENCE_LABEL = {
  good: { text: 'Good confidence', color: 'text-green-700 bg-green-50' },
  low: { text: 'Low confidence — add more samples', color: 'text-amber-700 bg-amber-50' },
  very_low: { text: 'Very low confidence — only 1 sample', color: 'text-red-700 bg-red-50' },
  none: { text: 'No data', color: 'text-gray-500 bg-gray-100' },
  high: { text: 'High confidence (AI)', color: 'text-purple-700 bg-purple-50' },
  medium: { text: 'Medium confidence (AI)', color: 'text-purple-700 bg-purple-50' },
};

const DYNAMIC_AI_FIELD_MAP = [
  { key: 'discussion_type', label: 'Discussion Type' },
  { key: 'media_outlet_type', label: 'Media Outlet Type' },
  { key: 'region', label: 'Region' },
  { key: 'audience', label: 'Audience' },
  { key: 'content_type', label: 'Content Type' },
  { key: 'entertainment_show_type', label: 'Entertainment Show Type' },
  { key: 'style', label: 'Style' },
  { key: 'content_description', label: 'Content Description' },
];

export default function OverviewTab({ client, status, onUpdated }) {
  const [form, setForm] = useState({
    name: client.name || '',
    language: client.language || '',
    metadata_language: client.metadata_language || '',
    vertical_duration: client.vertical_duration || '',
    horizontal_duration: client.horizontal_duration || '',
    hashtag_count: client.hashtag_count ?? '',
    keyword_count: client.keyword_count ?? '',
    descriptor_word_count: client.descriptor_word_count ?? '',
  });

  const [dynamicForm, setDynamicForm] = useState({
    brand_name: client.brand_name || client.name || '',
    discussion_type: client.discussion_type || 'News',
    script: client.script || 'English (US)',
    media_outlet_type: client.media_outlet_type || 'TV News Network',
    content_description: client.content_description || '',
    region: client.region || 'US',
    audience: client.audience || 'General',
    content_type: client.content_type || 'News',
    entertainment_show_type: client.entertainment_show_type || '-',
    style: client.style || '-',
    caption_char_limit: client.caption_char_limit ?? 70,
    headline_char_limit: client.headline_char_limit ?? 100,
    min_duration_text: client.min_duration_text || 'At least 60 seconds',
    fp_target_duration: client.fp_target_duration || '75 Seconds',
    fp_max_duration: client.fp_max_duration || '90 Seconds',
    fp_trigger: client.fp_trigger || '90 Seconds',
    denoise_default: client.denoise_default || 'On',
    blur_bars_9_16: client.blur_bars_9_16 || 'Off',
  });

  // Re-sync forms whenever the client prop changes (e.g. after a save + reload),
  // otherwise the form keeps showing stale values even though the save succeeded.
  useEffect(() => {
    setForm({
      name: client.name || '',
      language: client.language || '',
      metadata_language: client.metadata_language || '',
      vertical_duration: client.vertical_duration || '',
      horizontal_duration: client.horizontal_duration || '',
      hashtag_count: client.hashtag_count ?? '',
      keyword_count: client.keyword_count ?? '',
      descriptor_word_count: client.descriptor_word_count ?? '',
    });
    setDynamicForm({
      brand_name: client.brand_name || client.name || '',
      discussion_type: client.discussion_type || 'News',
      script: client.script || 'English (US)',
      media_outlet_type: client.media_outlet_type || 'TV News Network',
      content_description: client.content_description || '',
      region: client.region || 'US',
      audience: client.audience || 'General',
      content_type: client.content_type || 'News',
      entertainment_show_type: client.entertainment_show_type || '-',
      style: client.style || '-',
      caption_char_limit: client.caption_char_limit ?? 70,
      headline_char_limit: client.headline_char_limit ?? 100,
      min_duration_text: client.min_duration_text || 'At least 60 seconds',
      fp_target_duration: client.fp_target_duration || '75 Seconds',
      fp_max_duration: client.fp_max_duration || '90 Seconds',
      fp_trigger: client.fp_trigger || '90 Seconds',
      denoise_default: client.denoise_default || 'On',
      blur_bars_9_16: client.blur_bars_9_16 || 'Off',
    });
  }, [client]);

  const [saving, setSaving] = useState(false);
  const [savingDynamic, setSavingDynamic] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState(null);
  const [suggestError, setSuggestError] = useState(null);

  // AI-powered dynamic values suggestion state
  const [aiSuggesting, setAiSuggesting] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [aiSuggestError, setAiSuggestError] = useState(null);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateClient(client.id, form);
      onUpdated();
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDynamic(e) {
    e.preventDefault();
    setSavingDynamic(true);
    try {
      await api.updateClient(client.id, dynamicForm);
      onUpdated();
    } finally {
      setSavingDynamic(false);
    }
  }

  async function handleAnalyze() {
    setSuggesting(true);
    setSuggestError(null);
    setSuggestions(null);
    try {
      const result = await api.getAutoSuggest(client.id);
      if (!result.hasSamples) {
        setSuggestError(result.message);
        return;
      }
      setSuggestions(result);
    } catch (err) {
      setSuggestError(err.message);
    } finally {
      setSuggesting(false);
    }
  }

  async function handleAnalyzeAI() {
    setAiSuggesting(true);
    setAiSuggestError(null);
    setAiSuggestions(null);
    try {
      const result = await api.getDynamicValueSuggestions(client.id);
      if (!result.hasSamples) {
        setAiSuggestError(result.message);
        return;
      }
      setAiSuggestions(result);
    } catch (err) {
      setAiSuggestError(err.message);
    } finally {
      setAiSuggesting(false);
    }
  }

  function applyField(key, value) {
    setForm({ ...form, [key]: value });
  }

  function applyDynamicField(key, value) {
    setDynamicForm({ ...dynamicForm, [key]: value });
  }

  function applyAllAiSuggestions() {
    if (!aiSuggestions?.suggestions) return;
    const s = aiSuggestions.suggestions;
    const updates = {};
    for (const { key } of DYNAMIC_AI_FIELD_MAP) {
      if (s[key] !== undefined && s[key] !== null && s[key] !== '') {
        updates[key] = s[key];
      }
    }
    setDynamicForm({ ...dynamicForm, ...updates });
  }

  function applyLanguage() {
    if (suggestions?.fields?.language?.value) {
      setForm({
        ...form,
        language: suggestions.fields.language.value,
        metadata_language: suggestions.fields.language.value,
      });
    }
  }

  const field = (key, label, type = 'text') => (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
      />
    </div>
  );

  const dynamicField = (key, label, type = 'text') => (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      <input
        type={type}
        value={dynamicForm[key]}
        onChange={(e) => setDynamicForm({ ...dynamicForm, [key]: e.target.value })}
        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
      />
    </div>
  );

  return (
    <div>
      {status && (
        <div className="mb-6 bg-white border border-gray-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Overall Status</h3>
          <span className={`text-sm font-medium ${status.overall_complete ? 'text-green-700' : 'text-amber-700'}`}>
            {status.overall_complete ? '✓ Fully configured' : '⚠️ Onboarding in progress'}
          </span>
        </div>
      )}

      <div className="mb-4 bg-blue-50 border border-blue-100 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-blue-900">Analyze Samples</p>
            <p className="text-xs text-blue-700 mt-0.5">
              Shows suggested language, hashtag/keyword/descriptor counts with confidence — you choose what to apply.
            </p>
          </div>
          <button
            onClick={handleAnalyze}
            disabled={suggesting}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
          >
            {suggesting ? 'Analyzing...' : 'Analyze Samples'}
          </button>
        </div>

        {suggestError && (
          <p className="text-xs text-red-600 mt-3">{suggestError}</p>
        )}

        {suggestions && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-gray-600">
              Based on {suggestions.total_samples_analyzed} analyzed sample(s). {suggestions.note}
            </p>

            <div className="bg-white rounded-md p-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Language: {suggestions.fields.language.value || '—'}
                </p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${CONFIDENCE_LABEL[suggestions.fields.language.confidence].color}`}>
                  {CONFIDENCE_LABEL[suggestions.fields.language.confidence].text}
                  {suggestions.fields.language.agreement ? ` (${suggestions.fields.language.agreement}/${suggestions.fields.language.sample_count} samplesagree)` : ''}
                </span>
              </div>
              {suggestions.fields.language.value && (
                <button onClick={applyLanguage} className="text-xs bg-gray-900 text-white px-3 py-1.5 rounded-md hover:bg-gray-800">
                  Apply
                </button>
              )}
            </div>

            {[
              { key: 'vertical_duration', label: 'Vertical Duration', data: { ...suggestions.fields.vertical_duration, value: suggestions.fields.vertical_duration.display } },
              { key: 'horizontal_duration', label: 'Horizontal Duration', data: { ...suggestions.fields.horizontal_duration, value: suggestions.fields.horizontal_duration.display } },
              { key: 'hashtag_count', label: 'Hashtag Count', data: suggestions.fields.hashtag_count },
              { key: 'keyword_count', label: 'Keyword Count', data: suggestions.fields.keyword_count },
              { key: 'descriptor_word_count', label: 'Descriptor Word Count', data: suggestions.fields.descriptor_word_count },
            ].map(({ key, label, data }) => (
              <div key={key} className="bg-white rounded-md p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {label}: {data.value ?? '—'} {data.min !== null && data.min !== data.max ? `(range ${data.min}–${data.max})` : ''}
                  </p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${CONFIDENCE_LABEL[data.confidence].color}`}>
                    {CONFIDENCE_LABEL[data.confidence].text} ({data.sample_count} sample{data.sample_count === 1 ? '' : 's'})
                  </span>
                </div>
                {data.value !== null && (
                  <button onClick={() => applyField(key, data.value)} className="text-xs bg-gray-900 text-white px-3 py-1.5 rounded-md hover:bg-gray-800">
                    Apply
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mb-6 bg-purple-50 border border-purple-100 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-purple-900">Analyze with AI</p>
            <p className="text-xs text-purple-700 mt-0.5">
              Uses Gemini to read sample titles/descriptions and suggest Dynamic Values (discussion type, region, audience, style, content description, etc.)
            </p>
          </div>
          <button
            onClick={handleAnalyzeAI}
            disabled={aiSuggesting}
            className="bg-purple-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-purple-700 disabled:opacity-50 whitespace-nowrap"
          >
            {aiSuggesting ? 'Analyzing...' : 'Analyze with AI'}
          </button>
        </div>

        {aiSuggestError && (
          <p className="text-xs text-red-600 mt-3">{aiSuggestError}</p>
        )}

        {aiSuggestions && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-600">
                Based on {aiSuggestions.total_samples_analyzed} sample(s), model: {aiSuggestions.model_used}
              </p>
              <button
                onClick={applyAllAiSuggestions}
                className="text-xs bg-purple-600 text-white px-3 py-1.5 rounded-md hover:bg-purple-700"
              >
                Apply All
              </button>
            </div>

            {DYNAMIC_AI_FIELD_MAP.map(({ key, label }) => {
              const value = aiSuggestions.suggestions?.[key];
              if (value === undefined || value === null || value === '') return null;
              const confidence = aiSuggestions.suggestions?.confidence || 'medium';
              return (
                <div key={key} className="bg-white rounded-md p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{label}: {value}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${CONFIDENCE_LABEL[confidence]?.color || CONFIDENCE_LABEL.medium.color}`}>
                      {CONFIDENCE_LABEL[confidence]?.text || 'AI suggested'}
                    </span>
                  </div>
                  <button onClick={() => applyDynamicField(key, value)} className="text-xs bg-gray-900 text-white px-3 py-1.5 rounded-md hover:bg-gray-800">
                    Apply
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="mb-6 bg-white border border-gray-200 rounded-lg p-5 space-y-4">
        <h3 className="text-sm font-semibold text-gray-900">Core Info</h3>
        <div className="grid grid-cols-2 gap-4">
          {field('name', 'Client / Channel Name')}
          {field('language', 'Language')}
          {field('metadata_language', 'Metadata Language')}
          {field('vertical_duration', 'Vertical Video Duration')}
          {field('horizontal_duration', 'Horizontal Key-Moment Duration')}
          {field('hashtag_count', 'Number of Hashtags', 'number')}
          {field('keyword_count', 'Number of Keywords', 'number')}
          {field('descriptor_word_count', 'Descriptor Word Count', 'number')}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Core Info'}
        </button>
      </form>

      <form onSubmit={handleSaveDynamic} className="bg-white border border-gray-200 rounded-lg p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Dynamic Values</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Client-specific settings. Any field left blank keeps the system default shown here.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {dynamicField('brand_name', 'Brand Name')}
          {dynamicField('discussion_type', 'Discussion Type')}
          {dynamicField('script', 'Script')}
          {dynamicField('media_outlet_type', 'Media Outlet Type')}
          {dynamicField('region', 'Region')}
          {dynamicField('audience', 'Audience')}
          {dynamicField('content_type', 'Content Type')}
          {dynamicField('entertainment_show_type', 'Entertainment Show Type')}
          {dynamicField('style', 'Style')}
          {dynamicField('caption_char_limit', 'TV Caption Character Limit', 'number')}
          {dynamicField('headline_char_limit', 'Headline Character Limit', 'number')}
          {dynamicField('min_duration_text', 'Min KM Duration')}
          {dynamicField('fp_target_duration', 'FP Target Duration')}
          {dynamicField('fp_max_duration', 'FP Max Duration')}
          {dynamicField('fp_trigger', 'FP Trigger')}
          {dynamicField('denoise_default', 'Denoise By Default')}
          {dynamicField('blur_bars_9_16', '9/16 Blur Bars')}
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Content Description</label>
          <textarea
            value={dynamicForm.content_description}
            onChange={(e) => setDynamicForm({ ...dynamicForm, content_description: e.target.value })}
            rows={2}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
            placeholder="e.g. viewers interested in news and current affairs, journalists, politicians and analysts."
          />
        </div>
        <button
          type="submit"
          disabled={savingDynamic}
          className="bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
        >
          {savingDynamic ? 'Saving...' : 'Save Dynamic Values'}
        </button>
      </form>
    </div>
  );
}
