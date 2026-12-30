// src/services/api.js
// Client API du navigateur → serveur Express.
// - Catalogue : lecture publique, écriture réservée à l'admin (token JWT).
// - Commandes / réservations / inscriptions / devis : endpoints publics dédiés
//   (le total et les stocks sont calculés par le serveur, jamais par le client).

let BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
if (!BASE.endsWith('/api')) BASE += '/api';

const TOKEN_KEY = 'ferme_admin_token';
const PROFILE_KEY = 'ferme_admin_profile';
let adminToken = localStorage.getItem(TOKEN_KEY) || null;
let adminProfile = null;
try {
  adminProfile = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
} catch {
  adminProfile = null;
}

export const setAdminToken = (token) => {
  adminToken = token;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

export const getAdminToken = () => adminToken;

export const getAdminProfile = () => adminProfile;

export const setAdminProfile = (profile) => {
  adminProfile = profile;
  if (profile) localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  else localStorage.removeItem(PROFILE_KEY);
};

// ── Comptes clients (authentification visiteur) ──
const CLIENT_TOKEN_KEY = 'ferme_client_token';
let clientToken = localStorage.getItem(CLIENT_TOKEN_KEY) || null;

export const getClientToken = () => clientToken;

export const setClientToken = (token) => {
  clientToken = token;
  if (token) localStorage.setItem(CLIENT_TOKEN_KEY, token);
  else localStorage.removeItem(CLIENT_TOKEN_KEY);
};

export const clientRequest = (path, options = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (clientToken) headers['Authorization'] = `Bearer ${clientToken}`;
  return fetch(`${BASE}/clients${path}`, { headers, ...options }).then(async (res) => {
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = new Error(body.error || `Erreur ${res.status}`);
      error.status = res.status;
      if (res.status === 401) setClientToken(null);
      throw error;
    }
    return body;
  }).catch((err) => {
    if (err.status) throw err;
    throw new Error('Serveur injoignable. Vérifiez votre connexion.');
  });
};

export const clientApi = {
  register: (data) => clientRequest('/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => clientRequest('/login', { method: 'POST', body: JSON.stringify(data) }),
  me: () => clientRequest('/me'),
  orders: () => clientRequest('/me/orders'),
};

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (adminToken && !headers['Authorization']) headers['Authorization'] = `Bearer ${adminToken}`;
  if (clientToken && path === '/orders') headers['X-Client-Token'] = clientToken;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error('Serveur injoignable. Vérifiez votre connexion ou réessayez plus tard.');
  }

  if (!res.ok) {
    let message = `Erreur API (${res.status}) sur ${path}`;
    try {
      const body = await res.json();
      if (body && body.error) message = body.error;
    } catch {
      // réponse non JSON
    }
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  if (res.status === 204) return null;
  return res.json();
}

// ── Catalogue public (lecture) + admin (écriture) ──
const crud = (resource) => ({
  fetchAll: () => request(`/${resource}`),
  add: (data) => request(`/${resource}`, { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/${resource}/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/${resource}/${id}`, { method: 'DELETE' }),
});

// ── Données clients : admin uniquement (pagination : ?page=&limit=) ──
// Les endpoints paginés renvoient { data, total, page, limit } : on ne conserve
// que le tableau « data » pour que les consommateurs reçoivent toujours un Array.
const adminPaged = (resource) => ({
  fetchAll: async (page = 1, limit = 50) => {
    const payload = await request(`/${resource}?page=${page}&limit=${limit}`);
    if (Array.isArray(payload)) return payload;
    return Array.isArray(payload?.data) ? payload.data : [];
  },
  remove: (id) => request(`/${resource}/${id}`, { method: 'DELETE' }),
});

export const api = {
  plants: crud('plantes'),
  equipment: crud('equipements'),
  trainings: crud('formations'),
  campingSpots: crud('camping_spots'),
  denrees: crud('denrees'),
  orders: { ...adminPaged('commandes'), create: (data) => request('/orders', { method: 'POST', body: JSON.stringify(data) }) },
  reservations: { ...adminPaged('reservations_camping'), create: (data) => request('/reservations', { method: 'POST', body: JSON.stringify(data) }) },
  inscriptions: { ...adminPaged('inscriptions_formations'), create: (data) => request('/inscriptions', { method: 'POST', body: JSON.stringify(data) }) },
  devis: { ...adminPaged('demandes_devis'), create: (data) => request('/devis', { method: 'POST', body: JSON.stringify(data) }) },
  partenariat: { ...adminPaged('demandes_partenariat'), create: (data) => request('/partenariat', { method: 'POST', body: JSON.stringify(data) }) },
  visits: { track: () => request('/visits', { method: 'POST' }) },
  health: () => request('/health'),

  // ── Changement de statut (admin, droit « statuts ») ──
  statuts: {
    set: (table, id, statut) => request(`/admin/${table}/${id}/statut`, { method: 'PUT', body: JSON.stringify({ statut }) }),
  },

  // ── Notifications admin ──
  notifications: {
    fetchAll: (limit = 30) => request(`/admin/notifications?limit=${limit}`),
    markRead: (id) => request(`/admin/notifications/${id}/lu`, { method: 'PUT' }),
    markAllRead: () => request('/admin/notifications/marquer-tout-lu', { method: 'PUT' }),
  },

  // ── CMS éditorial ──
  content: {
    fetchAll: () => request('/content'),
    update: (cle, valeur) => request(`/admin/content/${cle}`, { method: 'PUT', body: JSON.stringify({ valeur }) }),
  },

  // ── Comptes administrateurs (super_admin) ──
  users: {
    fetchAll: () => request('/admin/utilisateurs'),
    add: (data) => request('/admin/utilisateurs', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/admin/utilisateurs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    remove: (id) => request(`/admin/utilisateurs/${id}`, { method: 'DELETE' }),
  },

  // ── Paiements ──
  payments: {
    init: (data) => request('/payments/init', { method: 'POST', body: JSON.stringify(data) }),
    gatewayEnabled: () => request('/payments/config'),
  },
};

export const loginAdmin = async (email, password) => {
  let response;
  try {
    response = await fetch(`${BASE}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new Error('Serveur injoignable. Réessayez plus tard.');
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error || `Erreur HTTP: ${response.status}`);
  }
  if (body.token) {
    setAdminToken(body.token);
    setAdminProfile({ email: body.email || '', nom: body.nom || '', role: body.role || 'super_admin' });
  }
  return body;
};

export const checkAdminToken = async () => {
  if (!adminToken) return false;
  try {
    const info = await request('/admin/check');
    setAdminProfile({ email: info.email || '', nom: '', role: info.role || 'super_admin' });
    return true;
  } catch (err) {
    if (err.status === 401) setAdminToken(null);
    return false;
  }
};

export default api;
