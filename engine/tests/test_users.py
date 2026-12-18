from fastapi.testclient import TestClient

from bv_engine import people, profile as P, users

BIRTH = {"name": "Robin", "date": "1985-03-14", "time": "09:30", "place": "Denver, Colorado, USA",
         "lat": 39.7392, "lon": -104.9903, "tz": "America/Denver"}
OWNER = {"x-bv-user": "me", "x-bv-stamp": "owner"}


def _client(tmp_path, monkeypatch):
    monkeypatch.setenv("BV_WRITER", "template")
    monkeypatch.setattr("bv_engine.today.CACHE_DIR", tmp_path / "cache")
    monkeypatch.setattr("bv_engine.api.CACHE_DIR", tmp_path / "cache")
    monkeypatch.setattr(users, "USERS_FILE", tmp_path / "users.json")
    monkeypatch.setattr(people, "PEOPLE_DIR", tmp_path / "people")
    monkeypatch.setattr(P, "LOCAL_PROFILES_DIR", tmp_path / "profiles")
    from bv_engine.api import app
    return TestClient(app)


def test_members_get_their_own_chart_and_people(tmp_path, monkeypatch):
    c = _client(tmp_path, monkeypatch)
    assert c.post("/api/users", json={"name": "Robin", "password": "moonlight"}, headers=OWNER).status_code == 201
    v = c.post("/api/internal/verify", json={"name": "robin", "password": "moonlight"}).json()
    assert v["slug"] == "u-robin"
    assert c.post("/api/internal/verify", json={"name": "Robin", "password": "nope"}).status_code == 401
    robin = {"x-bv-user": v["slug"], "x-bv-stamp": v["stamp"]}

    # No birth data yet: the app sends them to setup. The query can't pick someone else's profile.
    assert c.get("/api/profile?profile=me", headers=robin).status_code == 404
    assert c.put("/api/profile?profile=me", json=BIRTH, headers=robin).status_code == 200
    assert (tmp_path / "profiles" / "u-robin.local.json").exists()
    assert not (tmp_path / "profiles" / "me.local.json").exists()
    assert c.get("/api/profile", headers=robin).json()["name"] == "Robin"
    assert c.get("/api/profile", headers=OWNER).json()["name"] != "Robin"
    assert c.get("/api/me", headers=robin).json() == {"slug": "u-robin", "owner": False, "signed_in": True, "name": "Robin"}

    person = dict(BIRTH, name="Sam", relationship="Friend")
    assert c.post("/api/people", json=person, headers=robin).status_code == 201
    assert [p["name"] for p in c.get("/api/people", headers=robin).json()["people"]] == ["Sam"]
    assert c.get("/api/people", headers=OWNER).json()["people"] == []

    # Members can't manage sign-ins; removing one ends their sessions.
    assert c.get("/api/users", headers=robin).status_code == 403
    assert c.delete("/api/users/u-robin", headers=OWNER).status_code == 204
    assert c.get("/api/profile", headers=robin).status_code == 401


def test_new_password_signs_out_old_sessions(tmp_path, monkeypatch):
    c = _client(tmp_path, monkeypatch)
    c.post("/api/users", json={"name": "Robin", "password": "moonlight"}, headers=OWNER)
    old = users.verify("Robin", "moonlight")
    c.post("/api/users", json={"name": "Robin", "password": "sunlight"}, headers=OWNER)
    assert users.verify("Robin", "moonlight") is None
    assert c.get("/api/me", headers={"x-bv-user": "u-robin", "x-bv-stamp": old["stamp"]}).status_code == 401
    assert [m["name"] for m in c.get("/api/users", headers=OWNER).json()["members"]] == ["Robin"]


def test_no_headers_means_owner(tmp_path, monkeypatch):
    c = _client(tmp_path, monkeypatch)
    assert c.get("/api/me").json()["owner"] is True
    assert c.get("/api/me", headers={"x-bv-user": "me", "x-bv-stamp": "forged"}).status_code == 401
    assert c.put("/api/profile", json=dict(BIRTH, name="../x"), headers=OWNER).status_code == 422


