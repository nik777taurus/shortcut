import type { ReactNode } from 'react';

// Типы для ссылки
export interface LinkData {
  shortUrl: string;
  originalUrl: string;
  createdAt: string;
  isSecure: boolean;
  shortcut: string;
  shortcutId: string;
  securityScore?: number;
}

// Типы для ответа проверки безопасности (простой интерфейс)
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

// Типы для пропсов компонентов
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
  onShortenSuccess?: () => void; // ← НОВОЕ
  isResultMode?: boolean;
  originalUrl?: string;
}

export interface ResultCardProps {
  link: LinkData;
  originalUrl: string;
  onNewLink: () => void;
}

// Типы для состояния валидации
export interface ValidationResult {
  valid: boolean;
  message: string;
  type: 'empty' | 'invalid' | 'blocked' | 'suspicious' | '';
  url?: string;
}

// Типы для состояния компонента LinkShortener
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

// Гостевая ссылка — запись, которая хранится в localStorage
// для неавторизованных пользователей
export interface GuestShortcut {
  shortUrl: string;
  originalUrl: string;
  shortcut: string;
  shortcutId: string;
  createdAt: string;
  expiresAt: string;
}
