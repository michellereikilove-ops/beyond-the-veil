"""Future forecast: a month overview (major events plus slow transits in effect) and a
personal year from birthday to birthday (solar return, outer-planet transits,
eclipses, big stations and ingresses, and Vedic dasha changes)."""
from __future__ import annotations

import calendar as pycal
import json
import re
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from pydantic import BaseModel, Field

from . import ephemeris as E
from .chart import natal_chart
from .events import (ASPECT_WORD, BODY_WEIGHT, KIND_COLORS, SLOW_V, SLOW_W, TARGET_WEIGHT, Ctx, _aspect_kind,
                     _bisect, _natal_event, cap, dt_of, events_for_dates, fmt_date, ingresses, jd_of, local_range,
                     lunations, make_ctx, natal_aspect_hits, station_times, stations)
from .houses import house_label
from .profile import BirthData
from .reading import language as L
from .reading.writer import DISCLAIMER_RE, claude_write, has_claude_credentials
from .vedic import vimshottari

MONTH_MIN_WEIGHT = 2.5
SLOW_ORB = {"jupiter": 2.0, "saturn": 2.0, "uranus": 1.5, "neptune": 1.5, "pluto": 1.5, "rahu": 3.0, "ketu": 3.0}
YEAR_TARGETS = ["sun", "moon", "asc", "mc", "mercury", "venus", "mars"]


def _family(aspect: str) -> str:
    return "Fusion" if aspect == "conjunction" else ("Flow" if aspect in ("trine", "sextile") else "Tension")


def _theme_word(candidates: list[dict]) -> str:
    """One capitalised word from the heaviest personal transit (Kat: precise, living)."""
    for c in sorted(candidates, key=lambda c: -c["weight"]):
        body = c.get("body")
        if body in ("rahu", "ketu"):
            return "SEEK" if body == "rahu" else "RELEASE"
        key = (body, _family(c.get("aspect", "conjunction")))
        if key in L.WORDS:
            return L.WORDS[key][0]
    return "BEGIN"


# --- slow transits in effect -------------------------------------------------

def slow_in_effect(ctx: Ctx, start: float, end: float) -> list[dict]:
    """Outer-planet contacts to natal points that are within orb at some point in [start, end]."""
    out = []
    movers = SLOW_V if ctx.vedic else SLOW_W
    for key in movers:
        body = E.BODIES[key]
        asps = ("conjunction",) if key in ("rahu", "ketu") else ("conjunction", "opposition", "square", "trine", "sextile")
        for tk in YEAR_TARGETS:
            if tk not in ctx.points:
                continue
            nlon = ctx.points[tk]["lon"]
            for asp in asps:
                ang = {"conjunction": 0, "sextile": 60, "square": 90, "trine": 120, "opposition": 180}[asp]
                days_in = []
                t = start
                while t < end:
                    d = abs(abs(E.angle_diff(E.longitude(body, t, ctx.tradition), nlon)) - ang)
                    if d <= SLOW_ORB[key]:
                        days_in.append(t)
                    t += 1.0
                if not days_in:
                    continue
                kind = _aspect_kind(key, asp)
                s_loc = dt_of(days_in[0]).astimezone(ctx.tz).date()
                e_loc = dt_of(days_in[-1]).astimezone(ctx.tz).date()
                whole = days_in[0] - start < 1.5 and end - days_in[-1] < 1.5
                verb = L.ASPECT_VERB[asp]
                hint = (L.FLOW_HINT if kind == "Flow" else L.TENSION_HINT)[key]
                out.append({
                    "body": key, "target": tk, "aspect": asp, "kind": kind, "color": KIND_COLORS[kind],
                    "title": f"{body.name} {ASPECT_WORD[asp]} your natal {ctx.points[tk]['name']}",
                    "note": f"{cap(L.TRANSIT_VOICE[key])} {verb} {L.NATAL_POINT[tk]}. {hint}",
                    "date": "All month" if whole else f"{fmt_date(s_loc)}–{fmt_date(e_loc) if e_loc.month != s_loc.month else e_loc.day}",
                    "weight": round(BODY_WEIGHT[key] * TARGET_WEIGHT[tk], 2),
                })
    out.sort(key=lambda s: -s["weight"])
    return out


# --- written summary (template or Claude) -----------------------------------

class ForecastText(BaseModel):
    word: str = Field(description="One capitalised word that embodies the period for this chart")
    summary: str = Field(description="One paragraph, 60 to 120 words, connecting the main events")


