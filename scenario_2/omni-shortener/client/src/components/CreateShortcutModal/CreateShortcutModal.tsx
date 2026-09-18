import { useState } from 'react';
import Modal from '../Modal/Modal';
import Button from '../Button/Button';
import Input from '../Input/Input';
import { createShortcut } from '../../api/shortcuts';
import { validateUrlFormat } from '../../utils/validators';
import { useToast } from '../Toast/Toast';
import type { ApiError } from '../../api/types';
import './CreateShortcutModal.css';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}

function CreateShortcutModal({
  isOpen,
  onClose,
  onCreated,
}: Props): JSX.Element {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<{
    title?: string;
    target?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(false);

  const reset = () => {
    setTitle('');
    setTarget('');
    setDescription('');
    setErrors({});
  };

  const handleClose = () => {
    if (isLoading) return;
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    const nextErrors: { title?: string; target?: string } = {};

    if (!title.trim()) {
      nextErrors.title = 'Введите название';
    }

    const validation = validateUrlFormat(target);
    if (!validation.valid) {
      nextErrors.target = validation.message;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      await createShortcut({
        title: title.trim(),
        target: target.trim(),
        description: description.trim() || undefined,
      });

      showToast('Ссылка создана', 'success');
      reset();
      onCreated();
      onClose();
    } catch (err) {
      const apiError = err as ApiError;
      showToast(apiError.message || 'Ошибка при создании', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Создать короткую ссылку"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={handleClose} disabled={isLoading}>
            Отмена
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? 'Создаём…' : 'Создать'}
          </Button>
        </>
      }
    >
      <div className="create-shortcut-form">
        <Input
          label="Название"
          placeholder="Например: Рассылка сентября"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
          disabled={isLoading}
          autoFocus
        />

        <Input
          label="Целевой URL"
          placeholder="https://example.com/promo"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          error={errors.target}
          disabled={isLoading}
        />

        <div className="input-field">
          <label className="input-label" htmlFor="create-description">
            Описание (необязательно)
          </label>
          <textarea
            id="create-description"
            className="create-shortcut-textarea"
            placeholder="Короткое описание ссылки"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isLoading}
            rows={3}
          />
        </div>
      </div>
    </Modal>
  );
}

export default CreateShortcutModal;