"""Turns computed transits into Kat's daily reading.

Pipeline (from the foundation plan): compute -> score in code -> write -> check
facts in code -> deliver. The writer is Claude when an API credential is set;
otherwise a built-in template writes the same sections so the app always works.
"""
from __future__ import annotations

import hashlib
import json
import logging
import os
import re
from pathlib import Path

from pydantic import BaseModel, Field

from . import language as L
from .weather import STORY_CRAFT, weather_story, weather_summary

log = logging.getLogger(__name__)

QUOTES = json.loads((Path(__file__).parent / "quotes.json").read_text())["quotes"]
QUOTES_BY_ID = {q["id"]: q for q in QUOTES}

MODEL = os.environ.get("BV_MODEL", "claude-opus-5-5")

# ---------------------------------------------------------------------------
# Shapes


class AspectNote(BaseModel):
    title: str = Field(description="The aspect title exactly as given in the facts")
    note: str = Field(description="One or two short sentences on what this means for her, no numbers")


class Practice(BaseModel):
    crystal: str
    crystal_why: str
    color: str
    color_hex: str = Field(description="A hex color like #8a3b2e")
    color_why: str
    breath_title: str = Field(description="e.g. 'Breath · 4 minutes'")
    breath: str
    small_act: str


class WrittenReading(BaseModel):
    word: str = Field(description="ONE capitalized word embodying the day's energy for this natal chart")
    quote_id: str = Field(description="id of one quote from the supplied quote library")
    todays: str = Field(description="Executive summary paragraph connecting the elements")
    contemplation: str = Field(description="One short question for contemplation of Self")
    story: str = Field(description="Story version of the recap, for narration aloud")
    aspect_notes: list[AspectNote]
    practice: Practice


# ---------------------------------------------------------------------------
# Fact checks (run on every reading, Claude or template)

DISCLAIMER_RE = re.compile(r"entertainment|not (?:a substitute|professional|medical|financial) advice|for fun only", re.I)
NUMBER_RE = re.compile(r"\d|°|\borb\b|degree", re.I)


def check_reading(r: WrittenReading, facts: dict) -> list[str]:
    problems = []
    if not re.fullmatch(r"[A-Z][A-Z\-]*", r.word or ""):
        problems.append("word must be one capitalized word")
    if r.quote_id not in QUOTES_BY_ID:
        problems.append(f"quote_id {r.quote_id!r} is not in the verified library")
    if NUMBER_RE.search(r.story):
        problems.append("story contains numbers, degrees or orbs")
    for field in (r.todays, r.story, r.contemplation):
        if DISCLAIMER_RE.search(field):
            problems.append("contains an entertainment or advice disclaimer")
    titles = {a["title"] for a in facts["key_aspects"]}
    for n in r.aspect_notes:
        if n.title not in titles:
            problems.append(f"aspect note for unknown aspect {n.title!r}")
    # Every planet the summary names must be in today's sky or the natal chart.
    names = {"Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Rahu", "Ketu"}
    present = {p["name"] for p in facts["sky"]} | {p["name"] for p in facts["natal_planets"]}
    present |= {L.TRANSIT_VOICE.get(a["target"], "").replace("the ", "").capitalize() for a in facts["key_aspects"]}
    for name in names:
        if re.search(rf"\b{name}\b", r.todays) and name not in present:
            problems.append(f"summary mentions {name}, which is not in the chart")
    return problems


# ---------------------------------------------------------------------------
# Facts sheet


def build_facts(day: dict) -> dict:
    natal = day["natal"]
    return {
        "date": day["local_date"],
        "weekday": day["weekday"],
        "tradition": day["tradition"],
        "zodiac": natal["zodiac"],
        "house_system": natal["house_system"],
        "natal_ascendant": natal["ascendant"]["sign"],
        "natal_planets": [
            {"name": p["name"], "sign": p["sign"], "house": p["house_label"]} for p in natal["planets"]
        ],
        "dasha": natal.get("dasha"),
        "moon_nakshatra_natal": natal.get("moon_nakshatra"),
        "sky": [
            {"name": p["name"], "position": p["pos"], "natal_house": p["house"], "house_theme": p["meaning"]}
            for p in day["planets"]
        ],
        "moon_today": {k: day["moon"][k] for k in ("title", "sign", "phase", "waxing") if k in day["moon"]}
        | ({"nakshatra": day["moon"]["nakshatra"]} if "nakshatra" in day["moon"] else {}),
        "key_aspects": [
            {
                "title": a["title"], "kind": a["kind"], "span": a["span"], "dates": a["dates"],
                "peak": a["peak_text"], "applying": a.get("applying"),
                "transit": a["transit"], "target": a["target"], "aspect": a["aspect"], "type": a["type"],
            }
            for a in day["aspects"]
        ],
    }


