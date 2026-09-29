import React from 'react';
import Button from '../Button/Button';
import { AuthPromptProps } from '../../utils/types';
import { claimShortcut } from '../../utils/api';
import {
  getGuestShortcuts,
  removeGuestShortcut,
} from '../../utils/guestShortcuts';
import chartIcon from '../../assets/chart_data.svg';
import './AuthPrompt.scss';

/**
 * Сохраняет все гостевые ссылки на бэкенде после успешной авторизации.
 * Вызывается из обработчиков входа/регистрации.
 */
async function claimAllGuestShortcuts(
  accessToken: string,
  projectId: string,
): Promise<void> {
  const guests = getGuestShortcuts();

  if (guests.length === 0) return;

  for (const guest of guests) {
    try {
      await claimShortcut(guest.shortcut, projectId, accessToken);
      removeGuestShortcut(guest.shortcut);
      console.log(`✅ Claimed: ${guest.shortcut}`);
    } catch (err) {
      // Если ссылка не найдена — значит истёк TTL, просто удаляем локально
      const code = (err as Error & { code?: string }).code;
      if (code === 'SHORTCUT_NOT_FOUND') {
        removeGuestShortcut(guest.shortcut);
        console.warn(`⏱ TTL expired, removed locally: ${guest.shortcut}`);
      } else {
        console.error(`❌ Failed to claim ${guest.shortcut}:`, err);
      }
    }
  }
}

function AuthPrompt({}: AuthPromptProps): React.ReactElement {
  /**
   * Временная заглушка: имитирует успешный вход.
   * Замените на реальную логику — редирект на страницу логина,
   * получение токена, возврат с токеном в URL/хранилище и т.д.
   */
  const handleLogin = async (): Promise<void> => {
    // TODO: реальная логика авторизации
    const accessToken = localStorage.getItem('access_token');
    const projectId = localStorage.getItem('project_id');

    if (!accessToken || !projectId) {
      console.warn('Auth token or project_id not found');
      // Здесь можно открыть модалку логина или редиректнуть на /login
      return;
    }

    await claimAllGuestShortcuts(accessToken, projectId);
    // После успешного claim можно редиректнуть в личный кабинет
    // window.location.href = '/dashboard';
  };

  /**
   * Временная заглушка: имитирует успешную регистрацию.
   * Логика аналогична handleLogin — после получения токена
   * нужно заclaim'ить гостевые ссылки.
   */
  const handleRegister = async (): Promise<void> => {
    // TODO: реальная логика регистрации
    const accessToken = localStorage.getItem('access_token');
    const projectId = localStorage.getItem('project_id');

    if (!accessToken || !projectId) {
      console.warn('Auth token or project_id not found');
      // Здесь можно открыть модалку регистрации или редиректнуть на /register
      return;
    }

    await claimAllGuestShortcuts(accessToken, projectId);
    // После успешного claim можно редиректнуть в личный кабинет
    // window.location.href = '/dashboard';
  };

  return (
    <div className="auth-prompt">
      <div className="auth-prompt__icon">
        <img src={chartIcon} alt="Управление ссылками" />
      </div>
      <div className="auth-prompt__content">
        <h3 className="auth-prompt__title">Хотите управлять ссылками?</h3>
        <p className="auth-prompt__description">
          Храните все короткие ссылки в личном кабинете, редактируйте целевой
          URL и отслеживайте переходы.
        </p>
      </div>
      <div className="auth-prompt__actions">
        <Button variant="outline" size="md" onClick={handleLogin}>
          Войти
        </Button>
        <Button variant="primary" size="md" onClick={handleRegister}>
          Зарегистрироваться
        </Button>
      </div>
    </div>
  );
}

export default AuthPrompt;
