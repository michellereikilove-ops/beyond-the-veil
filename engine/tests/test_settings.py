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
    (profiles / "me.json").write_text((P.PROFILES_DIR / "me.json").read_text())
    monkeypatch.setattr(P, "PROFILES_DIR", profiles)
    monkeypatch.setattr(P, "LOCAL_PROFILES_DIR", profiles)
    c = _client(tmp_path, monkeypatch)
    body = {"name": "Sample", "date": "1992-07-08", "time": "06:45", "place": "Chicago, Illinois, USA",
            "lat": 41.8781, "lon": -87.6298, "tz": "America/Chicago", "utc_offset": "-06:00"}
    r = c.put("/api/profile", json=body)
    assert r.status_code == 200 and r.json()["offset_used"] == "-06:00"
    assert (profiles / "me.local.json").exists()
    # The same clock time read as standard time moves the Ascendant.
    chart = c.get("/api/chart").json()["chart"]
    assert chart["ascendant"]["dms"] == "13°32' Leo"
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
