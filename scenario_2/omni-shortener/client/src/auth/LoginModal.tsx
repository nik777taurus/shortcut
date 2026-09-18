import { useState } from 'react';
import Modal from '../components/Modal/Modal';
import Button from '../components/Button/Button';
import Input from '../components/Input/Input';
import { useAuth } from './AuthContext';
import { useToast } from '../components/Toast/Toast';
import { claimShortcut } from '../api/shortcuts';
import {
  getGuestShortcuts,
  removeGuestShortcut,
} from '../utils/guestShortcuts';
import './LoginModal.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function LoginModal({ isOpen, onClose, onSuccess }: Props): JSX.Element {
  const { login } = useAuth();
  const { showToast } = useToast();
  const [tokenInput, setTokenInput] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Клеймим все гостевые ссылки после успешного логина
  const claimGuests = async () => {
    const guests = getGuestShortcuts();
    if (guests.length === 0) return;

    let claimed = 0;
    let failed = 0;

    for (const guest of guests) {
      try {
        await claimShortcut(guest.shortcut);
        removeGuestShortcut(guest.shortcut);
        claimed += 1;
      } catch (err) {
        const code = (err as { code?: string }).code;
        if (code === 'SHORTCUT_NOT_FOUND') {
          // TTL истёк — просто чистим локально
          removeGuestShortcut(guest.shortcut);
        } else {
          failed += 1;
        }
      }
    }

    if (claimed > 0) {
      showToast(
        `Сохранено ссылок: ${claimed}${failed ? `, ошибок: ${failed}` : ''
        }`,
        'success'
      );
    }
  };

  const handleSubmit = async () => {
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      setError('Введите токен');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      login(trimmed);
      await claimGuests();
      setTokenInput('');
      onClose();
      onSuccess?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Не удалось войти'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Вход"
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Отмена
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? 'Входим…' : 'Войти'}
          </Button>
        </>
      }
    >
      <div className="login-modal">
        <p className="login-modal-hint">
          Вставьте JWT-токен, полученный от сервиса авторизации.
          Project-ID будет извлечён из токена автоматически.
        </p>
        <Input
          label="Access Token"
          placeholder="eyJhbGciOi…"
          value={tokenInput}
          onChange={(e) => setTokenInput(e.target.value)}
          error={error}
          disabled={isLoading}
          autoFocus
        />
      </div>
    </Modal>
  );
}

export default LoginModal;