import { Link } from 'react-router-dom';
import { formatDate, formatNumber, truncate } from '../../utils/format';
import type { ShortcutFullBody } from '../../api/types';
import copyIcon from '../../assets/content_copy.svg';
import qrIcon from '../../assets/qr_code.svg';
import './ShortcutsTable.css';

interface Props {
  shortcuts: ShortcutFullBody[];
  onCopy: (s: ShortcutFullBody) => void;
  onQr: (s: ShortcutFullBody) => void;
  onDelete: (s: ShortcutFullBody) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (field: 'createdAt' | 'clicksCount' | 'status') => void;
}

function SortIcon({
  active,
  order,
}: {
  active: boolean;
  order: 'asc' | 'desc';
}): JSX.Element {
  if (!active) {
    return <span className="sort-icon sort-icon-idle">↕</span>;
  }
  return (
    <span className="sort-icon sort-icon-active">
      {order === 'asc' ? '↑' : '↓'}
    </span>
  );
}

function ShortcutsTable({
  shortcuts,
  onCopy,
  onQr,
  onDelete,
  sortBy,
  sortOrder = 'desc',
  onSort,
}: Props): JSX.Element {
  return (
    <div className="shortcuts-table-wrapper">
      <table className="shortcuts-table">
        <thead>
          <tr>
            <th className="col-title">Название</th>
            <th className="col-short">Короткая ссылка</th>
            <th className="col-target">Целевой URL</th>
            <th
              className="col-clicks sortable"
              onClick={() => onSort?.('clicksCount')}
            >
              Переходы
              <SortIcon
                active={sortBy === 'clicksCount'}
                order={sortOrder}
              />
            </th>
            <th
              className="col-status sortable"
              onClick={() => onSort?.('status')}
            >
              Статус
              <SortIcon active={sortBy === 'status'} order={sortOrder} />
            </th>
            <th
              className="col-created sortable"
              onClick={() => onSort?.('createdAt')}
            >
              Создана
              <SortIcon active={sortBy === 'createdAt'} order={sortOrder} />
            </th>
            <th className="col-actions">Действия</th>
          </tr>
        </thead>
        <tbody>
          {shortcuts.map((s) => (
            <tr key={s.shortcutId}>
              <td className="col-title">
                <Link
                  to={`/link/${s.shortcutId}`}
                  className="shortcut-title-link"
                >
                  {s.title || '—'}
                </Link>
                {s.description && (
                  <span className="shortcut-description">
                    {truncate(s.description, 50)}
                  </span>
                )}
              </td>

              <td className="col-short">
                <span className="shortcut-code">{s.shortcut}</span>
              </td>

              <td className="col-target">
                <a
                  href={s.target}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shortcut-target"
                  title={s.target}
                >
                  {truncate(s.target, 40)}
                </a>
              </td>

              <td className="col-clicks">
                {formatNumber(s.clicksCount)}
              </td>

              <td className="col-status">
                <span className={`status-badge status-${s.status}`}>
                  {s.status === 'active' ? 'Активна' : 'Отключена'}
                </span>
              </td>

              <td className="col-created">
                {formatDate(s.createdAt)}
              </td>

              <td className="col-actions">
                <div className="action-buttons">
                  <button
                    className="action-btn"
                    onClick={() => onCopy(s)}
                    title="Копировать короткую ссылку"
                  >
                    <img src={copyIcon} alt="" />
                  </button>
                  <button
                    className="action-btn"
                    onClick={() => onQr(s)}
                    title="QR-код"
                  >
                    <img src={qrIcon} alt="" />
                  </button>
                  <button
                    className="action-btn action-btn-danger"
                    onClick={() => onDelete(s)}
                    title="Удалить"
                  >
                    ×
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Мобильная версия — карточки */}
      <div className="shortcuts-cards">
        {shortcuts.map((s) => (
          <div key={s.shortcutId} className="shortcut-card">
            <Link
              to={`/link/${s.shortcutId}`}
              className="shortcut-card-title"
            >
              {s.title || '—'}
            </Link>
            <div className="shortcut-card-row">
              <span className="shortcut-card-label">Короткая:</span>
              <span className="shortcut-code">{s.shortcut}</span>
            </div>
            <div className="shortcut-card-row">
              <span className="shortcut-card-label">URL:</span>
              <a
                href={s.target}
                target="_blank"
                rel="noopener noreferrer"
                className="shortcut-target"
              >
                {truncate(s.target, 30)}
              </a>
            </div>
            <div className="shortcut-card-row">
              <span className="shortcut-card-label">Переходы:</span>
              <span>{formatNumber(s.clicksCount)}</span>
              <span className={`status-badge status-${s.status}`}>
                {s.status === 'active' ? 'Активна' : 'Отключена'}
              </span>
            </div>
            <div className="shortcut-card-actions">
              <button className="action-btn" onClick={() => onCopy(s)}>
                Копировать
              </button>
              <button className="action-btn" onClick={() => onQr(s)}>
                QR
              </button>
              <button
                className="action-btn action-btn-danger"
                onClick={() => onDelete(s)}
              >
                Удалить
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ShortcutsTable;