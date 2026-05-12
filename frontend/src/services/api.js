export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const TOKEN_STORAGE_KEY = "smart-study-buddy-token";
const USER_STORAGE_KEY = "smart-study-buddy-user";

function getAuthHeaders() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiRequest(path, options = {}) {
  const headers = {
    ...(options.headers || {}),
    ...getAuthHeaders(),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  return parseResponse(response);
}

async function parseResponse(response) {
  if (!response.ok) {
    let detail = "Request failed";

    try {
      const errorPayload = await response.json();
      detail = errorPayload.detail || detail;
    } catch {
      detail = response.statusText || detail;
    }

    throw new Error(detail);
  }

  return response.json();
}

export async function getHealthStatus() {
  return apiRequest("/health");
}

export async function login(email, password) {
  return apiRequest("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });
}

export async function uploadMaterial(file, title = "") {
  const formData = new FormData();
  formData.append("file", file);

  if (title.trim()) {
    formData.append("title", title.trim());
  }

  const response = await fetch(`${API_BASE_URL}/materials/upload`, {
    method: "POST",
    body: formData,
    headers: getAuthHeaders(),
  });

  return parseResponse(response);
}

export async function getMaterials() {
  return apiRequest("/materials");
}

export async function getMaterial(id) {
  return apiRequest(`/materials/${id}`);
}

export async function deleteMaterial(id) {
  return apiRequest(`/materials/${id}`, {
    method: "DELETE",
  });
}

export async function searchMaterial(id, query) {
  const params = new URLSearchParams({ q: query });
  return apiRequest(`/materials/${id}/search?${params.toString()}`);
}

export function storeAuthSession(session) {
  localStorage.setItem(TOKEN_STORAGE_KEY, session.access_token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(session.user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

export function getStoredAuthSession() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const rawUser = localStorage.getItem(USER_STORAGE_KEY);

  if (!token || !rawUser) {
    return null;
  }

  try {
    return { token, user: JSON.parse(rawUser) };
  } catch {
    clearAuthSession();
    return null;
  }
}
