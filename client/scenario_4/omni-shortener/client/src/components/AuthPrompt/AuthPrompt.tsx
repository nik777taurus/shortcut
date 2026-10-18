import { useNavigate } from 'react-router-dom';
import Button from '../Button/Button';
import chartIcon from '../../assets/chart_data.svg';
import './AuthPrompt.scss';

function AuthPrompt() {
  const navigate = useNavigate();

  const handleLogin = (): void => {
    navigate('/auth');
  };

  const handleRegister = (): void => {
    navigate('/auth');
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
