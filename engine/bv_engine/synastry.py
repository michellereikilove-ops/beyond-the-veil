"""Synastry: two natal charts compared. Inter-aspects (their planets to yours),
their planets in your houses, and in Vedic mode the Ashtakoota Moon match."""
from __future__ import annotations

from . import ephemeris as E
from .ashtakoota import ashtakoota
from .chart import natal_chart, natal_points
from .houses import house_label, house_of
from .profile import BirthData
from .transits import ASPECTS, KIND_COLORS

PERSONAL = {"sun", "moon", "mercury", "venus", "mars", "asc"}
POINT_WEIGHT = {"sun": 3.0, "moon": 3.0, "venus": 2.6, "mars": 2.4, "asc": 2.4, "mercury": 1.8,
                "jupiter": 1.6, "saturn": 1.8, "mc": 1.2, "uranus": 0.8, "neptune": 0.8, "pluto": 0.9}
OVERLAY_BODIES = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"]

# Orb (degrees) per aspect; a little wider when the Sun or Moon is involved.
ORBS = {"conjunction": 7.0, "opposition": 7.0, "square": 6.0, "trine": 6.0, "sextile": 4.0}


def _points(chart: dict, time_unknown: bool) -> list[dict]:
    pts = natal_points(chart)
    if time_unknown:  # no reliable Ascendant or MC without a birth time
        pts = [p for p in pts if p["key"] not in ("asc", "mc")]
    return pts


def inter_aspects(mine: dict, theirs: dict, their_time_unknown: bool, limit: int = 8) -> list[dict]:
    my_pts = natal_points(mine)
    their_pts = _points(theirs, their_time_unknown)
    found = []
    for t in their_pts:
        if t["key"] == "mc":
            continue
        for m in my_pts:
            if m["key"] == "mc":
                continue
            for asp in ASPECTS:
                orb = ORBS[asp.key] + (1.0 if {"sun", "moon"} & {t["key"], m["key"]} else 0.0)
                # an unknown birth time blurs their Moon by up to ~7 degrees
                if their_time_unknown and t["key"] == "moon":
                    orb -= 2.0
                d = abs(abs(E.angle_diff(t["lon"], m["lon"])) - asp.angle)
                if d > orb:
                    continue
                tight = 1 - d / orb
                score = POINT_WEIGHT.get(t["key"], 1) * POINT_WEIGHT.get(m["key"], 1) * asp.weight * (0.4 + 0.6 * tight)
                found.append({
                    "their": t["key"], "their_name": t["name"], "mine": m["key"], "mine_name": m["name"],
                    "aspect": asp.key, "kind": asp.kind, "col": KIND_COLORS[asp.kind],
                    "title": f"Their {t['name']} {asp.name} your {m['name']}",
                    "glyph": f"{t['glyph']} {asp.glyph} {m['glyph']}",
                    "orb": round(d, 2), "score": round(score, 3),
                    "their_lon": t["lon"], "my_lon": m["lon"],
                })
    found.sort(key=lambda a: -a["score"])
    # keep at most two contacts per planet pair family, prefer variety
    chosen, used = [], {}
    for a in found:
        k = a["their"]
        if used.get(k, 0) >= 2:
            continue
        used[k] = used.get(k, 0) + 1
        chosen.append(a)
        if len(chosen) >= limit:
            break
    return chosen


def overlays(mine: dict, theirs: dict, tradition: str) -> list[dict]:
    out = []
    by_key = {p["key"]: p for p in theirs["planets"]}
    for key in OVERLAY_BODIES:
        p = by_key.get(key)
        if p is None:
            continue
        h = house_of(p["lon"], mine["cusps"])
        out.append({"key": key, "g": p["glyph"], "name": f"Their {p['name']}", "planet": p["name"],
                    "house_number": h, "house": house_label(h, tradition)})
    return out


def synastry(me: BirthData, them: BirthData, tradition: str) -> dict:
    mine = natal_chart(me, tradition)
    theirs = natal_chart(them, tradition)
    # Aspects are angular relationships; compute them on tropical positions (identical either way).
    mine_w = mine if tradition == E.WESTERN else natal_chart(me, E.WESTERN)
    theirs_w = theirs if tradition == E.WESTERN else natal_chart(them, E.WESTERN)
    aspects = inter_aspects(mine_w, theirs_w, them.time_unknown)
    if tradition == E.VEDIC:
        classical = {"sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "asc"}
        aspects = [a for a in aspects if a["their"] in classical and a["mine"] in classical]
        aspects = [dict(a, title=a["title"].replace("Ascendant", "Lagna")) for a in aspects]
    result = {
        "tradition": tradition,
        "mine": mine,
        "theirs": theirs,
        "their_time_unknown": them.time_unknown,
        "aspects": aspects,
        "overlays": overlays(mine, theirs, tradition),
    }
    if tradition == E.VEDIC:
        my_moon = next(p for p in mine["planets"] if p["key"] == "moon")["lon"]
        their_moon = next(p for p in theirs["planets"] if p["key"] == "moon")["lon"]
        result["ashtakoota"] = ashtakoota(my_moon, their_moon)
    return result
