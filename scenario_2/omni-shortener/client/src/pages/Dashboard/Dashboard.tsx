// src/pages/Dashboard/Dashboard.tsx
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '../../components/Header/Header';
import Button from '../../components/Button/Button';
import Input from '../../components/Input/Input';
import Spinner from '../../components/Spinner/Spinner';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog';
import CreateShortcutModal from '../../components/CreateShortcutModal/CreateShortcutModal';
import ShortcutsTable from '../../components/ShortcutsTable/ShortcutsTable';
import Pagination from '../../components/Pagination/Pagination';
import { useToast } from '../../components/Toast/Toast';
import {
  getShortcuts,
  deleteShortcut,
} from '../../api/shortcuts';
import { getQrCode } from '../../api/public';
import { ensureHttps } from '../../utils/format';
import type { ShortcutFullBody, ApiError } from '../../api/types';
import './Dashboard.css';

const PAGE_SIZE = 20;

function Dashboard(): JSX.Element {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [shortcuts, setShortcuts] = useState<ShortcutFullBody[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Параметры из URL
  const page = Number(searchParams.get('page') || '1');
  const search = searchParams.get('search') || '';
  const sortBy =
    (searchParams.get('sort_by') as
      | 'createdAt'
      | 'clicksCount'
      | 'status'
      | null) || 'createdAt';
  const sortOrder =
    (searchParams.get('sort_order') as 'asc' | 'desc' | null) || 'desc';
  const statusFilter =
    (searchParams.get('status_filter') as 'active' | 'inactive' | null) ||
    null;

  // Локальный ввод для поиска (debounce)
  const [searchInput, setSearchInput] = useState(search);

  // Модалки
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [shortcutToDelete, setShortcutToDelete] =
    useState<ShortcutFullBody | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Загрузка данных
  const loadShortcuts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getShortcuts({
        page,
        per_page: PAGE_SIZE,
        search: search || undefined,
        status_filter: statusFilter || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });

      setShortcuts(response.data);
      setTotal(response.info?.total ?? response.data.length);
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError.message || 'Не удалось загрузить ссылки');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    loadShortcuts();
  }, [loadShortcuts]);

  // Debounce поиска → обновляем URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput === search) return;
      const next = new URLSearchParams(searchParams);
      if (searchInput) {
        next.set('search', searchInput);
      } else {
        next.delete('search');
      }
      next.set('page', '1');
      setSearchParams(next);
    }, 400);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  // Сортировка
  const handleSort = (field: 'createdAt' | 'clicksCount' | 'status') => {
    const next = new URLSearchParams(searchParams);
    if (sortBy === field) {
      next.set('sort_order', sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      next.set('sort_by', field);
      next.set('sort_order', 'desc');
    }
    setSearchParams(next);
  };

  // Пагинация
  const handlePageChange = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Фильтр по статусу
  const handleStatusFilter = (value: 'active' | 'inactive' | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set('status_filter', value);
    } else {
      next.delete('status_filter');
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  // Копирование
  const handleCopy = async (s: ShortcutFullBody) => {
    try {
      await navigator.clipboard.writeText(ensureHttps(s.shortUrl));
      showToast('Ссылка скопирована', 'success');
    } catch {
      showToast('Не удалось скопировать', 'error');
    }
  };

  // QR
  const handleQr = async (s: ShortcutFullBody) => {
    try {
      const qr = await getQrCode(s.shortcut);
      window.open(qr.qrImageUrl, '_blank');
    } catch {
      showToast('Не удалось получить QR-код', 'error');
    }
  };

  // Удаление
  const handleDeleteConfirm = async () => {
    if (!shortcutToDelete) return;

    setIsDeleting(true);
    try {
      await deleteShortcut(shortcutToDelete.shortcutId);
      showToast('Ссылка удалена', 'success');
      setShortcutToDelete(null);
      loadShortcuts();
    } catch (err) {
      const apiError = err as ApiError;
      showToast(apiError.message || 'Не удалось удалить', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreated = () => {
    // Возврат на первую страницу после создания
    const next = new URLSearchParams(searchParams);
    next.set('page', '1');
    setSearchParams(next);
    loadShortcuts();
  };

  return (
    <div className="dashboard-page">
      <Header />

      <main className="dashboard-main">
        <div className="dashboard-container">
          <div className="dashboard-header">
            <h1 className="dashboard-title">Мои ссылки</h1>
            <Button
              variant="primary"
              onClick={() => setIsCreateOpen(true)}
            >
              + Создать ссылку
            </Button>
          </div>

          <div className="dashboard-toolbar">
            <div className="dashboard-search">
              <Input
                placeholder="Поиск по названию"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <div className="dashboard-filters">
              <button
                className={`filter-chip ${!statusFilter ? 'active' : ''}`}
                onClick={() => handleStatusFilter(null)}
              >
                Все
              </button>
              <button
                className={`filter-chip ${statusFilter === 'active' ? 'active' : ''
                  }`}
                onClick={() => handleStatusFilter('active')}
              >
                Активные
              </button>
              <button
                className={`filter-chip ${statusFilter === 'inactive' ? 'active' : ''
                  }`}
                onClick={() => handleStatusFilter('inactive')}
              >
                Отключённые
              </button>
            </div>
          </div>

          {isLoading && <Spinner centered />}

          {!isLoading && error && (
            <div className="dashboard-error">
              <p>{error}</p>
              <Button variant="outline" onClick={loadShortcuts}>
                Повторить
              </Button>
            </div>
          )}

          {!isLoading && !error && shortcuts.length === 0 && (
            <div className="dashboard-empty">
              <h3>Здесь пока ничего нет</h3>
              <p>Создайте первую короткую ссылку — она появится здесь.</p>
              <Button
                variant="primary"
                onClick={() => setIsCreateOpen(true)}
              >
                Создать ссылку
              </Button>
            </div>
          )}

          {!isLoading && !error && shortcuts.length > 0 && (
            <>
              <ShortcutsTable
                shortcuts={shortcuts}
                onCopy={handleCopy}
                onQr={handleQr}
                onDelete={setShortcutToDelete}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={handleSort}
              />

              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                onChange={handlePageChange}
              />
            </>
          )}
        </div>
      </main>

      <CreateShortcutModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleCreated}
      />

      <ConfirmDialog
        isOpen={!!shortcutToDelete}
        title="Удалить ссылку?"
        message={`Ссылка «${shortcutToDelete?.title || shortcutToDelete?.shortcut || ''
          }» будет отключена. Восстановить её можно будет только через поддержку.`}
        confirmLabel="Удалить"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => !isDeleting && setShortcutToDelete(null)}
      />
    </div>
  );
}

export default Dashboard;