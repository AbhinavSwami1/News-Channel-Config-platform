import { useEffect, useState } from 'react';
import { api } from '../api/client';

const ACTION_LABELS = {
  'client.created': 'created this client',
  'client.updated': 'updated core info',
  'client.deleted': 'deleted this client',
  'category.added': 'added category',
  'category.removed': 'removed category',
  'sample.added': 'added a sample',
  'sample.reanalyzed': 're-analyzed a sample',
  'sample.edited': 'edited a sample',
  'sample.removed': 'removed a sample',
  'asset.uploaded': 'uploaded a file',
  'asset.removed': 'removed a file',
};

function formatDetails(action, details) {
  if (!details) return '';
  switch (action) {
    case 'category.added':
    case 'category.removed':
      return details.category_name;
    case 'sample.added':
    case 'sample.reanalyzed':
    case 'sample.removed':
      return details.title || details.youtube_url || details.category_name;
    case 'sample.edited':
      return `fields: ${(details.fields || []).join(', ')}`;
    case 'asset.uploaded':
    case 'asset.removed':
      return `${details.asset_type}: ${details.filename}`;
    case 'client.updated':
      return `fields: ${(details.fields || []).join(', ')}`;
    default:
      return '';
  }
}

function timeAgo(dateStr) {
  // Postgres (TIMESTAMPTZ) returns a full ISO string already (e.g.
  // "2026-08-27T11:05:58.794Z"). Older SQLite data used a space-separated,
  // no-timezone format ("2026-08-27 11:05:58") which needed conversion.
  // Handle both: only append 'Z' if the string has no timezone info already.
  const hasTimezone = /[Zz]|[+-]\d{2}:?\d{2}$/.test(dateStr);
  const isoStr = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T');
  const date = new Date(hasTimezone ? isoStr : isoStr + 'Z');
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export default function ActivityTab({ client }) {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const data = await api.getClientActivity(client.id);
    setActivity(data.activity);
    setLoading(false);
  }

  useEffect(() => { load(); }, [client.id]);

  if (loading) return <p className="text-sm text-gray-500">Loading activity...</p>;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900">Activity Log</h3>
        <button onClick={load} className="text-xs text-gray-500 hover:text-gray-900">Refresh</button>
      </div>

      {activity.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">No activity recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {activity.map((entry) => (
            <div key={entry.id} className="flex items-start justify-between border-b border-gray-100 pb-3 last:border-0">
              <div className="text-sm">
                <span className="font-medium text-gray-900">{entry.username}</span>
                <span className="text-gray-600"> {ACTION_LABELS[entry.action] || entry.action}</span>
                {formatDetails(entry.action, entry.details) && (
                  <span className="text-gray-400"> — {formatDetails(entry.action, entry.details)}</span>
                )}
              </div>
              <span className="text-xs text-gray-400 whitespace-nowrap ml-3">{timeAgo(entry.created_at)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
