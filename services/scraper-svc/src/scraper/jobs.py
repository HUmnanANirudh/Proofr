"""Run a job to completion, mirroring status, progress and log into scrape_jobs."""

from datetime import UTC, datetime
from pathlib import Path

from . import db, pipeline
from .verify import Verifier

TYPES = ("ingest_yc", "crawl", "verify")


def start(kind: str, payload: dict) -> int:
    return db.create_job(kind, payload)


def run(job_id: int, kind: str, payload: dict, smtp: bool = True) -> None:
    def log(line: str) -> None:
        print(line, flush=True)
        db.append_log(job_id, line)

    def progress(pct: int) -> None:
        db.update_job(job_id, progress=pct)

    db.update_job(job_id, status="running", started_at=datetime.now(UTC).replace(tzinfo=None))
    try:
        if kind == "crawl":
            domains = payload.get("domains") or pipeline.read_domains(Path(payload["file"]))
            stats = pipeline.crawl(job_id, domains, log, progress)
        elif kind == "verify":
            stats = pipeline.verify_pending(job_id, log, progress, Verifier(smtp=smtp))
        else:
            stats = pipeline.ingest_yc(log, progress)
        db.update_job(job_id, status="done", progress=100, stats=stats)
    except Exception as e:  # noqa: BLE001 - a failed job is data, not a crash
        log(f"failed: {type(e).__name__}: {e}")
        db.update_job(job_id, status="failed")
    finally:
        db.update_job(job_id, finished_at=datetime.now(UTC).replace(tzinfo=None))
