"""Natal chart: planets, signs, houses and angles, Western or Vedic."""
from __future__ import annotations

from datetime import datetime

from . import ephemeris as E
from .houses import house_label, house_of
from .profile import BirthData
from .vedic import current_dasha, nakshatra, vimshottari


def planet_entry(body: E.Body, jd: float, tradition: str, cusps: list[float]) -> dict:
    lon, speed = E.position(body, jd, tradition)
    house = house_of(lon, cusps)
    return {
        "key": body.key,
        "name": body.name,
        "glyph": body.glyph,
        "lon": round(lon, 4),
        "speed": round(speed, 4),
        "retrograde": speed < 0 and body.key not in ("rahu", "ketu"),
        "sign": E.SIGNS[E.sign_of(lon)],
        "pos": E.format_position(lon),
        "dms": E.format_dms(lon),
        "house": house,
        "house_label": house_label(house, tradition),
    }


def natal_chart(birth: BirthData, tradition: str = E.WESTERN, now: datetime | None = None) -> dict:
    when = birth.birth_utc()
    jd = E.julian_day(when)
    cusps, asc, mc = E.houses(jd, birth.lat, birth.lon, tradition)
    planets = [planet_entry(b, jd, tradition, cusps) for b in E.bodies_for(tradition)]
    if tradition == E.VEDIC:
        for p in planets:
            p["nakshatra"] = nakshatra(p["lon"])["name"]
    chart = {
        "tradition": tradition,
        "zodiac": "sidereal (Lahiri)" if tradition == E.VEDIC else "tropical",
        "house_system": "whole sign" if tradition == E.VEDIC else "Placidus",
        "birth": birth.to_dict(),
        "jd": jd,
        "ascendant": {"lon": round(asc, 4), "sign": E.SIGNS[E.sign_of(asc)], "dms": E.format_dms(asc)},
        "midheaven": {"lon": round(mc, 4), "sign": E.SIGNS[E.sign_of(mc)], "dms": E.format_dms(mc)},
        "cusps": [round(c, 4) for c in cusps],
        "planets": planets,
        "time_unknown": birth.time_unknown,
    }
    if tradition == E.VEDIC:
        chart["ascendant"]["nakshatra"] = nakshatra(asc)["name"]
    if tradition == E.VEDIC:
        chart["ayanamsa"] = round(E.ayanamsa(jd), 4)
        moon = next(p for p in planets if p["key"] == "moon")
        sun = next(p for p in planets if p["key"] == "sun")
        nak = nakshatra(moon["lon"])
        dashas = vimshottari(moon["lon"], when)
        chart["lagna"] = chart["ascendant"]["sign"]
        chart["moon_sign"] = moon["sign"]
        chart["sun_sign"] = sun["sign"]
        chart["moon_nakshatra"] = {k: nak[k] for k in ("name", "pada", "lord")}
        if now is not None:
            chart["dasha"] = current_dasha(dashas, now)
    return chart


def natal_points(chart: dict) -> list[dict]:
    """Planets plus the angles (Western only), as targets for transits."""
    points = [
        {"key": p["key"], "name": p["name"], "glyph": p["glyph"], "lon": p["lon"]}
        for p in chart["planets"]
    ]
    if chart["tradition"] == E.WESTERN and not chart.get("time_unknown"):
        points.append({"key": "asc", "name": "Ascendant", "glyph": "AC", "lon": chart["ascendant"]["lon"]})
        points.append({"key": "mc", "name": "Midheaven", "glyph": "MC", "lon": chart["midheaven"]["lon"]})
    return points
