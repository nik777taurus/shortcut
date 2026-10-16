import { useNavigate } from 'react-router-dom';
import logoImage from '../../assets/logo.svg';
import arrowIcon from '../../assets/arrow-right.svg';
import moveLeftIcon from '../../assets/move-left.svg';
import './Header.scss';

function Header() {
  const navigate = useNavigate();

  return (
    <header className="header">
      <div className="header__container">
        <nav className="header__nav header__nav--left">
          <a href="/" className="header__link">
            <img src={moveLeftIcon} alt="" className="header__icon" />
            На главную
          </a>
        </nav>

        <a href="/" className="header__logo">
          <img src={logoImage} alt="OmniNotice" className="header__logo-img" />
        </a>

        <div className="header__nav header__nav--right">
          <button
            className="header__link header__link--outline"
            onClick={() => navigate('/auth')}
          >
            Войти
          </button>
          <button
            className="header__link header__link--primary"
            onClick={() => navigate('/auth')}
          >
            Попробовать бесплатно
            <img src={arrowIcon} alt="" className="header__arrow" />
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;
