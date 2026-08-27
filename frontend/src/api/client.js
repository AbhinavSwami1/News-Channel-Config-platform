const BASE_URL = import.meta.env.VITE_API_BASE_URL;

async function request(path, options = {}) {
  const token = localStorage.getItem('auth_token');

  const headers = options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { ...headers, ...(options.headers || {}) },
    ...options,
  });

  if (res.status === 401) {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    window.location.href = '/login';
    throw new Error('Session expired, please sign in again');
  }

  if (!res.ok) {
    let message = `Request failed: ${res.status}`;
    try {
      const errBody = await res.json();
      message = errBody?.error?.message || message;
    } catch (_) {}
    throw new Error(message);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res;
}

export const api = {
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request('/auth/me'),
  getTeamUsers: () => request('/auth/users'),
  addTeamUser: (data) => request('/auth/users', { method: 'POST', body: JSON.stringify(data) }),
  updateTeamUserPassword: (id, password) => request(`/auth/users/${id}/password`, { method: 'PUT', body: JSON.stringify({ password }) }),
  deleteTeamUser: (id) => request(`/auth/users/${id}`, { method: 'DELETE' }),

  getConfig: () => request('/config'),

  getClients: () => request('/clients'),
  getClient: (id) => request(`/clients/${id}`),
  createClient: (data) => request('/clients', { method: 'POST', body: JSON.stringify(data) }),
  updateClient: (id, data) => request(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteClient: (id) => request(`/clients/${id}`, { method: 'DELETE' }),

  getCategories: (clientId) => request(`/clients/${clientId}/categories`),
  addCategory: (clientId, categoryName) =>
    request(`/clients/${clientId}/categories`, { method: 'POST', body: JSON.stringify({ category_name: categoryName }) }),
  removeCategory: (clientId, categoryId) =>
    request(`/clients/${clientId}/categories/${categoryId}`, { method: 'DELETE' }),

  getSamples: (categoryId) => request(`/categories/${categoryId}/samples`),
  addSample: (categoryId, youtubeUrl) =>
    request(`/categories/${categoryId}/samples`, { method: 'POST', body: JSON.stringify({ youtube_url: youtubeUrl }) }),
  reanalyzeSample: (sampleId) => request(`/categories/samples/${sampleId}/reanalyze`, { method: 'POST' }),
  updateSampleOverrides: (sampleId, overrides) =>
    request(`/categories/samples/${sampleId}/overrides`, { method: 'PUT', body: JSON.stringify(overrides) }),
  deleteSample: (sampleId) => request(`/categories/samples/${sampleId}`, { method: 'DELETE' }),

  getMetadataRequirements: (clientId) => request(`/clients/${clientId}/metadata-requirements`),
  updateMetadataRequirements: (clientId, data) =>
    request(`/clients/${clientId}/metadata-requirements`, { method: 'PUT', body: JSON.stringify(data) }),

  getReferenceSamples: (category) => request(`/reference-samples${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  createReferenceSample: (data) => request('/reference-samples', { method: 'POST', body: JSON.stringify(data) }),

  getAssets: (clientId) => request(`/clients/${clientId}/assets`),
  uploadAsset: (clientId, assetType, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request(`/clients/${clientId}/assets/${assetType}`, { method: 'POST', body: formData });
  },
  deleteAsset: (clientId, assetId) => request(`/clients/${clientId}/assets/${assetId}`, { method: 'DELETE' }),

  getStatus: (clientId) => request(`/clients/${clientId}/status`),

  getExportJson: (clientId) => request(`/clients/${clientId}/export/json`),
  getExportReportUrl: (clientId) => `${BASE_URL}/clients/${clientId}/export/report`,
  downloadExportReport: async (clientId) => {
    const token = localStorage.getItem('auth_token');
    const res = await fetch(`${BASE_URL}/clients/${clientId}/export/report`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      let message = `Report download failed: ${res.status}`;
      try {
        const errBody = await res.json();
        message = errBody?.error?.message || message;
      } catch (_) {}
      throw new Error(message);
    }
    return res.blob();
  },
  getExportZipUrl: (clientId) => `${BASE_URL}/clients/${clientId}/export/zip`,
  downloadExportZip: async (clientId) => {
    const token = localStorage.getItem('auth_token');
    const res = await fetch(`${BASE_URL}/clients/${clientId}/export/zip`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      let message = `Export failed: ${res.status}`;
      try {
        const errBody = await res.json();
        message = errBody?.error?.message || message;
      } catch (_) {}
      throw new Error(message);
    }
    return res.blob();
  },

  startChannelScan: (channelUrl, clientId) => request('/channel-scan', { method: 'POST', body: JSON.stringify({ channel_url: channelUrl, client_id: clientId }) }),
  getChannelScanStatus: (jobId) => request(`/channel-scan/${jobId}`),

  getAutoSuggest: (clientId) => request(`/clients/${clientId}/auto-suggest`),
  getReferenceThumbnails: (clientId) => request(`/clients/${clientId}/reference-thumbnails`),
  getDynamicValueSuggestions: (clientId) => request(`/clients/${clientId}/suggest-dynamic-values`),

  getClientActivity: (clientId) => request(`/clients/${clientId}/activity`),
};
