export type NotificationType = 'success' | 'error' | 'info' | 'warning';

export interface NotificationOptions {
  /** Длительность показа в миллисекундах (по умолчанию 4000) */
  duration?: number;
  /** Возможность закрыть вручную крестиком (по умолчанию true) */
  dismissible?: boolean;
  /** Включение эффекта ripple при появлении (по умолчанию true) */
  ripple?: boolean;
  /** Дополнительный CSS класс */
  className?: string;
}

export interface INotificationService {
  /** Уведомление об успешном действии */
  success(message: string, options?: NotificationOptions): void;
  /** Уведомление об ошибке */
  error(message: string, options?: NotificationOptions): void;
  /** Информационное уведомление */
  info(message: string, options?: NotificationOptions): void;
  /** Предупреждающее уведомление */
  warning(message: string, options?: NotificationOptions): void;
  /** Умная обработка ошибок (Error, Axios/Fetch или строка) */
  apiError(error: unknown, fallbackMessage?: string): void;
  /** Закрыть все открытые уведомления */
  dismissAll(): void;
}
