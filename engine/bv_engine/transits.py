"""Today's sky: transits through natal houses, key aspects with how long they last,
and the Moon (phase, sign, ingress, void of course)."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Callable

from . import ephemeris as E
from .chart import natal_chart, natal_points
from .houses import house_label, house_meaning, house_of
from .profile import BirthData
from .vedic import nakshatra


@dataclass(frozen=True)
class Aspect:
    key: str
    name: str
    angle: float
    glyph: str
    kind: str  # Fusion, Flow, Tension
    weight: float


ASPECTS = [
    Aspect("conjunction", "conjunct", 0.0, "☌", "Fusion", 1.2),
    Aspect("opposition", "opposite", 180.0, "☍", "Tension", 1.1),
    Aspect("square", "square", 90.0, "□", "Tension", 1.1),
    Aspect("trine", "trine", 120.0, "△", "Flow", 1.0),
    Aspect("sextile", "sextile", 60.0, "⚹", "Flow", 0.8),
]
KIND_COLORS = {"Fusion": "#e2b65c", "Flow": "#6cc4c0", "Tension": "#e08a5c"}

# How far (degrees) an aspect is "in effect" for each transiting body, the time
# step for scanning it, and the farthest we look back or ahead (days).
ORB = {"moon": 5.0, "sun": 2.5, "mercury": 2.0, "venus": 2.0, "mars": 2.0,
       "jupiter": 1.5, "saturn": 1.5, "uranus": 1.0, "neptune": 1.0, "pluto": 1.0}
STEP = {"moon": 1 / 24, "sun": 0.25, "mercury": 0.25, "venus": 0.25, "mars": 0.5,
        "jupiter": 1.0, "saturn": 1.0, "uranus": 2.0, "neptune": 2.0, "pluto": 2.0}
WINDOW = {"moon": 3, "sun": 10, "mercury": 60, "venus": 60, "mars": 150,
          "jupiter": 400, "saturn": 600, "uranus": 900, "neptune": 900, "pluto": 900}
BODY_WEIGHT = {"moon": 1.0, "sun": 2.0, "mercury": 1.8, "venus": 1.8, "mars": 2.3,
               "jupiter": 3.0, "saturn": 3.6, "uranus": 3.6, "neptune": 3.6, "pluto": 3.6}
TARGET_WEIGHT = {"sun": 3.0, "moon": 3.0, "asc": 2.8, "mc": 2.4, "mercury": 2.0, "venus": 2.0,
                 "mars": 2.0, "jupiter": 1.4, "saturn": 1.4, "uranus": 1.0, "neptune": 1.0, "pluto": 1.0}
SPEED_ORDER = ["moon", "mercury", "venus", "sun", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"]

# Short, plain-language notes per aspect family (used by the UI and as
# grounding for the writer). Kept deliberately gentle and non-predictive.
KIND_NOTES = {
    "Fusion": "These energies merge and amplify each other.",
    "Flow": "Ease and support. Doors open if you walk through them.",
    "Tension": "Friction that asks for growth. Notice it, then choose.",
}


def _dist(lon_a: float, lon_b: float, angle: float) -> float:
    return abs(abs(E.angle_diff(lon_a, lon_b)) - angle)


def _jd_to_dt(jd: float) -> datetime:
    return E.from_julian_day(jd)


def _find_edge(f: Callable[[float], float], orb: float, t_in: float, step: float, limit: float) -> tuple[float, bool]:
    """Walk from t_in (inside orb) by `step` until f > orb or `limit` is reached,
    then bisect the crossing. Returns (time, reached_limit)."""
    t = t_in
    direction = 1 if step > 0 else -1
    while (t - limit) * direction < 0:
        nxt = t + step
        if f(nxt) > orb:
            lo, hi = t, nxt
            for _ in range(30):
                mid = (lo + hi) / 2
                if f(mid) > orb:
                    hi = mid
                else:
                    lo = mid
            return lo, False
        t = nxt
    return limit, True


def _find_peak(f: Callable[[float], float], start: float, end: float, step: float) -> float:
    """Time of the smallest separation in [start, end]."""
    best_t, best_v = start, f(start)
    n = max(2, int((end - start) / step) + 1)
    for i in range(n + 1):
        t = start + (end - start) * i / n
        v = f(t)
        if v < best_v:
            best_t, best_v = t, v
    # refine with a golden-section style shrink around the best sample
    width = (end - start) / n
    lo, hi = max(start, best_t - width), min(end, best_t + width)
    for _ in range(40):
        m1 = lo + (hi - lo) / 3
        m2 = hi - (hi - lo) / 3
        if f(m1) < f(m2):
            hi = m2
        else:
            lo = m1
    return (lo + hi) / 2


def _exact_passes(f: Callable[[float], float], start: float, end: float, step: float) -> list[float]:
    """Times the aspect perfects (local minima under 0.1 degree). Retrograde
    planets can make the same aspect up to three times."""
    n = max(3, int((end - start) / step) + 1)
    ts = [start + (end - start) * i / n for i in range(n + 1)]
    vs = [f(t) for t in ts]
    out = []
    for i in range(1, n):
        if vs[i] <= vs[i - 1] and vs[i] <= vs[i + 1]:
            t = _find_peak(f, ts[i - 1], ts[i + 1], step / 4)
            if f(t) < 0.1:
                out.append(t)
    return out


def _span_label(days: float) -> str:
    if days < 1.5:
        return "Hours"
    if days < 10:
        return "Days"
    if days < 45:
        return "Weeks"
    return "Months"


def _span_width(days: float) -> int:
    """Bar width (percent) on a log scale from ~6 hours to ~2 years."""
    import math
    d = max(days, 0.25)
    pct = (math.log10(d) - math.log10(0.25)) / (math.log10(730) - math.log10(0.25))
    return int(max(6, min(100, round(pct * 100))))


def _time_window(body_key: str, jd_now: float, f: Callable[[float], float], orb: float) -> dict | None:
    if f(jd_now) > orb:
        return None
    step = STEP[body_key]
    win = WINDOW[body_key]
    start, open_start = _find_edge(f, orb, jd_now, -step, jd_now - win)
    end, open_end = _find_edge(f, orb, jd_now, step, jd_now + win)
    peak = _find_peak(f, start, end, step)
    exacts = _exact_passes(f, start, end, step)
    applying = f(jd_now + step / 4) < f(jd_now)
    return {
        "start": start, "end": end, "peak": peak, "open_start": open_start, "open_end": open_end,
        "applying": applying, "orb_now": f(jd_now), "peak_orb": f(peak), "exacts": exacts,
    }


VEDIC_TRANSITS = ["moon", "mercury", "venus", "sun", "mars", "jupiter", "saturn"]


def _transit_natal_aspects(jd_now: float, natal: list[dict], transit_keys: list[str] = SPEED_ORDER) -> list[dict]:
    out = []
    for tkey in transit_keys:
        body = E.BODIES[tkey]
        lon_now = E.longitude(body, jd_now)
        for target in natal:
            for asp in ASPECTS:
                orb = ORB[tkey]
                if _dist(lon_now, target["lon"], asp.angle) > orb:
                    continue
                f = (lambda t, b=body, tl=target["lon"], a=asp.angle: _dist(E.longitude(b, t), tl, a))
                w = _time_window(tkey, jd_now, f, orb)
                if w is None:
                    continue
                tight = 1 - w["orb_now"] / orb
                score = BODY_WEIGHT[tkey] * TARGET_WEIGHT.get(target["key"], 1.0) * asp.weight * (0.5 + 0.5 * tight)
                out.append({
                    "type": "transit-natal",
                    "transit": tkey, "transit_name": body.name, "transit_glyph": body.glyph,
                    "target": target["key"], "target_name": target["name"], "target_glyph": target["glyph"],
                    "aspect": asp.key, "aspect_name": asp.name, "aspect_glyph": asp.glyph, "kind": asp.kind,
                    "title": f"{body.name} {asp.name} your natal {target['name']}",
                    "glyph": f"{body.glyph} {asp.glyph} {target['glyph']}",
                    "score": round(score, 3),
                    **w,
                })
    return out


def _sky_aspects(jd_now: float, transit_keys: list[str] = SPEED_ORDER) -> list[dict]:
    """Aspects between two transiting planets (the backdrop for everyone). Moon excluded."""
    keys = [k for k in transit_keys if k != "moon"]
    out = []
    for i, a in enumerate(keys):
        for b in keys[i + 1:]:
            ba, bb = E.BODIES[a], E.BODIES[b]
            la, lb = E.longitude(ba, jd_now), E.longitude(bb, jd_now)
            fast = a  # keys are ordered fastest first
            orb = ORB[fast]
            for asp in ASPECTS:
                if _dist(la, lb, asp.angle) > orb:
                    continue
                f = (lambda t, x=ba, y=bb, ang=asp.angle: _dist(E.longitude(x, t), E.longitude(y, t), ang))
                w = _time_window(fast, jd_now, f, orb)
                if w is None:
                    continue
                tight = 1 - w["orb_now"] / orb
                score = 0.6 * BODY_WEIGHT[b] * 1.5 * asp.weight * (0.5 + 0.5 * tight)
                out.append({
                    "type": "sky",
                    "transit": a, "transit_name": ba.name, "transit_glyph": ba.glyph,
                    "target": b, "target_name": bb.name, "target_glyph": bb.glyph,
                    "aspect": asp.key, "aspect_name": asp.name, "aspect_glyph": asp.glyph, "kind": asp.kind,
                    "title": f"{ba.name} {asp.name} {bb.name} in the sky",
                    "glyph": f"{ba.glyph} {asp.glyph} {bb.glyph}",
                    "score": round(score, 3),
                    **w,
                })
    return out


def _fmt_day(dt: datetime, now: datetime) -> str:
    if dt.date() == now.date():
        return "Today"
    if dt.year != now.year:
        return dt.strftime("%b %-d, %Y")
    return dt.strftime("%b %-d")


def _fmt_time(dt: datetime) -> str:
    return dt.strftime("%-I:%M %p").replace(":00 ", " ")


def _describe_window(a: dict, tz, now_local: datetime) -> dict:
    start = _jd_to_dt(a["start"]).astimezone(tz)
    end = _jd_to_dt(a["end"]).astimezone(tz)
    peak = _jd_to_dt(a["peak"]).astimezone(tz)
    days = a["end"] - a["start"]
    label = _span_label(days)
    if label == "Hours":
        if start.date() == end.date():
            dates = f"{_fmt_day(start, now_local)}, {_fmt_time(start)} – {_fmt_time(end)}"
        else:
            dates = f"{_fmt_day(start, now_local)} {_fmt_time(start)} – {_fmt_day(end, now_local)} {_fmt_time(end)}"
        peak_txt = f"Peak {_fmt_time(peak)}" if peak.date() == now_local.date() else f"Peak {peak.strftime('%a')} {_fmt_time(peak)}"
    elif label == "Months":
        fmt = "%b %Y"
        dates = f"{start.strftime(fmt)} – {end.strftime(fmt)}"
        passes = [_jd_to_dt(t).astimezone(tz) for t in a["exacts"]] or [peak]
        peak_txt = "Exact " + ", ".join(p.strftime('%b %-d, %Y') for p in passes)
    else:
        dates = f"{_fmt_day(start, now_local)} – {_fmt_day(end, now_local)}"
        peak_txt = f"Exact {peak.strftime('%a %b %-d')}"
    if a["open_start"]:
        dates = "Before " + dates
    if a["open_end"]:
        dates = dates + " and beyond"
    if a["type"] == "sky":
        orb_txt = f"{a['orb_now']:.0f}° · sky-to-sky"
    else:
        orb_txt = f"{a['orb_now']:.0f}° · {'applying' if a['applying'] else 'separating'}"
    return {
        "start_utc": _jd_to_dt(a["start"]).isoformat(),
        "end_utc": _jd_to_dt(a["end"]).isoformat(),
        "peak_utc": _jd_to_dt(a["peak"]).isoformat(),
        "duration_days": round(days, 2),
        "span": label,
        "wpct": f"{_span_width(days)}%",
        "dates": dates,
        "peak_text": peak_txt,
        "orb_text": orb_txt,
        "exact_utc": [_jd_to_dt(t).isoformat() for t in a["exacts"]],
    }


def select_key_aspects(aspects: list[dict], limit: int = 7) -> list[dict]:
    ranked = sorted(aspects, key=lambda a: -a["score"])
    chosen: list[dict] = []
    # Always keep the Moon's strongest contact: it carries the day's mood.
    moon = next((a for a in ranked if a["transit"] == "moon"), None)
    if moon:
        chosen.append(moon)
    sky_count = 0
    for a in ranked:
        if len(chosen) >= limit:
            break
        if a in chosen:
            continue
        if a["type"] == "sky":
            if sky_count >= 1:
                continue
            sky_count += 1
        chosen.append(a)
    order = {"Hours": 0, "Days": 1, "Weeks": 2, "Months": 3}
    return sorted(chosen, key=lambda a: (order[a["span"]], -a["score"]))


# --- the Moon ---------------------------------------------------------------

PHASES = [
    (22.5, "New Moon"), (67.5, "Waxing Crescent"), (112.5, "First Quarter"), (157.5, "Waxing Gibbous"),
    (202.5, "Full Moon"), (247.5, "Waning Gibbous"), (292.5, "Last Quarter"), (337.5, "Waning Crescent"),
    (360.0, "New Moon"),
]


def _moon_sign_change(jd: float, direction: int, tradition: str) -> float:
    sign = E.sign_of(E.longitude(E.MOON, jd, tradition))
    step = direction / 24
    t = jd
    while E.sign_of(E.longitude(E.MOON, t + step, tradition)) == sign:
        t += step
    lo, hi = sorted((t, t + step))
    for _ in range(30):
        mid = (lo + hi) / 2
        same = E.sign_of(E.longitude(E.MOON, mid, tradition)) == sign
        if direction > 0:
            lo, hi = (mid, hi) if same else (lo, mid)
        else:
            lo, hi = (lo, mid) if same else (mid, hi)
    return (lo + hi) / 2


def _last_moon_aspect(jd_from: float, jd_to: float) -> float | None:
    """Time of the Moon's last exact Ptolemaic aspect to Sun..Pluto in [jd_from, jd_to] (tropical)."""
    others = [b for b in E.PLANETS if b.key != "moon"]
    angles = [0, 60, 90, 120, 180, -60, -90, -120]
    last = None
    step = 1 / 48
    n = int((jd_to - jd_from) / step) + 1
    prev = {}
    for i in range(n + 1):
        t = min(jd_from + i * step, jd_to)
        m = E.longitude(E.MOON, t)
        for b in others:
            lon = E.longitude(b, t)
            for ang in angles:
                g = E.angle_diff(m - lon, ang)
                key = (b.key, ang)
                if key in prev and abs(g) < 20 and abs(prev[key][1]) < 20 and (g > 0) != (prev[key][1] > 0):
                    lo, hi, glo = prev[key][0], t, prev[key][1]
                    for _ in range(25):
                        mid = (lo + hi) / 2
                        gm = E.angle_diff(E.longitude(E.MOON, mid) - E.longitude(b, mid), ang)
                        if (gm > 0) == (glo > 0):
                            lo, glo = mid, gm
                        else:
                            hi = mid
                    root = (lo + hi) / 2
                    if last is None or root > last:
                        last = root
                prev[key] = (t, g)
    return last


