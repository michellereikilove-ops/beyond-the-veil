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


# --- Story voice -------------------------------------------------------------
# Kat (2026-12-18): the reading should flow as one story line that weaves each
# planet, the house it moves through, its energy and its effect on you.

# Each planet as a character in the story.
CHARACTER = {
    "sun": "the Sun, your inner light", "moon": "the Moon, keeper of your moods",
    "mercury": "Mercury, the messenger", "venus": "Venus, keeper of the heart",
    "mars": "Mars, the warrior", "jupiter": "Jupiter, the great teacher",
    "saturn": "Saturn, the patient builder", "uranus": "Uranus, the awakener",
    "neptune": "Neptune, the dreamer", "pluto": "Pluto, guardian of the depths",
    "rahu": "Rahu, the north node of hunger and destiny", "ketu": "Ketu, the south node of release",
}
SHORT = {k: v.split(",")[0] for k, v in CHARACTER.items()}

# What each planet does to the part of life it moves through.
DOES = {
    "sun": "shines its light on", "moon": "stirs feelings around",
    "mercury": "carries new thoughts and conversations into", "venus": "softens and sweetens",
    "mars": "brings heat and drive to", "jupiter": "widens and blesses",
    "saturn": "asks for patience and structure in", "uranus": "shakes loose and awakens",
    "neptune": "blurs the edges and opens the imagination around", "pluto": "works slowly and deeply beneath",
    "rahu": "stirs a restless hunger around", "ketu": "quietly loosens your grip on",
}

# How that feels from the inside: the effect.
# Kat (2026-12-18): the sky is information, not fate. Every effect is an invitation
# the listener can take up or leave; she is the director of her own story.
FEELS = {
    "sun": "You can choose to step forward and be seen here.",
    "moon": "If something rises in you here, you can stop and listen to it.",
    "mercury": "This is a good moment to speak, write and listen with intention.",
    "venus": "You can make room here for what is beautiful and what you love.",
    "mars": "There is fire available here, and you decide where to aim it.",
    "jupiter": "If you knock on a door here, it is more likely to open.",
    "saturn": "Steady effort you choose to give here can build something that lasts.",
    "uranus": "If something unexpected appears, you can use it to set yourself free.",
    "neptune": "You can lean on your intuition here, and still check the details.",
    "pluto": "You get to choose what to transform here, at your own pace.",
    "rahu": "You can follow the new pull while staying honest about what you need.",
    "ketu": "You can choose what to release here, and make room for wisdom.",
}

# The part of life each house holds, phrased for the story (either tradition).
HOUSE_LIFE = {
    1: "the way you meet the world", 2: "what you value and what sustains you",
    3: "your words, your thinking and the people close by", 4: "your home, your roots and your inner foundation",
    5: "your joy, your creativity and your play", 6: "your daily rhythm, your work and your body",
    7: "your partnerships and closest bonds", 8: "what you share, what you fear and what you transform",
    9: "your beliefs, your learning and your far horizons", 10: "your calling and how the world sees you",
    11: "your friends, your community and your hopes", 12: "your inner world, your dreams and your rest",
}

KIND_STORY = {
    "Flow": "an easy, flowing current", "Tension": "a creative pressure", "Fusion": "a powerful merging",
}
KIND_EFFECT = {
    "Flow": ["This is support you can lean into whenever you choose.", "It is an easy current; you can ride it or let it pass.",
             "If you say yes to what it offers, it will carry you.", "This one is on your side, ready when you are."],
    "Tension": ["It is energy you can shape, friction you can turn into growth.", "You choose how to meet it, and patience works better than force.",
                "Where it pinches shows you where you can grow.", "The pressure is real, and your response is yours to choose."],
    "Fusion": ["Two energies blend into one strong resource you can direct.", "It is concentrated power, and you decide where it goes.",
               "It lands close to you, so you can put it to good use."],
}
MOVE_VERB = ["moving through", "traveling through", "standing in", "passing through", "resting in", "walking through"]
KEY_OPENERS = ["The strongest thread today", "Alongside it", "There is also", "Woven through this", "And finally"]


def _house_phrase(n: int, tradition: str) -> str:
    """'your tenth house, Career, the house of your calling ...' (Vedic keeps the Sanskrit name)."""
    name = house_table(tradition)[n][0].split("·")[0].strip()
    return f"your {ORDINAL[n]} house, {name}, the house of {HOUSE_LIFE[n]}"


