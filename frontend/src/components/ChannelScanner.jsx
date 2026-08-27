import { useState, useRef, useEffect } from 'react';
import { api } from '../api/client';

const CONFIDENCE_COLOR = {
  high: 'text-green-700 bg-green-50',
  medium: 'text-blue-700 bg-blue-50',
  low: 'text-amber-700 bg-amber-50',
};

export default function ChannelScanner({ availableCategories, onAddSamples, clientId }) {
  const [channelUrl, setChannelUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [videos, setVideos] = useState([]);
  const [assignments, setAssignments] = useState({});
  const [selected, setSelected] = useState({});
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);

  const pollRef = useRef(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  async function handleScan() {
    if (!channelUrl.trim()) return;
    setScanning(true);
    setError(null);
    setVideos([]);
    setProgress({ done: 0, total: 0 });

    try {
      const { job_id } = await api.startChannelScan(channelUrl.trim(), clientId);

      pollRef.current = setInterval(async () => {
        try {
          const status = await api.getChannelScanStatus(job_id);
          setProgress({ done: status.done, total: status.total });

          if (status.status === 'done') {
            clearInterval(pollRef.current);
            setVideos(status.videos);
            const initAssignments = {};
            const initSelected = {};
            status.videos.forEach(v => {
              initAssignments[v.video_id] = v.suggested_category || '';
              initSelected[v.video_id] = v.confidence === 'high';
            });
            setAssignments(initAssignments);
            setSelected(initSelected);
            setScanning(false);
          } else if (status.status === 'error') {
            clearInterval(pollRef.current);
            setError(status.error || 'Scan failed');
            setScanning(false);
          }
        } catch (err) {
          clearInterval(pollRef.current);
          setError(err.message);
          setScanning(false);
        }
      }, 2000);
    } catch (err) {
      setError(err.message);
      setScanning(false);
    }
  }

  async function handleAddSelected() {
    const toAdd = videos.filter(v => selected[v.video_id] && assignments[v.video_id]);
    if (toAdd.length === 0) {
      setError('Select at least one video and assign it a category.');
      return;
    }
    setAdding(true);
    try {
      for (const v of toAdd) {
        await onAddSamples(assignments[v.video_id], v.url);
      }
      setVideos(videos.filter(v => !(selected[v.video_id] && assignments[v.video_id])));
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  }

  const percent = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5 mb-6">
      <h3 className="text-sm font-semibold text-gray-900 mb-1">AI Channel Scan (Gemini)</h3>
      <p className="text-xs text-gray-500 mb-3">
        Fetches 15 videos + 15 Shorts and watches each one with Gemini AI to suggest a category based on actual content.
        Takes a few minutes (rate-limited on the free tier). Nothing is added until you confirm.
      </p>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          placeholder="https://www.youtube.com/@channelname"
          value={channelUrl}
          onChange={(e) => setChannelUrl(e.target.value)}
          disabled={scanning}
          className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 disabled:bg-gray-50"
        />
        <button
          onClick={handleScan}
          disabled={scanning}
          className="bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800 disabled:opacity-50 whitespace-nowrap"
        >
          {scanning ? 'Analyzing...' : 'Scan with AI'}
        </button>
      </div>

      {scanning && (
        <div className="mb-4 bg-blue-50 border border-blue-100 rounded-md p-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-blue-700">
              Gemini is watching each video — please don't close this tab.
            </p>
            <p className="text-xs font-medium text-blue-700">
              {progress.total > 0 ? `${progress.done}/${progress.total} batches` : 'Starting...'}
            </p>
          </div>
          <div className="w-full bg-blue-100 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-600 mb-3">{error}</p>}

      {videos.length > 0 && (
        <>
          <div className="space-y-2 max-h-96 overflow-y-auto mb-4">
            {videos.map((v) => (
              <div key={v.video_id} className="border border-gray-100 rounded-md p-2">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={!!selected[v.video_id]}
                    onChange={(e) => setSelected({ ...selected, [v.video_id]: e.target.checked })}
                  />
                  {v.thumbnail && <img src={v.thumbnail} alt="" className="w-16 h-9 object-cover rounded" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate">{v.title}</p>
                    <span className="text-[10px] text-gray-400 mr-1">{v.source_type === 'shorts' ? '📱 Short' : '🎬 Video'}</span>
                    {v.suggested_category && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${CONFIDENCE_COLOR[v.confidence]}`}>
                        {v.suggested_category} · {v.confidence}
                      </span>
                    )}
                  </div>
                  <select
                    value={assignments[v.video_id] || ''}
                    onChange={(e) => setAssignments({ ...assignments, [v.video_id]: e.target.value })}
                    className="text-xs border border-gray-300 rounded-md px-2 py-1"
                  >
                    <option value="">— Skip —</option>
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                {v.reason && (
                  <p className="text-[10px] text-gray-400 mt-1 ml-8 italic">"{v.reason}"</p>
                )}
              </div>
            ))}
          </div>
          <button
            onClick={handleAddSelected}
            disabled={adding}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {adding ? 'Adding...' : 'Add Selected as Samples'}
          </button>
        </>
      )}
    </div>
  );
}
