"""Email address candidates for a person on a domain, most likely first."""

import re
import unicodedata
from dataclasses import dataclass

# How often Indian startup founders use each format (first@ dominates at small companies).
PATTERNS: list[tuple[str, float]] = [
    ("first", 0.45),
    ("first.last", 0.20),
    ("firstlast", 0.10),
    ("flast", 0.10),
    ("f.last", 0.05),
]
PRIOR = dict(PATTERNS)


@dataclass(frozen=True)
class Candidate:
    address: str
    pattern: str
    prior: float


def _clean(s: str) -> str:
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z]", "", s.lower())


def _local(pattern: str, first: str, last: str) -> str:
    return {
        "first": first,
        "first.last": f"{first}.{last}",
        "firstlast": f"{first}{last}",
        "flast": f"{first[:1]}{last}",
        "f.last": f"{first[:1]}.{last}",
    }[pattern]


def candidates(full_name: str, domain: str, known: str | None = None) -> list[Candidate]:
    """With a known company pattern, try it first, then the other formats."""
    parts = full_name.split()
    first = _clean(parts[0]) if parts else ""
    last = _clean(parts[-1]) if len(parts) > 1 else ""
    if not first or not domain:
        return []
    ids = [p for p, _ in PATTERNS if last or p == "first"]
    if known in ids:
        ids.remove(known)
        ids.insert(0, known)
    return [Candidate(f"{_local(p, first, last)}@{domain}", p, PRIOR[p]) for p in ids]


def infer_pattern(found: list[str], names: list[str], domain: str) -> str | None:
    """A published address that equals a candidate for a known person reveals the format."""
    wanted = {a.lower() for a in found}
    for name in names:
        for c in candidates(name, domain):
            if c.address in wanted and c.pattern != "first":
                return c.pattern
    for name in names:
        for c in candidates(name, domain):
            if c.address in wanted:
                return c.pattern
    return None
