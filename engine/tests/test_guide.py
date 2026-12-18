from fastapi.testclient import TestClient

from bv_engine import ephemeris as E
from bv_engine.guide import guide
from bv_engine.profile import load_profile

KAT = load_profile("kat")


def test_western_guide_matches_chart():
    g = guide(KAT, E.WESTERN)
    assert [p["id"] for p in g["planets"]] == ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn",
                                               "uranus", "neptune", "pluto", "rahu", "ketu"]
    yours = {p["id"]: p["yours"] for p in g["planets"]}
    assert yours["sun"].startswith("Libra in your 7 Partnership house (in fall)")
    assert yours["moon"].startswith("Sagittarius in your 10 Career house.")
    assert "(exalted)" in yours["mercury"]
    houses = {h["id"]: h for h in g["houses"]}
    assert houses["h1"]["yours"].startswith("Aquarius rising")
    assert "The Sun, Mercury and Venus are here" in houses["h7"]["yours"]
    assert len(g["houses"]) == 12 and houses["h10"]["name"] == "10 Career"


def test_vedic_guide_uses_sidereal_whole_sign():
    g = guide(KAT, E.VEDIC)
    yours = {p["id"]: p for p in g["planets"]}
    assert yours["moon"]["yours"].startswith("Scorpio in your 10 Karma · Career house (nakshatra Jyeshtha, debilitated)")
    assert "(nakshatra Pushya, exalted)" in yours["jupiter"]["yours"]
    assert not yours["uranus"]["in_chart"] and "Not part of the traditional Vedic chart" in yours["uranus"]["yours"]
    houses = {h["id"]: h for h in g["houses"]}
    assert houses["h1"]["yours"].startswith("Aquarius Lagna") and houses["h1"]["name"] == "1 Tanu · Self"
    assert "Its ruler, Saturn, sits in your 11 Labha · Gains house" in houses["h1"]["yours"]


def test_guide_text_has_no_numbers_beyond_house_labels():
    for t in (E.WESTERN, E.VEDIC):
        for e in guide(KAT, t)["planets"]:
            assert "°" not in e["yours"]


def test_guide_api():
    from bv_engine.api import app
    r = TestClient(app).get("/api/guide?tradition=vedic")
    assert r.status_code == 200 and r.json()["tradition"] == "vedic"
