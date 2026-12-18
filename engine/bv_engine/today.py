"""Assembles the Today screen: computed sky + written reading, cached per day."""
from __future__ import annotations

import json
import os
from datetime import datetime, time, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from . import ephemeris as E
from .profile import BirthData
from .reading.writer import QUOTES_BY_ID, write_reading
from .transits import transits_for

# Bump when the written reading changes shape, so cached days are rewritten.
READING_VERSION = "v3"

CACHE_DIR = Path(os.environ.get("BV_CACHE_DIR", Path(__file__).resolve().parent.parent / "cache"))


def display_zone(birth: BirthData) -> ZoneInfo:
    """Where 'today' is measured. Defaults to the birth zone; set BV_DISPLAY_TZ to change."""
    return ZoneInfo(os.environ.get("BV_DISPLAY_TZ", birth.tz))


def reading_moment(birth: BirthData, date: str | None = None) -> datetime:
    """The instant a day's reading describes: local noon of that date."""
    tz = display_zone(birth)
    d = datetime.fromisoformat(date).date() if date else datetime.now(tz).date()
    return datetime.combine(d, time(12, 0), tzinfo=tz)


def today(birth: BirthData, tradition: str = E.WESTERN, date: str | None = None, use_cache: bool = True) -> dict:
    if tradition not in E.TRADITIONS:
        raise ValueError(f"tradition must be one of {E.TRADITIONS}")
    when = reading_moment(birth, date)
    tz = display_zone(birth)
    cache_file = CACHE_DIR / f"{birth.name.lower()}-{when.date().isoformat()}-{tradition}-{birth.birth_utc():%Y%m%d%H%M}-{READING_VERSION}.json"
    if use_cache and cache_file.exists():
        return json.loads(cache_file.read_text())

    day = transits_for(birth, when, tradition, tz)
    written, writer = write_reading(day)
    quote = QUOTES_BY_ID[written.quote_id]
    notes = {n.title: n.note for n in written.aspect_notes}
    aspects = []
    for a in day["aspects"]:
        aspects.append({
            "title": a["title"], "glyph": a["glyph"], "kind": a["kind"], "col": a["col"],
            "note": notes.get(a["title"], a["note_hint"]), "span": a["span"], "wpct": a["wpct"],
            "dates": a["dates"], "peak": a["peak_text"], "orb": a["orb_text"],
            "start_utc": a["start_utc"], "end_utc": a["end_utc"], "peak_utc": a["peak_utc"],
            "exact_utc": a["exact_utc"], "type": a["type"],
        })
    result = {
        "profile": birth.name,
        "tradition": tradition,
        "date": day["local_date"],
        "weekday": day["weekday"],
        "date_label": day["date_label"],
        "display_tz": day["display_tz"],
        "writer": writer,
        "word": written.word,
        "quote": {"text": quote["text"], "author": quote["author"], "source": quote["source"], "id": quote["id"]},
        "todays": written.todays,
        "contemplation": written.contemplation,
        "story": written.story,
        "practice": written.practice.model_dump(),
        "moon": day["moon"],
        "transits": [
            {k: p[k] for k in ("key", "g", "name", "pos", "house", "house_number", "meaning", "lon", "retrograde")}
            for p in day["planets"]
        ],
        "aspects": aspects,
        "natal": {
            "tradition": day["natal"]["tradition"],
            "zodiac": day["natal"]["zodiac"],
            "house_system": day["natal"]["house_system"],
            "ascendant": day["natal"]["ascendant"],
            "midheaven": day["natal"]["midheaven"],
            "cusps": day["natal"]["cusps"],
            "planets": day["natal"]["planets"],
            **{k: day["natal"][k] for k in ("lagna", "moon_sign", "sun_sign", "moon_nakshatra", "dasha", "ayanamsa") if k in day["natal"]},
        },
        "generated_utc": datetime.now(timezone.utc).isoformat(),
    }
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file.write_text(json.dumps(result, ensure_ascii=False, indent=1))
    return result