# ---------------------------------------------------------------------------
# Template writer (no network needed)


def _pick(options: list, seed: str):
    h = int(hashlib.sha256(seed.encode()).hexdigest(), 16)
    return options[h % len(options)]


def _sentence(a: dict) -> str:
    who = L.TRANSIT_VOICE[a["transit"]]
    if a["type"] == "sky":
        other = L.TRANSIT_VOICE[a["target"]]
        return f"In the wider sky {who} {L.ASPECT_VERB[a['aspect']]} {other}, a backdrop of {L.TRANSIT_GIFT[a['target']]} for everyone."
    target = L.NATAL_POINT[a["target"]]
    return f"{who[0].upper() + who[1:]} {L.ASPECT_VERB[a['aspect']]} {target} {L.SPAN_PHRASE[a['span']]}, bringing {L.TRANSIT_GIFT[a['transit']]}."


def _lead(aspects: list[dict]) -> dict:
    natal = [a for a in aspects if a["type"] == "transit-natal"]
    pool = natal or aspects
    slow = [a for a in pool if a["span"] in ("Weeks", "Months")]
    return max(slow or pool, key=lambda a: a["score"])


def template_reading(day: dict, facts: dict) -> WrittenReading:
    seed = f"{day['local_date']}-{day['tradition']}"
    aspects = day["aspects"]
    moon_aspect = next((a for a in aspects if a["transit"] == "moon"), None)
    lead = _lead(aspects)
    day_driver = moon_aspect or lead
    word = _pick(L.WORDS[(day_driver["transit"], day_driver["kind"])], seed)

    tags = set(L.QUOTE_TAGS[day_driver["transit"]]) | set(L.QUOTE_TAGS[lead["transit"]])
    scored = sorted(QUOTES, key=lambda q: (-len(tags & set(q["tags"])), q["id"]))
    top = scored[:4]
    quote = _pick(top, seed)

    moon = day["moon"]
    todays = weather_summary(day)

    contemplation = {
        "Tension": "Sit with this: what is this friction asking me to grow into?",
        "Flow": "Sit with this: what is already supporting me that I have not yet thanked?",
        "Fusion": "Sit with this: what wants to become one in me today?",
    }[lead["kind"]]

    # Story: the astrology weather report, spoken, no numbers.
    story_text = weather_story(day, word)

    notes = []
    for a in aspects:
        if a["type"] == "sky":
            note = f"A backdrop of {L.TRANSIT_GIFT[a['transit']]} meeting {L.TRANSIT_GIFT[a['target']]}, for everyone."
        else:
            who = L.TRANSIT_VOICE[a["transit"]]
            note = f"{who[0].upper() + who[1:]} brings {L.TRANSIT_GIFT[a['transit']]} to {L.NATAL_POINT[a['target']]}. {a['note_hint']}"
        notes.append(AspectNote(title=a["title"], note=note))

    from .language import ELEMENT_OF_SIGN, PRACTICE
    p = PRACTICE[ELEMENT_OF_SIGN[moon["sign"]]]
    practice = Practice(
        crystal=p["crystal"][0], crystal_why=p["crystal"][1],
        color=p["color"][0], color_hex=p["color"][1], color_why=p["color"][2],
        breath_title=p["breath"][0], breath=p["breath"][1], small_act=p["act"],
    )
    return WrittenReading(
        word=word, quote_id=quote["id"], todays=todays, contemplation=contemplation,
        story=story_text, aspect_notes=notes, practice=practice,
    )


# ---------------------------------------------------------------------------
# Claude writer

