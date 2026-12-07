"""HTTP API for the admin panel (SCRAPER_SVC_URL). Contract: PHASE2.md §1."""

import socket
from typing import Literal

from fastapi import BackgroundTasks, FastAPI, HTTPException
from pydantic import BaseModel, Field

from . import db, jobs

app = FastAPI(title="scraper-svc")


class JobIn(BaseModel):
    type: Literal["ingest_yc", "crawl", "verify"]
    domains: list[str] = Field(default_factory=list, max_length=500)


def port25() -> bool:
    try:
        with socket.create_connection(("gmail-smtp-in.l.google.com", 25), timeout=5):
            return True
    except OSError:
        return False


@app.get("/health")
def health() -> dict:
    return {"ok": True, "port25": port25()}


@app.post("/jobs")
def create_job(body: JobIn, tasks: BackgroundTasks) -> dict:
    if body.type == "crawl" and not body.domains:
        raise HTTPException(422, "crawl needs domains")
    payload = {"domains": body.domains} if body.domains else {}
    job_id = jobs.start(body.type, payload)
    tasks.add_task(jobs.run, job_id, body.type, payload)
    return {"jobId": job_id}


@app.get("/jobs/{job_id}")
def job(job_id: int) -> dict:
    row = db.get_job(job_id)
    if not row:
        raise HTTPException(404, "no such job")
    return {k: row[k] for k in ("status", "progress", "stats", "log")}
