import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { useLoginModal } from '../../auth/LoginModalContext';
import { useToast } from '../Toast/Toast';
import logoImage from '../../assets/logo.svg';
import arrowIcon from '../../assets/arrow-right.svg';
import moveLeftIcon from '../../assets/move-left.svg';
import './Header.css';

function Header(): JSX.Element {
  const { isAuthenticated, logout } = useAuth();
  const { openLogin } = useLoginModal();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast('Вы вышли из аккаунта', 'info');
    navigate('/');
  };

  return (
    <header className="header">
      <div className="header-container">
        <nav className="header-nav-left">
          {isAuthenticated ? (
            <Link to="/dashboard" className="header-nav-link">
              <img src={moveLeftIcon} alt="" className="header-nav-icon" />
              Мои ссылки
            </Link>
          ) : (
            <Link to="/" className="header-nav-link">
              <img src={moveLeftIcon} alt="" className="header-nav-icon" />
              На главную
            </Link>
          )}
        </nav>

        <Link to="/" className="header-logo">
          <img
            src={logoImage}
            alt="OmniNotice"
            className="header-logo-image"
          />
        </Link>

        <div className="header-nav-right">
          {isAuthenticated ? (
            <button
              className="header-nav-link outline"
              onClick={handleLogout}
            >
              Выйти
            </button>
          ) : (
            <>
              <button
                className="header-nav-link outline"
                onClick={() => openLogin()}
              >
                Войти
              </button>
              <button
                className="header-nav-link primary"
                onClick={() => openLogin()}
              >
                Попробовать бесплатно
                <img
                  src={arrowIcon}
                  alt=""
                  className="header-arrow-icon"
                />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;