'use client';

import { Link } from 'react-router-dom';
import { claimShortcut } from '../../utils/api';
import {
  getGuestShortcuts,
  removeGuestShortcut,
} from '../../utils/guestShortcuts';
import './MarketingBlock.css';

const ShortLinkIcon = () => <img src="/link.svg" alt="Link" />;

const ChartData = () => <img src="/chart_data.svg" alt="Analytic" />;

const Person = () => <img src="/person.svg" alt="Person" />;

const VeriviedUser = () => <img src="/verified_user.svg" alt="VeriviedUser" />;

async function claimAllGuestShortcuts(
  accessToken: string,
  projectId: string,
): Promise<void> {
  const guests = getGuestShortcuts();

  if (guests.length === 0) return;

  for (const guest of guests) {
    try {
      await claimShortcut(guest.shortcut, projectId, accessToken);
      removeGuestShortcut(guest.shortcut);
      console.log(`✅ Claimed: ${guest.shortcut}`);
    } catch (err) {
      const code = (err as Error & { code?: string }).code;
      if (code === 'SHORTCUT_NOT_FOUND') {
        removeGuestShortcut(guest.shortcut);
        console.warn(`⏱ TTL expired, removed locally: ${guest.shortcut}`);
      } else {
        console.error(`❌ Failed to claim ${guest.shortcut}:`, err);
      }
    }
  }
}

export function MarketingBlock() {
  const handleRegister = async (): Promise<void> => {
    const accessToken = localStorage.getItem('access_token');
    const projectId = localStorage.getItem('project_id');

    if (!accessToken || !projectId) {
      console.warn('Auth token or project_id not found');
      return;
    }

    await claimAllGuestShortcuts(accessToken, projectId);
  };

  return (
    <section className="marketing-block">
      <div className="marketing-wrapper">
        {/* ЛЕВАЯ ЧАСТЬ */}
        <div className="marketing-left">
          <span className="marketing-title">Больше возможностей</span>
          <br />
          <span className="marketing-title-blue">для вашего маркетинга</span>
          <p className="marketing-subtitle">
            Храните все короткие ссылки в личном кабинете, редактируйте целевой
            URL и отслеживайте переход.
          </p>

          <Link
            to="/register"
            className="marketing-btn"
            aria-label="Зарегистрироваться"
            onClick={handleRegister}
          >
            Зарегистрироваться
          </Link>
        </div>

        {/* ПРАВАЯ ЧАСТЬ */}
        <div className="marketing-right">
          <div className="benefit-card">
            <div className="benefit-row">
              <div className="benefit-icon">
                <ShortLinkIcon />
              </div>
              <div className="benefit-content">
                <h3 className="benefit-title">Короткие ссылки</h3>
                <p className="benefit-description">
                  Легко делитесь ссылками в мессенджерах, соцсетях и письмах.
                </p>
              </div>
            </div>
          </div>
          <div className="benefit-card">
            <div className="benefit-row">
              <div className="benefit-icon">
                <ChartData />
              </div>
              <div className="benefit-content">
                <h3 className="benefit-title">Аналитика переходов</h3>
                <p className="benefit-description">
                  Смотрите, сколько людей переходят по ссылкам, и откуда.
                </p>
              </div>
            </div>
          </div>
          <div className="benefit-card">
            <div className="benefit-row">
              <div className="benefit-icon">
                <Person />
              </div>
              <div className="benefit-content">
                <h3 className="benefit-title">
                  Удобное управление с регистрацией
                </h3>
                <p className="benefit-description">
                  Редактируйте ссылки, добавляйте UTM-метки и сохраняйте их в
                  личном кабинете.
                </p>
              </div>
            </div>
          </div>
          <div className="benefit-card">
            <div className="benefit-row">
              <div className="benefit-icon">
                <VeriviedUser />
              </div>
              <div className="benefit-content">
                <h3 className="benefit-title">Безопасность и надежность</h3>
                <p className="benefit-description">
                  Проверяем ссылки на вирусы и фишинг.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