FORECAST_SYSTEM = """You write the forecast overview for BEYONDtheVEIL, a private astrology app for one person.
Return a WORD (one single capitalised word that embodies the period for this natal chart: precise,
living, be-ing, embody, embrace) and a SUMMARY: one digestible paragraph of 60 to 120 words that
connects the main events and leaves room for contemplation of Self. Speak to the reader as "you".
Only use events in the fact sheet. Refer to houses by number and name, for example "your 10 Career house".
No degrees or orbs. No entertainment disclaimers."""


def check_text(t: ForecastText, facts: dict) -> list[str]:
    problems = []
    if not re.fullmatch(r"[A-Z]{3,14}", t.word):
        problems.append("WORD must be one capitalised word of letters only")
    n = len(t.summary.split())
    if not 40 <= n <= 160:
        problems.append(f"SUMMARY should be 60 to 120 words (got {n})")
    if DISCLAIMER_RE.search(t.summary):
        problems.append("no disclaimers")
    if re.search(r"°|\borbs?\b|degree", t.summary, re.I):
        problems.append("no degrees or orbs")
    return problems


def write_text(facts: dict, template: ForecastText) -> tuple[ForecastText, str]:
    if has_claude_credentials():
        t = claude_write(FORECAST_SYSTEM, facts, ForecastText, check_text)
        if t is not None:
            return t, "claude"
    return template, "template"


def _join(parts: list[str]) -> str:
    return parts[0] if len(parts) == 1 else ", ".join(parts[:-1]) + " and " + parts[-1]


# --- month ------------------------------------------------------------------

def month_forecast(birth: BirthData, tradition: str, tz: ZoneInfo, year: int, month: int) -> dict:
    first = date(year, month, 1)
    last = date(year, month, pycal.monthrange(year, month)[1])
    ctx = make_ctx(birth, tradition, tz)
    s, e = local_range(tz, first, last)
    evs = events_for_dates(birth, tradition, tz, first, last)
    major = [ev for ev in evs if ev["weight"] >= MONTH_MIN_WEIGHT and ev["kind"] != "Void Moon"]
    slow = slow_in_effect(ctx, s, e)
    # Slow-planet exact hits are already covered by the slow list.
    major = [ev for ev in major if not (ev.get("personal") and ev.get("body") in SLOW_W + SLOW_V)]

    items = []
    for ev in major:
        d = date.fromisoformat(ev["date"])
        items.append({"date": fmt_date(d), "iso": ev["date"], "title": ev["title"], "note": ev["tip"],
                      "kind": "Eclipse" if ev.get("eclipse") else ev["kind"], "color": ev["color"]})
    for sl in slow:
        items.append({"date": sl["date"], "iso": None, "title": sl["title"], "note": sl["note"],
                      "kind": "Slow transit", "color": sl["color"]})

    # Template summary.
    word = _theme_word(slow + [ev for ev in major if ev.get("personal")])
    month_name = f"{first:%B}"
    parts = [f"The word for {month_name} is {word.capitalize()}."]
    for ev in major:
        if ev["kind"] == "Lunation" and ev.get("phase") in ("New Moon", "Full Moon"):
            what = ev["title"].split(" · ")[0]
            if ev.get("phase") == "New Moon":
                parts.append(f"The {what} opens your {ev['house_label']} house.")
            else:
                parts.append(f"The {what} brings your {ev['house_label']} house to fullness.")
    st = [ev for ev in major if ev["kind"] == "Station"]
    if st:
        grouped: dict[tuple, list[str]] = {}
        for ev in st:
            grouped.setdefault((ev["direction"], ev["house_label"]), []).append(E.BODIES[ev["body"]].name)
        bits = [f"{_join(names)} turn{'s' if len(names) == 1 else ''} {d} in your {h} house" for (d, h), names in grouped.items()]
        parts.append(cap(_join(bits)) + ".")
    if slow:
        sl = slow[0]
        parts.append(f"Underneath it all, {L.TRANSIT_VOICE[sl['body']]} {L.ASPECT_VERB[sl['aspect']]} {L.NATAL_POINT[sl['target']]}, a slow tide that lasts beyond this month.")
    season = next((ev for ev in major if ev["kind"] == "Ingress" and ev.get("body") == "sun"), None)
    if season:
        parts.append(f"The {season['title'].split(' · ')[0]} on {fmt_date(date.fromisoformat(season['date']))} is a natural moment to set a long-range intention.")
    template = ForecastText(word=word, summary=" ".join(parts))
    facts = {"period": f"{first:%B %Y}", "tradition": tradition,
             "events": [{k: i[k] for k in ("date", "title", "note", "kind")} for i in items]}
    text, writer = write_text(facts, template)
    prev_m = (first - timedelta(days=1)).replace(day=1)
    next_m = last + timedelta(days=1)
    return {
        "view": "month", "tradition": tradition, "month": f"{year:04d}-{month:02d}", "title": f"{first:%B %Y}",
        "word": text.word, "summary": text.summary, "writer": writer, "items": items,
        "prev": prev_m.strftime("%Y-%m"), "next": next_m.strftime("%Y-%m"),
    }


