"""Pull founder names, titles and published addresses out of a company page."""

import re
from dataclasses import dataclass
from urllib.parse import unquote

from selectolax.lexbor import LexborHTMLParser as HTMLParser

TITLE = re.compile(
    r"\b(co-?\s?founder|founder|ceo|cto|coo|cpo|cmo|chief [a-z]+ officer|managing director)\b",
    re.I,
)
NAME_WORD = re.compile(r"^[A-Z][a-zA-Z'’.-]{1,19}$")
NOT_NAMES = {
    "our", "the", "meet", "team", "about", "us", "we", "and", "founder", "founders", "co",
    "ceo", "cto", "coo", "leadership", "management", "company", "join", "contact", "careers",
    "read", "more", "view", "linkedin", "twitter", "email", "mailto", "board", "advisors",
    "investors", "story", "mission", "who", "what", "why", "how", "build", "building",
}  # fmt: skip
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
OBFUSCATED = re.compile(
    r"([A-Za-z0-9._%+-]+)\s*[\[(]\s*at\s*[\])]\s*([A-Za-z0-9-]+(?:\s*[\[(]\s*dot\s*[\])]\s*[A-Za-z0-9-]+)+)",
    re.I,
)
JUNK_EXT = (".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".css", ".js")


@dataclass(frozen=True)
class Founder:
    name: str
    title: str


def looks_like_name(text: str) -> bool:
    words = text.split()
    if not 2 <= len(words) <= 4:
        return False
    return all(NAME_WORD.match(w) and w.lower().strip(".") not in NOT_NAMES for w in words)


def _split_line(line: str) -> Founder | None:
    """Same-line forms: 'Name, Co-founder & CEO', 'Name - CTO', 'Name | Founder'."""
    for sep in (",", " - ", " – ", " — ", "|", "·"):
        head, found, tail = line.partition(sep)
        if found and looks_like_name(head.strip()) and TITLE.search(tail) and len(tail) < 60:
            return Founder(head.strip(), tail.strip())
    return None


def founders(html: str) -> list[Founder]:
    tree = HTMLParser(html)
    for bad in tree.css("script, style, noscript, nav, footer"):
        bad.decompose()
    lines = [
        ln.strip() for ln in (tree.body.text(separator="\n") if tree.body else "").splitlines()
    ]
    lines = [ln for ln in lines if ln]
    out: dict[str, Founder] = {}
    for i, line in enumerate(lines):
        if len(line) > 80:
            continue
        hit = _split_line(line)
        if hit:
            out.setdefault(hit.name.lower(), hit)
        elif TITLE.search(line) and len(line) < 60 and not looks_like_name(line):
            # Card layout: the name sits on the line just before the title.
            for prev in lines[max(0, i - 2) : i][::-1]:
                if looks_like_name(prev):
                    out.setdefault(prev.lower(), Founder(prev, line))
                    break
    return list(out.values())


def _cfemail(code: str) -> str:
    key = int(code[:2], 16)
    return "".join(chr(int(code[i : i + 2], 16) ^ key) for i in range(2, len(code), 2))


def emails(html: str, domain: str) -> list[str]:
    """Addresses on the company's own domain: visible text, mailto links, Cloudflare-protected."""
    tree = HTMLParser(html)
    raw: list[str] = []
    for a in tree.css("a[href^='mailto:']"):
        raw.append(unquote(a.attributes.get("href", "")[7:]).split("?")[0])
    for el in tree.css("[data-cfemail]"):
        try:
            raw.append(_cfemail(el.attributes.get("data-cfemail") or ""))
        except ValueError:
            continue
    for bad in tree.css("script, style"):
        bad.decompose()
    text = tree.body.text(separator=" ") if tree.body else ""
    raw += EMAIL.findall(text)
    for user, host in OBFUSCATED.findall(text):
        raw.append(f"{user}@{re.sub(r'\s*[\[(]\s*dot\s*[\])]\s*', '.', host, flags=re.I)}")
    seen: dict[str, None] = {}
    for addr in raw:
        addr = addr.strip().lower().strip(".")
        if addr.endswith(JUNK_EXT) or not EMAIL.fullmatch(addr):
            continue
        if addr.split("@")[1] == domain or addr.split("@")[1].endswith("." + domain):
            seen[addr] = None
    return list(seen)
