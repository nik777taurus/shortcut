import Button from '../Button/Button';
import { claimAllGuestShortcuts } from '../../utils/guestShortcuts';
import chartIcon from '../../assets/chart_data.svg';
import './AuthPrompt.scss';

function AuthPrompt() {
  /**
   * Общий обработчик авторизации — и для входа, и для регистрации.
   * Получает токен из localStorage и вызывает claim гостевых ссылок.
   */
  const handleAuthFlow = async (): Promise<void> => {
    // TODO: реальная логика авторизации
    const accessToken = localStorage.getItem('access_token');
    const projectId = localStorage.getItem('project_id');

    if (!accessToken || !projectId) {
      console.warn('Auth token or project_id not found');
      return;
    }

    await claimAllGuestShortcuts(accessToken, projectId);
  };

  const handleLogin = (): Promise<void> => handleAuthFlow();
  const handleRegister = (): Promise<void> => handleAuthFlow();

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
