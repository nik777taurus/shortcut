// src/components/AuthPrompt/AuthPrompt.tsx
import Button from '../Button/Button';
import { useLoginModal } from '../../auth/LoginModalContext';
import chartIcon from '../../assets/chart_data.svg';
import './AuthPrompt.css';

function AuthPrompt(): JSX.Element {
  const { openLogin } = useLoginModal();

  return (
    <div className="auth-prompt">
      <div className="auth-prompt-icon">
        <img src={chartIcon} alt="Управление ссылками" />
      </div>
      <div className="auth-prompt-content">
        <h3 className="auth-prompt-title">Хотите управлять ссылками?</h3>
        <p className="auth-prompt-description">
          Храните все короткие ссылки в личном кабинете, редактируйте
          целевой URL и отслеживайте переходы.
        </p>
      </div>
      <div className="auth-prompt-actions">
        <Button
          variant="outline"
          size="sm"
          onClick={() => openLogin('/dashboard')}
        >
          Войти
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => openLogin('/dashboard')}
        >
          Зарегистрироваться
        </Button>
      </div>
    </div>
  );
}

export default AuthPrompt;