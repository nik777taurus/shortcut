import React, { useState, useEffect, useCallback } from 'react';
import Button from '../Button/Button';
import { checkUrlSafety, createShortcut } from '../../utils/api';
import { validateUrlFormat } from '../../utils/validators';
import { LinkShortenerProps } from '../../utils/types';
import lockIcon from '../../assets/lock.svg';
import errorIcon from '../../assets/error.svg';
import './LinkShortener.css';

function LinkShortener({
  onShortened,
  isResultMode = false,
  originalUrl = '',
}: LinkShortenerProps): JSX.Element {
  const [url, setUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string>('');
  const [validationType, setValidationType] = useState<
    'empty' | 'invalid' | 'blocked' | 'suspicious' | ''
  >('');
  const [isUrlValid, setIsUrlValid] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [debouncedUrl, setDebouncedUrl] = useState<string>('');
  const [securityMessage, setSecurityMessage] = useState<string>(
    'Мы автоматически проверим безопасность вашей ссылки'
  );
  const [showSecurityNote, setShowSecurityNote] = useState<boolean>(true);

  // При получении URL из пропсов (после сокращения)
  useEffect(() => {
    if (originalUrl) {
      setUrl(originalUrl);
      setIsUrlValid(true);
      setValidationError('');
      setValidationType('');
      setSecurityMessage('Ваши данные безопасны и надежно защищены');
      setShowSecurityNote(true);
    }
  }, [originalUrl]);

  // Debounce
  useEffect(() => {
    if (isResultMode) return;
    const timer = setTimeout(() => setDebouncedUrl(url), 500);
    return () => clearTimeout(timer);
  }, [url, isResultMode]);

  // Проверка безопасности через API
  const checkSecurity = useCallback(async (urlToCheck: string): Promise<void> => {
    if (!urlToCheck) return;

    setIsChecking(true);
    setValidationError('');
    setValidationType('');
    setShowSecurityNote(true);

    try {
      const safetyResult = await checkUrlSafety(urlToCheck);

      if (safetyResult.isBlocked) {
        setValidationError(
          safetyResult.reasons?.[0] ||
          'Ссылка заблокирована из-за соображений безопасности.'
        );
        setValidationType('blocked');
        setIsUrlValid(false);
        setShowSecurityNote(false);
      } else {
        setIsUrlValid(true);
        setValidationError('');
        setValidationType('');
        setShowSecurityNote(true);
        setSecurityMessage('Ваши данные безопасны и надежно защищены');
      }
    } catch (error) {
      console.error('Security check error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Ссылка заблокирована из-за соображений безопасности.';
      setValidationError(message);
      setValidationType('blocked');
      setIsUrlValid(false);
      setShowSecurityNote(false);
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Автоматическая проверка после debounce
  useEffect(() => {
    if (isResultMode) return;

    if (!debouncedUrl || !debouncedUrl.trim()) {
      setIsUrlValid(false);
      setValidationError('');
      setValidationType('');
      setShowSecurityNote(true);
      setSecurityMessage('Мы автоматически проверим безопасность вашей ссылки');
      return;
    }

    const formatValidation = validateUrlFormat(debouncedUrl);
    if (!formatValidation.valid) {
      setValidationError(formatValidation.message);
      setValidationType(formatValidation.type);
      setIsUrlValid(false);
      setShowSecurityNote(false);
      return;
    }

    checkSecurity(formatValidation.url!);
  }, [debouncedUrl, validateUrlFormat, checkSecurity, isResultMode]);

  // Отправка формы
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (isResultMode) return;

    if (!isUrlValid) {
      if (!validationError) {
        setValidationError('Некорректный URL. Проверьте формат URL.');
        setValidationType('invalid');
        setShowSecurityNote(false);
      }
      return;
    }

    setIsLoading(true);

    try {
      const shortcutData = await createShortcut(url.trim());

      onShortened({
        shortUrl: shortcutData.shortUrl,
        originalUrl: shortcutData.originalUrl,
        createdAt: shortcutData.createdAt,
        isSecure: shortcutData.isSecure,
        shortcut: shortcutData.shortcut,
        shortcutId: shortcutData.shortcut_id,
        securityScore: shortcutData.securityScore,
      });

      setShowSecurityNote(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Ошибка при создании ссылки';
      setValidationError(message);

      // Определяем тип ошибки по коду
      const code = (err as Error & { code?: string }).code;
      if (code === 'URL_BLOCKED') {
        setValidationType('blocked');
      } else {
        setValidationType('invalid');
      }
      setShowSecurityNote(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    if (isResultMode) return;
    const newUrl = e.target.value;
    setUrl(newUrl);

    if (validationError && !newUrl) {
      setValidationError('');
      setValidationType('');
      setIsUrlValid(false);
      setShowSecurityNote(true);
      setSecurityMessage('Мы автоматически проверим безопасность вашей ссылки');
    }
  };

  return (
    <div className="shortener">
      <h1 className="shortener-title">
        <span className="shortener-title-line1">Сократите ссылку</span>
        <br />
        <span className="shortener-title-line2">до удобного короткого адреса</span>
      </h1>

      <p className="shortener-subtitle">
        Вставьте длинную ссылку — мы создадим короткую за секунду.
      </p>

      <form onSubmit={handleSubmit} className="shortener-form">
        <div className="shortener-input-group">
          <div className="shortener-input-wrapper">
            <input
              type="text"
              value={url}
              onChange={handleUrlChange}
              placeholder="Вставьте ссылку"
              className={`shortener-input ${validationError ? 'error' : ''} ${isResultMode ? 'result-mode' : ''
                }`}
              disabled={isLoading || isChecking || isResultMode}
              readOnly={isResultMode}
            />
            {isChecking && (
              <div className="shortener-checking-indicator">
                <span className="shortener-spinner"></span>
                <span>Проверка...</span>
              </div>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={isLoading || !isUrlValid || isChecking || isResultMode}
            className={`shortener-submit-btn ${isResultMode ? 'disabled' : ''}`}
          >
            {isLoading ? 'Сокращаем...' : 'Сократить'}
          </Button>
        </div>

        {validationError && !isResultMode && (
          <div
            className={`shortener-error ${validationType === 'blocked' ? 'blocked' : ''
              } ${validationType === 'invalid' ? 'invalid' : ''}`}
          >
            <img src={errorIcon} alt="Ошибка" className="shortener-error-icon" />
            {validationError}
          </div>
        )}
      </form>

      {showSecurityNote && (
        <div className="shortener-security-note">
          <img src={lockIcon} alt="Безопасность" className="shortener-security-icon" />
          <span>{securityMessage}</span>
        </div>
      )}
    </div>
  );
}

export default LinkShortener;