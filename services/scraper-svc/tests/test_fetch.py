import httpx

from scraper.fetch import Fetcher

ROBOTS = "User-agent: *\nDisallow: /team\n"


def handler(request: httpx.Request) -> httpx.Response:
    path = request.url.path
    if path == "/robots.txt":
        return httpx.Response(200, text=ROBOTS)
    if path in ("/", "/about", "/team"):
        return httpx.Response(200, text=f"<p>{path}</p>", headers={"content-type": "text/html"})
    return httpx.Response(404)


def test_robots_disallow_is_respected_and_logged():
    log: list[str] = []
    client = httpx.Client(transport=httpx.MockTransport(handler), follow_redirects=True)
    got = Fetcher(log.append, client, delay=0).pages("acme.in")
    assert [u.rsplit("/", 1)[1] for u, _ in got] == ["", "about"]
    assert any("disallows" in ln and "/team" in ln for ln in log)


def test_unreachable_robots_skips_site():
    client = httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(503)))
    log: list[str] = []
    assert Fetcher(log.append, client, delay=0).pages("acme.in") == []
    assert "skipping" in log[0]


def test_page_urls_are_plain_strings():
    client = httpx.Client(transport=httpx.MockTransport(handler), follow_redirects=True)
    urls = [u for u, _ in Fetcher(lambda _: None, client, delay=0).pages("acme.in")]
    assert urls[0] == "https://acme.in/"
