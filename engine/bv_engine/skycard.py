"""The daily sky card: a shareable picture of the day for everyone, not one person's chart.

Only the sky itself is used (Moon phase and sign, the Sun's sign, the planets' aspects to
each other, retrogrades), so the card says nothing about the person who made it. The
signed-in profile only decides which local day "today" is.
"""
from __future__ import annotations

import hashlib
from datetime import date as date_cls, datetime, time

from . import ephemeris as E
from .reading import language as L
from .reading.writer import QUOTES
from .transits import ASPECTS, VEDIC_TRANSITS, SPEED_ORDER, _dist, _sky_aspects, moon_today

MOON_ORB = 5.0
SPAN_ORDER = {"Hours": 0, "Days": 1, "Weeks": 2, "Months": 3}


def _pick(options: list, seed: str):
    return options[int(hashlib.sha256(seed.encode()).hexdigest(), 16) % len(options)]


def _moon_contact(jd: float, keys: list[str]) -> dict | None:
    """The Moon's tightest aspect to another planet right now (the day's mood)."""
    moon = E.longitude(E.MOON, jd)
    best = None
    for k in keys:
        if k == "moon":
            continue
        lon = E.longitude(E.BODIES[k], jd)
        for asp in ASPECTS:
            orb = _dist(moon, lon, asp.angle)
            if orb <= MOON_ORB and (best is None or orb < best["orb"]):
                best = {"other": k, "aspect": asp.key, "kind": asp.kind, "orb": orb}
    return best


def _lead_aspect(jd: float, keys: list[str]) -> dict | None:
    """The strongest aspect between two planets (Moon excluded), favouring ones that last."""
    sky = _sky_aspects(jd, keys)
    if not sky:
        return None
    return max(sky, key=lambda a: a["score"])


def sky_card(day: date_cls, tz, tradition: str = E.WESTERN) -> dict:
    when = datetime.combine(day, time(12, 0), tzinfo=tz)
    jd = E.julian_day(when)
    keys = VEDIC_TRANSITS if tradition == E.VEDIC else SPEED_ORDER
    seed = f"sky-{day.isoformat()}-{tradition}"

    moon = moon_today(jd, tradition, tz)
    sun_sign = E.SIGNS[E.sign_of(E.longitude(E.SUN, jd, tradition))]
    retro = [E.BODIES[k].name for k in keys if k not in ("sun", "moon") and E.position(E.BODIES[k], jd, tradition)[1] < 0]

    contact = _moon_contact(jd, keys)
    lead = _lead_aspect(jd, keys)

    # The Word: from the Moon's contact (the day's mood), else the lead aspect, else the Moon's element.
    if contact:
        word = _pick(L.WORDS[(contact["other"], contact["kind"])], seed)
    elif lead:
        word = _pick(L.WORDS[(lead["transit"], lead["kind"])], seed)
    else:
        word = _pick(L.WORDS[("moon", "Flow")], seed)

    # The quote: only from the verified library, matched to the same planets.
    tags = set(L.QUOTE_TAGS["moon"])
    if contact:
        tags |= set(L.QUOTE_TAGS[contact["other"]])
    if lead:
        tags |= set(L.QUOTE_TAGS[lead["transit"]]) | set(L.QUOTE_TAGS[lead["target"]])
    ranked = sorted(QUOTES, key=lambda q: (-len(tags & set(q["tags"])), q["id"]))
    quote = _pick(ranked[:4], seed)

    # The day's energy in two plain sentences, for everyone (no "your").
    tone = L.SIGN_TONE[moon["sign"]]
    lines = [f"The Moon moves through {moon['sign']}, and the mood turns {tone.replace(', ', ' and ')}."]
    if lead:
        a, b = lead["transit"], lead["target"]
        verb = L.ASPECT_VERB[lead["aspect"]]
        lines.append(f"{L.TRANSIT_VOICE[a][:1].upper() + L.TRANSIT_VOICE[a][1:]} {verb} {L.TRANSIT_VOICE[b]}: "
                     f"{L.TRANSIT_GIFT[a]} meet {L.TRANSIT_GIFT[b]}.")
    elif contact:
        o = contact["other"]
        lines.append(f"The Moon {L.ASPECT_VERB[contact['aspect']]} {L.TRANSIT_VOICE[o]}, bringing {L.TRANSIT_GIFT[o]}.")

    highlight = None
    if lead:
        A, B = E.BODIES[lead["transit"]], E.BODIES[lead["target"]]
        asp = next(x for x in ASPECTS if x.key == lead["aspect"])
        highlight = {"title": f"{A.name} {asp.name} {B.name}", "glyph": f"{A.glyph} {asp.glyph} {B.glyph}", "kind": lead["kind"]}

    out = {
        "tradition": tradition,
        "date": day.isoformat(),
        "weekday": when.strftime("%A"),
        "date_label": when.strftime("%B %-d, %Y"),
        "moon": {k: moon[k] for k in ("phase", "sign", "waxing", "illumination")},
        "sun_sign": sun_sign,
        "word": word,
        "energy": " ".join(lines),
        "highlight": highlight,
        "retrogrades": retro,
        "quote": {k: quote[k] for k in ("text", "author", "source")},
    }
    if tradition == E.VEDIC and "nakshatra" in moon:
        out["moon"]["nakshatra"] = moon["nakshatra"]["name"]
    return out
