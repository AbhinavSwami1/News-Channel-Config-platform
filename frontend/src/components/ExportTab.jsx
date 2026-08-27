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
      const a = document.createElement('a');
      a.href = url;
      a.download = `${client.name.replace(/[^a-z0-9]/gi, '_')}_export.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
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
      const a = document.createElement('a');
      a.href = url;
      a.download = `${client.name.replace(/[^a-z0-9]/gi, '_')}_report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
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
