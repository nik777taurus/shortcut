import Button from '../Button/Button';
import { AuthPromptProps } from '../../utils/types';
import chartIcon from '../../assets/chart_data.svg';
import './AuthPrompt.css';

function AuthPrompt({ }: AuthPromptProps): JSX.Element {
  return (
    <div className="auth-prompt">
      <div className="auth-prompt-icon">
        <img src={chartIcon} alt="Управление ссылками" />
      </div>
      <div className="auth-prompt-content">
        <h3 className="auth-prompt-title">Хотите управлять ссылками?</h3>
        <p className="auth-prompt-description">
          Храните все короткие ссылки в личном кабинете, редактируйте целевой URL и отслеживайте переходы.
        </p>
      </div>
      <div className="auth-prompt-actions">
        <Button variant="outline" size="sm">
          Войти
        </Button>
        <Button variant="primary" size="sm">
          Зарегистрироваться
        </Button>
      </div>
    </div>
  );
}

export default AuthPrompt;