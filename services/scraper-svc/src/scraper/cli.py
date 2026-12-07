"""CLI: `scraper crawl --domains FILE`, `verify --pending`, `ingest-yc`, `serve`."""

from pathlib import Path
from typing import Annotated

import typer

from . import jobs, report

app = typer.Typer(no_args_is_help=True, add_completion=False)


@app.command()
def crawl(domains: Annotated[Path, typer.Option(help="text file, one domain per line")]) -> None:
    """Crawl company sites (robots.txt respected) into staging."""
    payload = {"file": str(domains)}
    jobs.run(jobs.start("crawl", payload), "crawl", payload)


@app.command()
def verify(
    pending: Annotated[bool, typer.Option(help="verify founders still without an address")] = True,
    no_smtp: Annotated[bool, typer.Option(help="MX and patterns only, no SMTP probes")] = False,
) -> None:
    """Find and verify addresses for staged founders."""
    if not pending:
        raise typer.BadParameter("only --pending is supported")
    jobs.run(jobs.start("verify", {}), "verify", {}, smtp=not no_smtp)


@app.command("ingest-yc")
def ingest_yc() -> None:
    """List new India YC company domains from the open yc-oss dataset."""
    jobs.run(jobs.start("ingest_yc", {}), "ingest_yc", {})


@app.command("report")
def write_report() -> None:
    """Write data/email_report.md from staging."""
    report.write()


@app.command()
def serve(port: int = 4005) -> None:
    """Run the API for the admin panel."""
    import uvicorn

    uvicorn.run("scraper.api:app", host="127.0.0.1", port=port)
