from fastapi.testclient import TestClient

from bv_engine import profile as P


def _client(tmp_path, monkeypatch):
    monkeypatch.setenv("BV_WRITER", "template")
    monkeypatch.setattr("bv_engine.today.CACHE_DIR", tmp_path / "cache")
    monkeypatch.setattr("bv_engine.api.CACHE_DIR", tmp_path / "cache")
    from bv_engine.api import app
    return TestClient(app)


def test_profile_reports_clock_offset(tmp_path, monkeypatch):
    c = _client(tmp_path, monkeypatch)
    p = c.get("/api/profile").json()
    assert p["offset_used"] == "-05:00" and p["zone_abbr"] == "CDT"


def test_profile_update_writes_local_override(tmp_path, monkeypatch):
    profiles = tmp_path / "profiles"
    profiles.mkdir()
    (profiles / "kat.json").write_text((P.PROFILES_DIR / "kat.json").read_text())
    monkeypatch.setattr(P, "PROFILES_DIR", profiles)
    monkeypatch.setattr(P, "LOCAL_PROFILES_DIR", profiles)
    c = _client(tmp_path, monkeypatch)
    body = {"name": "Kat", "date": "1990-09-25", "time": "17:20", "place": "Washington, Missouri, USA",
            "lat": 38.5581, "lon": -91.0121, "tz": "America/Chicago", "utc_offset": "-06:00"}
    r = c.put("/api/profile", json=body)
    assert r.status_code == 200 and r.json()["offset_used"] == "-06:00"
    assert (profiles / "kat.local.json").exists()
    # CST birth time gives Pisces rising.
    chart = c.get("/api/chart").json()["chart"]
    assert chart["ascendant"]["sign"] == "Pisces"
    assert c.put("/api/profile", json=dict(body, tz="Mars/Olympus")).status_code == 422
    assert c.put("/api/profile", json=dict(body, time=None)).status_code == 422


def test_alerts_and_widget(tmp_path, monkeypatch):
    c = _client(tmp_path, monkeypatch)
    a = c.get("/api/alerts?date=2026-12-11").json()
    kinds = [x["kind"] for x in a["alerts"]]
    assert kinds[0] == "word" and "retro" in kinds and "exact" in kinds
    assert any("Jupiter stations retrograde" in x["body"] for x in a["alerts"])
    full = c.get("/api/alerts?date=2026-12-23").json()["alerts"]
    assert any(x["kind"] == "lunation" and x["title"] == "Full Moon in Cancer" for x in full)
    w = c.get("/api/widget").json()
    assert w["word"].isupper() and 0 <= w["illumination"] <= 1
