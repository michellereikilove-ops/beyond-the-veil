"""The Story of today as an astrology weather report.

Kat (2026-12-18): the "story" is the astrology "weather": a reading of the houses,
the planets and the influences, told so it can be narrated aloud. Like the rest of
the Story it carries no digits, degrees or orbs, so houses are spoken as ordinals
("your tenth house, Career") and timings as words ("until Saturday").
"""
from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from . import language as L
from ..houses import house_table

ORDINAL = {
    1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth",
    7: "seventh", 8: "eighth", 9: "ninth", 10: "tenth", 11: "eleventh", 12: "twelfth",
}

# Weather imagery for the kind of contact.
KIND_WEATHER = {
    "Flow": "a warm, easy current",
    "Tension": "a pressure front",
    "Fusion": "a strong, concentrated front",
}

MOON_PHASE_WEATHER = {
    "New Moon": "a dark, seed-sowing sky",
    "Waxing Crescent": "a thin new light that is still gathering",
    "First Quarter": "a half-lit sky that asks for action",
    "Waxing Gibbous": "a swelling light, almost full",
    "Full Moon": "a bright, full sky where everything shows",
    "Waning Gibbous": "a generous, sharing light",
    "Last Quarter": "a half-lit sky that asks you to clear and sort",
    "Waning Crescent": "a quiet, thinning light made for rest",
}

# Paragraph marker: the Story is shown in paragraphs and read straight through.
PARA = "\u00b6"

# Order planets are spoken in: the lights, the personal planets, then the slow ones.
SPEAK_ORDER = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn",
               "uranus", "neptune", "pluto", "rahu", "ketu"]


def spoken_house(n: int, tradition: str) -> str:
    """'your tenth house, Career' or 'your tenth house, Karma, the house of Career'."""
    name = house_table(tradition)[n][0]
    if "·" in name:
        sanskrit, english = (s.strip() for s in name.split("·"))
        return f"your {ORDINAL[n]} house, {sanskrit}, the house of {english}"
    return f"your {ORDINAL[n]} house, {name}"


def _join(items: list[str]) -> str:
    if len(items) <= 1:
        return "".join(items)
    return ", ".join(items[:-1]) + " and " + items[-1]


def _areas(meaning: str) -> str:
    """'Career, calling, public life' -> 'career, calling and public life'."""
    return _join([m.strip().lower() for m in meaning.split(",")])


def _cap(s: str) -> str:
    return s[0].upper() + s[1:] if s else s


def _part_of_day(dt: datetime) -> str:
    h = dt.hour
    if h < 5:
        return "in the small hours"
    if h < 12:
        return "this morning"
    if h < 17:
        return "this afternoon"
    if h < 21:
        return "this evening"
    return "late tonight"


def _season_part(dt: datetime) -> str:
    return "early" if dt.day <= 10 else ("mid" if dt.day <= 20 else "late")


def _until(a: dict, now: datetime, tz: ZoneInfo) -> str:
    """How long an influence lasts, in words only."""
    end = datetime.fromisoformat(a["end_utc"]).astimezone(tz)
    days = (end.date() - now.date()).days
    if a["span"] == "Hours":
        if days <= 0:
            peak = datetime.fromisoformat(a["peak_utc"]).astimezone(tz)
            if peak <= now:
                return "for a few more hours, easing as the day goes on"
            return f"for a few hours, strongest {_part_of_day(peak)}"
        return "for the next day or so"
    if days <= 0:
        return "through today"
    if days == 1:
        return "until tomorrow"
    if days < 7:
        return f"until {end.strftime('%A')}"
    month = end.strftime("%B")
    year_note = " next year" if end.year > now.year and days > 300 else ""
    if days < 60:
        return f"until {_season_part(end)} {month}{year_note}"
    return f"for months, easing in {_season_part(end)} {month}{year_note}"


def _influence(a: dict, now: datetime, tz: ZoneInfo) -> str:
    who = _cap(L.TRANSIT_VOICE[a["transit"]])
    verb = L.ASPECT_VERB[a["aspect"]]
    if a["type"] == "sky":
        other = L.TRANSIT_VOICE[a["target"]]
        return (f"In the wider sky, {L.TRANSIT_VOICE[a['transit']]} {verb} {other}. That is weather for everyone, "
                f"a backdrop of {L.TRANSIT_GIFT[a['transit']]} meeting {L.TRANSIT_GIFT[a['target']]}, "
                f"{_until(a, now, tz)}.")
    target = L.NATAL_POINT[a["target"]]
    hint = (L.TENSION_HINT if a["kind"] == "Tension" else L.FLOW_HINT).get(a["transit"], "")
    if a["kind"] == "Fusion":
        hint = "The two merge, so you feel this one strongly."
    return (f"{who} {verb} {target}: {KIND_WEATHER[a['kind']]} bringing {L.TRANSIT_GIFT[a['transit']]}, "
            f"{_until(a, now, tz)}. {hint}").strip()


