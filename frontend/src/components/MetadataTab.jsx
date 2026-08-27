import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function MetadataTab({ client }) {
  const [data, setData] = useState(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await api.getMetadataRequirements(client.id);
    setData(res);
    setNotes(res.metadataRequirements.metadata_style_notes || '');
  }

  useEffect(() => { load(); }, [client.id]);

  async function handleSave() {
    setSaving(true);
    try {
      await api.updateMetadataRequirements(client.id, { metadata_style_notes: notes });
      await load();
    } finally {
      setSaving(false);
    }
  }

  if (!data) return <p className="text-sm text-gray-500">Loading...</p>;

  const req = data.metadataRequirements;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Client Requirements</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-gray-500">Hashtags:</span> {req.hashtag_count ?? '—'}</div>
          <div><span className="text-gray-500">Keywords:</span> {req.keyword_count ?? '—'}</div>
          <div><span className="text-gray-500">Descriptor words:</span> {req.descriptor_word_count ?? '—'}</div>
          <div><span className="text-gray-500">Metadata language:</span> {req.metadata_language || '—'}</div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Style Notes (from reviewing samples)</h3>
        <textarea
          rows={5}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Headlines are short & punchy, descriptions start with a summary line, hashtags placed at the end..."
          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
        />
        <button onClick={handleSave} disabled={saving}
          className="mt-3 bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800 disabled:opacity-50">
          {saving ? 'Saving...' : 'Save Notes'}
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Reference Samples by Category</h3>
        {Object.entries(data.referenceSamplesByCategory).map(([cat, samples]) => (
          <div key={cat} className="mb-3">
            <p className="text-xs font-medium text-gray-500 mb-1">{cat}</p>
            {samples.length === 0 ? (
              <p className="text-xs text-gray-400">No reference samples yet</p>
            ) : (
              samples.map((s) => (
                <div key={s.id} className="text-xs text-gray-600 bg-gray-50 rounded p-2 mb-1">
                  {s.label}: {s.reference_data.title}
                </div>
              ))
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
