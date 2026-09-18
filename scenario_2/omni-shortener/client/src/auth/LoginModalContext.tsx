import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import LoginModal from './LoginModal';

interface LoginModalContextValue {
  openLogin: (redirectTo?: string) => void;
  closeLogin: () => void;
}

const LoginModalContext = createContext<LoginModalContextValue | null>(null);

export function LoginModalProvider({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const navigate = useNavigate();

  const openLogin = useCallback((to?: string) => {
    setRedirectTo(to ?? null);
    setIsOpen(true);
  }, []);

  const closeLogin = useCallback(() => {
    setIsOpen(false);
    setRedirectTo(null);
  }, []);

  const handleSuccess = useCallback(() => {
    if (redirectTo) {
      navigate(redirectTo);
    }
  }, [redirectTo, navigate]);

  const value = useMemo<LoginModalContextValue>(
    () => ({ openLogin, closeLogin }),
    [openLogin, closeLogin]
  );

  return (
    <LoginModalContext.Provider value={value}>
      {children}
      <LoginModal
        isOpen={isOpen}
        onClose={closeLogin}
        onSuccess={handleSuccess}
      />
    </LoginModalContext.Provider>
  );
}

export function useLoginModal(): LoginModalContextValue {
  const ctx = useContext(LoginModalContext);
  if (!ctx) {
    throw new Error('useLoginModal must be used within LoginModalProvider');
  }
  return ctx;
}