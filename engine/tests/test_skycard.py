"""Daily sky card: the same for everyone, only verified quotes, both traditions."""
from datetime import date
from zoneinfo import ZoneInfo

from bv_engine.reading.writer import QUOTES
from bv_engine.skycard import sky_card

TZ = ZoneInfo("America/Chicago")


def test_card_is_general_and_quoted_from_library():
    texts = {q["text"] for q in QUOTES}
    for tradition in ("western", "vedic"):
        c = sky_card(date(2026, 12, 18), TZ, tradition)
        assert c["date"] == "2026-12-18" and c["weekday"] == "Friday"
        assert c["word"].isupper() and c["quote"]["text"] in texts
        assert "your" not in c["energy"].lower()
        assert c["moon"]["phase"] and c["moon"]["sign"]
    assert "nakshatra" in sky_card(date(2026, 12, 18), TZ, "vedic")["moon"]


def test_card_is_stable_for_a_day():
    assert sky_card(date(2026, 12, 20), TZ) == sky_card(date(2026, 12, 20), TZ)


def test_api_route():
    from fastapi.testclient import TestClient
    from bv_engine.api import app
    r = TestClient(app).get("/api/sky-card", params={"date": "2026-12-18", "tradition": "vedic"})
    assert r.status_code == 200 and r.json()["tradition"] == "vedic"
