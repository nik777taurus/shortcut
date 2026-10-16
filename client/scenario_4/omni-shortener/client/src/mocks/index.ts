// Типы живут в src/types/index.ts
// Моки используются как fallback, когда API не сконфигурирован
// (нет демо-токена в .env.local).
import type {
  LinkRow,
  CampaignRow,
  OnboardingStep,
  UserProfile,
} from '../types';

// ─── LinksRegistryPage ────────────────────────────────────────────────────────

export const mockLinks: LinkRow[] = [
  {
    id: '1',
    name: 'Пост в Телеграм',
    description:
      'Для отслеживания рекламной кампании по акции «Черная пятница»',
    shortUrl: 'omni/fbl2V',
    targetUrl: 'https://example.com/black-friday/social-media',
    campaign: 'Чёрная пятница',
    tags: ['telegram', 'соцсети'],
    status: 'активна',
    clicks: 1542,
  },
  {
    id: '2',
    name: 'Email-рассылка ноябрь',
    description: 'Ссылка для email-рассылки по базе клиентов ноябрь 2025',
    shortUrl: 'omni/xK9mP',
    targetUrl: 'https://example.com/black-friday/email-campaign',
    campaign: 'Чёрная пятница',
    tags: ['email', 'рассылка'],
    status: 'активна',
    clicks: 3201,
  },
  {
    id: '3',
    name: 'Баннер на главной',
    description: 'Баннер на главной странице сайта для летней акции',
    shortUrl: 'omni/qR7tL',
    targetUrl: 'https://example.com/summer-sale/main-banner',
    campaign: 'Летняя распродажа',
    tags: ['баннер', 'сайт'],
    status: 'неактивна',
    clicks: 875,
  },
  {
    id: '4',
    name: 'Instagram Stories',
    description: 'Сторис в Instagram для продвижения летней коллекции',
    shortUrl: 'omni/pT4wN',
    targetUrl: 'https://example.com/summer-sale/instagram',
    campaign: 'Летняя распродажа',
    tags: ['instagram', 'соцсети'],
    status: 'активна',
    clicks: 2948,
  },
  {
    id: '5',
    name: 'VK-пост с акцией',
    description: 'Публикация ВКонтакте с промокодом',
    shortUrl: 'omni/hC3sB',
    targetUrl: 'https://example.com/promo/vk-post',
    campaign: 'Весенний промо',
    tags: ['vk', 'соцсети', 'промо'],
    status: 'активна',
    clicks: 641,
  },
  {
    id: '6',
    name: 'Партнёрский баннер',
    description: 'Ссылка для партнёрской программы — сайт partner.ru',
    shortUrl: 'omni/aE8dF',
    targetUrl: 'https://partner.ru/special-offer?ref=omni',
    campaign: 'Партнёрская программа',
    tags: ['партнёры', 'баннер'],
    status: 'активна',
    clicks: 319,
  },
  {
    id: '7',
    name: 'Push-уведомление',
    description: 'Ссылка из push-уведомления для мобильных пользователей',
    shortUrl: 'omni/mG2kJ',
    targetUrl: 'https://example.com/mobile/push-offer',
    campaign: 'Мобильная кампания',
    tags: ['push', 'мобайл'],
    status: 'активна',
    clicks: 4120,
  },
  {
    id: '8',
    name: 'Тест A/B вариант B',
    description: 'Альтернативный вариант лендинга для A/B-теста',
    shortUrl: 'omni/rZ5yU',
    targetUrl: 'https://example.com/landing/variant-b',
    campaign: 'Без кампании',
    tags: ['ab-тест', 'лендинг'],
    status: 'неактивна',
    clicks: 102,
  },
  {
    id: '9',
    name: 'YouTube-описание',
    description: 'Ссылка в описании к видео на YouTube',
    shortUrl: 'omni/vN1oX',
    targetUrl: 'https://example.com/products/catalog?utm_source=youtube',
    campaign: 'Без кампании',
    tags: ['youtube', 'видео'],
    status: 'активна',
    clicks: 7835,
  },
  {
    id: '10',
    name: 'QR-код в магазине',
    description: 'QR-код на стенде в офлайн-магазине',
    shortUrl: 'omni/cW6eI',
    targetUrl: 'https://example.com/offline/store-qr',
    campaign: 'Офлайн-акция',
    tags: ['qr', 'офлайн'],
    status: 'активна',
    clicks: 214,
  },
  {
    id: '11',
    name: 'Реклама в Яндексе',
    description: 'UTM-ссылка из Яндекс.Директ кампании',
    shortUrl: 'omni/bQ9pA',
    targetUrl: 'https://example.com/products/best-sellers?utm_source=yandex',
    campaign: 'Контекстная реклама',
    tags: ['яндекс', 'контекст'],
    status: 'заблокирована',
    clicks: 560,
  },
  {
    id: '12',
    name: 'Реклама в Google',
    description: 'UTM-ссылка из Google Ads кампании',
    shortUrl: 'omni/fX2mS',
    targetUrl: 'https://example.com/products/featured?utm_source=google',
    campaign: 'Контекстная реклама',
    tags: ['google', 'контекст'],
    status: 'активна',
    clicks: 2103,
  },
  {
    id: '13',
    name: 'Чёрная пятница VIP',
    description: 'Специальная ссылка для VIP-клиентов с эксклюзивными скидками',
    shortUrl: 'omni/dL4nO',
    targetUrl: 'https://example.com/black-friday/vip-clients',
    campaign: 'Чёрная пятница',
    tags: ['vip', 'email'],
    status: 'неактивна',
    clicks: 88,
  },
  {
    id: '14',
    name: 'Telegram-бот приветствие',
    description: 'Ссылка из приветственного сообщения Telegram-бота',
    shortUrl: 'omni/jH7vT',
    targetUrl: 'https://example.com/welcome?utm_source=tg-bot',
    campaign: 'Мобильная кампания',
    tags: ['telegram', 'бот'],
    status: 'активна',
    clicks: 1890,
  },
  {
    id: '15',
    name: 'Лендинг партнёра',
    description: 'Лендинг для совместной акции с партнёром TechStore',
    shortUrl: 'omni/kU5bR',
    targetUrl: 'https://techstore.ru/omni-special',
    campaign: 'Партнёрская программа',
    tags: ['партнёры', 'лендинг'],
    status: 'заблокирована',
    clicks: 47,
  },
];

