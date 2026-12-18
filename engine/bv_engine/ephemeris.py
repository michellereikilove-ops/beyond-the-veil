"""Thin, strict wrapper around Swiss Ephemeris (pyswisseph).

Every position comes from the full Swiss Ephemeris data files (.se1). If a file
is missing, Swiss Ephemeris silently falls back to the less precise Moshier
model; we treat that as an error instead, because accuracy is a product rule.
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

import threading

import swisseph as swe

EPHE_PATH = Path(os.environ.get("BV_EPHE_PATH", Path(__file__).resolve().parent.parent / "ephe"))
_thread = threading.local()


def _ensure_init() -> None:
    """Swiss Ephemeris keeps its settings per thread (TLS build), so every
    worker thread must set the data path and sidereal mode itself."""
    if getattr(_thread, "ready", False):
        return
    swe.set_ephe_path(str(EPHE_PATH))
    swe.set_sid_mode(swe.SIDM_LAHIRI, 0, 0)
    _thread.ready = True

WESTERN = "western"
VEDIC = "vedic"
TRADITIONS = (WESTERN, VEDIC)

# Vedic defaults: Lahiri ayanamsa, whole-sign houses. Western: tropical, Placidus.
WESTERN_HOUSE_SYSTEM = b"P"
VEDIC_HOUSE_SYSTEM = b"W"

SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
]
SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"]


@dataclass(frozen=True)
class Body:
    key: str
    name: str
    glyph: str
    swe_id: int | None  # None for derived points (Ketu)


SUN = Body("sun", "Sun", "☉", swe.SUN)
MOON = Body("moon", "Moon", "☽", swe.MOON)
MERCURY = Body("mercury", "Mercury", "☿", swe.MERCURY)
VENUS = Body("venus", "Venus", "♀", swe.VENUS)
MARS = Body("mars", "Mars", "♂", swe.MARS)
JUPITER = Body("jupiter", "Jupiter", "♃", swe.JUPITER)
SATURN = Body("saturn", "Saturn", "♄", swe.SATURN)
URANUS = Body("uranus", "Uranus", "♅", swe.URANUS)
NEPTUNE = Body("neptune", "Neptune", "♆", swe.NEPTUNE)
PLUTO = Body("pluto", "Pluto", "♇", swe.PLUTO)
RAHU = Body("rahu", "Rahu", "☊", swe.TRUE_NODE)
KETU = Body("ketu", "Ketu", "☋", None)

PLANETS = [SUN, MOON, MERCURY, VENUS, MARS, JUPITER, SATURN, URANUS, NEPTUNE, PLUTO]
VEDIC_GRAHAS = [SUN, MOON, MARS, MERCURY, JUPITER, VENUS, SATURN, RAHU, KETU]
BODIES = {b.key: b for b in PLANETS + [RAHU, KETU]}


def bodies_for(tradition: str) -> list[Body]:
    return VEDIC_GRAHAS if tradition == VEDIC else PLANETS


def julian_day(dt: datetime) -> float:
    """UT Julian day for an aware datetime."""
    if dt.tzinfo is None:
        raise ValueError("datetime must be timezone-aware")
    u = dt.astimezone(timezone.utc)
    hours = u.hour + u.minute / 60 + u.second / 3600 + u.microsecond / 3.6e9
    return swe.julday(u.year, u.month, u.day, hours, swe.GREG_CAL)


def from_julian_day(jd: float) -> datetime:
    y, m, d, h = swe.revjul(jd, swe.GREG_CAL)
    total_seconds = round(h * 3600)
    hh, rem = divmod(total_seconds, 3600)
    mm, ss = divmod(rem, 60)
    base = datetime(y, m, d, tzinfo=timezone.utc)
    from datetime import timedelta
    return base + timedelta(hours=hh, minutes=mm, seconds=ss)


def _flags(tradition: str) -> int:
    flags = swe.FLG_SWIEPH | swe.FLG_SPEED
    if tradition == VEDIC:
        flags |= swe.FLG_SIDEREAL
    return flags


def position(body: Body, jd: float, tradition: str = WESTERN) -> tuple[float, float]:
    """(longitude in degrees, daily speed in degrees) for a body."""
    if body.key == "ketu":
        lon, speed = position(RAHU, jd, tradition)
        return (lon + 180.0) % 360.0, speed
    _ensure_init()
    flags = _flags(tradition)
    xx, retflags = swe.calc_ut(jd, body.swe_id, flags)
    if not retflags & swe.FLG_SWIEPH:
        raise RuntimeError(
            f"Swiss Ephemeris data files not found in {EPHE_PATH}; "
            "run engine/scripts/fetch_ephe.sh (refusing to use the Moshier fallback)"
        )
    return xx[0] % 360.0, xx[3]


def longitude(body: Body, jd: float, tradition: str = WESTERN) -> float:
    return position(body, jd, tradition)[0]


def houses(jd: float, lat: float, lon: float, tradition: str = WESTERN) -> tuple[list[float], float, float]:
    """(12 house cusps, ascendant, midheaven) in the tradition's zodiac."""
    _ensure_init()
    if tradition == VEDIC:
        cusps, ascmc = swe.houses_ex(jd, lat, lon, VEDIC_HOUSE_SYSTEM, swe.FLG_SIDEREAL)
    else:
        cusps, ascmc = swe.houses_ex(jd, lat, lon, WESTERN_HOUSE_SYSTEM)
    return [c % 360.0 for c in cusps[:12]], ascmc[0] % 360.0, ascmc[1] % 360.0


def ayanamsa(jd: float) -> float:
    _ensure_init()
    return swe.get_ayanamsa_ut(jd)


def sign_of(lon: float) -> int:
    return int(lon // 30) % 12


def format_position(lon: float) -> str:
    """e.g. 25° Sagittarius (whole degrees, for display)."""
    return f"{int(lon % 30)}° {SIGNS[sign_of(lon)]}"


def format_dms(lon: float) -> str:
    """e.g. 25°36' Aquarius."""
    deg_in_sign = lon % 30
    d = int(deg_in_sign)
    m = int(round((deg_in_sign - d) * 60))
    if m == 60:
        d, m = d + 1, 0
    return f"{d}°{m:02d}' {SIGNS[sign_of(lon)]}"


def angle_diff(a: float, b: float) -> float:
    """Signed smallest difference a - b, in (-180, 180]."""
    d = (a - b) % 360.0
    return d - 360.0 if d > 180.0 else d


def moon_phase_fraction(jd: float) -> float:
    """Illuminated fraction of the Moon's disc (0..1)."""
    _ensure_init()
    attr = swe.pheno_ut(jd, swe.MOON, swe.FLG_SWIEPH)
    return attr[1]