def moon_today(jd_now: float, tradition: str, tz) -> dict:
    moon_lon = E.longitude(E.MOON, jd_now, tradition)
    elong = (E.longitude(E.MOON, jd_now) - E.longitude(E.SUN, jd_now)) % 360
    phase = next(name for limit, name in PHASES if elong < limit)
    lit = E.moon_phase_fraction(jd_now)
    entered = _moon_sign_change(jd_now, -1, tradition)
    leaves = _moon_sign_change(jd_now, 1, tradition)
    out = {
        "sign": E.SIGNS[E.sign_of(moon_lon)],
        "pos": E.format_position(moon_lon),
        "phase": phase,
        "waxing": elong < 180,
        "illumination": round(lit, 3),
        "elongation": round(elong, 2),
        "entered_sign_utc": _jd_to_dt(entered).isoformat(),
        "leaves_sign_utc": _jd_to_dt(leaves).isoformat(),
    }
    # Void of course (a Western technique, computed in the tropical zodiac).
    t_entered = _moon_sign_change(jd_now, -1, E.WESTERN)
    t_leaves = _moon_sign_change(jd_now, 1, E.WESTERN)
    last = _last_moon_aspect(t_entered, t_leaves)
    if last is not None:
        voc_start, voc_end = last, t_leaves
    else:
        voc_start, voc_end = t_entered, t_leaves
    if voc_end < jd_now:  # should not happen, kept for safety
        voc_start = voc_end = None
    if voc_start is not None:
        out["void_of_course"] = {
            "start_utc": _jd_to_dt(voc_start).isoformat(),
            "end_utc": _jd_to_dt(voc_end).isoformat(),
            "now": voc_start <= jd_now < voc_end,
        }
    if tradition == E.VEDIC:
        nak = nakshatra(moon_lon)
        out["nakshatra"] = {k: nak[k] for k in ("name", "pada", "lord")}
    # Human text in the display time zone
    ent_local = _jd_to_dt(entered).astimezone(tz)
    now_local = _jd_to_dt(jd_now).astimezone(tz)
    lines = [f"{round(lit * 100)}% lit · {'waxing' if elong < 180 else 'waning'}"]
    lines[0] += f" · entered {out['sign']} {_fmt_day(ent_local, now_local).replace('Today', '').strip()} {_fmt_time(ent_local)}".replace("  ", " ")
    if "void_of_course" in out:
        vs = _jd_to_dt(voc_start).astimezone(tz)
        ve = _jd_to_dt(voc_end).astimezone(tz)
        if out["void_of_course"]["now"]:
            lines.append(f"Void of course now, until {ve.strftime('%a')} {_fmt_time(ve)}")
        else:
            lines.append(f"Next void of course {vs.strftime('%a')} {_fmt_time(vs)} – {_fmt_time(ve)}")
    if tradition == E.VEDIC:
        lines.append(f"Nakshatra {out['nakshatra']['name']}, pada {out['nakshatra']['pada']}")
    out["title"] = f"{phase} in {out['sign']}"
    out["detail"] = lines
    return out


