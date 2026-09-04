import React, { useState, useEffect, useCallback } from 'react';
import Button from '../Button/Button';
import { checkUrlSafety } from '../../utils/securityChecker';
import { LinkShortenerProps, ValidationResult, SafetyResult } from '../../utils/types';
import lockIcon from '../../assets/lock.svg';
import errorIcon from '../../assets/error.svg';
import './LinkShortener.css';

function LinkShortener({
  onShortened,
  isResultMode = false,
  originalUrl = ''
}: LinkShortenerProps): JSX.Element {
  const [url, setUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string>('');
  const [validationType, setValidationType] = useState<'empty' | 'invalid' | 'blocked' | 'suspicious' | ''>('');
  const [isUrlValid, setIsUrlValid] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [debouncedUrl, setDebouncedUrl] = useState<string>('');
  const [securityMessage, setSecurityMessage] = useState<string>('Мы автоматически проверим безопасность вашей ссылки');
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

  // Скрываем блок безопасности при ошибках
  useEffect(() => {
    if (validationError && (validationType === 'blocked' || validationType === 'invalid')) {
      setShowSecurityNote(false);
    } else if (!validationError && url) {
      setShowSecurityNote(true);
    }
  }, [validationError, validationType, url]);

  // Сбрасываем сообщение при возврате на начальный экран
  useEffect(() => {
    if (!isResultMode && !url) {
      setSecurityMessage('Мы автоматически проверим безопасность вашей ссылки');
      setShowSecurityNote(true);
    }
  }, [isResultMode, url]);

  // Обновляем сообщение при валидации
  useEffect(() => {
    if (isUrlValid && url && !isResultMode) {
      setSecurityMessage('Ваши данные безопасны и надежно защищены');
      setShowSecurityNote(true);
    } else if (!isResultMode && !isUrlValid && url) {
      setSecurityMessage('Мы автоматически проверим безопасность вашей ссылки');
    }
  }, [isUrlValid, url, isResultMode]);

  const hasSuspiciousKeywords = useCallback((input: string): boolean => {
    const suspiciousKeywords: string[] = [
      'free', 'gift', 'bonus', 'win', 'prize', 'jackpot',
      'congratulations', 'you-won', 'claim', 'reward',
      'fortune', 'lucky', 'secret', 'private', 'exclusive',
      'limited', 'urgent', 'verify', 'confirm', 'account',
      'security', 'update', 'tax-refund', 'stimulus',
      'paypal', 'apple', 'microsoft', 'bank', 'credit',
      'loan', 'insurance', 'medication', 'pharmacy',
      'viagra', 'cialis', 'casino', 'bet', 'poker',
      'roulette', 'slot',
    ];

    const lowerInput = input.toLowerCase();
    return suspiciousKeywords.some(keyword => lowerInput.includes(keyword));
  }, []);

  const validateUrlFormat = useCallback((input: string): ValidationResult => {
    if (!input || !input.trim()) {
      return { valid: false, message: 'Введите ссылку', type: 'empty' };
    }

    const trimmed = input.trim();

    try {
      const urlObj = new URL(trimmed);
      if (!urlObj.protocol.startsWith('http')) {
        return { valid: false, message: 'Некорректный URL. Проверьте формат URL.', type: 'invalid' };
      }
      return { valid: true, message: '', type: '', url: trimmed };
    } catch {
      return { valid: false, message: 'Некорректный URL. Проверьте формат URL.', type: 'invalid' };
    }
  }, []);

  const checkSecurity = useCallback(async (urlToCheck: string): Promise<void> => {
    if (!urlToCheck) return;

    setIsChecking(true);
    setValidationError('');
    setValidationType('');
    setShowSecurityNote(true);

    try {
      if (hasSuspiciousKeywords(urlToCheck)) {
        setValidationError('Некорректный URL. Проверьте формат URL.');
        setValidationType('invalid');
        setIsUrlValid(false);
        setShowSecurityNote(false);
        setIsChecking(false);
        return;
      }

      const safetyResult: SafetyResult = await checkUrlSafety(urlToCheck);

      if (safetyResult.isBlocked) {
        setValidationError('Ссылка заблокирована из-за соображений безопасности.');
        setValidationType('blocked');
        setIsUrlValid(false);
        setShowSecurityNote(false);
      } else {
        setIsUrlValid(true);
        setValidationError('');
        setValidationType('');
        setShowSecurityNote(true);
      }
    } catch (error) {
      console.error('Security check error:', error);
      setValidationError('Ссылка заблокирована из-за соображений безопасности.');
      setValidationType('blocked');
      setIsUrlValid(false);
      setShowSecurityNote(false);
    } finally {
      setIsChecking(false);
    }
  }, [hasSuspiciousKeywords]);

  useEffect(() => {
    if (isResultMode) return;

    const timer = setTimeout(() => {
      setDebouncedUrl(url);
    }, 500);
    return () => clearTimeout(timer);
  }, [url, isResultMode]);

  useEffect(() => {
    if (isResultMode) return;

    if (!debouncedUrl || !debouncedUrl.trim()) {
      setIsUrlValid(false);
      setValidationError('');
      setValidationType('');
      setShowSecurityNote(true);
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
      const mockResponse = await new Promise<{ shortUrl: string; originalUrl: string; createdAt: string; isSecure: boolean }>((resolve) => {
        setTimeout(() => {
          resolve({
            shortUrl: `omni/${Math.random().toString(36).substring(2, 8)}`,
            originalUrl: url.trim(),
            createdAt: new Date().toISOString(),
            isSecure: true,
          });
        }, 800);
      });

      onShortened(mockResponse);
      setShowSecurityNote(true);

    } catch (err) {
      setValidationError('Некорректный URL. Проверьте формат URL.');
      setValidationType('invalid');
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
              className={`shortener-input ${validationError ? 'error' : ''} ${isResultMode ? 'result-mode' : ''}`}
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
          <div className={`shortener-error ${validationType === 'blocked' ? 'blocked' : ''} ${validationType === 'invalid' ? 'invalid' : ''}`}>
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