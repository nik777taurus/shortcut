import { Link } from 'react-router-dom';
import logoUrl from '../../assets/logo.svg';
import './LandingPage.scss';

// ─── Иконки ────────────────────────────────────────────────────────────────

function IconHeart() {
  return (
    <svg
      className="landing__feature-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function IconTrend() {
  return (
    <svg
      className="landing__feature-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  );
}

function IconBolt() {
  return (
    <svg
      className="landing__feature-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function IconLayers() {
  return (
    <svg
      className="landing__feature-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  );
}

function IconMonitor() {
  return (
    <svg
      className="landing__feature-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

function IconUser() {
  return (
    <svg
      className="landing__feature-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function IconChevron() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function IconEmail() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--blue-600)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}
function IconSms() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--blue-600)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}
function IconTelegram() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--sky-500)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}
function IconMax() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--violet-500)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="24" height="24" rx="4" fill="var(--green-500)" />
      <path
        d="M17 8L10 16L7 13"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ─── Данные ────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: <IconHeart />,
    title: 'Увеличение лояльности клиентов',
    desc: 'Создаем более глубокую связь с аудиторией и помогаем повысить уровень их лояльности',
  },
  {
    icon: <IconTrend />,
    title: 'Рост конверсии на 30-40%',
    desc: 'Благодаря персонализированным и целенаправленным коммуникациям',
  },
  {
    icon: <IconBolt />,
    title: 'Автоматизация процессов',
    desc: 'Сокращаем время на выполнение рутинных задач',
  },
  {
    icon: <IconLayers />,
    title: 'Единая история взаимодействий',
    desc: 'Объединяем все контакты клиентов с брендом в одном месте',
  },
  {
    icon: <IconMonitor />,
    title: 'Аналитика в реальном времени',
    desc: 'Позволяет мгновенно отслеживать эффективность кампаний, адаптируя стратегию',
  },
  {
    icon: <IconUser />,
    title: 'Персонализация коммуникаций',
    desc: 'Увеличиваем вовлечённость клиентов, адаптируя сообщения под их интересы',
  },
];

const PLANS = [
  {
    id: 'trial',
    title: 'Пробный',
    subtitle: 'попробуй новые возможности прямо сейчас',
    featured: false,
    features: [
      { text: '10 отправок / мес.', active: true },
      { text: '5 улучшений текста / мес.', active: true },
      { text: 'Шаблоны писем', active: true },
      { text: 'Отложенные отправки и история уведомлений', active: false },
      { text: 'Обратная связь', active: false },
    ],
  },
  {
    id: 'basic',
    title: 'Базовый',
    subtitle: 'для тех, кто хочет начать развивать бизнес',
    featured: true,
    features: [
      { text: '100 отправок / мес.', active: true },
      { text: '100 улучшений текста / мес.', active: true },
      { text: 'Шаблоны писем', active: true },
      { text: 'Отложенные отправки и история уведомлений', active: true },
      { text: 'Обратная связь', active: false },
    ],
  },
  {
    id: 'advanced',
    title: 'Продвинутый',
    subtitle: 'максимум для тех, кто готов выкладываться на полную',
    featured: false,
    features: [
      { text: '500 отправок / мес.', active: true },
      { text: '750 улучшений текста / мес.', active: true },
      { text: 'Шаблоны писем', active: true },
      { text: 'Отложенные отправки и история уведомлений', active: true },
      { text: 'Обратная связь', active: true },
      { text: 'Доступ к новому функционалу', active: true },
    ],
  },
];

// ─── Компонент ─────────────────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <div className="landing">
      {/* Топ-бар */}
      <div className="landing__topbar">
        🎁 Первая рассылка — бесплатно. Без карты и обязательств.
        <Link to="/auth" className="landing__topbar-link">
          Попробовать сейчас
        </Link>
      </div>

      {/* Навбар */}
      <nav className="landing__nav">
        <Link to="#" className="landing__logo">
          <img src={logoUrl} alt="OMNINOTICE" height="24" />
        </Link>

        <ul className="landing__nav-links">
          <li>
            <Link to="#">Преимущества</Link>
          </li>
          <li>
            <Link to="#">Тарифы</Link>
          </li>
          <li>
            <Link to="#">Сократить ссылку</Link>
          </li>
          <li>
            <span className="landing__nav-dropdown">
              Создать рассылку <IconChevron />
            </span>
          </li>
        </ul>

        <div className="landing__nav-actions">
          <Link to="/auth" className="landing__btn-outline">
            Войти
          </Link>
          <Link to="/auth" className="landing__btn-solid">
            Попробовать бесплатно →
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="landing__hero">
        <h1 className="landing__hero-title">
          Рассылки <span className="landing__hero-highlight">с ИИ</span>
          <br />
          для вашего бизнеса
        </h1>
        <p className="landing__hero-subtitle">
          Создавайте персонализированные рассылки через различные каналы.
          <br />
          Автоматизируйте коммуникацию и повышайте конверсию
        </p>

        <div className="landing__hero-channels">
          <div className="landing__channel-badge">
            <span className="landing__channel-icon landing__channel-icon--email">
              <IconEmail />
            </span>
            e-mail
          </div>
          <div className="landing__channel-badge">
            <span className="landing__channel-icon landing__channel-icon--sms">
              <IconSms />
            </span>
            SMS
          </div>
          <div className="landing__channel-badge">
            <span className="landing__channel-icon landing__channel-icon--tg">
              <IconTelegram />
            </span>
            Telegram
          </div>
          <div className="landing__channel-badge">
            <span className="landing__channel-icon landing__channel-icon--max">
              <IconMax />
            </span>
            MAX
          </div>
        </div>

        <div className="landing__hero-actions">
          <Link
            to="/auth"
            className="landing__btn-outline landing__btn-outline--large"
          >
            Войти
          </Link>
          <Link
            to="/auth"
            className="landing__btn-solid landing__btn-solid--large"
          >
            Создать рассылку
          </Link>
        </div>
      </section>

      {/* Преимущества */}
      <section className="landing__features">
        <div className="landing__features-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="landing__feature-card">
              {f.icon}
              <h3 className="landing__feature-title">{f.title}</h3>
              <p className="landing__feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Тарифы */}
      <section className="landing__pricing">
        <h2 className="landing__pricing-title">Тарифы</h2>
        <div className="landing__pricing-grid">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`landing__plan-card${plan.featured ? ' landing__plan-card--featured' : ''}`}
            >
              <h3 className="landing__plan-title">{plan.title}</h3>
              <p className="landing__plan-subtitle">{plan.subtitle}</p>
              <ul className="landing__plan-features">
                {plan.features.map((feat) => (
                  <li
                    key={feat.text}
                    className={`landing__plan-feature${!feat.active ? ' landing__plan-feature--disabled' : ''}`}
                  >
                    <span className="landing__plan-check">
                      {feat.active ? <IconCheck /> : <IconCheck />}
                    </span>{' '}
                    {feat.text}
                  </li>
                ))}
              </ul>
              <Link to="/auth" className="landing__plan-btn">
                Узнать больше
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Футер */}
      <div className="landing__footer-note">
        Для подключения тарифа и по любым вопросам пишите нам на почту:
        <br />
        <a href="mailto:s@eitica.ru" className="landing__footer-email">
          <span className="landing__footer-email-icon">
            <IconEmail />
          </span>{' '}
          s@eitica.ru
        </a>
      </div>
    </div>
  );
}
