// src/utils/securityChecker.ts
import { SafetyResult } from './types';

// Черный список опасных доменов и паттернов
const BLACKLIST = {
  domains: [
    'bit.ly', 'tinyurl.com', 'goo.gl', 'ow.ly', 'is.gd',
    'buff.ly', 'short.link', 'mzl.la', 'qr.ae', 'v.gd',
    '1url.com', '2tu.us', '4ms.me', '9nl.es', 'adf.ly',
    'shorte.st', 'linkbucks.com', 'vcrypt.net', 'money4link.com',
    'lnk.co', 'clickthru.co', 'tracking.com', 'malware.com',
    'phishing-site.net', 'fake-bank.com', 'free-gift.xyz',
    'win-iphone-15.xyz', 'bitcoin-investment.cc', 'crypto-giveaway.ru',
    'steam-gift.org', 'paypal-verify.com', 'google-security-check.com',
  ] as string[],

  suspiciousTlds: [
    '.ru', '.top', '.xyz', '.club', '.online',
    '.site', '.store', '.space', '.pw', '.cc'
  ] as string[],
};

// Кеш для результатов проверки
const safetyCache = new Map<string, { result: SafetyResult; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 минут

// Фабричная функция для создания SafetyResult с явным приведением
const createSafetyResult = (
  url: string,
  threatLevel: 'safe' | 'suspicious' | 'blocked',
  reasons: string[],
  recommendations: string[],
  error?: string
): SafetyResult => {
  // Явно определяем значения на основе threatLevel
  let isSafe: boolean;
  let isSuspicious: boolean;
  let isBlocked: boolean;
  let score: number;

  if (threatLevel === 'safe') {
    isSafe = true;
    isSuspicious = false;
    isBlocked = false;
    score = 100;
  } else if (threatLevel === 'suspicious') {
    isSafe = false;
    isSuspicious = true;
    isBlocked = false;
    score = 50;
  } else {
    // blocked
    isSafe = false;
    isSuspicious = false;
    isBlocked = true;
    score = 0;
  }

  return {
    url,
    threatLevel,
    isSafe,
    isSuspicious,
    isBlocked,
    reasons,
    score,
    timestamp: new Date().toISOString(),
    checkedBy: 'OmniNotice Security System (Demo)',
    recommendations,
    error,
  };
};

// Симуляция проверки через API
const simulateApiCheck = (url: string): Promise<SafetyResult> => {
  return new Promise((resolve) => {
    const delay = 300 + Math.random() * 500;

    setTimeout(() => {
      const parsedUrl = new URL(url);
      const hostname = parsedUrl.hostname.replace('www.', '');

      let threatLevel: 'safe' | 'suspicious' | 'blocked' = 'safe';
      const reasons: string[] = [];

      // 1. Проверка по черному списку доменов
      for (const domain of BLACKLIST.domains) {
        if (hostname.includes(domain) || hostname === domain) {
          threatLevel = 'blocked';
          reasons.push(`Домен "${domain}" находится в списке подозрительных`);
          break;
        }
      }

      // 2. Проверка TLD
      if (threatLevel !== 'blocked') {
        for (const tld of BLACKLIST.suspiciousTlds) {
          if (hostname.endsWith(tld)) {
            threatLevel = 'blocked';
            reasons.push(`Подозрительный домен верхнего уровня "${tld}"`);
            break;
          }
        }
      }

      // Определяем рекомендации в зависимости от уровня угрозы
      let recommendations: string[] = [];
      if (threatLevel === 'blocked') {
        recommendations = [
          'Не переходите по ссылке, если не уверены в источнике',
          'Проверьте URL вручную перед переходом',
        ];
      } else if (threatLevel !== 'safe') {
        recommendations = [
          'Будьте осторожны при переходе по ссылке',
          'Проверьте источник ссылки',
        ];
      }

      const result = createSafetyResult(
        url,
        threatLevel,
        reasons.length > 0 ? reasons : ['Ссылка прошла проверку безопасности'],
        recommendations
      );

      resolve(result);
    }, delay);
  });
};

// Основная функция проверки безопасности
export const checkUrlSafety = async (url: string): Promise<SafetyResult> => {
  try {
    const urlObj = new URL(url);

    if (!urlObj.protocol.startsWith('http')) {
      return createSafetyResult(
        url,
        'blocked',
        ['Протокол не поддерживается'],
        ['Используйте HTTP или HTTPS протокол'],
        'Не поддерживаемый протокол'
      );
    }

    // Проверяем кеш
    const cacheKey = url.toLowerCase();
    const cached = safetyCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < CACHE_DURATION)) {
      console.log('✅ Используем кешированный результат');
      return cached.result;
    }

    // Запускаем проверку
    const result = await simulateApiCheck(url);

    // Сохраняем в кеш
    safetyCache.set(cacheKey, {
      result,
      timestamp: Date.now()
    });

    return result;

  } catch (error) {
    console.error('Error checking URL safety:', error);
    return createSafetyResult(
      url,
      'blocked',
      ['Не удалось проверить ссылку'],
      ['Попробуйте проверить ссылку позже'],
      'Ошибка при проверке безопасности'
    );
  }
};

// Вспомогательные функции
export const addToBlacklist = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname.replace('www.', '');
    if (!BLACKLIST.domains.includes(domain)) {
      BLACKLIST.domains.push(domain);
      console.log(`✅ Добавлен в черный список: ${domain}`);
      return true;
    }
    return false;
  } catch {
    return false;
  }
};

export const getSecurityStats = () => ({
  blacklistedDomains: BLACKLIST.domains.length,
  monitoredTlds: BLACKLIST.suspiciousTlds.length,
  lastUpdated: new Date().toISOString(),
});

export const clearSafetyCache = (): void => {
  safetyCache.clear();
  console.log('🧹 Кеш безопасности очищен');
};