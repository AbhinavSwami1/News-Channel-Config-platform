import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

export default function ClientList() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState({});
  const navigate = useNavigate();

  async function loadClients() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getClients();
      setClients(data.clients);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClients();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!newClientName.trim()) return;
    setCreating(true);
    try {
      const data = await api.createClient({ name: newClientName.trim() });
      setNewClientName('');
      setShowCreateForm(false);
      navigate(`/clients/${data.client.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(e, clientId, clientName) {
    e.stopPropagation();
    const confirmed = window.confirm(
      `Delete "${clientName}"? This permanently removes all categories, samples, metadata, and uploaded files for this client. This cannot be undone.`
    );
    if (!confirmed) return;

    setDeleting({ ...deleting, [clientId]: true });
    try {
      await api.deleteClient(clientId);
      await loadClients();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting({ ...deleting, [clientId]: false });
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Client Channel Configurations</h1>
          <p className="text-sm text-gray-500 mt-1">
            Centralized onboarding, metadata, thumbnails & branding for all news clients.
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800"
        >
          + New Client
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleCreate} className="mb-8 bg-white border border-gray-200 rounded-lg p-5 flex gap-3">
          <input
            type="text"
            autoFocus
            placeholder="Client / Channel name"
            value={newClientName}
            onChange={(e) => setNewClientName(e.target.value)}
            className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
          <button
            type="submit"
            disabled={creating}
            className="bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
          >
            {creating ? 'Creating...' : 'Create'}
          </button>
        </form>
      )}

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-gray-500 text-sm">Loading clients...</p>
      ) : clients.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-sm">No clients yet. Create one to start onboarding.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {clients.map((client) => (
            <div
              key={client.id}
              onClick={() => navigate(`/clients/${client.id}`)}
              className="cursor-pointer text-left bg-white border border-gray-200 rounded-lg px-5 py-4 hover:border-gray-400 transition-colors flex items-center justify-between"
            >
              <div>
                <p className="font-medium text-gray-900">{client.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {client.language || 'No language set'} · {client.status}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={(e) => handleDelete(e, client.id, client.name)}
                  disabled={deleting[client.id]}
                  className="text-xs text-red-500 hover:text-red-700 disabled:opacity-50"
                >
                  {deleting[client.id] ? 'Deleting...' : 'Delete'}
                </button>
                <span className="text-gray-300">→</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
