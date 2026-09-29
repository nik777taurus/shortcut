import { useState, useEffect } from 'react';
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

function ResultCard({
  link,
  originalUrl,
  onNewLink,
}: ResultCardProps): JSX.Element {
  const [copied, setCopied] = useState<boolean>(false);
  const [qrLoading, setQrLoading] = useState<boolean>(false);

  // Сохраняем гостевую ссылку в localStorage при первом монтировании
  useEffect(() => {
    if (!link.shortcut) return;

    saveGuestShortcut({
      shortUrl: link.shortUrl,
      originalUrl: link.originalUrl,
      shortcut: link.shortcut,
      shortcutId: link.shortcutId ?? link.shortcut, // fallback
      createdAt: link.createdAt,
    });
  }, [link]);

  const handleCopy = async (): Promise<void> => {
    const fullUrl = link.shortUrl.startsWith('http')
      ? link.shortUrl
      : `https://${link.shortUrl}`;

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      notify.success('Ссылка успешно скопирована в буфер обмена');
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      console.error('Failed to copy:', err);
      // Fallback
      try {
        const textArea = document.createElement('textarea');
        textArea.value = fullUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setCopied(true);
        notify.success('Ссылка успешно скопирована в буфер обмена');
        setTimeout(() => setCopied(false), 3000);
      } catch (fallbackErr) {
        notify.error('Не удалось скопировать ссылку в буфер');
      }
    }
  };

  const handleQRCode = async (): Promise<void> => {
    setQrLoading(true);
    try {
      const qrData = await getQrCode(link.shortcut);
      window.open(qrData.qrImageUrl, '_blank');
      notify.info('QR-код открыт в новой вкладке');
    } catch (err) {
      console.error('QR code error:', err);
      notify.apiError(err, 'Не удалось получить QR-код');
    } finally {
      setQrLoading(false);
    }
  };

  const ttl = getGuestTtlHours();

  return (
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
                disabled={qrLoading}
              >
                <img src={qrIcon} alt="QR-код" />
              </button>
            </div>
          </div>

          {/* Предупреждение о временном хранении */}
          <p className="result-card__temporary-warning">
            Гостевая ссылка хранится временно — {ttl} часов. Зарегистрируйтесь,
            чтобы сохранить её навсегда.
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
  );
}

export default ResultCard;
