import { ValidationResult } from '../types';

/**
 * Проверяет формат URL на клиенте.
 * Это быстрая проверка без запроса к API — нужна, чтобы:
 *   1. Не отправлять заведомо некорректные URL на бэкенд.
 *   2. Дать пользователю мгновенную обратную связь.
 *
 * Глубокую проверку безопасности (черные списки, TLD, ключевые слова)
 * выполняет бэкенд через POST /public/check-url/.
 */
export const validateUrlFormat = (input: string): ValidationResult => {
  if (!input || !input.trim()) {
    return { valid: false, message: 'Введите ссылку', type: 'empty' };
  }

  const trimmed = input.trim();

  try {
    const urlObj = new URL(trimmed);

    if (!urlObj.protocol.startsWith('http')) {
      return {
        valid: false,
        message: 'Некорректный URL. Проверьте формат URL.',
        type: 'invalid',
      };
    }

    return { valid: true, message: '', type: '', url: trimmed };
  } catch {
    return {
      valid: false,
      message: 'Некорректный URL. Проверьте формат URL.',
      type: 'invalid',
    };
  }
};
