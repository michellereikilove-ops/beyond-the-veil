"""Synastry reading for two people: Word, Quote, connection summary, Story,
and short notes for each inter-aspect and house overlay."""
from __future__ import annotations

import re

from pydantic import BaseModel, Field

from . import language as L
from .writer import (DISCLAIMER_RE, NUMBER_RE, QUOTES, QUOTES_BY_ID, _pick, claude_write,
                     has_claude_credentials)


class Note(BaseModel):
    title: str = Field(description="Copied exactly from the facts")
    note: str = Field(description="One or two short sentences, no numbers")


class PairReading(BaseModel):
    word: str = Field(description="ONE capitalized word for the two of them")
    quote_id: str = Field(description="id of one quote from the supplied library")
    connection: str = Field(description="Summary paragraph of the connection")
    story: str = Field(description="Story version for narration, no numbers")
    aspect_notes: list[Note]
    overlay_notes: list[Note]


PAIR_SYSTEM = """You write the synastry (relationship) reading for BEYONDtheVEIL, a private app.
The reader is "you"; the other person is called by their first name or "they". Warm, honest,
grounded. Describe dynamics and invite reflection; never predict the relationship's fate and
never add disclaimers of any kind.

WORD: one single capitalized word that embodies this connection. Precise, living.
QUOTE: choose one id from the quote library. Never write a quote yourself.
CONNECTION: one paragraph, around 100 to 140 words, connecting the strongest contacts, both the
ease and the friction. Digestible, with room for reflection.
STORY: a short story version for narration by a soothing voice, around 120 to 160 words, with
no digits, degrees or orbs.
Also one or two sentences for each inter-aspect (aspect_notes) and each house overlay
(overlay_notes), titles copied exactly. Only use the facts given."""

HOUSE_GIFT_W = {
    1: "meet you directly and shape how you show up", 2: "touch your sense of worth and security",
    3: "spark conversation and everyday exchange", 4: "feel like home and family",
    5: "bring play, romance and creative joy", 6: "show up in your daily life, habits and wellbeing",
    7: "reflect you as a partner and equal", 8: "stir intimacy, depth and shared resources",
    9: "widen your beliefs and horizons", 10: "influence your calling and public life",
    11: "feel like friendship and shared hopes", 12: "touch what is hidden, quiet and spiritual",
}


def pair_facts(syn: dict, their_name: str) -> dict:
    return {
        "tradition": syn["tradition"],
        "other_person": their_name,
        "their_birth_time_known": not syn["their_time_unknown"],
        "inter_aspects": [{"title": a["title"], "kind": a["kind"]} for a in syn["aspects"]],
        "their_planets_in_your_houses": [{"title": o["name"], "house": o["house"]} for o in syn["overlays"]],
        "your_big_three": {
            "sun": next(p["sign"] for p in syn["mine"]["planets"] if p["key"] == "sun"),
            "moon": next(p["sign"] for p in syn["mine"]["planets"] if p["key"] == "moon"),
            "rising": syn["mine"]["ascendant"]["sign"],
        },
        "their_sun_moon": {
            "sun": next(p["sign"] for p in syn["theirs"]["planets"] if p["key"] == "sun"),
            "moon": next(p["sign"] for p in syn["theirs"]["planets"] if p["key"] == "moon"),
        },
        "ashtakoota_total": syn.get("ashtakoota", {}).get("total"),
    }


def check_pair(r: PairReading, facts: dict) -> list[str]:
    problems = []
    if not re.fullmatch(r"[A-Z][A-Z\-]*", r.word or ""):
        problems.append("word must be one capitalized word")
    if r.quote_id not in QUOTES_BY_ID:
        problems.append(f"quote_id {r.quote_id!r} is not in the verified library")
    if NUMBER_RE.search(r.story):
        problems.append("story contains numbers, degrees or orbs")
    if DISCLAIMER_RE.search(r.connection + " " + r.story):
        problems.append("contains a disclaimer")
    titles = {a["title"] for a in facts["inter_aspects"]}
    if any(n.title not in titles for n in r.aspect_notes):
        problems.append("aspect note for an aspect not in the facts")
    return problems


def template_pair(syn: dict, their_name: str, facts: dict) -> PairReading:
    seed = f"{their_name}-{syn['tradition']}"
    aspects = syn["aspects"]
    lead = aspects[0] if aspects else None
    if lead:
        word = _pick(L.WORDS[(lead["their"] if lead["their"] in L.TRANSIT_VOICE else "sun", lead["kind"])], seed)
    else:
        word = "MEET"
    tags = {"relationship", "love"}
    pool = sorted(QUOTES, key=lambda q: (-len(tags & set(q["tags"])), q["id"]))[:3]
    quote = _pick(pool, seed)

    flows = [a for a in aspects if a["kind"] != "Tension"][:2]
    tensions = [a for a in aspects if a["kind"] == "Tension"][:1]
    parts = []
    for a in flows:
        parts.append(f"{their_name}'s {a['their_name']} {_verb(a)} {L.NATAL_POINT.get(a['mine'], 'you')}, bringing {L.TRANSIT_GIFT.get(a['their'], 'presence')}.")
    for a in tensions:
        parts.append(f"There is friction too: their {a['their_name']} {_verb(a)} {L.NATAL_POINT.get(a['mine'], 'you')}, which asks for patience and honest words.")
    if syn["overlays"]:
        o = next((x for x in syn["overlays"] if x["key"] in ("moon", "venus", "sun")), syn["overlays"][0])
        parts.append(f"Their {o['planet']} falls in your {o['house']} house, so with them you {HOUSE_GIFT_W[o['house_number']].replace('meet you', 'are met')}.")
    parts.append("Notice what opens in you when you are together, and what wants more room.")
    connection = " ".join(parts) if aspects else f"Your charts touch lightly. Let {their_name} show you who they are, slowly."

    story = (
        f"Picture two lanterns carried along the same path at night. One is yours and one is {their_name}'s. "
        "Where the path is wide, their light falls across your hands and everything is easy to see. "
        "Where it narrows, the two flames lean toward each other and flicker, and you both slow down. "
        f"Neither of you has to carry the other's lantern. Walk, and let the word {word.lower()} be the rhythm of your steps."
    )
    a_notes = [Note(title=a["title"], note=f"Their {a['their_name']} brings {L.TRANSIT_GIFT.get(a['their'], 'presence')} to {L.NATAL_POINT.get(a['mine'], 'you')}. "
                    + {"Flow": "This comes easily between you.", "Fusion": "You feel this strongly, together.", "Tension": "Spark and friction; growth if you stay kind."}[a["kind"]])
               for a in aspects]
    o_notes = [Note(title=o["name"], note=f"With their {o['planet'].lower()} here, they {HOUSE_GIFT_W[o['house_number']]}.") for o in syn["overlays"]]
    return PairReading(word=word, quote_id=quote["id"], connection=connection, story=story,
                       aspect_notes=a_notes, overlay_notes=o_notes)


def _verb(a: dict) -> str:
    return L.ASPECT_VERB[a["aspect"]]


def write_pair(syn: dict, their_name: str) -> tuple[PairReading, str]:
    facts = pair_facts(syn, their_name)
    if has_claude_credentials():
        r = claude_write(PAIR_SYSTEM, facts, PairReading, check_pair)
        if r is not None:
            return r, "claude"
    r = template_pair(syn, their_name, facts)
    problems = check_pair(r, facts)
    if problems:
        raise ValueError(f"template pair reading failed checks: {problems}")
    return r, "template"
