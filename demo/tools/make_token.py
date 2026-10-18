import base64
import json
import subprocess
import time
from pathlib import Path

SECRETS = Path(__file__).resolve().parent.parent / "secrets"
PRIVATE_KEY = SECRETS / "private_key.pem"
PUBLIC_KEY = SECRETS / "public_key.pem"
TOKEN_FILE = SECRETS / "token.txt"
API_ENV = SECRETS / "api.env"

PROJECT_ID = "11111111-1111-1111-1111-111111111111"
ACCOUNT_ID = "22222222-2222-2222-2222-222222222222"
USER_ID = "33333333-3333-3333-3333-333333333333"


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def main() -> None:
    now = int(time.time())
    header = {"alg": "RS256", "typ": "JWT"}
    payload = {
        "sub": {
            "project_id": PROJECT_ID,
            "account_id": ACCOUNT_ID,
            "user_id": USER_ID,
            "permissions": {"shortcut": ["*"]},
            "groups": {},
        },
        "iat": now,
        "nbf": now,
        "exp": now + 30 * 24 * 3600,
    }

    signing_input = f"{b64url(json.dumps(header, separators=(',', ':')).encode())}.{b64url(json.dumps(payload, separators=(',', ':')).encode())}"

    signature = subprocess.run(
        [
            "openssl",
            "dgst",
            "-sha256",
            "-sign",
            str(PRIVATE_KEY),
        ],
        input=signing_input.encode(),
        capture_output=True,
        check=True,
    ).stdout

    token = f"{signing_input}.{b64url(signature)}"
    TOKEN_FILE.write_text(token)

    public_pem = PUBLIC_KEY.read_text().strip()
    escaped = public_pem.replace("\n", "\\n") + "\\n"

    lines = [
        "SERVICE_NAME=shortcut",
        "SERVICE_REGISTRY_URL=http://registry:80",
        "REDIS_URL=redis://redis:6379/0",
        "AUTH_PATH=./auth.yml",
        "AUTH_ENABLED=false",
        "JWT_ALGORITHM=RS256",
        "ENVIRONMENT=local",
        f"ACCESS_TOKEN_PUBLIC_KEY={escaped}",
        "PUBLIC_PROJECT_ID=00000000-0000-0000-0000-000000000000",
        "ALLOWED_HOSTS=*",
    ]
    API_ENV.write_text("\n".join(lines) + "\n")

    print(f"token written: {TOKEN_FILE} ({len(token)} chars)")
    print(f"api env written: {API_ENV}")


if __name__ == "__main__":
    main()
