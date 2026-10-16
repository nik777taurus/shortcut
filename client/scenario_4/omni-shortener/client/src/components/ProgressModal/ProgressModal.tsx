import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { notify } from '../../services/notification';
import type { ProgressModalProps } from '../../types';
import './ProgressModal.scss';

export function ProgressModal({
  onClose,
  onCancel,
  onComplete,
  duration = 2400,
  title = 'Загрузка',
  successMessage,
  error,
  onRetry,
}: ProgressModalProps) {
  const [progress, setProgress] = useState(0);
  const isCancelledRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const hasError = Boolean(error);

  // Обработчик закрытия/отмены
  const handleCancel = useCallback(() => {
    isCancelledRef.current = true;
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
    }
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    if (onCancel) {
      onCancel();
    } else {
      onClose();
    }
  }, [onClose, onCancel]);

  // Повтор операции — убирает ошибку и перезапускает прогресс
  const handleRetry = useCallback(() => {
    isCancelledRef.current = false;
    if (onRetry) {
      onRetry();
    }
  }, [onRetry]);

  // Имитация прогресса (при ошибке модалка «замораживается» до Повторить/Отмена)
  useEffect(() => {
    if (hasError) {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return undefined;
    }

    const startTime = Date.now();

    intervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const currentProgress = Math.min((elapsed / duration) * 100, 100);

      setProgress(currentProgress);

      if (currentProgress >= 100) {
        if (intervalRef.current !== null) {
          clearInterval(intervalRef.current);
        }

        // Небольшая задержка при 100%, чтобы пользователь увидел завершение полосы
        timerRef.current = window.setTimeout(() => {
          if (!isCancelledRef.current) {
            if (onComplete) {
              onComplete();
            } else {
              onClose();
            }
            if (successMessage) {
              notify.success(successMessage, { duration: 6000 });
            }
          }
        }, 300);
      }
    }, 30);

    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
      }
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, [duration, onClose, onComplete, successMessage, hasError]);

  // Закрытие по клавише Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleCancel]);

  // Блокировка фоновой прокрутки страницы
  useEffect(() => {
    document.body.classList.add('progress-modal-open');
    return () => {
      document.body.classList.remove('progress-modal-open');
    };
  }, []);

  const handleBackdrop = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleCancel();
    }
  };

  return createPortal(
    <div
      className="progress-modal__overlay"
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="progress-modal-title"
    >
      <div
        className="progress-modal__card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="progress-modal__header">
          <h3 id="progress-modal-title" className="progress-modal__title">
            {title}
          </h3>
          <button
            className="progress-modal__close-btn"
            onClick={handleCancel}
            aria-label="Закрыть"
            type="button"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M13 1L1 13M1 1L13 13"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="progress-modal__progress-container">
          <div
            className="progress-modal__progress-track"
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`progress-modal__progress-bar ${
                hasError ? 'progress-modal__progress-bar--error' : ''
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {hasError && <p className="progress-modal__error-text">{error}</p>}

        <div className="progress-modal__actions">
          <button
            className="progress-modal__cancel-btn"
            onClick={handleCancel}
            type="button"
          >
            Отмена
          </button>
          {hasError && (
            <button
              className="progress-modal__retry-btn"
              onClick={handleRetry}
              type="button"
            >
              Повторить
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default ProgressModal;
