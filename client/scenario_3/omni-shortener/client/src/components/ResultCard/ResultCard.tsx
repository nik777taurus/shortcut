import { useState, useEffect, useRef } from 'react';
import Button from '../Button/Button';
import {
  saveGuestShortcut,
  getGuestTtlHours,
} from '../../utils/guestShortcuts';
import { ResultCardProps } from '../../types';
import copyIcon from '../../assets/content_copy.svg';
import qrIcon from '../../assets/qr_code.svg';
import autorenewIcon from '../../assets/autorenew.svg';
import checkCircleIcon from '../../assets/check_circle.svg';
import { notify } from '../../services/notification';
import { QrModal } from '../QrModal/QrModal';
import './ResultCard.scss';

// Нормализует URL — добавляет схему если отсутствует
function normalizeUrl(url: string): string {
  return url.startsWith('http') ? url : `https://${url}`;
}

function ResultCard({ link, originalUrl, onNewLink }: ResultCardProps) {
  const [copied, setCopied] = useState<boolean>(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState<boolean>(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout>>();

  // Сбрасываем состояние QR-модалки при смене ссылки
  useEffect(() => {
    setIsQrModalOpen(false);
  }, [link.shortcut]);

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

  const handleQRCode = (): void => {
    setIsQrModalOpen(true);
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
                  title="QR-код"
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

      {isQrModalOpen && (
        <QrModal
          shortUrl={link.shortUrl}
          shortcut={link.shortcut}
          onClose={() => setIsQrModalOpen(false)}
        />
      )}
    </>
  );
}

export default ResultCard;
