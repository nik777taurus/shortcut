import React, { useState, useEffect, useCallback } from 'react';
import Button from '@/components/Button/Button';
import { checkUrlSafety, createShortcut } from '@/utils/api.ts';
import { validateUrlFormat } from '@/utils/validators.ts';
import { LinkShortenerProps } from '@/utils/types.ts';
import lockIcon from '@/assets/lock.svg';
import errorIcon from '@/assets/error.svg';
import './LinkShortener.scss';

function LinkShortener({
  onShortened,
  onShortenSuccess,
  isResultMode = false,
  originalUrl = '',
}: LinkShortenerProps): JSX.Element {
  const [url, setUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string>('');
  const [isUrlValid, setIsUrlValid] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [debouncedUrl, setDebouncedUrl] = useState<string>('');
  const [securityMessage, setSecurityMessage] = useState<string>(
    'Мы автоматически проверим безопасность вашей ссылки',
  );
  const [showSecurityNote, setShowSecurityNote] = useState<boolean>(true);

  // При получении URL из пропсов (после сокращения)
  useEffect(() => {
    if (originalUrl) {
      setUrl(originalUrl);
      setIsUrlValid(true);
      setValidationError('');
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
  const checkSecurity = useCallback(
    async (urlToCheck: string): Promise<void> => {
      if (!urlToCheck) return;

      setIsChecking(true);
      setValidationError('');
      setShowSecurityNote(true);

      try {
        const safetyResult = await checkUrlSafety(urlToCheck);

        if (safetyResult.isBlocked) {
          setValidationError(
            safetyResult.reasons?.[0] ||
              'Ссылка заблокирована из-за соображений безопасности.',
          );
          setIsUrlValid(false);
          setShowSecurityNote(false);
        } else {
          setIsUrlValid(true);
          setValidationError('');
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
        setIsUrlValid(false);
        setShowSecurityNote(false);
      } finally {
        setIsChecking(false);
      }
    },
    [],
  );

  // Автоматическая проверка после debounce
  useEffect(() => {
    if (isResultMode) return;

    if (!debouncedUrl || !debouncedUrl.trim()) {
      setIsUrlValid(false);
      setValidationError('');
      setShowSecurityNote(true);
      setSecurityMessage('Мы автоматически проверим безопасность вашей ссылки');
      return;
    }

    const formatValidation = validateUrlFormat(debouncedUrl);
    if (!formatValidation.valid) {
      setValidationError(formatValidation.message);
      setIsUrlValid(false);
      setShowSecurityNote(false);
      return;
    }

    checkSecurity(formatValidation.url!);
  }, [debouncedUrl, validateUrlFormat, checkSecurity, isResultMode]);

  // Отправка формы
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    if (isResultMode) return;

    if (!isUrlValid) {
      if (!validationError) {
        setValidationError('Некорректный URL. Проверьте формат URL.');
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
      onShortenSuccess?.();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Ошибка при создании ссылки';
      setValidationError(message);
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
      setIsUrlValid(false);
      setShowSecurityNote(true);
      setSecurityMessage('Мы автоматически проверим безопасность вашей ссылки');
    }
  };

  return (
    <div className="shortener">
      <h1 className="shortener__title">
        <span className="shortener__title-line">Сократите ссылку</span>
        <br />
        <span className="shortener__title-line shortener__title-line--accent">
          до удобного короткого адреса
        </span>
      </h1>

      <p className="shortener__subtitle">
        Вставьте длинную ссылку — мы создадим короткую за секунду.
      </p>

      <div className="shortener__wrapper">
        <form onSubmit={handleSubmit} className="shortener__form">
          <div className="shortener__group">
            <div className="shortener__field">
              <input
                type="text"
                value={url}
                onChange={handleUrlChange}
                placeholder="Вставьте ссылку"
                className={`shortener__input ${validationError ? 'shortener__input--error' : ''} ${isResultMode ? 'shortener__input--result' : ''}`}
                disabled={isLoading || isChecking || isResultMode}
                readOnly={isResultMode}
              />
              {isChecking && (
                <div className="shortener__indicator">
                  <span className="shortener__spinner" />
                  <span>Проверка...</span>
                </div>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={isLoading || !isUrlValid || isChecking || isResultMode}
              className={`shortener__submit ${isResultMode ? 'shortener__submit--disabled' : ''} ${!isResultMode && isUrlValid ? 'shortener__submit--active' : ''}`}
            >
              {isLoading ? 'Сокращаем...' : 'Сократить'}
            </Button>
          </div>
        </form>

        {showSecurityNote && (
          <div className="shortener__security">
            <img
              src={lockIcon}
              alt="Безопасность"
              className="shortener__security-icon"
            />
            <span>{securityMessage}</span>
          </div>
        )}

        {validationError && !isResultMode && (
          <div className="shortener__error">
            <img
              src={errorIcon}
              alt="Ошибка"
              className="shortener__error-icon"
            />
            {validationError}
          </div>
        )}
      </div>
    </div>
  );
}

export default LinkShortener;
