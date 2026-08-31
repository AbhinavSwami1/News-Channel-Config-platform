import { useState } from 'react';
import { api } from '../api/client';

export default function ExportTab({ client }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [error, setError] = useState(null);

  async function handleDownload() {
    setDownloading(true);
    setError(null);
    try {
      const blob = await api.downloadExportZip(client.id);
      const url = window.URL.createObjectURL(blob);
      // See note in handleDownloadReport above -- opening in a new tab is more
      // reliable than a programmatic download link across browsers. Zips will
      // typically download automatically from the new tab anyway since browsers
      // don't render zip content inline.
      window.open(url, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading(false);
    }
  }

  async function handleDownloadReport() {
    setDownloadingReport(true);
    setError(null);
    try {
      const blob = await api.downloadExportReport(client.id);
      const url = window.URL.createObjectURL(blob);
      // Open in a new tab instead of triggering a programmatic <a> click download.
      // Some browsers (notably Brave, with certain Shields configurations) silently
      // block auto-download links created via JS, with no visible error -- opening
      // the blob URL directly in a tab is far more reliable across browsers, and
      // the user can just use the browser's own "Save As" from there if they want
      // a local copy.
      window.open(url, '_blank');
      // Revoke a bit later so the new tab has time to actually load the blob.
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloadingReport(false);
    }
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5">
      <h3 className="text-sm font-semibold text-gray-900 mb-2">Export Channel Configuration</h3>
      <p className="text-sm text-gray-500 mb-4">
        Storage is the source of truth — this export is a point-in-time snapshot. Get a clean, readable PDF report,
        or the full ZIP snapshot containing config (JSON), the same PDF report, and all uploaded asset files.
      </p>

      {error && <p className="text-xs text-red-600 mb-3">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button
          onClick={handleDownloadReport}
          disabled={downloadingReport}
          className="inline-block bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {downloadingReport ? 'Preparing PDF...' : '📄 Download Report (PDF)'}
        </button>

        <button
          onClick={handleDownload}
          disabled={downloading}
          className="inline-block bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
        >
          {downloading ? 'Preparing ZIP...' : '🗂️ Download ZIP Snapshot'}
        </button>
      </div>
    </div>
  );
}
