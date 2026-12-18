from fastapi.testclient import TestClient

from bv_engine import ephemeris as E
from bv_engine.ashtakoota import ashtakoota
from bv_engine.chart import natal_chart
from bv_engine.places import search_places
from bv_engine.profile import BirthData, load_profile
from bv_engine.reading.pair import write_pair
from bv_engine.reading.writer import NUMBER_RE, QUOTES_BY_ID
from bv_engine.synastry import synastry

KAT = load_profile("kat")
ALEX = BirthData(name="Alex", date="1988-08-02", time="21:45", place="Austin, Texas, USA",
                 lat=30.2672, lon=-97.7431, tz="America/Chicago")


def test_vedic_chart_has_nakshatras_and_lagna():
    c = natal_chart(KAT, E.VEDIC)
    assert c["ascendant"]["dms"] == "1°52' Aquarius" and c["ascendant"]["nakshatra"] == "Dhanishta"
    moon = next(p for p in c["planets"] if p["key"] == "moon")
    assert moon["nakshatra"] == "Jyeshtha"


def test_place_search_finds_small_towns_offline():
    r = search_places("Washington, MO")[0]
    assert r["label"] == "Washington, Missouri, USA" and r["tz"] == "America/Chicago"
    assert abs(r["lat"] - KAT.lat) < 0.01 and abs(r["lon"] - KAT.lon) < 0.01


def test_ashtakoota_rules():
    same = ashtakoota(100.0, 100.0)  # same Moon: same nadi (0), same sign bhakoot (7)
    k = {x["name"]: x["score"] for x in same["kootas"]}
    assert k["Nadi"] == 0 and k["Bhakoot"] == 7 and k["Yoni"] == 4 and k["Graha Maitri"] == 5
    assert 0 <= same["total"] <= 36
    # symmetric: swapping the two people gives the same total
    a, b = ashtakoota(233.0, 355.0), ashtakoota(355.0, 233.0)
    assert a["total"] == b["total"]


def test_synastry_aspects_overlays_and_score():
    s = synastry(KAT, ALEX, E.WESTERN)
    titles = [a["title"] for a in s["aspects"]]
    assert "Their Moon trine your Moon" in titles
    assert {o["name"] for o in s["overlays"]} >= {"Their Sun", "Their Moon", "Their Venus", "Their Mars"}
    v = synastry(KAT, ALEX, E.VEDIC)
    assert v["ashtakoota"]["moon_a"]["nakshatra"] == "Jyeshtha"
    assert not any("uranus" in (a["their"], a["mine"]) for a in v["aspects"])


def test_unknown_birth_time_drops_their_angles():
    t = BirthData(**{**ALEX.__dict__, "time_unknown": True, "time": "12:00"})
    s = synastry(KAT, t, E.WESTERN)
    assert not any(a["their"] in ("asc", "mc") for a in s["aspects"])


def test_pair_template_reading_passes_checks(monkeypatch):
    monkeypatch.setenv("BV_WRITER", "template")
    for trad in E.TRADITIONS:
        r, writer = write_pair(synastry(KAT, ALEX, trad), "Alex")
        assert writer == "template" and r.word.isupper() and r.quote_id in QUOTES_BY_ID
        assert not NUMBER_RE.search(r.story)


def test_people_api_roundtrip(tmp_path, monkeypatch):
    monkeypatch.setenv("BV_WRITER", "template")
    monkeypatch.setattr("bv_engine.people.PEOPLE_DIR", tmp_path / "people")
    monkeypatch.setattr("bv_engine.api.CACHE_DIR", tmp_path / "cache")
    from bv_engine.api import app
    c = TestClient(app)
    body = {"name": "Alex", "relationship": "Partner", "date": "1988-08-02", "time": "21:45",
            "place": "Austin, Texas, USA", "lat": 30.2672, "lon": -97.7431, "tz": "America/Chicago"}
    assert c.post("/api/people", json={**body, "tz": "Mars/Olympus"}).status_code == 422
    assert c.post("/api/people", json={**body, "time": None}).status_code == 422
    pid = c.post("/api/people", json=body).json()["id"]
    assert [p["id"] for p in c.get("/api/people").json()["people"]] == [pid]
    syn = c.get(f"/api/synastry?person={pid}&tradition=vedic").json()
    assert syn["ashtakoota"]["max"] == 36 and syn["word"]
    assert c.delete(f"/api/people/{pid}").status_code == 204
    assert c.get("/api/people").json()["people"] == []
    assert c.get("/api/synastry?person=../etc").status_code == 404
