import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Spinner } from '@chakra-ui/react';
import { CloseIcon, DownloadIcon } from '@chakra-ui/icons';
import { getQrCode } from '../../utils/api';
import { notify } from '../../services/notification';
import type { QrModalProps } from '../../types';
import './QrModal.scss';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function triggerDownload(href: string, filename: string): void {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// ─── Component ────────────────────────────────────────────────────────────────

export function QrModal({ shortUrl, shortcut, onClose }: QrModalProps) {
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Загрузка QR
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    getQrCode(shortcut)
      .then((data) => {
        if (!cancelled) {
          setQrImageUrl(data.qrImageUrl);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          // @ts-ignore
          if (import.meta.env.DEV) {
            // TODO: убрать изображение-заглушку когда будет бэкенд
            setQrImageUrl('/qr-example.png');
            setLoading(false);
          } else {
            setLoadError(true);
            setLoading(false);
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, [shortcut]);

  // Закрытие по Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  // Блокировка прокрутки
  useEffect(() => {
    document.body.classList.add('qr-modal-open');
    return () => {
      document.body.classList.remove('qr-modal-open');
    };
  }, []);

  const doDownload = async (ext: 'png' | 'svg') => {
    if (!qrImageUrl) return;
    const filename = `qr-${shortcut}.${ext}`;
    setIsDownloading(true);
    try {
      if (qrImageUrl.startsWith('data:')) {
        triggerDownload(qrImageUrl, filename);
      } else {
        const res = await fetch(qrImageUrl);
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        triggerDownload(blobUrl, filename);
        URL.revokeObjectURL(blobUrl);
      }
      notify.success(`QR-код (${ext.toUpperCase()}) успешно скачан`);
    } catch {
      triggerDownload(qrImageUrl, filename);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleBackdrop = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  const canDownload = !loading && !loadError && !isDownloading;

  return createPortal(
    <div
      className="qr-modal__overlay"
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="qr-modal__card" onClick={(e) => e.stopPropagation()}>
        <div className="qr-modal__header">
          <span id="qr-modal-title" className="qr-modal__title">
            Скачать Qr-код
          </span>
          <button
            className="qr-modal__close-btn"
            onClick={onClose}
            aria-label="Закрыть"
          >
            <CloseIcon boxSize={3} />
          </button>
        </div>

        <div className="qr-modal__image-wrap">
          {loading && <Spinner color="var(--primary)" size="lg" />}
          {loadError && (
            <span className="qr-modal__error">Не удалось загрузить QR-код</span>
          )}
          {!loading && !loadError && qrImageUrl && (
            <img
              className="qr-modal__image"
              src={qrImageUrl}
              alt={`QR-код для ${shortUrl}`}
            />
          )}
        </div>

        <div className="qr-modal__actions">
          <button
            className="qr-modal__download-btn"
            onClick={() => doDownload('png')}
            disabled={!canDownload}
          >
            Скачать PNG <DownloadIcon boxSize={3} />
          </button>
          <button
            className="qr-modal__download-btn"
            onClick={() => doDownload('svg')}
            disabled={!canDownload}
          >
            Скачать SVG <DownloadIcon boxSize={3} />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default QrModal;