# --- year (birthday to birthday) --------------------------------------------

def solar_return(birth: BirthData, tradition: str, year: int) -> float:
    """Julian day when the Sun returns to its natal longitude in `year`."""
    natal = natal_chart(birth, tradition)
    sun_lon = next(p["lon"] for p in natal["planets"] if p["key"] == "sun")
    b = birth.birth_local()
    try:
        guess = datetime(year, b.month, b.day, 12, tzinfo=timezone.utc)
    except ValueError:  # 29 February
        guess = datetime(year, 3, 1, 12, tzinfo=timezone.utc)
    t0 = jd_of(guess) - 4
    f = lambda t: E.angle_diff(E.longitude(E.SUN, t, tradition), sun_lon)  # noqa: E731
    t = t0
    while t < t0 + 8:
        if (f(t) > 0) != (f(t + 0.5) > 0) and abs(f(t)) < 10:
            return _bisect(f, t, t + 0.5)
        t += 0.5
    raise RuntimeError("solar return not found")


def personal_year(birth: BirthData, tradition: str, today: date) -> tuple[float, float]:
    sr = solar_return(birth, tradition, today.year)
    if dt_of(sr).date() > today:
        sr = solar_return(birth, tradition, today.year - 1)
    nxt = solar_return(birth, tradition, dt_of(sr).year + 1)
    return sr, nxt


