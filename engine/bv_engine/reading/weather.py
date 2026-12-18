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

# Kat (2026-12-18): after the Sun and Moon, planets are read closest to outer.
PLANET_ORDER = ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto", "rahu", "ketu"]

KEY_ASPECTS = 5      # "five key aspects and length of influence"
MINOR_ASPECTS = 3    # then a short pass over the lighter influences

ASPECT_GERUND = {
    "conjunction": "joining", "opposition": "standing across from", "square": "pressing on",
    "trine": "flowing easily toward", "sextile": "opening a door to",
}

# Closing line: the day's most beneficial alignment, one sentence.
ALIGN_ACTION = {
    "sun": "showing up as yourself", "moon": "honoring what you feel", "mercury": "saying what is true and listening well",
    "venus": "choosing what you love", "mars": "putting your energy into one clear step",
    "jupiter": "saying yes to what opens", "saturn": "building something slowly and well",
    "uranus": "trying the new way", "neptune": "making room for rest and imagination",
    "pluto": "letting go of what is finished", "rahu": "following the new pull with care",
    "ketu": "trusting your inner knowing",
}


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


def _planet_line(p: dict, tradition: str) -> str:
    voice = _cap(L.TRANSIT_VOICE.get(p["key"], p["name"]))
    n = p["house_number"]
    line = (f"{voice} is in {_sign(p)}, in {spoken_house(n, tradition)}, "
            f"bringing {L.TRANSIT_GIFT[p['key']]} to {_areas(house_table(tradition)[n][1])}.")
    if p.get("retrograde"):
        line += f" {voice} is retrograde, so review here rather than push."
    return line


def _sign(p: dict) -> str:
    # pos looks like "12°34' Sagittarius" (plus " ℞"); keep only the sign word.
    words = [w for w in p["pos"].replace("℞", "").split() if w.isalpha()]
    return words[-1] if words else ""


def _minor(a: dict, now: datetime, tz: ZoneInfo) -> str:
    who = L.TRANSIT_VOICE[a["transit"]]
    other = L.TRANSIT_VOICE[a["target"]] if a["type"] == "sky" else L.NATAL_POINT[a["target"]]
    return f"{who} {L.ASPECT_VERB[a['aspect']]} {other} {_until(a, now, tz)}"


def _alignment(aspects: list[dict], now: datetime, tz: ZoneInfo) -> str:
    """One sentence: the most beneficial alignment, and how to flow with it."""
    flow = [a for a in aspects if a["kind"] == "Flow"] or [a for a in aspects if a["kind"] == "Fusion"]
    if flow:
        a = max(flow, key=lambda x: x["score"])
        who = L.TRANSIT_VOICE[a["transit"]]
        return (f"Your most beneficial alignment today is {who} {ASPECT_GERUND[a['aspect']]} "
                f"{L.NATAL_POINT.get(a['target'], L.TRANSIT_VOICE.get(a['target'], ''))}, so flow with ease by "
                f"{ALIGN_ACTION[a['transit']]}, and let the natural rhythm of the day carry you.")
    if aspects:
        a = max(aspects, key=lambda x: x["score"])
        return (f"Your most beneficial alignment today is to move gently with {L.TRANSIT_VOICE[a['transit']]}, "
                f"{ALIGN_ACTION[a['transit']]} without forcing, and let the natural rhythm of the day carry you.")
    return "Your most beneficial alignment today is simply to rest in the natural rhythm of the day and let it carry you."


def weather_story(day: dict, word: str) -> str:
    """The same pattern every day (Kat, 2026-12-18):
    Sun and Moon; houses and planets, closest planet to outer; five key aspects and
    how long each lasts; minor aspects; one closing sentence on the day's most
    beneficial alignment."""
    tradition = day["tradition"]
    tz = ZoneInfo(day["display_tz"])
    now = datetime.fromisoformat(day["when_utc"]).astimezone(tz)
    moon = day["moon"]
    planets = {p["key"]: p for p in day["planets"]}
    out: list[str] = []

    # 1. Sun and Moon.
    out.append(f"Here is your astrology weather for {day['weekday']}.")
    sun = planets["sun"]
    out.append(f"The Sun is in {_sign(sun)}, lighting {spoken_house(sun['house_number'], tradition)}, "
               f"so your focus turns to {_areas(sun['meaning'])}.")
    tone = L.SIGN_TONE.get(moon["sign"], "").split(",")[0].strip()
    out.append(f"The Moon is in {moon['sign']}, so the emotional climate runs {tone or 'changeable'}, "
               f"under {MOON_PHASE_WEATHER.get(moon['phase'], 'a changing sky')}.")
    if "nakshatra" in moon:
        out.append(f"It moves through the nakshatra {moon['nakshatra']['name']}, ruled by {moon['nakshatra']['lord']}.")
    m = planets["moon"]
    out.append(f"It passes through {spoken_house(m['house_number'], tradition)}, so feelings gather around "
               f"{_areas(m['meaning'])}.")
    if moon.get("void_of_course", {}).get("now"):
        out.append("The Moon is void of course for now, a pause in the weather: good for rest and finishing, not for starting.")

    # 2. Houses and planets, closest planet to outer.
    out.append(PARA)
    out.append("Now the planets through your houses, from the closest out.")
    for key in PLANET_ORDER:
        if key in planets:
            out.append(_planet_line(planets[key], tradition))

    # 3. Five key aspects, strongest first, each with how long it lasts.
    ranked = sorted(day.get("all_aspects") or day["aspects"], key=lambda a: -a["score"])
    personal = [a for a in ranked if a["type"] == "transit-natal"]
    key = personal[:KEY_ASPECTS]
    if len(key) < KEY_ASPECTS:
        key += [a for a in ranked if a["type"] == "sky"][:KEY_ASPECTS - len(key)]
    out.append(PARA)
    if key:
        out.append("Here are today's key aspects, and how long each one lasts.")
        for a in key:
            out.append(_influence(a, now, tz))

    # 4. Minor aspects: lighter influences, one short pass.
    chosen = {id(a) for a in key}
    minor = [a for a in ranked if id(a) not in chosen][:MINOR_ASPECTS]
    if minor:
        out.append(PARA)
        out.append(f"In the background, lighter influences: {_join([_minor(a, now, tz) for a in minor])}.")

    # 5. One closing sentence: the most beneficial alignment.
    out.append(PARA)
    out.append(_alignment(key, now, tz))
    paragraphs = " ".join(s for s in out if s).split(PARA)
    return "\n\n".join(p.strip() for p in paragraphs if p.strip())
