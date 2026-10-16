from datetime import datetime, timezone
from urllib.parse import urlparse

from app.schemas.shortcut_schemas import UrlSafetyResult


BLACKLIST_DOMAINS: list[str] = [
    "bit.ly", "tinyurl.com", "goo.gl", "ow.ly", "is.gd",
    "buff.ly", "short.link", "mzl.la", "qr.ae", "v.gd",
    "1url.com", "2tu.us", "4ms.me", "9nl.es", "adf.ly",
    "shorte.st", "linkbucks.com", "vcrypt.net", "money4link.com",
    "lnk.co", "clickthru.co", "tracking.com", "malware.com",
    "phishing-site.net", "fake-bank.com", "free-gift.xyz",
    "win-iphone-15.xyz", "bitcoin-investment.cc", "crypto-giveaway.ru",
    "steam-gift.org", "paypal-verify.com", "google-security-check.com",
]

SUSPICIOUS_TLDS: list[str] = [
    ".ru", ".top", ".xyz", ".club", ".online",
    ".site", ".store", ".space", ".pw", ".cc",
]

SUSPICIOUS_KEYWORDS: list[str] = [
    "free", "gift", "bonus", "win", "prize", "jackpot",
    "congratulations", "you-won", "claim", "reward",
    "fortune", "lucky", "secret", "private", "exclusive",
    "limited", "urgent", "verify", "confirm", "account",
    "security", "update", "tax-refund", "stimulus",
    "paypal", "apple", "microsoft", "bank", "credit",
    "loan", "insurance", "medication", "pharmacy",
    "viagra", "cialis", "casino", "bet", "poker",
    "roulette", "slot",
]

_safety_cache: dict[str, tuple[UrlSafetyResult, float]] = {}
_CACHE_TTL_SECONDS = 5 * 60


def _create_result(
    url: str,
    threat_level: str,
    reasons: list[str],
    recommendations: list[str],
    error: str | None = None,
) -> UrlSafetyResult:
    if threat_level == "safe":
        is_safe, is_suspicious, is_blocked, score = True, False, False, 100
    elif threat_level == "suspicious":
        is_safe, is_suspicious, is_blocked, score = False, True, False, 50
    else:
        is_safe, is_suspicious, is_blocked, score = False, False, True, 0

    return UrlSafetyResult(
        url=url,
        threatLevel=threat_level,  # type: ignore[arg-type]
        isSafe=is_safe,
        isSuspicious=is_suspicious,
        isBlocked=is_blocked,
        reasons=reasons,
        score=score,
        timestamp=datetime.now(timezone.utc).isoformat(),
        checkedBy="OmniNotice Security System",
        recommendations=recommendations,
        error=error,
    )


class SecurityService:
    def check_url(self, url: str) -> UrlSafetyResult:
        cache_key = url.lower().strip()
        cached = _safety_cache.get(cache_key)
        if cached:
            result, ts = cached
            if datetime.now(timezone.utc).timestamp() - ts < _CACHE_TTL_SECONDS:
                return result

        try:
            parsed = urlparse(url)
        except Exception:
            result = _create_result(
                url,
                "blocked",
                ["Некорректный URL"],
                ["Проверьте формат URL"],
                "Некорректный URL",
            )
            _safety_cache[cache_key] = (result, datetime.now(timezone.utc).timestamp())
            return result

        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            result = _create_result(
                url,
                "blocked",
                ["Протокол не поддерживается или URL некорректен"],
                ["Используйте HTTP или HTTPS протокол"],
                "Не поддерживаемый протокол",
            )
            _safety_cache[cache_key] = (result, datetime.now(timezone.utc).timestamp())
            return result

        lower_url = url.lower()
        for keyword in SUSPICIOUS_KEYWORDS:
            if keyword in lower_url:
                result = _create_result(
                    url,
                    "blocked",
                    [f"Обнаружено подозрительное слово: «{keyword}»"],
                    [
                        "Не переходите по ссылке, если не уверены в источнике",
                        "Проверьте URL вручную перед переходом",
                    ],
                )
                _safety_cache[cache_key] = (result, datetime.now(timezone.utc).timestamp())
                return result

        hostname = parsed.hostname.replace("www.", "") if parsed.hostname else ""

        for domain in BLACKLIST_DOMAINS:
            if hostname == domain or hostname.endswith("." + domain):
                result = _create_result(
                    url,
                    "blocked",
                    [f'Домен "{domain}" находится в списке подозрительных'],
                    [
                        "Не переходите по ссылке, если не уверены в источнике",
                        "Проверьте URL вручную перед переходом",
                    ],
                )
                _safety_cache[cache_key] = (result, datetime.now(timezone.utc).timestamp())
                return result

        for tld in SUSPICIOUS_TLDS:
            if hostname.endswith(tld):
                result = _create_result(
                    url,
                    "blocked",
                    [f'Подозрительный домен верхнего уровня "{tld}"'],
                    [
                        "Не переходите по ссылке, если не уверены в источнике",
                        "Проверьте URL вручную перед переходом",
                    ],
                )
                _safety_cache[cache_key] = (result, datetime.now(timezone.utc).timestamp())
                return result

        result = _create_result(
            url,
            "safe",
            ["Ссылка прошла проверку безопасности"],
            [],
        )
        _safety_cache[cache_key] = (result, datetime.now(timezone.utc).timestamp())
        return result


security_service = SecurityService()
