import { Notyf } from 'notyf';
import './notification.scss';
import {
  INotificationService,
  NotificationOptions,
} from './notification.types';

/**
 * Конфигурация Notyf под цветовую палитру и параметры проекта
 */
const NOTYF_CONFIG = {
  duration: 4000,
  position: { x: 'right', y: 'bottom' } as const,
  dismissible: true,
  ripple: true,
  types: [
    {
      type: 'success',
      background: 'var(--secondary)', // --secondary / --success
      icon: {
        className: 'notyf__icon--success',
        tagName: 'i' as const,
      },
    },
    {
      type: 'error',
      background: 'var(--error)', // --error
      icon: {
        className: 'notyf__icon--error',
        tagName: 'i' as const,
      },
    },
    {
      type: 'info',
      background: 'var(--primary)', // --primary
      icon: {
        className: 'notyf__icon-info',
        tagName: 'i' as const,
        text: 'i',
      },
    },
    {
      type: 'warning',
      background: 'var(--warning)', // --warning
      icon: {
        className: 'notyf__icon-warning',
        tagName: 'i' as const,
        text: '!',
      },
    },
  ],
};

/**
 * Singleton-сервис уведомлений.
 *
 * Преимущества архитектуры:
 * 1. Инкапсуляция сторонней библиотеки (DIP / Facade pattern) — при смене
 *    Notyf на Sonner / Toastify меняется только реализация внутри этого файла.
 * 2. Lazy Initialization — Notyf создается один раз при первом вызове и безопасен
 *    в средах без DOM (SSR, Vitest/Jest).
 * 3. Единый контейнер уведомлений в DOM без утечек памяти и дублирования разметки.
 * 4. Доступен как внутри React-компонентов (хук useNotification), так и вне React
 *    (в API-клиентах, интерцепторах, утилитах).
 */
class NotificationService implements INotificationService {
  private notyfInstance: Notyf | null = null;

  /**
   * Ленивая инициализация Notyf при первом обращении в браузере.
   */
  private getInstance(): Notyf | null {
    if (typeof window === 'undefined') {
      return null;
    }

    if (!this.notyfInstance) {
      this.notyfInstance = new Notyf(NOTYF_CONFIG);
    }

    return this.notyfInstance;
  }

  public success(message: string, options?: NotificationOptions): void {
    const notyf = this.getInstance();
    if (!notyf) {
      console.log(`[Notification:success] ${message}`);
      return;
    }

    notyf.open({
      type: 'success',
      message,
      duration: options?.duration,
      dismissible: options?.dismissible,
      ripple: options?.ripple,
      className: options?.className,
    });
  }

  public error(message: string, options?: NotificationOptions): void {
    const notyf = this.getInstance();
    if (!notyf) {
      console.error(`[Notification:error] ${message}`);
      return;
    }

    notyf.open({
      type: 'error',
      message,
      duration: options?.duration,
      dismissible: options?.dismissible,
      ripple: options?.ripple,
      className: options?.className,
    });
  }

  public info(message: string, options?: NotificationOptions): void {
    const notyf = this.getInstance();
    if (!notyf) {
      console.info(`[Notification:info] ${message}`);
      return;
    }

    notyf.open({
      type: 'info',
      message,
      duration: options?.duration,
      dismissible: options?.dismissible,
      ripple: options?.ripple,
      className: options?.className,
    });
  }

  public warning(message: string, options?: NotificationOptions): void {
    const notyf = this.getInstance();
    if (!notyf) {
      console.warn(`[Notification:warning] ${message}`);
      return;
    }

    notyf.open({
      type: 'warning',
      message,
      duration: options?.duration,
      dismissible: options?.dismissible,
      ripple: options?.ripple,
      className: options?.className,
    });
  }

  /**
   * Парсит ошибку любого типа (Error, Axios/Fetch Response, строка)
   * и отображает понятное уведомление.
   */
  public apiError(
    error: unknown,
    fallbackMessage: string = 'Произошла непредвиденная ошибка',
  ): void {
    let message = fallbackMessage;

    if (error instanceof Error && error.message) {
      message = error.message;
    } else if (typeof error === 'string' && error.trim()) {
      message = error;
    } else if (
      typeof error === 'object' &&
      error !== null &&
      'message' in error &&
      typeof (error as Record<string, unknown>).message === 'string'
    ) {
      message = (error as Record<string, unknown>).message as string;
    }

    this.error(message);
  }

  public dismissAll(): void {
    this.getInstance()?.dismissAll();
  }
}

/** Экземпляр синглтона для импорта в сервисах и утилитах */
export const notificationService: INotificationService =
  new NotificationService();

/** Короткий псевдоним для удобства разработчиков */
export const notify = notificationService;
