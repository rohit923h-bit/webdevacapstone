const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const STORAGE_KEY = 'hirehub_auth';

export function getStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredAuth(authData) {
  if (!authData) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(authData));
  }
}

let refreshPromise = null;

async function refreshAccessToken() {
  const stored = getStoredAuth();
  if (!stored?.refreshToken) {
    throw new Error('No refresh token available');
  }

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: stored.refreshToken }),
    })
      .then(async (res) => {
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          setStoredAuth(null);
          throw new Error(payload.message || 'Session expired');
        }
        const updated = {
          user: payload.data.user,
          accessToken: payload.data.accessToken,
          refreshToken: payload.data.refreshToken,
        };
        setStoredAuth(updated);
        window.dispatchEvent(new CustomEvent('hirehub:authUpdated', { detail: updated }));
        return updated.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function apiFetch(endpoint, options = {}, retryOn401 = true) {
  const stored = getStoredAuth();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (stored?.accessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${stored.accessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (
    response.status === 401 &&
    retryOn401 &&
    stored?.refreshToken &&
    !endpoint.startsWith('/auth/login') &&
    !endpoint.startsWith('/auth/register') &&
    !endpoint.startsWith('/auth/refresh')
  ) {
    try {
      const newAccessToken = await refreshAccessToken();
      return apiFetch(
        endpoint,
        {
          ...options,
          headers: {
            ...(options.headers || {}),
            Authorization: `Bearer ${newAccessToken}`,
          },
        },
        false
      );
    } catch (refreshError) {
      window.dispatchEvent(new CustomEvent('hirehub:authExpired'));
      throw refreshError;
    }
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.details = data.details;
    throw error;
  }

  return data;
}