def year_forecast(birth: BirthData, tradition: str, tz: ZoneInfo, today: date, start_year: int | None = None) -> dict:
    if start_year is not None:
        sr = solar_return(birth, tradition, start_year)
        nxt = solar_return(birth, tradition, start_year + 1)
    else:
        sr, nxt = personal_year(birth, tradition, today)
    ctx = make_ctx(birth, tradition, tz)
    span = nxt - sr
    loc = lambda jd: dt_of(jd).astimezone(tz).date()  # noqa: E731

    items: list[dict] = []

    def add(jd: float, title: str, note: str, kind: str, weight: float, end_jd: float | None = None):
        d = loc(jd)
        label = fmt_date(d, with_year=True)
        if end_jd is not None:
            e = loc(end_jd)
            label += f" – {fmt_date(e, with_year=True)}"
        items.append({"date": label, "iso": d.isoformat(), "title": title, "note": note, "kind": kind,
                      "color": KIND_COLORS.get(kind, "#e2b65c"), "pos": round(100 * (jd - sr) / span, 1),
                      "weight": round(weight, 2)})

    # Solar return, with the return Ascendant at the birth place.
    _, r_asc, _ = E.houses(sr, birth.lat, birth.lon, tradition)
    asc_sign = E.SIGNS[E.sign_of(r_asc)]

    # Outer-planet transits to natal points, grouped across retrograde passes.
    movers = SLOW_V if ctx.vedic else SLOW_W
    hits = natal_aspect_hits(ctx, sr, nxt, movers, targets=YEAR_TARGETS)
    groups: dict[tuple, list[float]] = {}
    for h in hits:
        if h["aspect"] == "sextile" and h["mover"] not in ("jupiter", "saturn"):
            continue
        groups.setdefault((h["mover"], h["target"], h["aspect"]), []).append(h["jd"])
    transit_items = []
    for (mover, target, asp), jds in groups.items():
        ev = _natal_event(ctx, {"jd": jds[0], "mover": mover, "target": target, "aspect": asp})
        note = ev["tip"]
        if len(jds) > 1:
            dates = [fmt_date(loc(j), with_year=loc(j).year != loc(jds[0]).year) for j in jds]
            note += f" Exact {len(jds)} times: {_join(dates)}."
        else:
            note = "Exact. " + note
        transit_items.append((jds[0], ev["title"], note, ev["kind"], ev["weight"], mover, asp))
    for jd, title, note, kind, w, _, _ in transit_items:
        add(jd, title, note, kind, w)

    # Eclipses, big stations and ingresses.
    for ev in lunations(ctx, sr, nxt):
        if ev.get("eclipse"):
            add(jd_of(datetime.fromisoformat(ev["utc"])), ev["title"].split(" · ")[0], ev["tip"], "Lunation", ev["weight"])
    for ev in stations(ctx, sr, nxt):
        if ev["body"] in ("jupiter", "saturn"):
            add(jd_of(datetime.fromisoformat(ev["utc"])), ev["title"], ev["tip"], "Station", ev["weight"])
    # Mercury retrograde periods as one item each.
    found = station_times("mercury", sr - 30, nxt, tradition)
    for i, (jd, d) in enumerate(found):
        if d == "retrograde" and jd >= sr:
            end = next((j for j, dd in found[i + 1:] if dd == "direct"), None)
            sign = E.SIGNS[E.sign_of(E.longitude(E.MERCURY, jd, tradition))]
            add(jd, f"Mercury retrograde in {sign}", L.RETRO_TIP["mercury"], "Station", 2.0, end_jd=end)
    big = ["jupiter", "saturn", "rahu"] if ctx.vedic else ["jupiter", "saturn", "uranus", "neptune", "pluto"]
    for ev in ingresses(ctx, sr, nxt, keys=big):
        add(jd_of(datetime.fromisoformat(ev["utc"])), ev["title"], ev["tip"], "Ingress", ev["weight"])

    # Vedic: dasha periods that begin inside the year.
    if ctx.vedic:
        natal = natal_chart(birth, tradition)
        moon = next(p for p in natal["planets"] if p["key"] == "moon")
        b_utc = birth.birth_utc()
        for md in vimshottari(moon["lon"], b_utc):
            if sr <= jd_of(md["start"]) < nxt:
                add(jd_of(md["start"]), f"{md['lord']} Mahadasha begins",
                    "A new chapter of years opens, coloured by its ruling planet.", "Station", 5.0)
            for ad in md["antardashas"]:
                if sr <= jd_of(ad["start"]) < nxt:
                    add(jd_of(ad["start"]), f"{ad['lord']} antardasha begins",
                        f"Within {md['lord']} Mahadasha. {L.DASHA_TONE.get(ad['lord'], '')}".strip(), "Station", 3.0)

    items.sort(key=lambda i: (i["iso"], -i["weight"]))

    # Theme word and summary.
    cands = [{"body": m, "aspect": a, "weight": w} for _, _, _, _, w, m, a in transit_items]
    word = _theme_word(cands)
    top = sorted(transit_items, key=lambda t: -t[4])[:3]
    parts = [f"The word for this year is {word.capitalize()}."]
    for jd, title, note, kind, w, mover, asp in top:
        target = title.split("your natal ")[-1]
        tkey = next(k for k, p in ctx.points.items() if p["name"] == target)
        parts.append(f"{cap(L.TRANSIT_VOICE[mover])} {L.ASPECT_VERB[asp]} {L.NATAL_POINT[tkey]}, exact around {fmt_date(loc(jd))}.")
    ecl = [i for i in items if "eclipse" in i["title"]]
    if ecl:
        houses = []
        for i in ecl:
            m = re.search(r"Your (.+?) house", i["note"])
            if m and m.group(1) not in houses:
                houses.append(m.group(1))
        if houses:
            parts.append(f"Eclipses light up your {_join(houses)} houses, asking for fresh beginnings there.")
    if ctx.vedic:
        da = [i["title"] for i in items if "dasha" in i["title"]]
        if da:
            parts.append(f"In the Vedic timing, the {da[0]}.")
    template = ForecastText(word=word, summary=" ".join(parts))
    facts = {"period": f"Personal year {loc(sr):%b %-d, %Y} to {loc(nxt):%b %-d, %Y}", "tradition": tradition,
             "solar_return_ascendant": asc_sign,
             "events": [{k: i[k] for k in ("date", "title", "note", "kind")} for i in items]}
    text, writer = write_text(facts, template)

    sr_note = f"Your Year of {text.word.capitalize()} begins. Return {'Lagna' if ctx.vedic else 'Ascendant'} in {asc_sign} (cast for your birthplace)."
    items.insert(0, {"date": fmt_date(loc(sr), True), "iso": loc(sr).isoformat(), "title": "Solar return",
                     "note": sr_note, "kind": "Lunation", "color": "#e2b65c", "pos": 0.0, "weight": 9})
    items.append({"date": fmt_date(loc(nxt), True), "iso": loc(nxt).isoformat(), "title": "Next solar return",
                  "note": "The cycle closes and a new one opens.", "kind": "Lunation", "color": "#e2b65c",
                  "pos": 100.0, "weight": 9})
    mid = loc(sr + span / 2)
    return {
        "view": "year", "tradition": tradition,
        "start": loc(sr).isoformat(), "end": loc(nxt).isoformat(),
        "title": f"{fmt_date(loc(sr), True)} – {fmt_date(loc(nxt), True)}",
        "solar_return_utc": dt_of(sr).isoformat(), "return_ascendant": asc_sign,
        "word": text.word, "summary": text.summary, "writer": writer,
        "items": items,
        "axis": [f"{loc(sr):%b}".upper(), f"{mid:%b}".upper(), f"{loc(nxt):%b}".upper()],
        "prev": dt_of(sr).year - 1, "next": dt_of(sr).year + 1, "year": dt_of(sr).year,
    }
