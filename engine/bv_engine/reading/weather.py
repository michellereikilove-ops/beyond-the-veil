"""The Story of today as an astrology weather report.

Kat (2026-12-18): the "story" is the astrology "weather": a reading of the houses,
the planets and the influences, told so it can be narrated aloud. Like the rest of
the Story it carries no digits, degrees or orbs, so houses are spoken as ordinals
("your tenth house of career") and timings as words ("until Saturday").

Kat (2026-12-19): the first version read choppy, with back-to-back sentences that
said the same thing. The structure stays; STORY_CRAFT below adds how the story
should make the listener feel, the way a poem moves, and the writing rules that
get it there. The template writer follows it and Claude is given it word for word.
"""
from __future__ import annotations

import hashlib
from datetime import datetime
from zoneinfo import ZoneInfo

from . import language as L
from ..houses import house_table

# The feeling arc and craft rules for the Story. Shared with Claude's prompt.
STORY_CRAFT = """HOW THE STORY SHOULD FEEL. Write it the way a poem moves: the structure is the
skeleton, the feeling is the breath. Each part has a job for the listener's body and heart:
(1) ARRIVE, the Sun and the Moon. The listener settles, breathes out and feels held. Slow,
sensory, present tense. One image of the day's light or weather, then the Sun's house and the
Moon's mood, ending on one gentle thing to notice.
(2) WANDER, the planets through the houses. Curiosity, like walking slowly through the rooms of
her own life and finding who is visiting each one. Each planet is a character with a want and its
own way of moving (Mercury walks and wants to be heard, Venus lingers and wants closeness, Neptune
drifts and wants to dissolve edges). Every planet and every aspect that matters today is covered;
minor aspects only when they are present. One sentence for where it is and what it
touches, then, only when it adds something, a short line on how that energy feels. When two
planets share a house, the second one joins the first rather than repeating the house's meaning.
(3) RECOGNIZE, the five key aspects. The "oh, that's me" moment. These are threads that tie the
rooms together; let each one lean on the last (in the same easy key, or as a counterweight).
Tension is a stretch she can shape, never a threat. Say how long each one lasts in words.
(4) SOFTEN, the minor aspects. Lightness, a whisper underneath, one or two sentences.
(5) LAND, the closing sentence. A calm, empowered exhale: the day's most beneficial alignment and
how to flow with ease in its natural rhythm.
CRAFT RULES. Say each thing once: never two sentences in a row that mean the same thing, never the
house's name and its meaning repeated in one breath, and never restate the Today's summary (a brief
callback such as "the current we began with" is fine). Agency lives in the verbs, so offer at most
one explicit invitation ("you can", "if you choose") per paragraph instead of after every sentence.
Vary rhythm: mostly medium sentences, the odd short one to let a line land, no two sentences in a
row opening the same way. Write for the ear: avoid chains of commas and stacked labels like
"Mercury, the messenger, is in Sagittarius, moving through your tenth house, Career, the house
of...". Bridge each paragraph into the next with a feeling rather than a fresh fact, so it reads as one
journey. Concrete, sensory images
over abstractions, at most one image per planet. Warm, unhurried, never preachy."""

