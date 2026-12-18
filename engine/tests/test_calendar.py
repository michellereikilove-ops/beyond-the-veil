from datetime import date, datetime, timezone

import pytest
from fastapi.testclient import TestClient

from bv_engine import ephemeris as E
from bv_engine.events import events_for_dates, make_ctx, station_times
from bv_engine.forecast import month_forecast, solar_return, year_forecast
from bv_engine.planner import month_view, week_view
from bv_engine.profile import load_profile
from bv_engine.today import display_zone

ME = load_profile("me")
TZ = display_zone(ME)
TODAY = date(2026, 12, 17)


def _jd(y, m, d, h=0):
    return E.julian_day(datetime(y, m, d, h, tzinfo=timezone.utc))


@pytest.fixture(scope="module")
def december():
    return events_for_dates(ME, E.WESTERN, TZ, date(2026, 12, 1), date(2026, 12, 31))


def test_lunations_are_exact(december):
    lun = {e["phase"]: e for e in december if e["kind"] == "Lunation"}
    assert lun["New Moon"]["date"] == "2026-12-08" and "Sagittarius" in lun["New Moon"]["title"]
    assert lun["Full Moon"]["date"] == "2026-12-23" and "Cancer" in lun["Full Moon"]["title"]
    for e in lun.values():
        jd = E.julian_day(datetime.fromisoformat(e["utc"]))
        elong = (E.longitude(E.MOON, jd) - E.longitude(E.SUN, jd)) % 360
        target = {"New Moon": 0, "First Quarter Moon": 90, "Full Moon": 180, "Last Quarter Moon": 270}[e["phase"]]
        assert abs(E.angle_diff(elong, target)) < 0.001


def test_stations_and_ingresses(december):
    titles = {e["title"] for e in december}
    assert "Jupiter stations retrograde in Leo" in titles
    assert "Saturn stations direct in Aries" in titles
    assert "Solstice · Sun enters Capricorn" in titles
    st = next(e for e in december if e["title"] == "Jupiter stations retrograde in Leo")
    assert st["date"] == "2026-12-12" and st["kind"] == "Station"


def test_mercury_retrograde_2027_dates():
    found = station_times("mercury", _jd(2027, 1, 1), _jd(2027, 4, 1))
    assert [(E.from_julian_day(j).date().isoformat(), d) for j, d in found] == [
        ("2027-02-09", "retrograde"), ("2027-03-03", "direct")]


def test_void_moon_windows_end_at_sign_change(december):
    voids = [e for e in december if e["kind"] == "Void Moon"]
    assert len(voids) >= 8
    for v in voids:
        end = E.julian_day(datetime.fromisoformat(v["end_utc"]))
        before = E.sign_of(E.longitude(E.MOON, end - 0.001))
        after = E.sign_of(E.longitude(E.MOON, end + 0.001))
        assert before != after and v["hours"] >= 2


def test_natal_aspects_are_exact(december):
    ctx = make_ctx(ME, E.WESTERN, TZ)
    asp = {"conjunction": 0, "sextile": 60, "square": 90, "trine": 120, "opposition": 180}
    personal = [e for e in december if e.get("personal")]
    assert any(e["title"] == "Venus conjunct your natal Moon" and e["date"] == "2026-12-09" for e in personal)
    for e in personal:
        jd = E.julian_day(datetime.fromisoformat(e["utc"]))
        sep = abs(E.angle_diff(E.longitude(E.BODIES[e["body"]], jd), ctx.points[e["target"]]["lon"]))
        assert abs(sep - asp[e["aspect"]]) < 0.01


def test_vedic_calendar_has_no_outer_planets_or_void_moon():
    evs = events_for_dates(ME, E.VEDIC, TZ, date(2026, 12, 1), date(2026, 12, 31))
    assert not any(e["kind"] == "Void Moon" for e in evs)
    assert not any(w in e["title"] for e in evs for w in ("Uranus", "Neptune", "Pluto"))
    assert any("Sankranti" in e["title"] for e in evs)


def test_week_view_runs_monday_to_sunday_with_a_plan():
    w = week_view(ME, E.WESTERN, TZ, TODAY, TODAY)
    assert (w["start"], w["end"], w["title"]) == ("2026-12-14", "2026-12-20", "Dec 14 – Dec 20")
    assert [d["dow"] for d in w["days"]] == ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    labels = [p["label"] for p in w["plan"]]
    assert "Best to start" in labels and "Review" in labels
    assert w["is_current"] and w["prev"] == "2026-12-07"


def test_month_view_grid_and_retrograde_bands():
    m = month_view(ME, E.WESTERN, TZ, 2026, 12, TODAY)
    assert m["first_weekday"] == 2 and len(m["days"]) == 31  # 1 Dec 2026 is a Tuesday
    bands = {b["body"]: b for b in m["bands"]}
    assert bands["jupiter"]["start"] == "2026-12-12" and bands["jupiter"]["end"] == "2027-04-12"
    assert bands["uranus"]["width"] == 100.0
    assert "Feb 9 – Mar 3, 2027" in m["mercury_note"]


def test_month_forecast(monkeypatch):
    monkeypatch.setenv("BV_WRITER", "template")
    f = month_forecast(ME, E.WESTERN, TZ, 2026, 12)
    assert f["word"].isalpha() and f["word"].isupper()
    assert "5 Creativity house" in f["summary"] and f["writer"] == "template"
    assert any(i["kind"] == "Slow transit" and i["title"] == "Pluto square your natal Moon" for i in f["items"])


@pytest.mark.parametrize("tradition", [E.WESTERN, E.VEDIC])
def test_year_forecast_birthday_to_birthday(tradition, monkeypatch):
    monkeypatch.setenv("BV_WRITER", "template")
    y = year_forecast(ME, tradition, TZ, TODAY)
    assert y["start"].startswith("2026-07-0") and y["end"].startswith("2027-07-0")
    assert y["items"][0]["title"] == "Solar return" and y["items"][-1]["title"] == "Next solar return"
    pos = [i["pos"] for i in y["items"]]
    assert pos == sorted(pos) and pos[0] == 0 and pos[-1] == 100
    titles = [i["title"] for i in y["items"]]
    assert any("solar eclipse" in t for t in titles)
    if tradition == E.VEDIC:
        assert "Rahu enters Capricorn, Ketu enters Cancer" in titles and "Jupiter conjunct your natal Lagna" in titles
    else:
        assert "Jupiter conjunct your natal Ascendant" in titles and "Pluto square your natal Moon" in titles


def test_solar_return_matches_natal_sun():
    jd = solar_return(ME, E.WESTERN, 2026)
    natal_sun = 90.0 + 16 + 33 / 60  # 16°33' Cancer
    assert abs(E.longitude(E.SUN, jd) - natal_sun) < 0.02


def test_calendar_and_forecast_api(tmp_path, monkeypatch):
    monkeypatch.setenv("BV_WRITER", "template")
    monkeypatch.setattr("bv_engine.api.CACHE_DIR", tmp_path)
    from bv_engine.api import app
    c = TestClient(app)
    assert c.get("/api/calendar?view=week&date=2026-12-17").json()["title"] == "Dec 14 – Dec 20"
    assert c.get("/api/calendar?view=month&month=2026-12&tradition=vedic").json()["view"] == "month"
    assert c.get("/api/forecast?view=month&month=2026-12").json()["title"] == "December 2026"
    assert c.get("/api/forecast?view=year&year=2026").json()["start"].startswith("2026-07-0")
    assert c.get("/api/calendar?view=month&month=2026-13").status_code == 422
