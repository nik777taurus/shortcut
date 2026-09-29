import { useState, useEffect } from 'react';
import Header from './components/Header/Header';
import LinkShortener from './components/LinkShortener/LinkShortener';
import ResultCard from './components/ResultCard/ResultCard';
import AuthPrompt from './components/AuthPrompt/AuthPrompt';
import { getGuestShortcuts } from './utils/guestShortcuts';
import { MarketingBlock } from './components/MarketingBlock/MarketingBlock';
import { LinkData } from './utils/types';
import './App.scss';

function App(): JSX.Element {
  const [shortenedLink, setShortenedLink] = useState<LinkData | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string>('');
  const [showResult, setShowResult] = useState<boolean>(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState<boolean>(false);
  const [lastInputUrl, setLastInputUrl] = useState<string>('');
  const [resetKey, setResetKey] = useState<number>(0);
  const [showMarketing, setShowMarketing] = useState<boolean>(true); // ← НОВОЕ

  // При загрузке — восстанавливаем последнюю гостевую ссылку
  useEffect(() => {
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
      setShowMarketing(false); // ← скрываем маркетинг, т.к. ссылка уже есть
    }
  }, []);

  const handleShortened = (data: LinkData): void => {
    setShortenedLink(data);
    setOriginalUrl(data.originalUrl);
    setLastInputUrl(data.originalUrl);
    setShowResult(true);
    setShowAuthPrompt(true);
    setShowMarketing(false); // ← скрываем маркетинг после сокращения
  };

  const handleReset = (): void => {
    setShowResult(false);
    setShortenedLink(null);
    setLastInputUrl('');
    setShowAuthPrompt(false);
    setResetKey((prev) => prev + 1);
    setShowMarketing(true); // ← показываем маркетинг снова
  };

  return (
    <div className="app">
      <Header />
      <main className="app__main">
        <div className="app__container">
          <div className="app__content">
            <LinkShortener
              key={resetKey}
              onShortened={handleShortened}
              isResultMode={showResult}
              originalUrl={lastInputUrl}
              onShortenSuccess={() => setShowMarketing(false)} // ← НОВОЕ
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
          {showMarketing && (
            <div className="app__marketing">
              <MarketingBlock />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