def test_sign_up_needs_the_invite_code(tmp_path, monkeypatch):
    c = _client(tmp_path, monkeypatch)
    me = {"name": "Robin", "password": "moonlight", "code": "starlight"}
    assert c.post("/api/internal/signup", json=me).status_code == 400  # sign-up closed until a code is set
    assert c.put("/api/users/invite", json={"code": "Starlight"}, headers=OWNER).json() == {"code": "Starlight"}
    assert c.post("/api/internal/signup", json=dict(me, code="wrong!")).status_code == 400
    r = c.post("/api/internal/signup", json=me)
    assert r.status_code == 201 and r.json()["slug"] == "u-robin"
    assert c.get("/api/me", headers={"x-bv-user": "u-robin", "x-bv-stamp": r.json()["stamp"]}).json()["name"] == "Robin"
    # The same name can't be taken over by signing up again.
    assert "taken" in c.post("/api/internal/signup", json=dict(me, password="other1")).json()["detail"]
    assert c.get("/api/users/invite", headers={"x-bv-user": "u-robin", "x-bv-stamp": r.json()["stamp"]}).status_code == 403
    c.put("/api/users/invite", json={"code": None}, headers=OWNER)
    assert c.post("/api/internal/signup", json=dict(me, name="Sam")).status_code == 400


def test_journal_is_per_person_and_follows_the_login(tmp_path, monkeypatch):
    from bv_engine import journal
    monkeypatch.setattr(journal, "JOURNAL_DIR", tmp_path / "journal")
    c = _client(tmp_path, monkeypatch)
    c.post("/api/users", json={"name": "Robin", "password": "moonlight"}, headers=OWNER)
    v = users.verify("Robin", "moonlight")
    robin = {"x-bv-user": v["slug"], "x-bv-stamp": v["stamp"]}
    e = {"date": "2026-12-18", "word": "Embrace", "tags": ["Full Moon"], "text": "Felt calm", "saved": "2026-12-18T10:00:00Z"}
    assert c.put("/api/journal/2026-12-18", json=e, headers=OWNER).status_code == 200
    assert c.get("/api/journal", headers=OWNER).json()["entries"]["2026-12-18"]["text"] == "Felt calm"
    assert c.get("/api/journal", headers=robin).json()["entries"] == {}
    # Copying a device's older entries in keeps the newer one for the same day.
    old = dict(e, text="older", saved="2026-12-01T00:00:00Z")
    other = dict(e, date="2026-12-10", text="ten")
    assert c.post("/api/journal/import", json=[old, other], headers=OWNER).json() == {"added": 1}
    entries = c.get("/api/journal", headers=OWNER).json()["entries"]
    assert entries["2026-12-18"]["text"] == "Felt calm" and entries["2026-12-10"]["text"] == "ten"
    assert c.delete("/api/journal/2026-12-10", headers=OWNER).status_code == 204
    assert c.delete("/api/journal/..%2Fx", headers=OWNER).status_code in (404, 422)
    assert list(c.get("/api/journal", headers=OWNER).json()["entries"]) == ["2026-12-18"]


def test_journal_keeps_sky_card_share(tmp_path, monkeypatch):
    from bv_engine import journal
    monkeypatch.setattr(journal, "JOURNAL_DIR", tmp_path / "journal")
    c = _client(tmp_path, monkeypatch)
    e = {"date": "2026-12-18", "word": "Feel", "text": "", "shared": True, "saved": "2026-12-18T19:00:00Z"}
    assert c.put("/api/journal/2026-12-18", json=e, headers=OWNER).status_code == 200
    assert c.get("/api/journal", headers=OWNER).json()["entries"]["2026-12-18"]["shared"] is True


def test_journal_keeps_mood_and_evening_close(tmp_path, monkeypatch):
    from bv_engine import journal
    monkeypatch.setattr(journal, "JOURNAL_DIR", tmp_path / "journal")
    c = _client(tmp_path, monkeypatch)
    e = {"date": "2026-12-18", "word": "Feel", "text": "Morning page", "evening": "It showed up as courage",
         "mood": "Bright", "saved": "2026-12-18T23:00:00Z"}
    assert c.put("/api/journal/2026-12-18", json=e, headers=OWNER).status_code == 200
    got = c.get("/api/journal", headers=OWNER).json()["entries"]["2026-12-18"]
    assert got["mood"] == "Bright" and got["evening"] == "It showed up as courage" and got["text"] == "Morning page"
