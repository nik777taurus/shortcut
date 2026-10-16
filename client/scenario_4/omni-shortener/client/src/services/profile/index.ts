// Мок-бэкенд профиля пользователя (эндпоинтов в API-контракте пока нет,
// поэтому сервис всегда работает на моках — как notification-сервис).
// Демо-триггеры состояний из макетов:
//   ?fail=load → ошибка загрузки профиля (mock06)
//   ?fail=save → общая ошибка сохранения с кнопкой «Повторить» (mock21/mock22)
//   ?fail=pwd  → общая ошибка смены пароля (mock14)
//   email  taken@mail.ru и телефон +7 999 000-11-22 заняты другим пользователем (mock08)
//   при смене пароля принимается  пароль 123456
import type { ProfileServiceError, UserProfile } from '../../types';
import { mockProfileData } from '../../mocks';

const PROFILE_STORAGE_KEY = 'profile_data';

export const MOCK_TAKEN_EMAIL = 'taken@mail.ru';
export const MOCK_TAKEN_PHONE = '+7 999 000-11-22';

/** Подмена сбоев для демо-состояний (см. шапку файла) */
export interface ProfileRequestOptions {
  /** Имитировать общий сбой сервера (mock06/mock14/mock21) */
  simulateFailure?: boolean;
}

export class ProfileError extends Error implements ProfileServiceError {
  field: ProfileServiceError['field'];

  constructor(message: string, field: ProfileServiceError['field'] = '') {
    super(message);
    this.name = 'ProfileError';
    this.field = field;
  }
}

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export const profileService = {
  async loadProfile(
    seed: UserProfile,
    options: ProfileRequestOptions = {},
  ): Promise<UserProfile> {
    await delay(700);
    if (options.simulateFailure) {
      throw new ProfileError('Не удалось загрузить данные профиля');
    }
    const saved = sessionStorage.getItem(PROFILE_STORAGE_KEY);
    const profile: UserProfile = saved
      ? (JSON.parse(saved) as UserProfile)
      : {
          ...seed,
          lastName: mockProfileData.lastName,
          phone: mockProfileData.phone,
          position: mockProfileData.position,
        };
    sessionStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    return profile;
  },

  async saveProfile(
    data: UserProfile,
    options: ProfileRequestOptions = {},
  ): Promise<void> {
    await delay(1100);
    if (options.simulateFailure) {
      throw new ProfileError('При сохранении изменений произошла ошибка');
    }
    if (data.email.trim() === MOCK_TAKEN_EMAIL) {
      throw new ProfileError(
        'E-mail занят другим пользователем. Измените e-mail, чтобы сохранить изменения',
        'email',
      );
    }
    if (data.phone.trim() === MOCK_TAKEN_PHONE) {
      throw new ProfileError(
        'Телефон занят другим пользователем. Измените телефон, чтобы сохранить изменения',
        'phone',
      );
    }
    sessionStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data));
  },

  /** Проверка текущего пароля выполняется до открытия модалки (mock13) */
  async verifyCurrentPassword(current: string): Promise<void> {
    await delay(500);
    if (current !== '123456') {
      throw new ProfileError(
        'Текущий пароль указан неверно',
        'currentPassword',
      );
    }
  },

  async changePassword(options: ProfileRequestOptions = {}): Promise<void> {
    await delay(1400);
    if (options.simulateFailure) {
      throw new ProfileError('При изменении пароля произошла ошибка');
    }
  },
};

export default profileService;