def weather_story(day: dict, word: str) -> str:
    """A spoken astrology weather report: climate, planets through houses, influences."""
    tradition = day["tradition"]
    tz = ZoneInfo(day["display_tz"])
    now = datetime.fromisoformat(day["when_utc"]).astimezone(tz)
    moon = day["moon"]
    planets = {p["key"]: p for p in day["planets"]}
    out: list[str] = []

    # 1. The climate: the Moon sets the day's mood.
    out.append(f"Here is your astrology weather for {day['weekday']}.")
    tone = L.SIGN_TONE.get(moon["sign"], "").split(",")[0].strip()
    climate = f"The Moon is in {moon['sign']}, so the emotional climate runs {tone}" if tone else f"The Moon is in {moon['sign']}"
    out.append(f"{climate}, under {MOON_PHASE_WEATHER.get(moon['phase'], 'a changing sky')}.")
    if "nakshatra" in moon:
        out.append(f"It moves through the nakshatra {moon['nakshatra']['name']}, ruled by {moon['nakshatra']['lord']}.")
    if moon.get("void_of_course", {}).get("now"):
        out.append("The Moon is void of course for now, a pause in the weather: good for rest and finishing, not for starting.")
    m = planets["moon"]
    out.append(f"It passes through {spoken_house(m['house_number'], tradition)}, so feelings gather around "
               f"{_areas(m['meaning'])}.")

    # 2. The planets through your houses, grouped by house.
    out.append(PARA)
    out.append("Across the rest of your chart, here is where the planets are standing.")
    by_house: dict[int, list[dict]] = {}
    for key in SPEAK_ORDER:
        p = planets.get(key)
        if p and key != "moon":
            by_house.setdefault(p["house_number"], []).append(p)
    for n in sorted(by_house, key=lambda h: min(SPEAK_ORDER.index(p["key"]) for p in by_house[h])):
        group = by_house[n]
        voices = [L.TRANSIT_VOICE.get(p["key"], p["name"]) for p in group]
        area = _areas(house_table(tradition)[n][1])
        if len(group) == 1:
            line = (f"{_cap(voices[0])} is in {spoken_house(n, tradition)}, bringing "
                    f"{L.TRANSIT_GIFT[group[0]['key']]} to {area}.")
        else:
            gifts = [f"{v} brings {L.TRANSIT_GIFT[p['key']]}" for v, p in zip(voices, group)]
            gifts = ", ".join(gifts[:-1]) + ", and " + gifts[-1]
            line = f"{_cap(_join(voices))} are gathered in {spoken_house(n, tradition)}, the area of {area}. {_cap(gifts)}."
        retro = [v for v, p in zip(voices, group) if p.get("retrograde")]
        if retro:
            line += f" {_cap(_join(retro))} {'is' if len(retro) == 1 else 'are'} retrograde, so review here rather than push."
        out.append(line)

    # 3. The influences, shortest first, each with how long it lasts.
    personal = [a for a in day["aspects"] if a["type"] == "transit-natal"]
    sky = [a for a in day["aspects"] if a["type"] == "sky"]
    out.append(PARA)
    if personal:
        out.append("Now the influences moving through your own chart.")
        for a in personal:
            out.append(_influence(a, now, tz))
    for a in sky:
        out.append(_influence(a, now, tz))

    # 4. The outlook.
    out.append(PARA)
    lead = max(personal or day["aspects"], key=lambda a: a["score"]) if day["aspects"] else None
    if lead is not None:
        outlook = {
            "Tension": "The overall forecast carries some pressure, so leave room in your plans and meet the friction with patience.",
            "Flow": "The overall forecast is open and supportive, a good day to lean into what already feels easy.",
            "Fusion": "The overall forecast is concentrated, so whatever you give your attention to today grows stronger.",
        }[lead["kind"]]
        out.append(outlook)
    out.append(f"Your word for the day is {word.lower()}. Carry it with you.")
    paragraphs = " ".join(s for s in out if s).split(PARA)
    return "\n\n".join(p.strip() for p in paragraphs if p.strip())
