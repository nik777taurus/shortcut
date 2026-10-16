import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Button from '../Button/Button';
import { getQrCode } from '../../utils/api';
import {
  saveGuestShortcut,
  getGuestTtlHours,
} from '../../utils/guestShortcuts';
import { ResultCardProps } from '../../utils/types';
import copyIcon from '../../assets/content_copy.svg';
import qrIcon from '../../assets/qr_code.svg';
import autorenewIcon from '../../assets/autorenew.svg';
import checkCircleIcon from '../../assets/check_circle.svg';
import { notify } from '../../services/notification';
import './ResultCard.scss';

// Нормализует URL — добавляет схему если отсутствует
function normalizeUrl(url: string): string {
  return url.startsWith('http') ? url : `https://${url}`;
}

// Программно скачивает файл по ссылке
function triggerDownload(href: string, filename: string): void {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function ResultCard({ link, originalUrl, onNewLink }: ResultCardProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const [qrLoading, setQrLoading] = useState<boolean>(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState<boolean>(false);
  const [qrImageUrl, setQrImageUrl] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout>>();

  // Сбрасываем кэш QR-кода при смене ссылки
  useEffect(() => {
    setQrImageUrl('');
    setIsQrModalOpen(false);
  }, [link.shortcut]);

  // Закрытие модального окна по клавише Escape
  useEffect(() => {
    if (!isQrModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setIsQrModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isQrModalOpen]);

  // Блокировка прокрутки страницы при открытом модальном окне
  useEffect(() => {
    if (!isQrModalOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isQrModalOpen]);

  // Очистка таймера копирования при анмаунте
  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  // Сохраняем гостевую ссылку в localStorage при смене shortcut
  useEffect(() => {
    if (!link.shortcut) return;

    saveGuestShortcut({
      shortUrl: link.shortUrl,
      originalUrl: link.originalUrl,
      shortcut: link.shortcut,
      shortcutId: link.shortcutId ?? link.shortcut, // fallback
      createdAt: link.createdAt,
    });
  }, [link.shortcut]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCopy = async (): Promise<void> => {
    const fullUrl = normalizeUrl(link.shortUrl);

    const markCopied = (): void => {
      setCopied(true);
      notify.success('Ссылка успешно скопирована в буфер обмена');
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 3000);
    };

    try {
      await navigator.clipboard.writeText(fullUrl);
      markCopied();
    } catch (err) {
      console.error('Failed to copy:', err);
      // Fallback для браузеров без Clipboard API
      try {
        const textArea = document.createElement('textarea');
        textArea.value = fullUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy'); // eslint-disable-line deprecation/deprecation
        document.body.removeChild(textArea);
        markCopied();
      } catch (fallbackErr) {
        notify.error('Не удалось скопировать ссылку в буфер');
      }
    }
  };

  const handleQRCode = async (): Promise<void> => {
    if (qrImageUrl) {
      setIsQrModalOpen(true);
      return;
    }

    setQrLoading(true);
    try {
      const qrData = await getQrCode(link.shortcut);
      setQrImageUrl(qrData.qrImageUrl);
      setIsQrModalOpen(true);
    } catch (err) {
      console.error('QR code error:', err);
      notify.apiError(err, 'Не удалось получить QR-код');
    } finally {
      setQrLoading(false);
    }
  };

  const handleCloseModal = (): void => {
    setIsQrModalOpen(false);
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>): void => {
    if (e.target === e.currentTarget) {
      handleCloseModal();
    }
  };

  const handleModalContentClick = (
    e: React.MouseEvent<HTMLDivElement>,
  ): void => {
    e.stopPropagation();
  };

  const handleDownloadQR = async (): Promise<void> => {
    if (!qrImageUrl) return;

    const filename = `qr-${link.shortcut || 'code'}.png`;
    setIsDownloading(true);
    try {
      if (qrImageUrl.startsWith('data:')) {
        triggerDownload(qrImageUrl, filename);
      } else {
        const response = await fetch(qrImageUrl);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        triggerDownload(blobUrl, filename);
        URL.revokeObjectURL(blobUrl);
      }
      notify.success('QR-код успешно скачан');
    } catch (err) {
      console.error('Download QR code error:', err);
      // Fallback: открыть напрямую
      try {
        triggerDownload(qrImageUrl, filename);
        notify.success('QR-код скачивается');
      } catch (fallbackErr) {
        notify.error('Не удалось скачать QR-код');
      }
    } finally {
      setIsDownloading(false);
    }
  };

  const ttl = getGuestTtlHours();

  return (
    <>
      <div className="result-card">
        <div className="result-card__header">
          <div className="result-card__success-icon">
            <img src={checkCircleIcon} alt="Успешно" />
          </div>
          <div className="result-card__text-group">
            <h2 className="result-card__title">Ваша ссылка готова!</h2>
            <p className="result-card__subtitle">
              Короткая ссылка создана и скопирована в буфер обмена
            </p>
          </div>
        </div>

        <div className="result-card__link-section">
          <div className="result-card__link-row">
            <span className="result-card__label">Исходная ссылка</span>
            <div className="result-card__original-url">
              {originalUrl || link.originalUrl}
            </div>
          </div>

          <div className="result-card__link-row">
            <span className="result-card__label">Короткая ссылка</span>
            <div className="result-card__short-url-wrapper">
              <span className="result-card__short-url">{link.shortUrl}</span>
              <div className="result-card__icon-group">
                <button
                  className={`result-card__icon-btn ${copied ? 'result-card__icon-btn--copied' : ''}`}
                  onClick={handleCopy}
                  title="Копировать ссылку"
                  disabled={copied}
                >
                  <img src={copyIcon} alt="Копировать" />
                </button>
                <button
                  className="result-card__icon-btn"
                  onClick={handleQRCode}
                  title={qrLoading ? 'Загрузка QR-кода...' : 'QR-код'}
                  disabled={qrLoading}
                >
                  <img src={qrIcon} alt="QR-код" />
                </button>
              </div>
            </div>

            {/* Предупреждение о временном хранении */}
            <p className="result-card__temporary-warning">
              Гостевая ссылка хранится временно — {ttl} часов.
              Зарегистрируйтесь, чтобы сохранить её навсегда.
            </p>
          </div>
        </div>

        <div className="result-card__actions">
          <Button
            variant="outline"
            onClick={onNewLink}
            className="result-card__new-link-btn"
          >
            Создать новую ссылку
            <img src={autorenewIcon} alt="" className="result-card__btn-icon" />
          </Button>
        </div>
      </div>

      {isQrModalOpen &&
        createPortal(
          <div
            className="qr-modal-overlay"
            onClick={handleBackdropClick}
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-modal-title"
          >
            <div className="qr-modal" onClick={handleModalContentClick}>
              <div className="qr-modal__header">
                <h3 id="qr-modal-title" className="qr-modal__title">
                  QR-код ссылки
                </h3>
                <button
                  type="button"
                  className="qr-modal__close-btn"
                  onClick={handleCloseModal}
                  aria-label="Закрыть"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              <div className="qr-modal__body">
                <div className="qr-modal__image-wrapper">
                  <img
                    src={qrImageUrl}
                    alt={`QR-код для ${link.shortUrl}`}
                    className="qr-modal__image"
                  />
                </div>
                <span className="qr-modal__url">{link.shortUrl}</span>
                <p className="qr-modal__hint">
                  Отсканируйте камерой телефона для быстрого перехода по ссылке
                </p>
              </div>

              <div className="qr-modal__actions">
                <Button
                  variant="primary"
                  onClick={handleDownloadQR}
                  disabled={isDownloading}
                  className="qr-modal__btn"
                >
                  <svg
                    className="qr-modal__download-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  {isDownloading ? 'Скачивание...' : 'Скачать QR-код'}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCloseModal}
                  className="qr-modal__btn"
                >
                  Закрыть
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default ResultCard;