# --- everything for one day -------------------------------------------------

def transits_for(birth: BirthData, when: datetime, tradition: str, display_tz=None) -> dict:
    tz = display_tz or birth.birth_local().tzinfo
    jd_now = E.julian_day(when)
    now_local = when.astimezone(tz)
    natal = natal_chart(birth, tradition, now=when)
    western_natal = natal if tradition == E.WESTERN else natal_chart(birth, E.WESTERN)

    # Planets through natal houses (tradition-specific zodiac and houses).
    planets = []
    for body in E.bodies_for(tradition):
        lon, speed = E.position(body, jd_now, tradition)
        h = house_of(lon, natal["cusps"])
        retro = speed < 0 and body.key not in ("rahu", "ketu")
        planets.append({
            "key": body.key, "g": body.glyph, "name": body.name, "lon": round(lon, 4),
            "pos": E.format_position(lon) + (" ℞" if retro else ""),
            "retrograde": retro, "house": house_label(h, tradition), "house_number": h,
            "meaning": house_meaning(h, tradition),
        })

    # Aspects are angular relationships: identical in either zodiac, so we use the
    # tropical positions and the Western natal points (planets + Ascendant + MC).
    # Vedic mode keeps to the seven classical grahas (no Uranus, Neptune, Pluto).
    if tradition == E.VEDIC:
        keys = VEDIC_TRANSITS
        targets = [dict(p, name="Lagna") if p["key"] == "asc" else p
                   for p in natal_points(western_natal) if p["key"] in VEDIC_TRANSITS + ["asc"]]
    else:
        keys, targets = SPEED_ORDER, natal_points(western_natal)
    raw = _transit_natal_aspects(jd_now, targets, keys) + _sky_aspects(jd_now, keys)
    for a in raw:
        a.update(_describe_window(a, tz, now_local))
    key = select_key_aspects(raw)
    for a in key:
        a["col"] = KIND_COLORS[a["kind"]]
        a["note_hint"] = KIND_NOTES[a["kind"]]
    clean = lambda a: {k: v for k, v in a.items() if k not in ("start", "end", "peak", "exacts")}

    return {
        "tradition": tradition,
        "when_utc": when.astimezone(timezone.utc).isoformat(),
        "local_date": now_local.date().isoformat(),
        "weekday": now_local.strftime("%A"),
        "date_label": now_local.strftime("%B %-d"),
        "display_tz": str(tz),
        "natal": natal,
        "planets": planets,
        "aspects": [clean(a) for a in key],
        "all_aspects": [clean(a) for a in sorted(raw, key=lambda a: -a["score"])],
        "moon": moon_today(jd_now, tradition, tz),
    }
