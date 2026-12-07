"""The three job types. Each writes progress and results to the staging tables."""

import re
from collections.abc import Callable
from pathlib import Path

from . import db
from .extract import Founder, emails, founders
from .fetch import Fetcher
from .patterns import candidates, infer_pattern
from .verify import Verifier

Log = Callable[[str], None]
Progress = Callable[[int], None]
DOMAIN = re.compile(r"^[a-z0-9.-]+\.[a-z]{2,}$")


def read_domains(path: Path) -> list[str]:
    lines = (ln.strip().lower() for ln in path.read_text().splitlines())
    return [ln for ln in lines if ln and not ln.startswith("#") and DOMAIN.match(ln)]


def crawl(job_id: int, domains: list[str], log: Log, progress: Progress) -> dict:
    fetcher = Fetcher(log)
    stats = {"domains": 0, "skipped": 0, "founders": 0, "emails": 0}
    for i, domain in enumerate(domains):
        log(f"crawl {domain}")
        pages = fetcher.pages(domain)
        if not pages:
            stats["skipped"] += 1
        seen: dict[str, tuple[str, Founder]] = {}
        found_emails: dict[str, str] = {}
        for url, html in pages:
            for f in founders(html):
                seen.setdefault(f.name.lower(), (url, f))
            for addr in emails(html, domain):
                found_emails.setdefault(addr, url)
        for url, f in seen.values():
            db.add_result(job_id, domain, person_name=f.name, title=f.title, source_url=url)
        for addr, url in found_emails.items():
            db.add_result(job_id, domain, email=addr, source_url=url)
        stats["domains"] += 1
        stats["founders"] += len(seen)
        stats["emails"] += len(found_emails)
        progress(round((i + 1) * 100 / len(domains)))
    return stats


def verify_pending(
    job_id: int, log: Log, progress: Progress, verifier: Verifier | None = None
) -> dict:
    v = verifier or Verifier()
    rows = db.pending_unverified()
    names: dict[str, list[str]] = {}
    for r in rows:
        names.setdefault(r["company_domain"], []).append(r["person_name"])
    patterns = {d: infer_pattern(db.published_emails(d), people, d) for d, people in names.items()}
    stats = {"checked": 0, "valid": 0, "catch_all": 0, "invalid": 0, "unknown": 0}
    log(f"verify {len(rows)} people, SMTP {'on' if v.smtp else 'off'}")
    for i, r in enumerate(rows):
        domain = r["company_domain"]
        known = patterns[domain]
        verdict = v.best(candidates(r["person_name"], domain, known), known is not None)
        if verdict:
            db.set_verdict(r["id"], verdict.address, verdict.status, verdict.confidence)
            stats["checked"] += 1
            stats[verdict.status] += 1
        progress(round((i + 1) * 100 / len(rows)))
    return stats
