import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api/client';

export default function Team() {
  const currentUser = JSON.parse(localStorage.getItem('auth_user') || 'null');

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState(null);

  const [passwordEditId, setPasswordEditId] = useState(null);
  const [passwordValue, setPasswordValue] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [rowError, setRowError] = useState({});

  const [deletingId, setDeletingId] = useState(null);

  async function loadUsers() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getTeamUsers();
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (currentUser?.is_admin) loadUsers();
  }, []);

  // Guard: only admins can view this page
  if (!currentUser?.is_admin) {
    return <Navigate to="/" replace />;
  }

  async function handleAdd(e) {
    e.preventDefault();
    setAddError(null);
    if (!newUsername.trim() || newPassword.length < 6) {
      setAddError('Username required, password must be at least 6 characters');
      return;
    }
    setAdding(true);
    try {
      await api.addTeamUser({ username: newUsername.trim(), password: newPassword, is_admin: newIsAdmin });
      setNewUsername('');
      setNewPassword('');
      setNewIsAdmin(false);
      setShowAddForm(false);
      loadUsers();
    } catch (err) {
      setAddError(err.message);
    } finally {
      setAdding(false);
    }
  }

  function startPasswordEdit(userId) {
    setPasswordEditId(userId);
    setPasswordValue('');
    setRowError((prev) => ({ ...prev, [userId]: null }));
  }

  function cancelPasswordEdit() {
    setPasswordEditId(null);
    setPasswordValue('');
  }

  async function handleSavePassword(userId) {
    if (passwordValue.length < 6) {
      setRowError((prev) => ({ ...prev, [userId]: 'Password must be at least 6 characters' }));
      return;
    }
    setSavingPassword(true);
    try {
      await api.updateTeamUserPassword(userId, passwordValue);
      setPasswordEditId(null);
      setPasswordValue('');
      setRowError((prev) => ({ ...prev, [userId]: null }));
    } catch (err) {
      setRowError((prev) => ({ ...prev, [userId]: err.message }));
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleDelete(userId, username) {
    if (!confirm(`Remove "${username}" from the team? This cannot be undone.`)) return;
    setDeletingId(userId);
    try {
      await api.deleteTeamUser(userId);
      loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <Link to="/" className="text-sm text-gray-500 hover:text-gray-900">← Back to clients</Link>

      <div className="flex items-center justify-between mt-4 mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Team members</h1>
          <p className="text-sm text-gray-500 mt-1">Manage who can access this tool. Admin only.</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800"
        >
          + Add member
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAdd} className="mb-8 bg-white border border-gray-200 rounded-lg p-5 space-y-3">
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Username"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
            <input
              type="password"
              placeholder="Password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
            <button
              type="submit"
              disabled={adding}
              className="bg-gray-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-800 disabled:opacity-50 whitespace-nowrap"
            >
              {adding ? 'Adding...' : 'Add'}
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input
              type="checkbox"
              checked={newIsAdmin}
              onChange={(e) => setNewIsAdmin(e.target.checked)}
            />
            Make this user an admin (can manage team & everyone's passwords)
          </label>
          {addError && <p className="text-xs text-red-600">{addError}</p>}
        </form>
      )}

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Loading team...</p>
      ) : (
        <div className="grid gap-2">
          {users.map((u) => (
            <div key={u.id} className="bg-white border border-gray-200 rounded-lg px-5 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {u.username}
                    {currentUser?.id === u.id && (
                      <span className="ml-2 text-xs text-gray-400">(you)</span>
                    )}
                    {u.is_admin ? (
                      <span className="ml-2 text-[10px] uppercase tracking-wide text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                        Admin
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-gray-400">
                    Added {new Date(u.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => startPasswordEdit(u.id)}
                    className="text-xs text-gray-500 hover:text-gray-900"
                  >
                    Reset password
                  </button>
                  <button
                    onClick={() => handleDelete(u.id, u.username)}
                    disabled={deletingId === u.id}
                    className="text-xs text-red-500 hover:text-red-700 disabled:opacity-50"
                  >
                    {deletingId === u.id ? 'Removing...' : 'Delete'}
                  </button>
                </div>
              </div>

              {passwordEditId === u.id && (
                <div className="mt-3 pt-3 border-t border-gray-100 flex gap-2 items-start">
                  <div className="flex-1">
                    <input
                      type="password"
                      autoFocus
                      placeholder="New password (min 6 chars)"
                      value={passwordValue}
                      onChange={(e) => setPasswordValue(e.target.value)}
                      className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
                    />
                    {rowError[u.id] && (
                      <p className="text-xs text-red-600 mt-1">{rowError[u.id]}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleSavePassword(u.id)}
                    disabled={savingPassword}
                    className="bg-gray-900 text-white px-3 py-1.5 rounded-md text-xs font-medium hover:bg-gray-800 disabled:opacity-50"
                  >
                    {savingPassword ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={cancelPasswordEdit}
                    className="text-xs text-gray-500 hover:text-gray-900 px-2 py-1.5"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
