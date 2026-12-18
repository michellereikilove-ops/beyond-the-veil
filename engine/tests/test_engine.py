from dataclasses import replace
from datetime import datetime, timezone

import pytest

from bv_engine import ephemeris as E
from bv_engine.chart import natal_chart
from bv_engine.profile import load_profile
from bv_engine.reading.writer import QUOTES_BY_ID, NUMBER_RE, build_facts, check_reading, template_reading
from bv_engine.today import today
from bv_engine.transits import transits_for

KAT = load_profile("kat")
NOW = datetime(2026, 12, 17, 18, 0, tzinfo=timezone.utc)


def test_birth_time_is_daylight_time():
    assert KAT.birth_utc() == datetime(1990, 9, 25, 22, 20, tzinfo=timezone.utc)


def test_western_natal_matches_mockup_chart():
    c = natal_chart(KAT, E.WESTERN)
    assert c["ascendant"]["dms"] == "25°36' Aquarius"
    p = {x["key"]: x for x in c["planets"]}
    assert p["sun"]["dms"] == "2°35' Libra" and p["sun"]["house"] == 7
    assert p["moon"]["dms"] == "19°58' Sagittarius" and p["moon"]["house"] == 10
    assert p["pluto"]["house"] == 9 and p["mars"]["house"] == 4


def test_vedic_natal_and_dasha():
    c = natal_chart(KAT, E.VEDIC, now=NOW)
    assert c["lagna"] == "Aquarius" and c["moon_sign"] == "Scorpio" and c["sun_sign"] == "Virgo"
    assert c["moon_nakshatra"]["name"] == "Jyeshtha"
    assert c["dasha"]["mahadasha"] == "Sun" and c["dasha"]["antardasha"] == "Mercury"
    assert {p["key"] for p in c["planets"]} >= {"rahu", "ketu"}


def test_standard_time_switch_gives_pisces_rising():
    cst = replace(KAT, utc_offset="-06:00")
    assert natal_chart(cst, E.WESTERN)["ascendant"]["sign"] == "Pisces"


def test_transits_houses_and_timing():
    day = transits_for(KAT, NOW, E.WESTERN)
    houses = {p["key"]: p["house"] for p in day["planets"]}
    assert houses["sun"] == "10 Career" and houses["moon"] == "1 Self" and houses["pluto"] == "12 Spirit"
    titles = [a["title"] for a in day["aspects"]]
    assert "Moon opposite your natal Sun" in titles
    moon = next(a for a in day["aspects"] if a["title"] == "Moon opposite your natal Sun")
    assert moon["span"] == "Hours"
    nep = next(a for a in day["all_aspects"] if a["title"] == "Neptune opposite your natal Sun")
    assert nep["span"] == "Months" and len(nep["exact_utc"]) >= 1


def test_vedic_transits_use_grahas_only():
    day = transits_for(KAT, NOW, E.VEDIC)
    assert {p["key"] for p in day["planets"]} == {"sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"}
    assert not any(a["transit"] in ("uranus", "neptune", "pluto") for a in day["all_aspects"])


@pytest.mark.parametrize("tradition", E.TRADITIONS)
@pytest.mark.parametrize("date", ["2026-12-17", "2027-03-01", "2027-06-21"])
def test_template_reading_passes_checks(tradition, date, tmp_path, monkeypatch):
    monkeypatch.setenv("BV_WRITER", "template")
    monkeypatch.setattr("bv_engine.today.CACHE_DIR", tmp_path)
    r = today(KAT, tradition, date, use_cache=False)
    assert r["word"].isupper() and " " not in r["word"]
    assert r["quote"]["id"] in QUOTES_BY_ID
    assert not NUMBER_RE.search(r["story"])
    assert r["writer"] == "template"


def test_checks_reject_invented_quote_and_numbers():
    day = transits_for(KAT, NOW, E.WESTERN)
    facts = build_facts(day)
    r = template_reading(day, facts)
    bad = r.model_copy(update={"quote_id": "made-up", "story": "The Moon at 1° Aries.", "word": "Two words"})
    problems = check_reading(bad, facts)
    assert any("quote" in p for p in problems)
    assert any("numbers" in p for p in problems)
    assert any("word" in p for p in problems)


def test_ephemeris_refuses_moshier_fallback(monkeypatch, tmp_path):
    import threading
    import swisseph as swe
    errors = []

    def run():
        swe.set_ephe_path(str(tmp_path))
        E._thread.ready = True
        try:
            E.position(E.SUN, 2461000.0)
        except RuntimeError as e:
            errors.append(e)

    t = threading.Thread(target=run)
    t.start(); t.join()
    assert errors


def test_quote_library_is_short_and_sourced():
    for q in QUOTES_BY_ID.values():
        assert len(q["text"]) <= 125, q["id"]
        assert q["author"] and q["source"], q["id"]
