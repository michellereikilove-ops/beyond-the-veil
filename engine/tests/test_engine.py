import re
from dataclasses import replace
from datetime import datetime, timezone

import pytest

from bv_engine import ephemeris as E
from bv_engine.chart import natal_chart
from bv_engine.profile import load_profile
from bv_engine.reading.writer import QUOTES_BY_ID, NUMBER_RE, build_facts, check_reading, template_reading
from bv_engine.today import today
from bv_engine.transits import transits_for

ME = load_profile("me")  # generic sample chart: 8 Jul 1992, 6:45 AM, Chicago
NOW = datetime(2026, 12, 17, 18, 0, tzinfo=timezone.utc)


def test_birth_time_is_daylight_time():
    assert ME.birth_utc() == datetime(1992, 7, 8, 11, 45, tzinfo=timezone.utc)  # CDT, UTC-5


def test_western_natal_matches_mockup_chart():
    c = natal_chart(ME, E.WESTERN)
    assert c["ascendant"]["dms"] == "1°50' Leo"
    p = {x["key"]: x for x in c["planets"]}
    assert p["sun"]["dms"] == "16°33' Cancer" and p["sun"]["house"] == 12
    assert p["moon"]["dms"] == "3°48' Scorpio" and p["moon"]["house"] == 4
    assert p["saturn"]["dms"] == "17°13' Aquarius" and p["saturn"]["house"] == 7
    assert p["pluto"]["house"] == 4 and p["mars"]["house"] == 10


def test_vedic_natal_and_dasha():
    c = natal_chart(ME, E.VEDIC, now=NOW)
    assert c["lagna"] == "Cancer" and c["moon_sign"] == "Libra" and c["sun_sign"] == "Gemini"
    assert c["moon_nakshatra"]["name"] == "Swati"
    assert c["dasha"]["mahadasha"] == "Saturn" and c["dasha"]["antardasha"] == "Mercury"
    assert {p["key"] for p in c["planets"]} >= {"rahu", "ketu"}


def test_standard_time_switch_moves_the_ascendant():
    # Same clock time read as standard time is an hour later in UTC.
    cst = replace(ME, utc_offset="-06:00")
    assert cst.birth_utc() == datetime(1992, 7, 8, 12, 45, tzinfo=timezone.utc)
    assert natal_chart(cst, E.WESTERN)["ascendant"]["dms"] == "13°32' Leo"


def test_transits_houses_and_timing():
    day = transits_for(ME, NOW, E.WESTERN)
    houses = {p["key"]: p["house"] for p in day["planets"]}
    assert houses["sun"] == "5 Creativity" and houses["moon"] == "9 Wisdom" and houses["pluto"] == "7 Partnership"
    titles = [a["title"] for a in day["aspects"]]
    assert "Moon trine your natal Ascendant" in titles
    moon = next(a for a in day["aspects"] if a["title"] == "Moon trine your natal Ascendant")
    assert moon["span"] == "Hours"
    plu = next(a for a in day["all_aspects"] if a["title"] == "Pluto square your natal Moon")
    assert plu["span"] == "Months" and len(plu["exact_utc"]) >= 1


def test_vedic_transits_use_grahas_only():
    day = transits_for(ME, NOW, E.VEDIC)
    assert {p["key"] for p in day["planets"]} == {"sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"}
    assert not any(a["transit"] in ("uranus", "neptune", "pluto") for a in day["all_aspects"])


@pytest.mark.parametrize("tradition", E.TRADITIONS)
@pytest.mark.parametrize("date", ["2026-12-17", "2027-03-01", "2027-06-21"])
def test_template_reading_passes_checks(tradition, date, tmp_path, monkeypatch):
    monkeypatch.setenv("BV_WRITER", "template")
    monkeypatch.setattr("bv_engine.today.CACHE_DIR", tmp_path)
    r = today(ME, tradition, date, use_cache=False)
    assert r["word"].isupper() and " " not in r["word"]
    assert r["quote"]["id"] in QUOTES_BY_ID
    assert not NUMBER_RE.search(r["story"])
    assert r["writer"] == "template"


def test_checks_reject_invented_quote_and_numbers():
    day = transits_for(ME, NOW, E.WESTERN)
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


def test_story_is_weather_report_of_houses_and_influences():
    from bv_engine.profile import BirthData
    from bv_engine.today import today
    from bv_engine.reading.writer import NUMBER_RE
    b = BirthData(name="Wx", date="1990-09-25", time="17:20", place="Test", lat=38.5581, lon=-91.0121, tz="America/Chicago")
    for tradition in ("western", "vedic"):
        r = today(b, tradition, "2026-12-18", use_cache=False)
        s = r["story"]
        assert s.startswith("Take a breath")
        paras = s.split("\n\n")
        assert paras[0].count("The Sun is in") == 1 and "She is in" in paras[0]
        assert "closest planet" in paras[1]
        assert paras[1].index("Mercury") < paras[1].index("Venus") < paras[1].index("Saturn")
        assert "threads" in paras[2] and "The strongest is" in paras[2]
        assert paras[-1].startswith("Your most beneficial alignment today")
        assert paras[-1].count(".") == 1 and "flow with ease" in paras[-1]
        assert not NUMBER_RE.search(s)
        # Kat (2026-12-19): no back-to-back repeats, and the summary is not read twice.
        sentences = [x.strip() for x in re.split(r"(?<=[.:])\s+", s) if x.strip()]
        assert len(sentences) == len(set(sentences))
        for x, y in zip(sentences, sentences[1:]):
            assert x.split()[0] != y.split()[0] or x.split()[0] in ("The",), (x, y)
        assert r["todays"].split(".")[0] not in s
