"""Polite fetching: robots.txt first, one request per second per domain, identifying User-Agent."""

import time
from collections.abc import Callable
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser

import httpx

from .config import MAX_PAGES, PAGE_DELAY_S, PAGES, USER_AGENT

Log = Callable[[str], None]


class Fetcher:
    def __init__(self, log: Log, client: httpx.Client | None = None, delay: float = PAGE_DELAY_S):
        self.log = log
        self.delay = delay
        self.client = client or httpx.Client(
            headers={"User-Agent": USER_AGENT}, timeout=10, follow_redirects=True
        )
        self._last: dict[str, float] = {}

    def _get(self, url: str) -> httpx.Response | None:
        host = urlsplit(url).netloc
        wait = self._last.get(host, 0) + self.delay - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        try:
            return self.client.get(url)
        except httpx.HTTPError as e:
            self.log(f"fetch failed {url}: {type(e).__name__}")
            return None
        finally:
            self._last[host] = time.monotonic()

    def robots(self, domain: str) -> tuple[str, RobotFileParser] | None:
        """(origin, rules); None if robots.txt is unreadable (RFC 9309), so skip the site."""
        r = self._get(f"https://{domain}/robots.txt")
        if r is None or r.status_code >= 500:
            self.log(f"robots.txt unreachable for {domain}: skipping the site")
            return None
        origin = f"{r.url.scheme}://{r.url.host}"
        rp = RobotFileParser()
        if r.status_code >= 400:
            rp.parse([])  # no robots.txt: everything allowed
            self.log(f"robots.txt: none at {origin} (HTTP {r.status_code}), allowed")
        else:
            rp.parse(r.text.splitlines())
            self.log(f"robots.txt: read {origin}")
        return origin, rp

    def pages(self, domain: str) -> list[tuple[str, str]]:
        """(url, html) for the company's own pages that robots.txt allows. Max 8 pages."""
        found = self.robots(domain)
        if found is None:
            return []
        origin, rp = found
        out: list[tuple[str, str]] = []
        for path in PAGES[:MAX_PAGES]:
            url = origin + path
            if not rp.can_fetch(USER_AGENT, url):
                self.log(f"robots.txt disallows {url}: skipped")
                continue
            page = self._get(url)
            if (
                page is not None
                and page.status_code == 200
                and "html" in page.headers.get("content-type", "")
            ):
                out.append((str(page.url), page.text))
        return out
