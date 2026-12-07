from scraper.patterns import candidates, infer_pattern
from scraper.verify import Verifier, classify, provider, score


def test_candidates_known_pattern_first():
    c = candidates("Asha Rao", "acme.in", known="first.last")
    assert [x.address for x in c][:2] == ["asha.rao@acme.in", "asha@acme.in"]
    assert [x.address for x in candidates("Cher", "acme.in")] == ["cher@acme.in"]


def test_infer_pattern():
    assert infer_pattern(["asha.rao@acme.in"], ["Asha Rao"], "acme.in") == "first.last"
    assert infer_pattern(["hello@acme.in"], ["Asha Rao"], "acme.in") is None


def test_classify_and_provider():
    assert (classify(250), classify(550), classify(450)) == ("accepted", "rejected", "unknown")
    assert provider("aspmx.l.google.com") == "google"
    assert provider("x.mail.protection.outlook.com") == "microsoft"


def test_confidence_scale():
    assert score("accepted", 0.2, False) == ("valid", 90)
    assert score("catch_all", 0.2, True) == ("catch_all", 70)
    assert score("catch_all", 0.2, False) == ("catch_all", 45)
    assert score("unknown", 0.2, False) == ("unknown", 20)


def make(probe, mx="mx.acme.in"):
    return Verifier(probe_fn=probe, mx_fn=lambda d: mx, delay=0)


def test_valid_when_rcpt_accepted():
    v = make(lambda mx, a: "accepted" if a == "asha@acme.in" else "rejected")
    r = v.best(candidates("Asha Rao", "acme.in"), False)
    assert (r.address, r.status, r.confidence) == ("asha@acme.in", "valid", 90)


def test_catch_all_detected():
    r = make(lambda mx, a: "accepted").best(candidates("Asha Rao", "acme.in"), True)
    assert (r.status, r.confidence) == ("catch_all", 70)


def test_no_mx_is_invalid_and_no_smtp_is_unknown():
    assert (
        make(lambda *_: "accepted", mx=None).best(candidates("A B", "x.in"), False).status
        == "invalid"
    )
    v = Verifier(smtp=False, mx_fn=lambda d: "mx.acme.in", delay=0)
    assert v.best(candidates("A B", "x.in"), False).status == "unknown"


def test_blocked_port_gives_unknown_without_smtp():
    r = make(lambda *_: "unreachable").best(candidates("Asha Rao", "acme.in"), False)
    assert (r.status, r.smtp) == ("unknown", False)
