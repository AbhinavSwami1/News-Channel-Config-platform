import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import OverviewTab from '../components/OverviewTab';
import CategoriesTab from '../components/CategoriesTab';
import MetadataTab from '../components/MetadataTab';
import AssetsTab from '../components/AssetsTab';
import ExportTab from '../components/ExportTab';
import ActivityTab from '../components/ActivityTab';

const TABS = ['Overview', 'Categories & Samples', 'Metadata', 'Thumbnails & Branding', 'Export', 'Activity'];

export default function ClientWorkspace() {
  const { clientId } = useParams();
  const [client, setClient] = useState(null);
  const [status, setStatus] = useState(null);
  const [config, setConfig] = useState(null);
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    const [clientData, statusData, configData] = await Promise.all([
      api.getClient(clientId),
      api.getStatus(clientId),
      api.getConfig(),
    ]);
    setClient(clientData.client);
    setStatus(statusData.status);
    setConfig(configData);
    setLoading(false);
  }

  useEffect(() => { loadAll(); }, [clientId]);

  if (loading || !client) {
    return <div className="max-w-5xl mx-auto px-6 py-10 text-sm text-gray-500">Loading...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <Link to="/" className="text-sm text-gray-500 hover:text-gray-900">← Back to clients</Link>
      <h1 className="text-2xl font-semibold text-gray-900 mt-3">{client.name}</h1>
      <p className="text-sm text-gray-500 mt-1">
        {status?.overall_complete ? '✓ Fully configured' : '⚠️ Onboarding in progress'}
      </p>

      <div className="flex gap-1 border-b border-gray-200 mt-6 mb-6 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 -mb-px ${
              activeTab === tab
                ? 'border-gray-900 text-gray-900'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Overview' && <OverviewTab key={client.id} client={client} status={status} onUpdated={loadAll} />}
      {activeTab === 'Categories & Samples' && (
        <CategoriesTab client={client} availableCategories={config.categories} status={status} onUpdated={loadAll} />
      )}
      {activeTab === 'Metadata' && <MetadataTab client={client} />}
      {activeTab === 'Thumbnails & Branding' && <AssetsTab client={client} onUpdated={loadAll} />}
      {activeTab === 'Export' && <ExportTab client={client} />}
      {activeTab === 'Activity' && <ActivityTab client={client} />}
    </div>
  );
}
