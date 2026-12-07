"""data/email_report.md from the staging results of the latest crawl + verify."""

from . import db
from .config import ROOT


def render() -> str:
    with db.connect() as c:
        rows = c.execute(
            "select email_status s, count(*) n from scrape_results"
            " where person_name is not null and email_status is not null group by 1"
        ).fetchall()
        crawl = c.execute("select count(distinct company_domain) d from scrape_results").fetchone()[
            "d"
        ]
    total = sum(r["n"] for r in rows) or 1
    counts = {r["s"]: r["n"] for r in rows}
    lines = [
        "# Email verification report (scraper-svc)",
        "",
        f"Domains with results: **{crawl}**. Founders checked: **{total}**. "
        "Method: robots.txt-respecting crawl, MX lookup, RCPT probe (never DATA), "
        "catch-all detection.",
        "",
        "| Status | Count | Share |",
        "|---|---|---|",
    ]
    for s in ("valid", "catch_all", "invalid", "unknown"):
        lines.append(f"| {s} | {counts.get(s, 0)} | {counts.get(s, 0) * 100 / total:.1f}% |")
    lines += ["", "Limits: catch-all and Microsoft 365 domains cannot be confirmed by probing."]
    return "\n".join(lines) + "\n"


def write() -> None:
    (ROOT / "data" / "email_report.md").write_text(render())
