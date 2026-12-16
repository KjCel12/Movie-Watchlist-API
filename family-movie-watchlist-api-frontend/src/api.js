const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";
const TOKEN_KEY = "family_watchlist_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function decodeJwtPayload(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((ch) => `%${`00${ch.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || data.message || "Request failed.");
  }

  return data;
}

export function registerAccount(payload) {
  return request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginAccount(credentials) {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function getUserWatchlist(userId) {
  return request(`/api/watchlist/${userId}`);
}

export function addWatchlistMovie(userId, movie) {
  return request(`/api/watchlist/${userId}/movies`, {
    method: "POST",
    body: JSON.stringify(movie),
  });
}

export function updateWatchlistMovie(userId, movieId, movie) {
  return request(`/api/watchlist/${userId}/movies/${movieId}`, {
    method: "PUT",
    body: JSON.stringify(movie),
  });
}

export function deleteWatchlistMovie(userId, movieId) {
  return request(`/api/watchlist/${userId}/movies/${movieId}`, {
    method: "DELETE",
  });
}