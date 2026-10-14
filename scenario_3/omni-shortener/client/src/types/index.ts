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
  targetUrl: string;
  campaign: string;
  tags: string[];
  status: 'активна' | 'неактивна' | 'заблокирована';
  clicks: number;
}

// ─── Domain: Campaigns ────────────────────────────────────────────────────────

export type CampaignStatus = 'активна' | 'завершена' | 'приостановлена';

/** Строка таблицы кампаний */
export interface CampaignRow {
  id: string;
  name: string;
  description: string;
  status: CampaignStatus;
  linksCount: number;
  shortLinksCount: number;
  totalClicks: number;
  createdAt: string;
  tags: string[];
}

// ─── Domain: Charts (LinkDetailPage) ─────────────────────────────────────────

export interface DailyDataPoint {
  date: string;
  value: number;
}

export interface HourlyDataPoint {
  time: string;
  value: number;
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
