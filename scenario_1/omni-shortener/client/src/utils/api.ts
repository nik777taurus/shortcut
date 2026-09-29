const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// ---------- Типы ответов бэкенда ----------
interface ApiResponse<T> {
  detail: { code: string; message: string };
  data: T[];
  info: Record<string, unknown>;
}

export interface ShortcutData {
  shortUrl: string;
  originalUrl: string;
  createdAt: string;
  isSecure: boolean;
  shortcut_id: string;
  shortcut: string;
  securityScore: number;
}

export interface UrlSafetyData {
  url: string;
  threatLevel: 'safe' | 'suspicious' | 'blocked';
  isSafe: boolean;
  isSuspicious: boolean;
  isBlocked: boolean;
  reasons: string[];
  score: number;
  timestamp: string;
  checkedBy: string;
  recommendations: string[];
  error?: string;
}

export interface QrCodeData {
  shortUrl: string;
  qrImageUrl: string;
  shortcut: string;
}

// ---------- Вспомогательная функция для обработки ошибок ----------
const handleError = async (
  response: Response,
  fallbackMessage: string,
): Promise<never> => {
  let message = fallbackMessage;
  let code = 'UNKNOWN';

  try {
    const errorData = await response.json();
    if (errorData?.detail?.message) {
      message = errorData.detail.message;
      code = errorData.detail.code || code;
    }
  } catch {
    // игнорируем ошибку парсинга
  }

  const error = new Error(message);
  (error as Error & { code?: string }).code = code;
  throw error;
};

// ---------- Публичные эндпоинты ----------

// POST /public/shortcut/ — создать короткую ссылку
export const createShortcut = async (url: string): Promise<ShortcutData> => {
  const response = await fetch(`${API_BASE_URL}/public/shortcut/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    await handleError(response, 'Ошибка при создании ссылки');
  }

  const data: ApiResponse<ShortcutData> = await response.json();
  return data.data[0];
};

// POST /public/check-url/ — проверить URL
export const checkUrlSafety = async (url: string): Promise<UrlSafetyData> => {
  const response = await fetch(`${API_BASE_URL}/public/check-url/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  if (!response.ok) {
    await handleError(response, 'Ошибка при проверке URL');
  }

  const data: ApiResponse<UrlSafetyData> = await response.json();
  return data.data[0];
};

// GET /public/qr/{code} — получить QR-код
export const getQrCode = async (shortcutCode: string): Promise<QrCodeData> => {
  const response = await fetch(`${API_BASE_URL}/public/qr/${shortcutCode}`);

  if (!response.ok) {
    await handleError(response, 'Ошибка при получении QR-кода');
  }

  const data: ApiResponse<QrCodeData> = await response.json();
  return data.data[0];
};

// POST /shortcut/{code}/claim — сохранить гостевую ссылку после авторизации
export const claimShortcut = async (
  shortcutCode: string,
  projectId: string,
  accessToken: string,
): Promise<void> => {
  const response = await fetch(
    `${API_BASE_URL}/shortcut/${shortcutCode}/claim`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Project-ID': projectId,
      },
    },
  );

  if (!response.ok) {
    await handleError(response, 'Не удалось сохранить ссылку');
  }
};
