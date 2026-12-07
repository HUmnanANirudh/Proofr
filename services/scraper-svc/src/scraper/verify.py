"""Email verification without sending: MX, RCPT probe, catch-all detection, confidence score."""

import re
import smtplib
import time
import uuid
from dataclasses import dataclass, field
from typing import Literal

import dns.exception
import dns.resolver

from .config import MAX_PROBES, PROBE_DELAY_S, helo_host
from .patterns import Candidate

Probe = Literal["accepted", "rejected", "unknown", "unreachable"]
Status = Literal["valid", "catch_all", "invalid", "unknown"]


def classify(code: int) -> Probe:
    """4xx (greylisting, rate limits) proves nothing either way."""
    if code in (250, 251):
        return "accepted"
    if 550 <= code <= 553:
        return "rejected"
    return "unknown"


def provider(mx: str) -> str:
    if re.search(r"google(mail)?\.com\.?$", mx, re.I):
        return "google"
    if re.search(r"outlook\.com\.?$", mx, re.I):
        return "microsoft"
    return "other"


def score(
    result: Probe | Literal["catch_all"], prior: float, known_pattern: bool
) -> tuple[Status, int]:
    """valid 90 > catch-all + known pattern 70 > catch-all + guessed 45 > unknown 20."""
    if result == "accepted":
        return "valid", 90
    if result == "catch_all":
        return "catch_all", 70 if known_pattern else 45
    if result == "rejected":
        return "invalid", 0
    return "unknown", 20


def smtp_probe(mx: str, address: str, timeout: float = 8) -> Probe:
    """EHLO, MAIL FROM, RCPT TO, QUIT. Never DATA, so nothing is ever delivered."""
    try:
        with smtplib.SMTP(mx, 25, timeout=timeout, local_hostname=helo_host()) as s:
            s.ehlo()
            s.mail("probe@" + helo_host())
            code, _ = s.rcpt(address)
            return classify(code)
    except (smtplib.SMTPServerDisconnected, smtplib.SMTPConnectError, OSError):
        return "unreachable"
    except smtplib.SMTPException:
        return "unknown"


def lookup_mx(domain: str) -> str | None:
    try:
        answers = dns.resolver.resolve(domain, "MX", lifetime=8)
    except (dns.exception.DNSException, OSError):
        return None
    best = min(answers, key=lambda a: a.preference)
    return str(best.exchange).rstrip(".")


@dataclass
class Domain:
    mx: str | None
    catch_all: bool = False
    last: float = 0
    provider: str = "none"


@dataclass
class Verdict:
    address: str
    status: Status
    confidence: int
    provider: str
    smtp: bool
    pattern: str = ""
    method: str = ""


@dataclass
class Verifier:
    smtp: bool = True
    probe_fn: object = smtp_probe
    mx_fn: object = lookup_mx
    delay: float = PROBE_DELAY_S
    domains: dict[str, Domain] = field(default_factory=dict)

    def _probe(self, d: Domain, address: str) -> Probe:
        wait = d.last + self.delay - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        result = self.probe_fn(d.mx, address)  # type: ignore[operator]
        d.last = time.monotonic()
        return result

    def domain(self, name: str) -> Domain:
        if name not in self.domains:
            mx = self.mx_fn(name)  # type: ignore[operator]
            d = Domain(mx, provider=provider(mx) if mx else "none")
            if mx and self.smtp:
                d.catch_all = self._probe(d, f"zz-{uuid.uuid4().hex[:12]}@{name}") == "accepted"
            self.domains[name] = d
        return self.domains[name]

    def best(self, cands: list[Candidate], known_pattern: bool) -> Verdict | None:
        if not cands:
            return None
        top = cands[0]
        d = self.domain(top.address.split("@")[1])
        make = lambda c, result, smtp, how: Verdict(  # noqa: E731
            c.address, *score(result, c.prior, known_pattern), d.provider, smtp, c.pattern, how
        )
        if not d.mx:
            return make(top, "rejected", False, "scraper:no-mx")
        if not self.smtp:
            return make(top, "unknown", False, "scraper:pattern")
        if d.catch_all:
            return make(top, "catch_all", True, "scraper:catch-all")
        fallback = make(top, "unknown", True, "scraper:smtp")
        for c in cands[:MAX_PROBES]:
            r = self._probe(d, c.address)
            if r == "accepted":
                return make(c, r, True, "scraper:smtp")
            if r == "unreachable":
                return make(top, "unknown", False, "scraper:unreachable")
        return fallback
