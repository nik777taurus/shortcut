import { HeaderProps } from '../../utils/types';
import logoImage from '../../assets/logo.svg';
import arrowIcon from '../../assets/arrow-right.svg';
import moveLeftIcon from '../../assets/move-left.svg';
import './Header.css';

function Header({ }: HeaderProps): JSX.Element {
  return (
    <header className="header">
      <div className="header-container">
        <nav className="header-nav-left">
          <a href="/" className="header-nav-link">
            <img src={moveLeftIcon} alt="" className="header-nav-icon" />
            На главную
          </a>
        </nav>

        <a href="/" className="header-logo">
          <img src={logoImage} alt="OmniNotice" className="header-logo-image" />
        </a>

        <div className="header-nav-right">
          <button className="header-nav-link outline">Войти</button>
          <button className="header-nav-link primary">
            Попробовать бесплатно
            <img src={arrowIcon} alt="" className="header-arrow-icon" />
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;