/**
 * Centralized API Client for RoomNest
 * Connects the React UI directly to the MongoDB-backed Express REST API.
 */

const resolveApiBase = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isLocalOrLan =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      /^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
    if (isLocalOrLan) {
      return '/api';
    }
  }
  return 'https://roomnest-m8uu.onrender.com/api';
};

export const API_BASE = resolveApiBase();

export const getAuthToken = () => {
  try {
    return localStorage.getItem('rn_auth_token') || '';
  } catch {
    return '';
  }
};

export const setAuthToken = (token) => {
  try {
    if (token) localStorage.setItem('rn_auth_token', token);
    else localStorage.removeItem('rn_auth_token');
  } catch {}
};

async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      payload?.errors?.[0]?.message ||
      payload?.message ||
      `Request failed with status ${res.status}`;
    const err = new Error(errMsg);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export const fetchCitiesApi = () => apiRequest('/properties/cities');

export const fetchPropertyByIdApi = (id) => apiRequest(`/properties/${encodeURIComponent(id)}`);

export const fetchPropertiesApi = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'All' && v !== 'all') {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/properties${suffix}`);
};

export const fetchLocationsApi = (city) => {
  const suffix = city && city !== 'All' ? `?city=${encodeURIComponent(city)}` : '';
  return apiRequest(`/locations${suffix}`);
};

export const loginUserApi = (identifier, password) =>
  apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password })
  });

export const registerUserApi = (data) =>
  apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data)
  });

export const fetchCurrentUserApi = () => apiRequest('/auth/me');

export const getAuthProvidersApi = () => apiRequest('/auth/providers');

export const requestOtpApi = (identifier) =>
  apiRequest('/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({ identifier })
  });

export const verifyOtpApi = (identifier, code) =>
  apiRequest('/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ identifier, code })
  });

export const forgotPasswordApi = (identifier) =>
  apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ identifier })
  });

export const resetPasswordApi = (identifier, code, newPassword) =>
  apiRequest('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ identifier, code, newPassword })
  });

export const googleAuthApi = (idToken, role = 'tenant') =>
  apiRequest('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken, role })
  });

export const sendAssistantMessageApi = (payload) =>
  apiRequest('/assistant/chat', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

export const sendAssistantFeedbackApi = (payload) =>
  apiRequest('/assistant/feedback', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

export const getAssistantTelemetryApi = () => apiRequest('/assistant/telemetry');

export const createPropertyApi = (data) =>
  apiRequest('/properties', {
    method: 'POST',
    body: JSON.stringify(data)
  });

export const updatePropertyStatusApi = (id, statusData) =>
  apiRequest(`/properties/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(statusData)
  });

export const deletePropertyApi = (id) =>
  apiRequest(`/properties/${id}`, {
    method: 'DELETE'
  });

export const scheduleVisitApi = (data) =>
  apiRequest('/visits', {
    method: 'POST',
    body: JSON.stringify(data)
  });

export const fetchMyVisitsApi = () => apiRequest('/visits/my');

export const updateVisitStatusApi = (id, statusData) =>
  apiRequest(`/visits/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(statusData)
  });

export const verifyPropertyAdminApi = (id, approved = true, notes = '') =>
  apiRequest(`/admin/properties/${id}/${approved ? 'verify' : 'reject'}`, {
    method: 'POST',
    body: JSON.stringify({ notes })
  });

export const fetchNearbyServicesApi = (city, category) => {
  const qs = new URLSearchParams();
  if (city && city !== 'All') qs.set('city', city);
  if (category && category !== 'All') qs.set('category', category);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/services/nearby${suffix}`);
};

export const bookServiceApi = (data) =>
  apiRequest('/services/book', {
    method: 'POST',
    body: JSON.stringify(data)
  });

export const fetchMyServiceBookingsApi = () => apiRequest('/services/bookings/my');

export const fetchForumPostsApi = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v && v !== 'All') qs.set(k, String(v));
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/forum${suffix}`);
};

export const createForumPostApi = (data) =>
  apiRequest('/forum', {
    method: 'POST',
    body: JSON.stringify(data)
  });

export const deleteForumPostApi = (id) =>
  apiRequest(`/forum/${id}`, {
    method: 'DELETE'
  });

export const createPaymentOrderApi = (data) =>
  apiRequest('/payments/create-order', {
    method: 'POST',
    body: JSON.stringify(data)
  });

export const verifyPaymentApi = (data) =>
  apiRequest('/payments/verify', {
    method: 'POST',
    body: JSON.stringify(data)
  });

export const refundPaymentApi = (id) =>
  apiRequest(`/payments/${id}/refund`, {
    method: 'POST'
  });

export const fetchMyTransactionsApi = () => apiRequest('/payments/my');

export const fetchUnitEconomicsApi = () => apiRequest('/payments/unit-economics');
