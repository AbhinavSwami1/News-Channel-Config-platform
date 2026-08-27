import { useEffect, useState } from 'react';
import { api } from '../api/client';

const GROUPS = [
  { title: 'Thumbnails', types: ['horizontal_thumbnail_psd', 'vertical_thumbnail_psd', 'thumbnail_guidelines'] },
  { title: 'Branding', types: ['jacket', 'overlay', 'motion_graphic', 'font', 'other'] },
];

const LABELS = {
  horizontal_thumbnail_psd: 'Horizontal Thumbnail PSD',
  vertical_thumbnail_psd: 'Vertical Thumbnail PSD',
  thumbnail_guidelines: 'Thumbnail Guidelines',
  jacket: 'Jackets',
  overlay: 'Overlays',
  motion_graphic: 'Motion Graphics',
  font: 'Fonts',
  other: 'Other Branding Assets',
};

export default function AssetsTab({ client, onUpdated }) {
  const [assetsByType, setAssetsByType] = useState({});
  const [uploading, setUploading] = useState({});
  const [thumbnails, setThumbnails] = useState([]);
  const [thumbLoading, setThumbLoading] = useState(true);
  const [thumbError, setThumbError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');

  async function load() {
    const data = await api.getAssets(client.id);
    setAssetsByType(data.assetsByType);
  }

  async function loadThumbnails() {
    setThumbLoading(true);
    setThumbError(null);
    try {
      const data = await api.getReferenceThumbnails(client.id);
      setThumbnails(data.thumbnails || []);
    } catch (err) {
      setThumbError(err.message);
    } finally {
      setThumbLoading(false);
    }
  }

  useEffect(() => {
    load();
    loadThumbnails();
  }, [client.id]);

  async function handleUpload(assetType, file) {
    if (!file) return;
    setUploading({ ...uploading, [assetType]: true });
    try {
      await api.uploadAsset(client.id, assetType, file);
      await load();
      onUpdated();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading({ ...uploading, [assetType]: false });
    }
  }

  async function handleDelete(assetId) {
    if (!confirm('Remove this file?')) return;
    await api.deleteAsset(client.id, assetId);
    await load();
    onUpdated();
  }

  const categories = [...new Set(thumbnails.map(t => t.category).filter(Boolean))];
  const filteredThumbnails = activeFilter === 'all'
    ? thumbnails
    : activeFilter === 'videos'
      ? thumbnails.filter(t => t.source_type === 'videos')
      : activeFilter === 'shorts'
        ? thumbnails.filter(t => t.source_type === 'shorts')
        : thumbnails.filter(t => t.category === activeFilter);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold text-gray-900">Recent Thumbnails (Auto-fetched)</h3>
          <button
            onClick={loadThumbnails}
            disabled={thumbLoading}
            className="text-xs text-blue-600 hover:underline disabled:opacity-50"
          >
            {thumbLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          Automatically pulled from the most recent channel scan (videos + Shorts). Reference only — nothing is stored on our server, just linked from YouTube.
        </p>

        {thumbError && <p className="text-xs text-red-600 mb-3">{thumbError}</p>}

        {!thumbLoading && thumbnails.length === 0 && !thumbError && (
          <p className="text-xs text-gray-400">No thumbnails yet — run a channel scan in the Categories tab to populate this.</p>
        )}

        {thumbnails.length > 0 && (
          <>
            <div className="flex flex-wrap gap-2 mb-4">
              <button
                onClick={() => setActiveFilter('all')}
                className={`text-xs px-2.5 py-1 rounded-full ${activeFilter === 'all' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'}`}
              >
                All ({thumbnails.length})
              </button>
              <button
                onClick={() => setActiveFilter('videos')}
                className={`text-xs px-2.5 py-1 rounded-full ${activeFilter === 'videos' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'}`}
              >
                🎬 Videos ({thumbnails.filter(t => t.source_type === 'videos').length})
              </button>
              <button
                onClick={() => setActiveFilter('shorts')}
                className={`text-xs px-2.5 py-1 rounded-full ${activeFilter === 'shorts' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'}`}
              >
                📱 Shorts ({thumbnails.filter(t => t.source_type === 'shorts').length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveFilter(cat)}
                  className={`text-xs px-2.5 py-1 rounded-full ${activeFilter === cat ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'}`}
                >
                  {cat} ({thumbnails.filter(t => t.category === cat).length})
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredThumbnails.map((t) => (
                <a
                
                  key={t.id}
                  href={t.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block border border-gray-100 rounded-md overflow-hidden hover:shadow-sm transition"
                >
                  <div className="relative">
                    {t.thumbnail_url ? (
                      <img src={t.thumbnail_url} alt={t.title || ''} className="w-full aspect-video object-cover" />
                    ) : (
                      <div className="w-full aspect-video bg-gray-100 flex items-center justify-center text-gray-300 text-xs">No image</div>
                    )}
                    <span className="absolute top-1 left-1 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded">
                      {t.source_type === 'shorts' ? '📱 Short' : '🎬 Video'}
                    </span>
                  </div>
                  <div className="p-2">
                    <p className="text-[11px] text-gray-700 truncate group-hover:text-blue-600">{t.title || '(untitled)'}</p>
                    {t.category && <p className="text-[10px] text-gray-400 truncate">{t.category}</p>}
                  </div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>

      {GROUPS.map((group) => (
        <div key={group.title} className="bg-white border border-gray-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">{group.title}</h3>
          <div className="space-y-4">
            {group.types.map((type) => {
              const files = assetsByType[type] || [];
              return (
                <div key={type} className="border border-gray-100 rounded-md p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-800">{LABELS[type]}</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      files.length > 0 ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {files.length > 0 ? `Uploaded ✓ (${files.length})` : 'Missing ⚠️'}
                    </span>
                  </div>

                  {files.map((f) => (
                    <div key={f.id} className="flex items-center justify-between text-xs text-gray-600 py-1">
                      <span className="truncate">{f.original_name}</span>
                      <button onClick={() => handleDelete(f.id)} className="text-red-500 hover:text-red-700 ml-2">
                        Remove
                      </button>
                    </div>
                  ))}

                  <label className="inline-block mt-2 text-xs text-blue-600 hover:underline cursor-pointer">
                    {uploading[type] ? 'Uploading...' : '+ Upload file'}
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => handleUpload(type, e.target.files[0])}
                    />
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
