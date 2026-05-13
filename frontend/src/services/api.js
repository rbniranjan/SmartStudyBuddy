export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8011";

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

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(`Failed to reach backend at ${API_BASE_URL}. Check that the API server is running.`);
  }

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

export async function askQuestion(materialId, question) {
  return apiRequest("/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      material_id: materialId,
      question,
    }),
  });
}

export async function getAskHistory() {
  return apiRequest("/ask/history");
}

export async function generateQuiz(materialId, difficulty, totalQuestions) {
  return apiRequest("/quiz/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      material_id: materialId,
      difficulty,
      total_questions: totalQuestions,
    }),
  });
}

export async function getQuiz(quizId) {
  return apiRequest(`/quiz/${quizId}`);
}

export async function submitQuiz(quizId, answers) {
  return apiRequest("/quiz/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      quiz_id: quizId,
      answers,
    }),
  });
}

export async function getQuizHistory() {
  return apiRequest("/quiz/history");
}

export async function getQuizAttemptDetail(attemptId) {
  return apiRequest(`/quiz/attempts/${attemptId}`);
}

export async function getProgress() {
  return apiRequest("/progress");
}

export async function generateStudyPlan(materialId, goal, availableTime) {
  return apiRequest("/study-plan/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      material_id: materialId,
      goal,
      available_time: availableTime,
    }),
  });
}

export async function getLatestStudyPlan() {
  return apiRequest("/study-plan/latest");
}

export function isNotFoundError(error) {
  return String(error?.message || "").toLowerCase().includes("not found");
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
