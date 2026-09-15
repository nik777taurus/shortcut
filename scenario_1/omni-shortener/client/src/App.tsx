import { useState } from 'react';
import Header from './components/Header/Header';
import LinkShortener from './components/LinkShortener/LinkShortener';
import ResultCard from './components/ResultCard/ResultCard';
import AuthPrompt from './components/AuthPrompt/AuthPrompt';
import { LinkData } from './utils/types';
import './App.css';

function App(): JSX.Element {
  const [shortenedLink, setShortenedLink] = useState<LinkData | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string>('');
  const [showResult, setShowResult] = useState<boolean>(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState<boolean>(false);
  const [lastInputUrl, setLastInputUrl] = useState<string>('');
  const [resetKey, setResetKey] = useState<number>(0);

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
    setResetKey(prev => prev + 1);
  };

  return (
    <div className="app">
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

export default App;