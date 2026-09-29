export interface GuestShortcut {
  shortUrl: string;
  originalUrl: string;
  shortcut: string;
  shortcutId: string;
  createdAt: string;
  expiresAt: string; // ISO-дата, когда истекает TTL
}

const STORAGE_KEY = 'omni_guest_shortcuts';
const TTL_HOURS = 48;

// Получить все сохранённые гостевые ссылки
export const getGuestShortcuts = (): GuestShortcut[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const items: GuestShortcut[] = JSON.parse(raw);
    const now = Date.now();

    // Фильтруем истёкшие
    return items.filter((item) => new Date(item.expiresAt).getTime() > now);
  } catch (err) {
    console.error('Failed to read guest shortcuts:', err);
    return [];
  }
};

// Сохранить новую гостевую ссылку
export const saveGuestShortcut = (shortcut: {
  shortUrl: string;
  originalUrl: string;
  shortcut: string;
  shortcutId: string;
  createdAt: string;
}): GuestShortcut => {
  const expiresAt = new Date(
    Date.now() + TTL_HOURS * 60 * 60 * 1000,
  ).toISOString();

  const item: GuestShortcut = {
    ...shortcut,
    expiresAt,
  };

  const existing = getGuestShortcuts();
  // Удаляем дубликаты по shortcut
  const filtered = existing.filter((s) => s.shortcut !== item.shortcut);
  const updated = [item, ...filtered];

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save guest shortcut:', err);
  }

  return item;
};

// Удалить ссылку из хранилища (например, после claim)
export const removeGuestShortcut = (shortcutCode: string): void => {
  const updated = getGuestShortcuts().filter(
    (s) => s.shortcut !== shortcutCode,
  );
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to remove guest shortcut:', err);
  }
};

// Полностью очистить
export const clearGuestShortcuts = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

// Получить TTL в часах
export const getGuestTtlHours = (): number => TTL_HOURS;
