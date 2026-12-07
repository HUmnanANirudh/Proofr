"""CLI: `scraper crawl --domains FILE`, `verify [--people]`, `serve`."""

from pathlib import Path
from typing import Annotated

import typer

from . import jobs

app = typer.Typer(no_args_is_help=True, add_completion=False)


@app.command()
def crawl(domains: Annotated[Path, typer.Option(help="text file, one domain per line")]) -> None:
    """Crawl company sites (robots.txt respected) into staging."""
    payload = {"file": str(domains)}
    jobs.run(jobs.start("crawl", payload), "crawl", payload)


@app.command()
def verify(
    people: Annotated[
        bool, typer.Option(help="also stage every founder already in the database")
    ] = False,
    no_smtp: Annotated[bool, typer.Option(help="MX and patterns only, no SMTP probes")] = False,
) -> None:
    """Find and verify addresses for staged founders (approve them in /admin/review)."""
    payload = {"people": people}
    jobs.run(jobs.start("verify", payload), "verify", payload, smtp=not no_smtp)


@app.command()
def serve(port: int = 4005) -> None:
    """Run the API for the admin panel."""
    import uvicorn

    uvicorn.run("scraper.api:app", host="127.0.0.1", port=port)
