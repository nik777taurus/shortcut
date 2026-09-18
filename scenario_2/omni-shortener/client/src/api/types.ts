// Обёртка ответа бэкенда
export interface ApiResponse<T> {
  detail: { code: string; message: string };
  data: T[];
  info: Record<string, unknown>;
}

export interface PaginatedInfo {
  api_version?: string;
  count?: number;
  total?: number;
  page?: number;
  page_size?: number;
}

export interface PaginatedResponse<T> {
  detail: { code: string; message: string };
  data: T[];
  info: PaginatedInfo;
}

// ---------- Публичные эндпоинты ----------

export interface PublicLinkData {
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

// ---------- Protected эндпоинты ----------

export interface ShortcutFullBody {
  shortcutId: string;
  title: string;
  target: string;
  description?: string | null;
  shortUrl: string;
  shortcut: string;
  status: 'active' | 'inactive';
  qrImageUrl?: string | null;
  clicksCount: number;
  createdAt: string;
  modifiedAt: string;
}

export interface ShortcutCreateBody {
  title: string;
  target: string;
  description?: string;
}

export interface ShortcutUpdateBody {
  title?: string;
  target?: string;
  description?: string | null;
}

export interface ShortcutListParams {
  page?: number;
  per_page?: number;
  search?: string;
  created_after?: string;
  created_before?: string;
  status_filter?: 'active' | 'inactive';
  sort_by?: 'createdAt' | 'clicksCount' | 'status';
  sort_order?: 'asc' | 'desc';
}

// ---------- Ошибки ----------

export interface ApiError extends Error {
  code?: string;
  status?: number;
}