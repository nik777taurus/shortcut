import { useMemo } from 'react';
import { notificationService } from './notification.service';
import { INotificationService } from './notification.types';

/**
 * Идиоматичный React-хук для работы с системой уведомлений.
 *
 * @example
 * ```tsx
 * const notify = useNotification();
 *
 * const handleSave = () => {
 *   try {
 *     // ...
 *     notify.success('Успешно сохранено');
 *   } catch (err) {
 *     notify.apiError(err, 'Ошибка сохранения');
 *   }
 * };
 * ```
 */
export function useNotification(): INotificationService {
  return useMemo(() => notificationService, []);
}
