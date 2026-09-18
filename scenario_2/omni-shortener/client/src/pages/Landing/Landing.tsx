import { useState, useEffect } from 'react';
import Header from '../../components/Header/Header';
import LinkShortener from '../../components/LinkShortener/LinkShortener';
import ResultCard from '../../components/ResultCard/ResultCard';
import AuthPrompt from '../../components/AuthPrompt/AuthPrompt';
import { getGuestShortcuts } from '../../utils/guestShortcuts';
import { useAuth } from '../../auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import type { LinkData } from '../../utils/types';
import './Landing.css';

function Landing(): JSX.Element {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [shortenedLink, setShortenedLink] = useState<LinkData | null>(null);
  const [originalUrl, setOriginalUrl] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [lastInputUrl, setLastInputUrl] = useState('');
  const [resetKey, setResetKey] = useState(0);

  // Авторизованных редиректим сразу в dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // При загрузке — восстанавливаем последнюю гостевую ссылку
  useEffect(() => {
    if (isAuthenticated) return;

    const guests = getGuestShortcuts();
    if (guests.length > 0) {
      const last = guests[0];
      setShortenedLink({
        shortUrl: last.shortUrl,
        originalUrl: last.originalUrl,
        createdAt: last.createdAt,
        isSecure: true,
        shortcut: last.shortcut,
        shortcutId: last.shortcutId,
      });
      setOriginalUrl(last.originalUrl);
      setLastInputUrl(last.originalUrl);
      setShowResult(true);
      setShowAuthPrompt(true);
    }
  }, [isAuthenticated]);

  const handleShortened = (data: LinkData): void => {
    setShortenedLink(data);
    setOriginalUrl(data.originalUrl);
    setLastInputUrl(data.originalUrl);
    setShowResult(true);
    setShowAuthPrompt(true);
  };

  const handleReset = (): void => {
    setShowResult(false);
    setShortenedLink(null);
    setLastInputUrl('');
    setShowAuthPrompt(false);
    setResetKey((prev) => prev + 1);
  };

  return (
    <div className="landing">
      <Header />
      <main className="main">
        <div className="container">
          <LinkShortener
            key={resetKey}
            onShortened={handleShortened}
            isResultMode={showResult}
            originalUrl={lastInputUrl}
          />

          {showResult && shortenedLink && (
            <ResultCard
              link={shortenedLink}
              originalUrl={originalUrl}
              onNewLink={handleReset}
            />
          )}

          {showAuthPrompt && <AuthPrompt />}
        </div>
      </main>
    </div>
  );
}

export default Landing;