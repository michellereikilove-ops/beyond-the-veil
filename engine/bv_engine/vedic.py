"""Vedic extras: nakshatras and Vimshottari dasha."""
from __future__ import annotations

from datetime import datetime, timedelta

NAKSHATRAS = [
    "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
    "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta",
    "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha",
    "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
    "Uttara Bhadrapada", "Revati",
]
NAK_SPAN = 360.0 / 27.0

# Vimshottari order and years (total 120).
DASHA_ORDER = [
    ("ketu", 7), ("venus", 20), ("sun", 6), ("moon", 10), ("mars", 7),
    ("rahu", 18), ("jupiter", 16), ("saturn", 19), ("mercury", 17),
]
DASHA_NAMES = {
    "ketu": "Ketu", "venus": "Venus", "sun": "Sun", "moon": "Moon", "mars": "Mars",
    "rahu": "Rahu", "jupiter": "Jupiter", "saturn": "Saturn", "mercury": "Mercury",
}
YEAR_DAYS = 365.25


def nakshatra(sidereal_lon: float) -> dict:
    idx = int(sidereal_lon // NAK_SPAN) % 27
    within = sidereal_lon % NAK_SPAN
    pada = int(within // (NAK_SPAN / 4)) + 1
    lord = DASHA_ORDER[idx % 9][0]
    return {
        "index": idx,
        "name": NAKSHATRAS[idx],
        "pada": pada,
        "lord": DASHA_NAMES[lord],
        "fraction_elapsed": within / NAK_SPAN,
    }


def _order_from(lord: str) -> list[tuple[str, int]]:
    i = [k for k, _ in DASHA_ORDER].index(lord)
    return DASHA_ORDER[i:] + DASHA_ORDER[:i]


def vimshottari(moon_sidereal_lon: float, birth: datetime, years: int = 120) -> list[dict]:
    """Mahadashas with their antardashas, from birth for `years` years."""
    nak = nakshatra(moon_sidereal_lon)
    first_lord = DASHA_ORDER[nak["index"] % 9][0]
    order = _order_from(first_lord)
    first_years = dict(DASHA_ORDER)[first_lord]
    # The first dasha started before birth: the elapsed part of the nakshatra is already used.
    start = birth - timedelta(days=nak["fraction_elapsed"] * first_years * YEAR_DAYS)
    out = []
    end_limit = birth + timedelta(days=years * YEAR_DAYS)
    cycle = 0
    while start < end_limit:
        for lord, yrs in order:
            md_end = start + timedelta(days=yrs * YEAR_DAYS)
            subs = []
            sub_start = start
            for sub_lord, sub_yrs in _order_from(lord):
                sub_len = yrs * sub_yrs / 120.0
                sub_end = sub_start + timedelta(days=sub_len * YEAR_DAYS)
                subs.append({"lord": DASHA_NAMES[sub_lord], "start": sub_start, "end": sub_end})
                sub_start = sub_end
            out.append({"lord": DASHA_NAMES[lord], "start": start, "end": md_end, "antardashas": subs})
            start = md_end
            if start >= end_limit:
                break
        cycle += 1
    return out


def current_dasha(dashas: list[dict], when: datetime) -> dict | None:
    for md in dashas:
        if md["start"] <= when < md["end"]:
            for ad in md["antardashas"]:
                if ad["start"] <= when < ad["end"]:
                    return {
                        "mahadasha": md["lord"],
                        "mahadasha_start": md["start"].date().isoformat(),
                        "mahadasha_end": md["end"].date().isoformat(),
                        "antardasha": ad["lord"],
                        "antardasha_start": ad["start"].date().isoformat(),
                        "antardasha_end": ad["end"].date().isoformat(),
                    }
    return None
