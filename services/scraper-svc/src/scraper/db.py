"""Postgres access. Writes only to scrape_jobs and scrape_results (staging)."""

import json
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row

from .config import database_url


@contextmanager
def connect():
    with psycopg.connect(database_url(), row_factory=dict_row, autocommit=True) as conn:
        yield conn


def create_job(kind: str, payload: dict) -> int:
    with connect() as c:
        row = c.execute(
            "insert into scrape_jobs (type, input) values (%s, %s) returning id",
            (kind, json.dumps(payload)),
        ).fetchone()
        return row["id"]


def update_job(job_id: int, **fields) -> None:
    sets = ", ".join(f"{k} = %s" for k in fields)
    values = [json.dumps(v) if k in ("stats", "input") else v for k, v in fields.items()]
    with connect() as c:
        c.execute(f"update scrape_jobs set {sets} where id = %s", [*values, job_id])


def append_log(job_id: int, line: str) -> None:
    with connect() as c:
        c.execute(
            "update scrape_jobs set log = (log || %s::text)[greatest(1, cardinality(log) - 198):]"
            " where id = %s",
            (line, job_id),
        )


def get_job(job_id: int) -> dict | None:
    with connect() as c:
        return c.execute(
            "select id, type, status, progress, stats, log from scrape_jobs where id = %s",
            (job_id,),
        ).fetchone()


def add_result(job_id: int, domain: str, **f) -> None:
    with connect() as c:
        c.execute(
            "insert into scrape_results (job_id, company_domain, person_name, title, email,"
            " email_status, confidence, source_url) values (%s,%s,%s,%s,%s,%s,%s,%s)",
            (
                job_id,
                domain,
                f.get("person_name"),
                f.get("title"),
                f.get("email"),
                f.get("email_status"),
                f.get("confidence", 0),
                f["source_url"],
            ),
        )


def pending_unverified() -> list[dict]:
    """Founders found by a crawl that have no address yet."""
    with connect() as c:
        return c.execute(
            "select id, company_domain, person_name from scrape_results"
            " where person_name is not null and email_status is null and review = 'pending'"
            " order by company_domain, id"
        ).fetchall()


def published_emails(domain: str) -> list[str]:
    with connect() as c:
        rows = c.execute(
            "select distinct email from scrape_results where company_domain = %s"
            " and person_name is null and email is not null",
            (domain,),
        ).fetchall()
        return [r["email"] for r in rows]


def set_verdict(result_id: int, email: str, status: str, confidence: int) -> None:
    with connect() as c:
        c.execute(
            "update scrape_results set email=%s, email_status=%s, confidence=%s where id=%s",
            (email, status, confidence, result_id),
        )


def company_domains() -> set[str]:
    with connect() as c:
        rows = c.execute("select domain from companies where domain is not null").fetchall()
        return {r["domain"] for r in rows}
