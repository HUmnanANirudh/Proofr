from scraper.extract import emails, founders, looks_like_name

CARDS = """<body><nav>Our Team</nav><h2>Meet the team</h2>
<div><h3>Asha Rao</h3><p>Co-founder & CEO</p></div>
<div><h3>Vikram Sethi</h3><p>CTO</p></div>
<p>Priya Nair, Founder</p><p>We are building the future of payments for everyone.</p></body>"""


def test_founders_from_cards_and_inline():
    got = {f.name: f.title for f in founders(CARDS)}
    assert got == {"Asha Rao": "Co-founder & CEO", "Vikram Sethi": "CTO", "Priya Nair": "Founder"}


def test_name_filter():
    assert looks_like_name("Asha Rao")
    assert not looks_like_name("Our Team")
    assert not looks_like_name("Meet the team")
    assert not looks_like_name("Founder")


def test_emails_decoded_and_filtered_to_domain():
    html = (
        '<a href="mailto:Hello@Acme.in?subject=x">mail</a>'
        "<p>press [at] acme [dot] in, other@gmail.com, logo@acme.in.png</p>"
        '<span data-cfemail="'
        + "".join(f"{b:02x}" for b in [0x42] + [c ^ 0x42 for c in b"jobs@acme.in"])
        + '"></span>'
    )
    assert emails(html, "acme.in") == ["hello@acme.in", "jobs@acme.in", "press@acme.in"]