def _key_aspect(a: dict, i: int, now: datetime, tz: ZoneInfo) -> str:
    opener = KEY_OPENERS[min(i, len(KEY_OPENERS) - 1)]
    lasts = _until(a, now, tz)
    if a["type"] == "sky":
        body = (f"{SHORT[a['transit']]} {L.ASPECT_VERB[a['aspect']]} {SHORT[a['target']]} in the wider sky, "
                f"{KIND_STORY[a['kind']]} of {L.TRANSIT_GIFT[a['transit']]} and {L.TRANSIT_GIFT[a['target']]} "
                f"that everyone feels, {lasts}.")
    else:
        body = (f"{SHORT[a['transit']]} {L.ASPECT_VERB[a['aspect']]} {L.NATAL_POINT[a['target']]}, "
                f"{KIND_STORY[a['kind']]} of {L.TRANSIT_GIFT[a['transit']]} that lasts {lasts.removeprefix('for ')}.")
        body = body.replace("lasts until", "lasts until").replace("lasts through", "lasts through")
    if opener == "The strongest thread today":
        text = f"{opener} runs here: {body}"
    elif opener == "There is also":
        text = f"{opener} this: {body}"
    else:
        text = f"{opener}, {body}"
    effects = KIND_EFFECT[a["kind"]]
    return f"{text} {effects[i % len(effects)]}"


def _minor(a: dict, now: datetime, tz: ZoneInfo) -> str:
    who = SHORT[a["transit"]]
    other = SHORT[a["target"]] if a["type"] == "sky" else L.NATAL_POINT[a["target"]]
    return f"{who} {L.ASPECT_VERB[a['aspect']]} {other} {_until(a, now, tz)}"


def _alignment(aspects: list[dict], now: datetime, tz: ZoneInfo) -> str:
    """One sentence: the most beneficial alignment, and how to flow with it."""
    flow = [a for a in aspects if a["kind"] == "Flow"] or [a for a in aspects if a["kind"] == "Fusion"]
    if flow:
        a = max(flow, key=lambda x: x["score"])
        other = L.NATAL_POINT.get(a["target"]) if a["type"] != "sky" else SHORT.get(a["target"], "")
        return (f"Your most beneficial alignment today is {SHORT[a['transit']]} {ASPECT_GERUND[a['aspect']]} "
                f"{other}, so if you choose, flow with ease by {ALIGN_ACTION[a['transit']]}, use the natural rhythm "
                f"of the day, and remember that you are the one writing this story.")
    if aspects:
        a = max(aspects, key=lambda x: x["score"])
        return (f"Your most beneficial alignment today is to move gently with {SHORT[a['transit']]}, "
                f"{ALIGN_ACTION[a['transit']]} without forcing, and remember that you are the one writing this story.")
    return "Your most beneficial alignment today is to rest in the natural rhythm of the day, knowing you are the one writing this story."