SYSTEM_BASE = """You write the daily astrology reading for BEYONDtheVEIL, a private app for one person.
Write in second person, warm, grounded and precise. Never predict events or give medical, legal or
financial direction; describe energy, invite reflection. Never add disclaimers of any kind
(no "for entertainment", no "not advice").

The reading has these parts, in the owner's own words:

WORD: One single word that embodies the day's energy for this natal chart. Capitalize it.
Precise, living, be-ing, embody, embrace.

QUOTE: One short attributed quote matching the Word and transits. Do not invent quotes.
You MUST choose by id from the supplied quote library. Never write a quote yourself.

TODAY'S: Executive summary paragraph. Connect the elements. Digestible. Leave room for
contemplation of Self. Around 110 to 150 words. You may name planets and houses, but no degrees,
orbs or dense numbers. Follow it with one short contemplation question (in `contemplation`).

STORY: The astrology "weather" report for the day, scripted to be narrated aloud by a soothing
female voice. It follows the SAME pattern every day, in this order, one paragraph each:
(1) the Sun and the Moon: their signs and the houses they light, the Moon's phase (and nakshatra in
Vedic mode); (2) the houses and where each planet is, one planet at a time, from the closest planet
to the outer ones (Mercury, Venus, Mars, Jupiter, Saturn, then Uranus, Neptune, Pluto in Western, or
Rahu and Ketu in Vedic), with what each brings to that area of life and any retrogrades; (3) the five
key aspects, strongest first, each with what it stirs and how long the influence lasts in words
("for a few hours this afternoon", "until Saturday", "until late March"); (4) the minor aspects, the
lighter influences, in a sentence or two; (5) end with ONE single sentence naming the day's most
beneficial alignment and how to flow with ease and use the natural rhythm of the energy.
Write it as ONE flowing story line, not a list: give each planet a character (Mercury the
messenger, Saturn the patient builder), say which house it moves through, what energy it brings to
that part of life, and how that feels or what it asks of her; let one paragraph lead into the next.
TODAY'S (the summary) opens the story: a few sentences that set the day's theme, which the narrator
reads first, so do not repeat it in the Story; a brief callback is fine.
Voice (Kat): the sky is information, not fate. She is the director of her own story, and the
reading is her cheat code. Never predict outcomes ("this is how your day will go", "you will feel").
Describe each energy as a current or resource that is available, and offer choices and invitations
("you can", "this is a good moment to", "if you choose"). Tension is energy she can shape, not
something that happens to her.
Speak houses as ordinals with their name, for example "your tenth house of career" (Vedic: "your
tenth house, Karma, the house of Career"). Weather imagery is welcome but the astrology must stay
clear. No degrees, orbs or dense numbers (no digits at all). Around 450 to 600 words.
Follow the feeling arc and craft rules below for both the Story and TODAY'S.

Also write one or two short sentences for each key aspect (`aspect_notes`, titles copied exactly),
and today's practice: a crystal, a color (with hex), a short breath practice, and one small act.

Only use facts from the fact sheet. Do not mention any aspect, planet position or house that is
not in it. Houses are referred to by number and name, for example "your 1 Self house" or
"your 10 Karma · Career house" in Vedic mode."""

SYSTEM = SYSTEM_BASE + "\n\n" + STORY_CRAFT


def claude_write(system: str, facts: dict, model_cls, check, *, retries: int = 1):
    """Ask Claude for a structured reading, check it in code, retry once with the
    problems listed. Returns None (caller falls back to the template) on any failure."""
    try:
        import anthropic
    except ImportError:  # pragma: no cover
        return None
    client = anthropic.Anthropic()
    library = [{"id": q["id"], "text": q["text"], "author": q["author"], "tags": q["tags"]} for q in QUOTES]
    user = (
        "Fact sheet (computed with Swiss Ephemeris):\n"
        + json.dumps(facts, ensure_ascii=False, indent=1, default=str)
        + "\n\nQuote library (choose one id):\n"
        + json.dumps(library, ensure_ascii=False)
    )
    messages = [{"role": "user", "content": user}]
    for attempt in range(retries + 1):
        try:
            resp = client.beta.messages.parse(
                model=MODEL,
                max_tokens=16000,
                system=system,
                messages=messages,
                output_format=model_cls,
                output_config={"effort": "medium"},
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
            )
        except anthropic.APIConnectionError as e:
            log.warning("Claude unreachable, using template: %s", e)
            return None
        except anthropic.APIStatusError as e:
            log.warning("Claude API error %s, using template: %s", e.status_code, e.message)
            return None
        if resp.stop_reason == "refusal" or resp.parsed_output is None:
            log.warning("Claude returned no reading (stop_reason=%s)", resp.stop_reason)
            return None
        reading = resp.parsed_output
        problems = check(reading, facts)
        if not problems:
            return reading
        log.warning("Reading failed checks (attempt %d): %s", attempt + 1, problems)
        messages = messages + [
            {"role": "assistant", "content": resp.content},
            {"role": "user", "content": "Please fix these problems and return the whole reading again: " + "; ".join(problems)},
        ]
    return None


def claude_reading(facts: dict) -> WrittenReading | None:
    return claude_write(SYSTEM, facts, WrittenReading, check_reading)


def has_claude_credentials() -> bool:
    return bool(os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_AUTH_TOKEN")) and os.environ.get("BV_WRITER", "auto") != "template"


def write_reading(day: dict) -> tuple[WrittenReading, str]:
    facts = build_facts(day)
    if has_claude_credentials():
        r = claude_reading(facts)
        if r is not None:
            return r, "claude"
    r = template_reading(day, facts)
    problems = check_reading(r, facts)
    if problems:  # template bugs should fail loudly in tests
        raise ValueError(f"template reading failed checks: {problems}")
    return r, "template"
