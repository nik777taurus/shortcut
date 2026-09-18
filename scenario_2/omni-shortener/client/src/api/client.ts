import type { ApiError } from './types';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000';

const TOKEN_KEY = 'access_token';
const PROJECT_KEY = 'project_id';

// ---------- Работа с токеном ----------

export const getToken = (): string | null =>
  localStorage.getItem(TOKEN_KEY);

export const getProjectId = (): string | null =>
  localStorage.getItem(PROJECT_KEY);

export const setAuth = (token: string, projectId: string): void => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(PROJECT_KEY, projectId);
};

export const clearAuth = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(PROJECT_KEY);
};

// ---------- Обработка ошибок ----------

async function toApiError(
  response: Response,
  fallback: string
): Promise<ApiError> {
  let message = fallback;
  let code = 'UNKNOWN';

  try {
    const body = await response.json();
    if (body?.detail?.message) {
      message = body.detail.message;
      code = body.detail.code || code;
    } else if (typeof body?.detail === 'string') {
      message = body.detail;
    }
  } catch {
    // тело не JSON — оставляем fallback
  }

  const err = new Error(message) as ApiError;
  err.code = code;
  err.status = response.status;
  return err;
}

// ---------- Основной запрос ----------

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  params?: Record<string, string | number | undefined>;
  auth?: boolean; // подставлять ли Authorization / Project-ID
  signal?: AbortSignal;
}

export async function request<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    method = 'GET',
    body,
    params,
    auth = false,
    signal,
  } = options;

  const url = new URL(`${API_BASE_URL}${path}`);

  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    });
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (auth) {
    const token = getToken();
    const projectId = getProjectId();

    if (token) headers.Authorization = `Bearer ${token}`;
    if (projectId) headers['Project-ID'] = projectId;
  }

  const response = await fetch(url.toString(), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  // 401 — сбрасываем токен, пробрасываем ошибку
  if (response.status === 401) {
    clearAuth();
    const err = new Error('Требуется авторизация') as ApiError;
    err.code = 'UNAUTHORIZED';
    err.status = 401;
    throw err;
  }

  if (!response.ok) {
    throw await toApiError(response, 'Ошибка запроса');
  }

  // 204 No Content — тело пустое
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}