import { useEffect, useState } from 'react';
import { api } from '../api/client';
import StatusBadge from './StatusBadge';
import ChannelScanner from './ChannelScanner';

export default function CategoriesTab({ client, availableCategories, status, onUpdated }) {
  const [categories, setCategories] = useState([]);
  const [samplesByCategory, setSamplesByCategory] = useState({});
  const [loading, setLoading] = useState(true);
  const [urlInputs, setUrlInputs] = useState({});
  const [analyzing, setAnalyzing] = useState({});

  async function loadAll() {
    setLoading(true);
    const catData = await api.getCategories(client.id);
    setCategories(catData.categories);
    const samplesMap = {};
    for (const cat of catData.categories) {
      const s = await api.getSamples(cat.id);
      samplesMap[cat.id] = s.samples;
    }
    setSamplesByCategory(samplesMap);
    setLoading(false);
  }

  useEffect(() => { loadAll(); }, [client.id]);

  // Refreshes only one category's samples in place, without the full-page
  // "Loading categories..." flash caused by loadAll(). Used after
  // add/delete/reanalyze so the rest of the page stays put.
  async function refreshSamples(categoryId) {
    const s = await api.getSamples(categoryId);
    setSamplesByCategory((prev) => ({ ...prev, [categoryId]: s.samples }));
  }

  const attachedNames = categories.map((c) => c.category_name);
  const unattached = availableCategories.filter((c) => !attachedNames.includes(c));

  async function handleAddCategory(categoryName) {
    await api.addCategory(client.id, categoryName);
    await loadAll();
    onUpdated();
  }

  async function handleRemoveCategory(categoryId) {
    if (!confirm('Remove this category and all its samples?')) return;
    await api.removeCategory(client.id, categoryId);
    await loadAll();
    onUpdated();
  }

  async function handleAddSample(categoryId, urlOverride) {
    const url = urlOverride || urlInputs[categoryId];
    if (!url || !url.trim()) return;
    setAnalyzing({ ...analyzing, [categoryId]: true });
    try {
      await api.addSample(categoryId, url.trim());
      if (!urlOverride) setUrlInputs({ ...urlInputs, [categoryId]: '' });
      await refreshSamples(categoryId);
      onUpdated();
    } catch (err) {
      alert(err.message);
    } finally {
      setAnalyzing({ ...analyzing, [categoryId]: false });
    }
  }

  // Used by ChannelScanner: category_name -> ensures category exists, then adds sample
  async function handleAddFromScan(categoryName, url) {
    let cat = categories.find((c) => c.category_name === categoryName);
    if (!cat) {
      const result = await api.addCategory(client.id, categoryName);
      cat = result.category;
      setCategories((prev) => [...prev, cat]);
    }
    await api.addSample(cat.id, url);
    await refreshSamples(cat.id);
    onUpdated();
  }

  function findCategoryIdForSample(sampleId) {
    for (const [catId, samples] of Object.entries(samplesByCategory)) {
      if (samples.some((s) => s.id === sampleId)) return catId;
    }
    return null;
  }

  async function handleReanalyze(sampleId) {
    const categoryId = findCategoryIdForSample(sampleId);
    await api.reanalyzeSample(sampleId);
    if (categoryId) await refreshSamples(categoryId);
  }

  async function handleDeleteSample(sampleId) {
    if (!confirm('Remove this sample?')) return;
    const categoryId = findCategoryIdForSample(sampleId);
    await api.deleteSample(sampleId);
    if (categoryId) await refreshSamples(categoryId);
    onUpdated();
  }

  function getStatusLabel(categoryId) {
    const item = status?.categories?.items?.find((i) => i.category_id === categoryId);
    return item ? { label: item.label, complete: item.complete } : null;
  }

  if (loading) return <p className="text-sm text-gray-500">Loading categories...</p>;

  return (
    <div className="space-y-6">
      <ChannelScanner
        availableCategories={availableCategories}
        existingCategoryIds={categories.map(c => c.id)}
        clientId={client.id}
        onAddSamples={handleAddFromScan}
      />

      {unattached.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Add a Category</h3>
          <div className="flex flex-wrap gap-2">
            {unattached.map((name) => (
              <button
                key={name}
                onClick={() => handleAddCategory(name)}
                className="text-sm border border-gray-300 rounded-md px-3 py-1.5 hover:border-gray-900"
              >
                + {name}
              </button>
            ))}
          </div>
        </div>
      )}

      {categories.map((cat) => {
        const samples = samplesByCategory[cat.id] || [];
        const st = getStatusLabel(cat.id);
        return (
          <div key={cat.id} className="bg-white border border-gray-200 rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-gray-900">{cat.category_name}</h3>
              <div className="flex items-center gap-2">
                {st && <StatusBadge complete={st.complete} label={st.label} />}
                <button
                  onClick={() => handleRemoveCategory(cat.id)}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  Remove category
                </button>
              </div>
            </div>

            <div className="space-y-3 mb-4">
              {samples.map((sample) => (
                <div key={sample.id} className="border border-gray-100 rounded-md p-3 bg-gray-50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {sample.effective.title || '(no title extracted)'}
                      </p>
                      <a href={sample.youtube_url} target="_blank" rel="noreferrer"
                         className="text-xs text-blue-600 hover:underline break-all">
                        {sample.youtube_url}
                      </a>
                      <div className="flex flex-wrap gap-2 mt-2 text-xs text-gray-500">
                        <span>Status: {sample.extraction_status}</span>
                        {sample.effective.duration_seconds && <span>· {sample.effective.duration_seconds}s</span>}
                        {sample.effective.orientation && <span>· {sample.effective.orientation}</span>}
                        {sample.effective.hashtags?.length > 0 && (
                          <span>· {sample.effective.hashtags.length} hashtags</span>
                        )}
                        {sample.effective.captions_available && <span>· captions available</span>}
                      </div>
                    </div>
                    {sample.effective.thumbnail_url && (
                      <img src={sample.effective.thumbnail_url} alt="" className="w-24 h-14 object-cover rounded" />
                    )}
                  </div>
                  <div className="flex gap-3 mt-2">
                    <button onClick={() => handleReanalyze(sample.id)} className="text-xs text-gray-600 hover:text-gray-900">
                      Re-analyze
                    </button>
                    <button onClick={() => handleDeleteSample(sample.id)} className="text-xs text-red-500 hover:text-red-700">
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Paste YouTube URL..."
                value={urlInputs[cat.id] || ''}
                onChange={(e) => setUrlInputs({ ...urlInputs, [cat.id]: e.target.value })}
                className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
              <button
                onClick={() => handleAddSample(cat.id)}
                disabled={analyzing[cat.id]}
                className="bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
              >
                {analyzing[cat.id] ? 'Analyzing...' : '+ Add Sample'}
              </button>
            </div>
          </div>
        );
      })}

      {categories.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-8">No categories selected yet.</p>
      )}
    </div>
  );
}
