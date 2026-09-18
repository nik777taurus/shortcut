import { Link } from 'react-router-dom';
import Header from '../../components/Header/Header';
import Button from '../../components/Button/Button';
import './NotFound.css';

function NotFound(): JSX.Element {
  return (
    <div className="not-found-page">
      <Header />
      <main className="not-found-main">
        <div className="not-found-card">
          <h1 className="not-found-code">404</h1>
          <h2 className="not-found-title">Страница не найдена</h2>
          <p className="not-found-text">
            Возможно, ссылка устарела или вы ошиблись в адресе.
          </p>
          <Link to="/">
            <Button variant="primary" size="md">
              На главную
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}

export default NotFound;