// ─── CampaignsPage ────────────────────────────────────────────────────────────

export const mockCampaigns: CampaignRow[] = [
  {
    id: '1',
    name: 'Чёрная пятница',
    description:
      'Основная рекламная кампания ноябрьской распродажи по всем каналам',
    linksCount: 3,
    totalClicks: 4831,
    createdAt: '2025-11-01',
    tags: ['распродажа', 'ноябрь'],
  },
  {
    id: '2',
    name: 'Летняя распродажа',
    description: 'Летняя акция по скидкам на все категории товаров',
    linksCount: 2,
    totalClicks: 3823,
    createdAt: '2025-06-01',
    tags: ['лето', 'скидки'],
  },
  {
    id: '3',
    name: 'Весенний промо',
    description: 'Промо-кампания к весеннему сезону',
    linksCount: 1,
    totalClicks: 641,
    createdAt: '2025-03-15',
    tags: ['весна', 'промо'],
  },
  {
    id: '4',
    name: 'Партнёрская программа',
    description:
      'Кампания для партнёрской сети — реферальные и баннерные ссылки',
    linksCount: 2,
    totalClicks: 366,
    createdAt: '2025-09-01',
    tags: ['партнёры'],
  },
  {
    id: '5',
    name: 'Мобильная кампания',
    description: 'Push-уведомления и Telegram-бот для мобильных пользователей',
    linksCount: 2,
    totalClicks: 6010,
    createdAt: '2025-08-20',
    tags: ['мобайл', 'push', 'telegram'],
  },
  {
    id: '6',
    name: 'Контекстная реклама',
    description: 'Яндекс.Директ и Google Ads UTM-ссылки',
    linksCount: 2,
    totalClicks: 2663,
    createdAt: '2025-07-01',
    tags: ['контекст', 'яндекс', 'google'],
  },
  {
    id: '7',
    name: 'Офлайн-акция',
    description: 'QR-коды для офлайн-точек и стендов в магазинах',
    linksCount: 1,
    totalClicks: 214,
    createdAt: '2025-10-01',
    tags: ['офлайн', 'qr'],
  },
  {
    id: '8',
    name: 'Без кампании',
    description: 'Ссылки, не привязанные ни к одной кампании',
    linksCount: 2,
    totalClicks: 7937,
    createdAt: '2025-01-01',
    tags: [],
  },
];

// ─── OverviewPage ─────────────────────────────────────────────────────────────

export const mockOnboardingSteps: OnboardingStep[] = [
  {
    number: 1,
    title: 'Завершите регистрацию',
    description: '',
    active: true,
  },
  {
    number: 2,
    title: 'Добавьте получателей',
    description: 'Импортируйте контакты и оберите свою аудиторию в одном месте',
    active: false,
  },
  {
    number: 3,
    title: 'Создайте и отправьте первую рассылку',
    description:
      'Соберите сообщение и отправьте его своим подписчикам прямо сейчас!',
    active: true,
  },
  {
    number: 4,
    title: 'Подтвердить свой домен для отправки почты',
    description:
      'Рекомендуем подтвердить сой домен, чтобы рассылка не попала в «спам»',
    active: false,
  },
];

// ─── ProfilePage ──────────────────────────────────────────────────────────────

// Демо-данные профиля, соответствующие макетам «Панель управления/Профиль пользователя».
// firstName подставляется из сессии, остальные поля приходят с мок-бэкенда.
export const mockProfileData: Pick<
  UserProfile,
  'lastName' | 'phone' | 'position'
> = {
  lastName: 'Иванов',
  phone: '+7 999 777-33-11',
  position: 'Маркетолог',
};