def weather_story(day: dict, word: str) -> str:
    """The same pattern every day (Kat, 2026-12-18), told as one flowing story:
    Sun and Moon; the planets through your houses, closest to outer; five key
    aspects and how long each lasts; the minor aspects; one closing sentence on
    the day's most beneficial alignment. No digits: houses are spoken as words."""
    tradition = day["tradition"]
    tz = ZoneInfo(day["display_tz"])
    now = datetime.fromisoformat(day["when_utc"]).astimezone(tz)
    moon = day["moon"]
    planets = {p["key"]: p for p in day["planets"]}
    out: list[str] = []

    # 1. Sun and Moon: the scene.
    sun, m = planets["sun"], planets["moon"]
    tone = L.SIGN_TONE.get(moon["sign"], "").split(",")[0].strip() or "changeable"
    out.append(f"Here is the sky you get to work with this {day['weekday']}. Think of it as the light and weather "
               f"on your stage; you are the one directing the scene.")
    out.append(f"The Sun is in {_sign(sun)}, shining through {_house_phrase(sun['house_number'], tradition)}, "
               f"so this is where you can choose to let your light go today.")
    nak = f", moving through the nakshatra {moon['nakshatra']['name']}," if "nakshatra" in moon else ""
    out.append(f"The Moon is in {moon['sign']}{nak} under {MOON_PHASE_WEATHER.get(moon['phase'], 'a changing sky')}, "
               f"offering feelings that run {tone}. She passes through {_house_phrase(m['house_number'], tradition)}, "
               f"so this is where your feelings are most ready to guide you, if you let them.")
    if moon.get("void_of_course", {}).get("now"):
        out.append("For now the Moon is void of course, a pause you can use for rest and finishing rather than starting.")

    # 2. The planets through your houses, closest to outer, as one journey.
    out.append(PARA)
    out.append("Now the planets through your houses, from the closest out, each one a resource you can call on.")
    seen: dict[int, str] = {}
    order = [k for k in PLANET_ORDER if k in planets]
    for i, key in enumerate(order):
        p = planets[key]
        n = p["house_number"]
        name = CHARACTER[key]
        if n in seen:
            line = (f"{_cap(name)}, is in {_sign(p)}, joining {seen[n]} in {spoken_house(n, tradition)}, "
                    f"where it {DOES[key]} {HOUSE_LIFE[n]} too.")
        else:
            lead = "" if i == 0 else ("Further out, " if key in ("uranus", "rahu") else "")
            verb = MOVE_VERB[i % len(MOVE_VERB)]
            line = (f"{lead}{name if lead else _cap(name)}, is in {_sign(p)}, {verb} {spoken_house(n, tradition)}, "
                    f"where it {DOES[key]} {HOUSE_LIFE[n]}.")
        if p.get("retrograde"):
            line += " It is moving backward for now, which makes this a good time to revisit and review here rather than push ahead."
        else:
            line += f" {FEELS[key]}"
        out.append(line)
        seen.setdefault(n, SHORT[key])

    # 3. Five key aspects, strongest first, each with how long it lasts.
    ranked = sorted(day.get("all_aspects") or day["aspects"], key=lambda a: -a["score"])
    personal = [a for a in ranked if a["type"] == "transit-natal"]
    key_aspects = personal[:KEY_ASPECTS]
    if len(key_aspects) < KEY_ASPECTS:
        key_aspects += [a for a in ranked if a["type"] == "sky"][:KEY_ASPECTS - len(key_aspects)]
    out.append(PARA)
    if key_aspects:
        out.append("Here are today's key aspects, the currents you can work with, and how long each one is available.")
        for i, a in enumerate(key_aspects):
            out.append(_key_aspect(a, i, now, tz))

    # 4. Minor aspects: the quieter currents.
    chosen = {id(a) for a in key_aspects}
    minor = [a for a in ranked if id(a) not in chosen][:MINOR_ASPECTS]
    if minor:
        out.append(PARA)
        out.append(f"Underneath it all, quieter currents are there if you want them: {_join([_minor(a, now, tz) for a in minor])}.")

    # 5. One closing sentence: the most beneficial alignment.
    out.append(PARA)
    out.append(_alignment(key_aspects, now, tz))
    paragraphs = " ".join(s for s in out if s).split(PARA)
    text = "\n\n".join(p.strip() for p in paragraphs if p.strip())
    return text[0].upper() + text[1:]


def _sign(p: dict) -> str:
    # pos looks like "12°34' Sagittarius" (plus " ℞"); keep only the sign word.
    words = [w for w in p["pos"].replace("℞", "").split() if w.isalpha()]
    return words[-1] if words else ""


def weather_summary(day: dict) -> str:
    """Today's energy: a short opening that sets the theme before the story."""
    tz = ZoneInfo(day["display_tz"])
    now = datetime.fromisoformat(day["when_utc"]).astimezone(tz)
    moon = day["moon"]
    planets = {p["key"]: p for p in day["planets"]}
    personal = sorted([a for a in day["aspects"] if a["type"] == "transit-natal"] or day["aspects"], key=lambda a: -a["score"])
    tone = L.SIGN_TONE.get(moon["sign"], "").split(",")[0].strip() or "changeable"
    m = planets["moon"]
    phase = moon["phase"] if "Moon" in moon["phase"] else f"{moon['phase']} Moon"
    parts = [f"{day['weekday']} opens under a {phase} in {moon['sign']}, offering {tone} feelings "
             f"and an invitation toward {HOUSE_LIFE[m['house_number']]}."]
    if personal:
        a = personal[0]
        target = L.NATAL_POINT.get(a["target"]) if a["type"] != "sky" else SHORT.get(a["target"], "")
        parts.append(f"The main current you can work with is {SHORT[a['transit']]} {ASPECT_GERUND[a['aspect']]} {target}, "
                     f"{KIND_STORY[a['kind']]} of {L.TRANSIT_GIFT[a['transit']]} {_until(a, now, tz)}.")
    if len(personal) > 1:
        b = personal[1]
        target = L.NATAL_POINT.get(b["target"]) if b["type"] != "sky" else SHORT.get(b["target"], "")
        parts.append(f"Beside it, {SHORT[b['transit']]} {L.ASPECT_VERB[b['aspect']]} {target}, offering {L.TRANSIT_GIFT[b['transit']]}.")
    parts.append("This is the sky you get to work with; how you use it is up to you.")
    return " ".join(parts)
