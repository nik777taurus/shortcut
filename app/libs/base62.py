__version__ = "1.0.0"

#   Конвертация в Base62
def hex_to_base62(hex_str):
    alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    num = int(hex_str, 16)

    if num == 0:
        return "0"

    result = ""
    while num > 0:
        result = alphabet[num % 62] + result
        num //= 62
    return result


# Обратная конвертация из Base62 в 16-ричную
def base62_to_hex(base62_str, pad_to=8):
    alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    num = 0
    for char in base62_str:
        num = num * 62 + alphabet.index(char)

    # Конвертируем в hex и убираем '0x'
    result = hex(num)[2:].lower()

    # Если задан параметр pad_to, дополняем нулями слева
    if pad_to is not None:
        result = result.zfill(pad_to)

    return result
