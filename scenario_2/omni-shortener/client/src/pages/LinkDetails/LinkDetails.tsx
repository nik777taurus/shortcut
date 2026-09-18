import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import Header from '../../components/Header/Header';
import Button from '../../components/Button/Button';
import Input from '../../components/Input/Input';
import Spinner from '../../components/Spinner/Spinner';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog';
import { useToast } from '../../components/Toast/Toast';
import {
  getShortcut,
  updateShortcut,
  deleteShortcut,
} from '../../api/shortcuts';
import { getQrCode } from '../../api/public';
import { formatDateTime, formatNumber, ensureHttps } from '../../utils/format';
import { validateUrlFormat } from '../../utils/validators';
import type { ShortcutFullBody, ApiError } from '../../api/types';
import moveLeftIcon from '../../assets/move-left.svg';
import copyIcon from '../../assets/content_copy.svg';
import qrIcon from '../../assets/qr_code.svg';
import './LinkDetails.css';

function LinkDetails(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [shortcut, setShortcut] = useState<ShortcutFullBody | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Редактирование
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editErrors, setEditErrors] = useState<{
    title?: string;
    target?: string;
  }>({});
  const [isSaving, setIsSaving] = useState(false);

  // Удаление
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadShortcut = useCallback(async () => {
    if (!id) return;

    setIsLoading(true);
    setError(null);

    try {
      const data = await getShortcut(id);
      setShortcut(data);
      setEditTitle(data.title);
      setEditTarget(data.target);
      setEditDescription(data.description ?? '');
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError.message || 'Не удалось загрузить ссылку');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadShortcut();
  }, [loadShortcut]);

  const handleCopy = async () => {
    if (!shortcut) return;
    try {
      await navigator.clipboard.writeText(ensureHttps(shortcut.shortUrl));
      showToast('Ссылка скопирована', 'success');
    } catch {
      showToast('Не удалось скопировать', 'error');
    }
  };

  const handleQr = async () => {
    if (!shortcut) return;
    try {
      const qr = await getQrCode(shortcut.shortcut);
      window.open(qr.qrImageUrl, '_blank');
    } catch {
      showToast('Не удалось получить QR-код', 'error');
    }
  };

  const handleSave = async () => {
    if (!shortcut) return;

    const nextErrors: { title?: string; target?: string } = {};

    if (!editTitle.trim()) {
      nextErrors.title = 'Введите название';
    }

    const validation = validateUrlFormat(editTarget);
    if (!validation.valid) {
      nextErrors.target = validation.message;
    }

    if (Object.keys(nextErrors).length > 0) {
      setEditErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    setEditErrors({});

    try {
      await updateShortcut(shortcut.shortcutId, {
        title: editTitle.trim(),
        target: editTarget.trim(),
        description: editDescription.trim() || null,
      });
      showToast('Изменения сохранены', 'success');
      setIsEditing(false);
      await loadShortcut();
    } catch (err) {
      const apiError = err as ApiError;
      showToast(apiError.message || 'Не удалось сохранить', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    if (!shortcut) return;
    setEditTitle(shortcut.title);
    setEditTarget(shortcut.target);
    setEditDescription(shortcut.description ?? '');
    setEditErrors({});
    setIsEditing(false);
  };

  const handleDeleteConfirm = async () => {
    if (!shortcut) return;

    setIsDeleting(true);
    try {
      await deleteShortcut(shortcut.shortcutId);
      showToast('Ссылка удалена', 'success');
      navigate('/dashboard');
    } catch (err) {
      const apiError = err as ApiError;
      showToast(apiError.message || 'Не удалось удалить', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="link-details-page">
      <Header />

      <main className="link-details-main">
        <div className="link-details-container">
          <Link to="/dashboard" className="link-details-back">
            <img src={moveLeftIcon} alt="" />
            К списку ссылок
          </Link>

          {isLoading && <Spinner centered />}

          {!isLoading && error && (
            <div className="link-details-error">
              <p>{error}</p>
              <Button variant="outline" onClick={loadShortcut}>
                Повторить
              </Button>
            </div>
          )}

          {!isLoading && !error && shortcut && (
            <div className="link-details-card">
              <div className="link-details-card-header">
                <div>
                  <h1 className="link-details-title">
                    {isEditing ? 'Редактирование ссылки' : shortcut.title}
                  </h1>
                  <span className={`status-badge status-${shortcut.status}`}>
                    {shortcut.status === 'active' ? 'Активна' : 'Отключена'}
                  </span>
                </div>

                {!isEditing && (
                  <div className="link-details-actions">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditing(true)}
                    >
                      Редактировать
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setIsDeleteOpen(true)}
                    >
                      Удалить
                    </Button>
                  </div>
                )}
              </div>

              {isEditing ? (
                <div className="link-details-edit-form">
                  <Input
                    label="Название"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    error={editErrors.title}
                    disabled={isSaving}
                  />

                  <Input
                    label="Целевой URL"
                    value={editTarget}
                    onChange={(e) => setEditTarget(e.target.value)}
                    error={editErrors.target}
                    disabled={isSaving}
                  />

                  <div className="input-field">
                    <label className="input-label" htmlFor="edit-description">
                      Описание
                    </label>
                    <textarea
                      id="edit-description"
                      className="link-details-textarea"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      disabled={isSaving}
                      rows={3}
                    />
                  </div>

                  <div className="link-details-edit-actions">
                    <Button
                      variant="outline"
                      onClick={handleCancelEdit}
                      disabled={isSaving}
                    >
                      Отмена
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handleSave}
                      disabled={isSaving}
                    >
                      {isSaving ? 'Сохраняем…' : 'Сохранить'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="link-details-view">
                  <div className="link-details-row">
                    <span className="link-details-label">Короткая ссылка</span>
                    <div className="link-details-short-block">
                      <span className="shortcut-code">
                        {shortcut.shortcut}
                      </span>
                      <div className="link-details-short-actions">
                        <button
                          className="action-btn"
                          onClick={handleCopy}
                          title="Копировать"
                        >
                          <img src={copyIcon} alt="" />
                        </button>
                        <button
                          className="action-btn"
                          onClick={handleQr}
                          title="QR-код"
                        >
                          <img src={qrIcon} alt="" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="link-details-row">
                    <span className="link-details-label">Полный адрес</span>
                    <span className="link-details-value link-details-mono">
                      {ensureHttps(shortcut.shortUrl)}
                    </span>
                  </div>

                  <div className="link-details-row">
                    <span className="link-details-label">Целевой URL</span>
                    <a
                      href={shortcut.target}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-details-value link-details-link"
                    >
                      {shortcut.target}
                    </a>
                  </div>

                  {shortcut.description && (
                    <div className="link-details-row">
                      <span className="link-details-label">Описание</span>
                      <span className="link-details-value">
                        {shortcut.description}
                      </span>
                    </div>
                  )}

                  <div className="link-details-meta">
                    <div className="link-details-meta-item">
                      <span className="link-details-meta-label">
                        Переходы
                      </span>
                      <span className="link-details-meta-value">
                        {formatNumber(shortcut.clicksCount)}
                      </span>
                    </div>
                    <div className="link-details-meta-item">
                      <span className="link-details-meta-label">
                        Создана
                      </span>
                      <span className="link-details-meta-value">
                        {formatDateTime(shortcut.createdAt)}
                      </span>
                    </div>
                    <div className="link-details-meta-item">
                      <span className="link-details-meta-label">
                        Изменена
                      </span>
                      <span className="link-details-meta-value">
                        {formatDateTime(shortcut.modifiedAt)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        title="Удалить ссылку?"
        message={`Ссылка «${shortcut?.title || ''}» будет отключена. Восстановить её можно будет только через поддержку.`}
        confirmLabel="Удалить"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => !isDeleting && setIsDeleteOpen(false)}
      />
    </div>
  );
}

export default LinkDetails;