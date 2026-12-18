from fastapi.testclient import TestClient

from bv_engine import ephemeris as E
from bv_engine.guide import guide
from bv_engine.profile import load_profile

ME = load_profile("me")


def test_western_guide_matches_chart():
    g = guide(ME, E.WESTERN)
    assert [p["id"] for p in g["planets"]] == ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn",
                                               "uranus", "neptune", "pluto", "rahu", "ketu"]
    yours = {p["id"]: p["yours"] for p in g["planets"]}
    assert yours["sun"].startswith("Cancer in your 12 Spirit house.")
    assert yours["moon"].startswith("Scorpio in your 4 Home house (in fall)")
    assert "(in its own sign, retrograde)" in yours["saturn"]
    houses = {h["id"]: h for h in g["houses"]}
    assert houses["h1"]["yours"].startswith("Leo rising")
    assert "The Sun, Venus and Ketu are here" in houses["h12"]["yours"]
    assert len(g["houses"]) == 12 and houses["h10"]["name"] == "10 Career"


def test_vedic_guide_uses_sidereal_whole_sign():
    g = guide(ME, E.VEDIC)
    yours = {p["id"]: p for p in g["planets"]}
    assert yours["moon"]["yours"].startswith("Libra in your 4 Sukha · Home house (nakshatra Swati).")
    assert "(nakshatra Bharani, in its own sign)" in yours["mars"]["yours"]
    assert not yours["uranus"]["in_chart"] and "Not part of the traditional Vedic chart" in yours["uranus"]["yours"]
    houses = {h["id"]: h for h in g["houses"]}
    assert houses["h1"]["yours"].startswith("Cancer Lagna") and houses["h1"]["name"] == "1 Tanu · Self"
    assert "Its ruler, the Moon, sits in your 4 Sukha · Home house" in houses["h1"]["yours"]


def test_guide_text_has_no_numbers_beyond_house_labels():
    for t in (E.WESTERN, E.VEDIC):
        for e in guide(ME, t)["planets"]:
            assert "°" not in e["yours"]


def test_guide_api():
    from bv_engine.api import app
    r = TestClient(app).get("/api/guide?tradition=vedic")
    assert r.status_code == 200 and r.json()["tradition"] == "vedic"