ORDINAL = {
    1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth",
    7: "seventh", 8: "eighth", 9: "ninth", 10: "tenth", 11: "eleventh", 12: "twelfth",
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

# One word for what each body brings, for weaving two currents into one line.
ESSENCE = {
    "sun": "purpose", "moon": "feeling", "mercury": "clear words", "venus": "tenderness", "mars": "courage",
    "jupiter": "faith", "saturn": "patience", "uranus": "freedom", "neptune": "dreaming", "pluto": "renewal",
    "rahu": "new hunger", "ketu": "release",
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


def _seed(*parts) -> int:
    return int(hashlib.sha256("|".join(map(str, parts)).encode()).hexdigest(), 16)


def _pick(options: list, *seed):
    return options[_seed(*seed) % len(options)]


def house_words(n: int, tradition: str) -> str:
    """'your tenth house of career', or in Vedic 'your tenth house, Karma, the house of career'."""
    name = house_table(tradition)[n][0]
    if "·" in name:
        sanskrit, english = (s.strip() for s in name.split("·"))
        return f"your {ORDINAL[n]} house, {sanskrit}, the house of {english.lower()}"
    return f"your {ORDINAL[n]} house of {name.lower()}"


def _tone(sign: str) -> str:
    """'bold, quick' -> 'bold and quick'."""
    return _join([t.strip() for t in L.SIGN_TONE.get(sign, "changeable").split(",")])


def _join(items: list[str]) -> str:
    if len(items) <= 1:
        return "".join(items)
    return ", ".join(items[:-1]) + " and " + items[-1]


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


# --- 1. ARRIVE: the Sun and the Moon -----------------------------------------

# One image of the day's air, from the element of the Moon's sign.
ARRIVAL = {
    "fire": ["There is a spark in the air today.", "There is a little heat in the light today."],
    "earth": ["The ground feels close today, steady under your feet.", "Everything moves a little slower and more solid today."],
    "air": ["The air is moving today, light and full of voices.", "There is a breeze running through the day."],
    "water": ["The tide is in today, and everything feels a little deeper.", "The day comes in soft, like water."],
}

MOON_PHASE_FEEL = {
    "New Moon": "a dark New Moon, made for planting seeds in private",
    "Waxing Crescent": "a thin new crescent, still gathering its light",
    "First Quarter": "a half-lit First Quarter Moon, leaning toward action",
    "Waxing Gibbous": "a swelling Moon, almost full",
    "Full Moon": "a bright Full Moon that lets everything show",
    "Waning Gibbous": "a generous waning Moon, made for sharing what you know",
    "Last Quarter": "a half-lit Last Quarter Moon, made for clearing and sorting",
    "Waning Crescent": "a thin waning Moon, quiet and made for rest",
}

# The gentle thing to notice, from the house the Moon moves through.
MOON_NOTICE = {
    1: "how you want to show up", 2: "what feels truly worth your energy", 3: "which words come easily",
    4: "what makes you feel at home", 5: "what delights you", 6: "what your body is asking for",
    7: "who you want close", 8: "what you are ready to let change", 9: "what is calling you further",
    10: "what you want to be known for", 11: "who feels like your people", 12: "what rises when you are quiet",
}


def _arrive(day: dict, planets: dict, tradition: str) -> list[str]:
    sun, m, moon = planets["sun"], planets["moon"], day["moon"]
    seed = (day["local_date"], tradition)
    tone = _tone(moon["sign"])
    out = [
        f"Take a breath, and let this {day['weekday']} arrive.",
        _pick(ARRIVAL[L.ELEMENT_OF_SIGN[moon["sign"]]], *seed),
        f"The Sun is in {_sign(sun)}, warming {house_words(sun['house_number'], tradition)}, "
        f"so the light today falls on {HOUSE_LIFE[sun['house_number']]}.",
    ]
    nak = f", in the nakshatra {moon['nakshatra']['name']}" if "nakshatra" in moon else ""
    phase = MOON_PHASE_FEEL.get(moon["phase"], "a changing Moon")
    out.append(f"Above it rides {phase}. She is in {moon['sign']}{nak}, and her mood runs {tone}.")
    out.append(f"As she crosses {house_words(m['house_number'], tradition)}, simply notice "
               f"{MOON_NOTICE[m['house_number']]}.")
    if moon.get("void_of_course", {}).get("now"):
        out.append("For now the Moon is void of course, a pause that suits finishing and resting more than starting.")
    return out


# --- 2. WANDER: the planets through the houses --------------------------------

# Each planet as a character with its own way of moving.
CHARACTER = {
    "mercury": ("Mercury the messenger", "walks through"),
    "venus": ("Venus, keeper of the heart,", "lingers in"),
    "mars": ("Mars the warrior", "strides through"),
    "jupiter": ("Jupiter the great teacher", "sits wide in"),
    "saturn": ("Saturn the patient builder", "settles into"),
    "uranus": ("Uranus the awakener", "crackles through"),
    "neptune": ("Neptune the dreamer", "drifts through"),
    "pluto": ("Pluto, guardian of the depths,", "moves slowly through"),
    "rahu": ("Rahu, the hungry north node,", "pulls through"),
    "ketu": ("Ketu, the south node of release,", "slips through"),
}
SHORT = {
    "sun": "the Sun", "moon": "the Moon", "mercury": "Mercury", "venus": "Venus", "mars": "Mars",
    "jupiter": "Jupiter", "saturn": "Saturn", "uranus": "Uranus", "neptune": "Neptune", "pluto": "Pluto",
    "rahu": "Rahu", "ketu": "Ketu",
}

# What each planet does to the part of life it touches (takes an object).
DOES = {
    "mercury": "carrying fresh thoughts and conversations into", "venus": "softening and sweetening",
    "mars": "bringing heat and drive to", "jupiter": "widening and blessing",
    "saturn": "asking for patience and good structure in", "uranus": "shaking loose and waking up",
    "neptune": "blurring the edges of", "pluto": "working deep beneath",
    "rahu": "stirring a restless hunger around", "ketu": "quietly loosening your grip on",
}

# How the energy feels, short, so it lands after the longer sentence. Energy, not fate.
FEELS = {
    "mercury": "Ideas travel fast in that room.",
    "venus": "Closeness can feel like medicine.",
    "mars": "The fire is real, and it is waiting for a direction.",
    "jupiter": "Doors in this part of life open a little wider.",
    "saturn": "Slow, honest work turns into something solid.",
    "uranus": "Small surprises carry a lot of freedom.",
    "neptune": "Your intuition speaks softly, and clearly.",
    "pluto": "Whatever changes here changes from the root.",
    "rahu": "Something new keeps tugging at your sleeve.",
    "ketu": "Letting go weighs less than holding on.",
}

RETRO = [
    "Turning back for now, it asks you to revisit this room rather than rush it.",
    "It is moving backward for the moment, which favors a second look before a next step.",
    "It is retrograde, so reviewing and returning serve better than pushing ahead.",
]

WANDER_OPEN = [
    "From there, walk slowly outward through the rooms of your chart, from the closest planet to the farthest.",
    "Now let the view widen, room by room, from the closest planet out to the farthest.",
]
WANDER_CLOSE = [
    "Each of these is a resource rather than a rule, and you get to choose which one you call on.",
    "None of them decides your day; each is simply there for you to call on if you choose.",
]


def _wander(day: dict, planets: dict, tradition: str) -> list[str]:
    seed = (day["local_date"], tradition)
    out = [_pick(WANDER_OPEN, *seed)]
    # The Sun and Moon already lit their houses, so a planet there joins them.
    seen: dict[int, str] = {planets["sun"]["house_number"]: "the Sun"}
    seen.setdefault(planets["moon"]["house_number"], "the Moon")
    retro_i = 0
    for key in [k for k in PLANET_ORDER if k in planets]:
        p = planets[key]
        n = p["house_number"]
        who, moves = CHARACTER[key]
        if n in seen:
            line = (f"{who} joins {seen[n]} in your {ORDINAL[n]} house, in {_sign(p)}, "
                    f"{DOES[key]} that same ground.")
        else:
            line = (f"{who} {moves} {_sign(p)} and {house_words(n, tradition)}, "
                    f"{DOES[key]} {HOUSE_LIFE[n]}.")
        out.append(line)
        if p.get("retrograde"):
            out.append(RETRO[(_seed(*seed) + retro_i) % len(RETRO)])
            retro_i += 1
        else:
            out.append(FEELS[key])
        seen.setdefault(n, SHORT[key])
    out.append(_pick(WANDER_CLOSE, *seed))
    return out


# --- 3. RECOGNIZE: the five key aspects ----------------------------------------

THREADS_OPEN = [
    "Now to the threads that tie these rooms together.",
    "Running between the rooms are a few threads worth following.",
]

KIND_LINE = {
    "Flow": ["Lean on it whenever you like.", "Think of it as a tailwind.", "It asks for nothing but a yes.",
             "Let it carry some of the weight."],
    "Tension": ["Where it pinches, there is room to grow.", "Patience meets it better than force.",
                "It is friction you can shape into something useful.", "Treat it as a stretch, not a wall."],
    "Fusion": ["Two energies become one strong resource.", "It is concentrated, so aim it with care.",
               "It lands close, ready to be put to use."],
}


def _target(a: dict) -> str:
    return SHORT.get(a["target"], a["target"]) if a["type"] == "sky" else L.NATAL_POINT[a["target"]]


SAME_KEY = {
    "Flow": ["In the same easy key, ", "More support comes as "],
    "Tension": ["Another stretch sits beside it: ", "There is one more pull to work with: "],
    "Fusion": ["Another meeting follows, as ", "There is one more meeting, too: "],
}


def _bridge(i: int, a: dict, prev: dict | None, run: int) -> str:
    if i == 0:
        return ""
    if i == KEY_ASPECTS - 1:
        return "And last among the five, "
    if prev and prev["kind"] == a["kind"]:
        options = SAME_KEY[a["kind"]]
        return options[min(run, len(options) - 1)]
    if a["kind"] == "Flow":
        return "To balance that, "
    if a["kind"] == "Tension":
        return "Against that ease, " if prev and prev["kind"] == "Flow" else "Meanwhile, "
    return "Closer to home, "


def _key_aspects(key: list[dict], headline: dict | None, seed: tuple, now: datetime, tz: ZoneInfo) -> list[str]:
    out = [_pick(THREADS_OPEN, *seed)]
    used: set[str] = set()
    prev = None
    run = 0  # how many threads in a row have shared the same kind
    for i, a in enumerate(key):
        run = run + 1 if prev and prev["kind"] == a["kind"] else 0
        who, gift, lasts = SHORT[a["transit"]], L.TRANSIT_GIFT[a["transit"]], _until(a, now, tz)
        sky = " in the wider sky, felt by everyone" if a["type"] == "sky" else ""
        if i == 0 and headline is a:
            body = (f"The strongest is the one the day began with: {who} {L.ASPECT_VERB[a['aspect']]} "
                    f"{_target(a)}{sky}, and it stays with you {lasts}.")
        else:
            lead = "The strongest is this: " if i == 0 else _bridge(i, a, prev, run - 1)
            if prev and prev["transit"] == a["transit"]:
                # The same planet again: name it lightly, don't repeat what it brings.
                sentence = f"{who} also {L.ASPECT_VERB[a['aspect']]} {_target(a)}{sky} {lasts}."
            else:
                sentence = f"{who} {L.ASPECT_VERB[a['aspect']]} {_target(a)}{sky}, bringing {gift} {lasts}."
            body = lead + sentence
        body = _cap(body)
        options = [o for o in KIND_LINE[a["kind"]] if o not in used]
        line = _pick(options or KIND_LINE[a["kind"]], *seed, i)
        used.add(line)
        out.append(body)
        # The odd thread is left without a comment, so the rhythm breathes.
        if i != 2:
            out.append(line)
        prev = a
    return out


# --- 4. SOFTEN: the minor aspects ---------------------------------------------

def _soften(minor: list[dict], now: datetime, tz: ZoneInfo) -> str:
    by_who: dict[str, list[str]] = {}
    last_verb: dict[str, str] = {}
    for a in minor:
        verb = L.ASPECT_VERB[a["aspect"]]
        # "flows easily toward X and toward Y", not the same verb twice.
        shown = verb.split()[-1] if last_verb.get(a["transit"]) == verb and len(verb.split()) > 1 else verb
        last_verb[a["transit"]] = verb
        by_who.setdefault(a["transit"], []).append(f"{shown} {_target(a)} {_until(a, now, tz)}")
    parts = [f"{SHORT[w]} {_join(acts)}" for w, acts in by_who.items()]
    joined = parts[0] if len(parts) == 1 else ", while ".join(parts) if len(parts) == 2 else "; ".join(parts[:-1]) + "; and " + parts[-1]
    return f"Underneath it all, lighter currents hum along: {joined}."


# --- 5. LAND: one closing sentence --------------------------------------------

def _land(key: list[dict], headline: dict | None) -> str:
    """One sentence: the most beneficial alignment, and how to flow with it."""
    flow = [a for a in key if a["kind"] == "Flow"] or [a for a in key if a["kind"] == "Fusion"]
    if flow:
        a = max(flow, key=lambda x: x["score"])
        if a is headline or a is (key[0] if key else None):
            named = f"that {L.TRANSIT_GIFT[a['transit']]} from {SHORT[a['transit']]}"
        else:
            named = f"{SHORT[a['transit']]} {ASPECT_GERUND[a['aspect']]} {_target(a)}"
        return (f"Your most beneficial alignment today is {named}, so flow with ease by "
                f"{ALIGN_ACTION[a['transit']]}, and let the day keep its own natural rhythm.")
    if key:
        a = max(key, key=lambda x: x["score"])
        return (f"Your most beneficial alignment today is to move gently with {SHORT[a['transit']]}, "
                f"{ALIGN_ACTION[a['transit']]} without forcing, in the day's own natural rhythm.")
    return "Your most beneficial alignment today is simply to rest in the natural rhythm of the day and flow with ease."


def _ranked(day: dict) -> list[dict]:
    return sorted(day.get("all_aspects") or day["aspects"], key=lambda a: -a["score"])


def _headline(day: dict) -> dict | None:
    """The main current named in Today's summary (strongest personal aspect)."""
    personal = [a for a in _ranked(day) if a["type"] == "transit-natal"]
    return (personal or _ranked(day) or [None])[0]


def weather_story(day: dict, word: str) -> str:
    """The same pattern every day (Kat, 2026-12-18), told as one flowing story:
    Sun and Moon; the planets through your houses, closest to outer; five key
    aspects and how long each lasts; the minor aspects; one closing sentence on
    the day's most beneficial alignment. No digits: houses are spoken as words.
    How each part should feel follows STORY_CRAFT (Kat, 2026-12-19)."""
    tradition = day["tradition"]
    tz = ZoneInfo(day["display_tz"])
    now = datetime.fromisoformat(day["when_utc"]).astimezone(tz)
    planets = {p["key"]: p for p in day["planets"]}
    seed = (day["local_date"], tradition)

    ranked = _ranked(day)
    personal = [a for a in ranked if a["type"] == "transit-natal"]
    key = personal[:KEY_ASPECTS]
    if len(key) < KEY_ASPECTS:
        key += [a for a in ranked if a["type"] == "sky"][:KEY_ASPECTS - len(key)]
    headline = _headline(day)
    chosen = {id(a) for a in key}
    minor = [a for a in ranked if id(a) not in chosen][:MINOR_ASPECTS]

    paragraphs = [_arrive(day, planets, tradition), _wander(day, planets, tradition)]
    if key:
        paragraphs.append(_key_aspects(key, headline, seed, now, tz))
    if minor:
        paragraphs.append([_soften(minor, now, tz)])
    paragraphs.append([_land(key, headline)])
    text = "\n\n".join(" ".join(s for s in p if s) for p in paragraphs)
    return text[0].upper() + text[1:]


def _sign(p: dict) -> str:
    # pos looks like "12°34' Sagittarius" (plus " ℞"); keep only the sign word.
    words = [w for w in p["pos"].replace("℞", "").split() if w.isalpha()]
    return words[-1] if words else ""


SUMMARY_CLOSE = [
    "The sky offers the weather; how you walk through it is yours.",
    "None of this is fixed. It is simply the light you get to work with.",
    "Take what serves you, and leave the rest to the sky.",
]


def weather_summary(day: dict) -> str:
    """Today's energy: a short opening that sets the theme before the story.
    It names the mood and the main current once, then weaves them into a theme;
    the Story calls back to it rather than repeating it."""
    tz = ZoneInfo(day["display_tz"])
    now = datetime.fromisoformat(day["when_utc"]).astimezone(tz)
    moon = day["moon"]
    planets = {p["key"]: p for p in day["planets"]}
    tone = _tone(moon["sign"])
    m = planets["moon"]
    phase = moon["phase"] if "Moon" in moon["phase"] else f"{moon['phase']} Moon"
    parts = [f"{day['weekday']} opens under a {phase} in {moon['sign']}, {tone}, "
             f"turning your attention toward {HOUSE_LIFE[m['house_number']]}."]
    personal = [a for a in _ranked(day) if a["type"] == "transit-natal"] or _ranked(day)
    if personal:
        a = personal[0]
        parts.append(f"The day's deepest current is {SHORT[a['transit']]} {ASPECT_GERUND[a['aspect']]} {_target(a)}, "
                     f"bringing {L.TRANSIT_GIFT[a['transit']]} {_until(a, now, tz)}.")
        other = next((b for b in personal[1:] if b["transit"] != a["transit"]), None)
        if other:
            ea, eb = ESSENCE[a["transit"]], ESSENCE[other["transit"]]
            if a["kind"] == other["kind"] == "Flow":
                mood = "and both come easily"
            elif "Tension" in (a["kind"], other["kind"]) and "Flow" in (a["kind"], other["kind"]):
                mood = "ease and stretch side by side"
            elif a["kind"] == other["kind"] == "Tension":
                mood = "a day for growing on purpose"
            else:
                mood = "a day where things gather and meet"
            parts.append(f"With {SHORT[other['transit']]} close behind, it weaves {ea} with {eb}, {mood}.")
    parts.append(_pick(SUMMARY_CLOSE, day["local_date"], day["tradition"]))
    return " ".join(parts)
