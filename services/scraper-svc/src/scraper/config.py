"""Settings from the environment, with the repo-root .env as a fallback."""

import os
import socket
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
USER_AGENT = f"ColdmailResearchBot/0.1 (+{os.environ.get('SCRAPER_CONTACT', 'research project')})"
PAGES = ["/", "/about", "/team", "/company", "/contact", "/careers", "/press"]
MAX_PAGES = 8
PAGE_DELAY_S = 1.0  # 1 request per second per domain
PROBE_DELAY_S = 2.0
MAX_PROBES = 3


def load_env() -> None:
    env = ROOT / ".env"
    if not env.exists():
        return
    for line in env.read_text().splitlines():
        key, sep, value = line.partition("=")
        if sep and not line.startswith("#"):
            os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


def database_url() -> str:
    load_env()
    url = os.environ.get("DATABASE_URL_UNPOOLED") or os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is not set")
    return url


def helo_host() -> str:
    return os.environ.get("SCRAPER_HELO") or socket.getfqdn()
