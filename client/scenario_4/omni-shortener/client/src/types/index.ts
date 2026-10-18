import type { ReactNode } from 'react';

// ─── Domain: Links ─────────────────────────────────────────────────────────────

/** Данные короткой ссылки (ответ API / хранилище) */
export interface LinkData {
  shortUrl: string;
  originalUrl: string;
  createdAt: string;
  isSecure: boolean;
  shortcut: string;
  shortcutId: string;
  securityScore?: number;
}

/** Строка таблицы реестра ссылок */
export interface LinkRow {
  id: string;
  name: string;
  description: string;
  shortUrl: string;
  /** Короткий код ссылки (последний сегмент shortUrl), например "39B4Sc" */
  shortcut?: string;
  targetUrl: string;
  campaign: string;
  tags: string[];
  status: 'активна' | 'неактивна' | 'заблокирована';
  /** Причина блокировки (только для status = 'заблокирована') */
  blockReason?: string | null;
  clicks: number;
  /** ISO 8601 UTC */
  createdAt?: string;
  modifiedAt?: string;
}

// ─── Domain: Campaigns ────────────────────────────────────────────────────────

/**
 * Строка таблицы кампаний.
 * В MVP у кампаний нет статусов (см. контракт бэкенда).
 */
export interface CampaignRow {
  id: string;
  name: string;
  description: string;
  linksCount: number;
  totalClicks: number;
  createdAt: string;
  modifiedAt?: string;
  tags: string[];
}

// ─── Domain: Charts (LinkDetailPage) ─────────────────────────────────────────

export interface DailyDataPoint {
  date: string;
  value: number;
}

/** Статистика переходов по ссылке или кампании (GET .../statistics) */
export interface LinkStatistics {
  total: number;
  unique: number;
  byDay: DailyDataPoint[];
  /** Только для статистики кампании */
  linksCount?: number | null;
}

/** Тег из GET /tags/ */
export interface TagItem {
  name: string;
  count: number;
}

export interface StatCard {
  label: string;
  value: string;
  sub?: string;
}

// ─── Domain: Onboarding (OverviewPage) ───────────────────────────────────────

export interface OnboardingStep {
  number: number;
  title: string;
  description: string;
  active: boolean;
}

// ─── Domain: Security ─────────────────────────────────────────────────────────

export interface SafetyResult {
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

/** Данные безопасности URL из API */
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

/** Данные QR-кода из API */
export interface QrCodeData {
  shortUrl: string;
  qrImageUrl: string;
  shortcut: string;
}

// ─── Guest / Storage ──────────────────────────────────────────────────────────

/** Гостевая ссылка — запись в localStorage для неавторизованных пользователей */
export interface GuestShortcut {
  shortUrl: string;
  originalUrl: string;
  shortcut: string;
  shortcutId: string;
  createdAt: string;
  expiresAt: string;
}

// ─── Domain: Profile ──────────────────────────────────────────────────────────

/** Данные профиля пользователя (Страница «Профиль пользователя») */
export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  position: string;
}

/** Поле, к которому относится ошибка профиля ('' — общая ошибка) */
export type ProfileErrorField = 'email' | 'phone' | 'currentPassword' | '';

/** Структура ошибки мок-API профиля */
export interface ProfileServiceError {
  field: ProfileErrorField;
  message: string;
}

// ─── Component Props ──────────────────────────────────────────────────────────

export interface ButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: () => void;
  className?: string;
}

export interface LinkShortenerProps {
  onShortened: (data: LinkData) => void;
  onShortenSuccess?: () => void;
  isResultMode?: boolean;
  originalUrl?: string;
}

export interface ResultCardProps {
  link: LinkData;
  originalUrl: string;
  onNewLink: () => void;
}

export interface QrModalProps {
  /** Короткий URL для отображения (например "omni/fbl2V") */
  shortUrl: string;
  /** Код ссылки для запроса к API (например "fbl2V") */
  shortcut: string;
  onClose: () => void;
}

export interface ProgressModalProps {
  onClose: () => void;
  onCancel?: () => void;
  onComplete?: () => void;
  duration?: number;
  title?: string;
  successMessage?: string;
  /** Текст ошибки операции — переводит модалку в состояние «Повторить» */
  error?: string;
  /** Повтор операции после ошибки */
  onRetry?: () => void;
}

export interface ShortenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (newLink: LinkRow) => void;
  /** Если передан, модалка работает в режиме редактирования */
  editLink?: LinkRow | null;
  /** Колбэк сохранения изменений в режиме редактирования */
  onEdited?: (updatedLink: LinkRow) => void;
  campaigns?: string[];
  availableTags?: string[];
}

// ─── Validation ───────────────────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  message: string;
  type: 'empty' | 'invalid' | 'blocked' | 'suspicious' | '';
  url?: string;
}

export interface LinkShortenerState {
  url: string;
  isLoading: boolean;
  validationError: string;
  validationType: 'empty' | 'invalid' | 'blocked' | 'suspicious' | '';
  isUrlValid: boolean;
  isChecking: boolean;
  debouncedUrl: string;
  securityMessage: string;
  showSecurityNote: boolean;
}
