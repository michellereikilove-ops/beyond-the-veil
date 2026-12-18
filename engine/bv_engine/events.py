"""Sky events for planning: stations and retrogrades, lunations and eclipses, sign
ingresses, void-of-course Moon windows, and exact transits to the natal chart.

Every event is computed with Swiss Ephemeris and timed to the minute by bisection.
Times come back in UTC and in the display time zone."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
import json
from typing import Callable
from zoneinfo import ZoneInfo

import swisseph as swe

from . import ephemeris as E
from .chart import natal_chart
from .houses import house_label, house_meaning, house_of
from .profile import BirthData
from .reading import language as L
from .transits import _last_moon_aspect, _moon_sign_change

# Event kinds and their colors (match the Calendar legend in the mockups).
KIND_COLORS = {
    "Station": "#b79cf0", "Lunation": "#e2b65c", "Tension": "#e08a5c",
    "Flow": "#6cc4c0", "Ingress": "#8fb8e8", "Void Moon": "#9fb0bf",
}
KINDS = list(KIND_COLORS)

MOVERS_W = ["sun", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"]
MOVERS_V = ["sun", "mercury", "venus", "mars", "jupiter", "saturn"]
STATIONERS_W = ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"]
STATIONERS_V = ["mercury", "venus", "mars", "jupiter", "saturn"]
SLOW_W = ["jupiter", "saturn", "uranus", "neptune", "pluto"]
SLOW_V = ["jupiter", "saturn", "rahu", "ketu"]
TARGETS_W = ["sun", "moon", "asc", "mc", "mercury", "venus", "mars", "jupiter", "saturn"]
TARGETS_V = ["sun", "moon", "asc", "mercury", "venus", "mars", "jupiter", "saturn"]
FAST = {"sun", "mercury", "venus", "mars"}

ASPECT_ANGLES = {"conjunction": 0, "sextile": 60, "square": 90, "trine": 120, "opposition": 180}
ASPECT_WORD = {"conjunction": "conjunct", "sextile": "sextile", "square": "square", "trine": "trine", "opposition": "opposite"}
SOFT_CONJ = {"sun", "mercury", "venus", "jupiter"}  # conjunctions that read as Flow

BODY_WEIGHT = {"sun": 1.6, "mercury": 1.4, "venus": 1.4, "mars": 1.8, "jupiter": 2.6,
               "saturn": 3.0, "uranus": 3.0, "neptune": 3.0, "pluto": 3.0, "rahu": 2.6, "ketu": 2.6}
TARGET_WEIGHT = {"sun": 1.6, "moon": 1.6, "asc": 1.5, "mc": 1.3, "mercury": 1.1, "venus": 1.1,
                 "mars": 1.1, "jupiter": 0.8, "saturn": 0.8}

VEDIC_SIGN = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya",
              "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"]
SEASON = {0: "Equinox", 3: "Solstice", 6: "Equinox", 9: "Solstice"}
LUNATION_NAMES = {0: "New Moon", 90: "First Quarter Moon", 180: "Full Moon", 270: "Last Quarter Moon"}


@dataclass
class Ctx:
    """Everything an event needs to be described for one person and tradition."""
    birth: BirthData
    tradition: str
    tz: ZoneInfo
    cusps: list[float]
    points: dict[str, dict]  # natal targets: key -> {name, lon}

    @property
    def vedic(self) -> bool:
        return self.tradition == E.VEDIC

    def house(self, lon: float) -> int:
        return house_of(lon, self.cusps)

    def hlabel(self, n: int) -> str:
        return house_label(n, self.tradition)


def make_ctx(birth: BirthData, tradition: str, tz: ZoneInfo) -> Ctx:
    chart = natal_chart(birth, tradition)
    targets = TARGETS_V if tradition == E.VEDIC else TARGETS_W
    points = {}
    for p in chart["planets"]:
        if p["key"] in targets:
            points[p["key"]] = {"name": p["name"], "lon": p["lon"]}
    if not birth.time_unknown:
        points["asc"] = {"name": "Lagna" if tradition == E.VEDIC else "Ascendant", "lon": chart["ascendant"]["lon"]}
        if tradition == E.WESTERN:
            points["mc"] = {"name": "Midheaven", "lon": chart["midheaven"]["lon"]}
    return Ctx(birth, tradition, tz, chart["cusps"], points)


# --- time helpers -----------------------------------------------------------

def jd_of(dt: datetime) -> float:
    return E.julian_day(dt)


def dt_of(jd: float) -> datetime:
    return E.from_julian_day(jd)


def cap(s: str) -> str:
    return s[:1].upper() + s[1:]


def fmt_time(dt: datetime) -> str:
    return dt.strftime("%-I:%M %p").replace(":00 ", " ")


def fmt_date(d: date, with_year: bool = False) -> str:
    return d.strftime("%b %-d, %Y") if with_year else d.strftime("%b %-d")


def _bisect(f: Callable[[float], float], lo: float, hi: float, iters: int = 40) -> float:
    flo = f(lo)
    for _ in range(iters):
        mid = (lo + hi) / 2
        fm = f(mid)
        if (fm > 0) == (flo > 0):
            lo, flo = mid, fm
        else:
            hi = mid
    return (lo + hi) / 2


def _roots(f: Callable[[float], float], start: float, end: float, step: float, guard: float = 30.0) -> list[float]:
    """Times where a signed angle function crosses zero (not where it wraps at +-180)."""
    out = []
    t0, f0 = start, f(start)
    n = max(1, int((end - start) / step + 0.999))
    for i in range(1, n + 1):
        t1 = min(start + i * step, end)
        f1 = f(t1)
        if (f0 > 0) != (f1 > 0) and abs(f0) < guard and abs(f1) < guard:
            out.append(_bisect(f, t0, t1))
        t0, f0 = t1, f1
    return out


# --- event construction -----------------------------------------------------

def _event(ctx: Ctx, jd: float, kind: str, title: str, tip: str, weight: float, *,
           key: str, end_jd: float | None = None, **extra) -> dict:
    utc = dt_of(jd)
    local = utc.astimezone(ctx.tz)
    ev = {
        "id": f"{key}-{utc:%Y%m%d%H%M}",
        "kind": kind,
        "color": KIND_COLORS[kind],
        "title": title,
        "tip": tip,
        "weight": round(weight, 2),
        "utc": utc.isoformat(),
        "local": local.isoformat(),
        "date": local.date().isoformat(),
        "time": fmt_time(local),
    }
    if end_jd is not None:
        end_local = dt_of(end_jd).astimezone(ctx.tz)
        ev["end_utc"] = dt_of(end_jd).isoformat()
        ev["end_local"] = end_local.isoformat()
        ev["end_date"] = end_local.date().isoformat()
        ev["end_time"] = fmt_time(end_local)
    ev.update(extra)
    return ev


def _house_bits(ctx: Ctx, lon: float) -> dict:
    n = ctx.house(lon)
    return {"house": n, "house_label": ctx.hlabel(n)}


def _sign_name(ctx: Ctx, lon: float) -> str:
    return E.SIGNS[E.sign_of(lon)]


# --- stations and retrograde periods ----------------------------------------

def _speed(body: E.Body, tradition: str) -> Callable[[float], float]:
    return lambda t: E.position(body, t, tradition)[1]


def station_times(key: str, start: float, end: float, tradition: str = E.WESTERN) -> list[tuple[float, str]]:
    """(jd, 'retrograde' | 'direct') for each station of a body in [start, end]."""
    body = E.BODIES[key]
    f = _speed(body, tradition)
    out = []
    t0, s0 = start, f(start)
    t = start
    while t < end:
        t1 = min(t + 1.0, end)
        s1 = f(t1)
        if (s0 > 0) != (s1 > 0):
            root = _bisect(f, t0, t1)
            out.append((root, "retrograde" if s0 > 0 else "direct"))
        t0, s0, t = t1, s1, t1
    return out


def stations(ctx: Ctx, start: float, end: float) -> list[dict]:
    out = []
    for key in (STATIONERS_V if ctx.vedic else STATIONERS_W):
        body = E.BODIES[key]
        for jd, direction in station_times(key, start, end, ctx.tradition):
            lon = E.longitude(body, jd, ctx.tradition)
            hb = _house_bits(ctx, lon)
            sign = _sign_name(ctx, lon)
            title = f"{body.name} stations {direction} in {sign}"
            tip = f"{L.STATION_TIP[key][direction]} Your {hb['house_label']} house."
            w = 3.4 if key in ("mercury", "venus", "mars") else 2.8
            out.append(_event(ctx, jd, "Station", title, tip, w, key=f"station-{key}", body=key,
                              direction=direction, sign=sign, **hb))
    return out


def retrograde_periods(ctx: Ctx, start: float, end: float) -> list[dict]:
    """Retrograde periods that touch [start, end], with their full start and end."""
    out = []
    for key in (STATIONERS_V if ctx.vedic else STATIONERS_W):
        body = E.BODIES[key]
        back = 230 if key not in ("mercury", "venus") else 60
        found = station_times(key, start - back, end + back, ctx.tradition)
        retro_at_start = E.position(body, start - back, ctx.tradition)[1] < 0
        periods = []
        cur = start - back if retro_at_start else None
        for jd, d in found:
            if d == "retrograde":
                cur = jd
            elif cur is not None:
                periods.append((cur, jd, cur > start - back))
                cur = None
        if cur is not None:
            periods.append((cur, None, cur > start - back))
        for s, e, known_start in periods:
            if (e is None or e >= start) and s <= end:
                s_loc = dt_of(s).astimezone(ctx.tz).date()
                e_loc = dt_of(e).astimezone(ctx.tz).date() if e else None
                span = end - start
                left = max(0.0, (s - start) / span)
                right = min(1.0, ((e if e else end) - start) / span)
                sign = _sign_name(ctx, E.longitude(body, max(s, start), ctx.tradition))
                out.append({
                    "body": key,
                    "name": f"{body.name} ℞",
                    "sign": sign,
                    "start": s_loc.isoformat() if known_start else None,
                    "end": e_loc.isoformat() if e_loc else None,
                    "left": round(left * 100, 1),
                    "width": round(max(0.0, right - left) * 100, 1),
                    "tip": L.RETRO_TIP[key],
                })
    order = {k: i for i, k in enumerate(STATIONERS_W)}
    out.sort(key=lambda b: (order[b["body"]], b["start"] or ""))
    return out


def next_mercury_retrograde(ctx: Ctx, after: float) -> tuple[date, date] | None:
    found = station_times("mercury", after, after + 160, ctx.tradition)
    s = next((jd for jd, d in found if d == "retrograde"), None)
    if s is None:
        return None
    e = next((jd for jd, d in found if d == "direct" and jd > s), None)
    if e is None:
        return None
    return dt_of(s).astimezone(ctx.tz).date(), dt_of(e).astimezone(ctx.tz).date()


# --- ingresses ----------------------------------------------------------------

def ingresses(ctx: Ctx, start: float, end: float, keys: list[str] | None = None) -> list[dict]:
    keys = keys or (["sun", "mercury", "venus", "mars", "jupiter", "saturn", "rahu"] if ctx.vedic else MOVERS_W)
    out = []
    for key in keys:
        body = E.BODIES[key]
        sign_at = lambda t: E.sign_of(E.longitude(body, t, ctx.tradition))  # noqa: E731
        t0, s0 = start, sign_at(start)
        t = start
        while t < end:
            t1 = min(t + 1.0, end)
            s1 = sign_at(t1)
            if s1 != s0:
                lo, hi = t0, t1
                for _ in range(40):
                    mid = (lo + hi) / 2
                    if sign_at(mid) == s0:
                        lo = mid
                    else:
                        hi = mid
                jd = (lo + hi) / 2
                out.append(_ingress_event(ctx, key, jd, s1, retro=E.position(body, jd, ctx.tradition)[1] < 0))
            t0, s0, t = t1, s1, t1
    return out


def _ingress_event(ctx: Ctx, key: str, jd: float, sign_idx: int, retro: bool) -> dict:
    body = E.BODIES[key]
    sign = E.SIGNS[sign_idx]
    lon = sign_idx * 30.0 + 0.01
    hb = _house_bits(ctx, lon)
    title = f"{body.name} enters {sign}"
    if key == "rahu":
        ketu_sign = E.SIGNS[(sign_idx + 6) % 12]
        title = f"Rahu enters {sign}, Ketu enters {ketu_sign}"
    if key == "sun":
        if ctx.vedic:
            title = f"{VEDIC_SIGN[sign_idx]} Sankranti · Sun enters {sign}"
        elif sign_idx in SEASON:
            title = f"{SEASON[sign_idx]} · Sun enters {sign}"
    if retro and key != "rahu":
        title += " (retrograde)"
    area = L.INGRESS_AREA[key]
    tip = f"A {L.SIGN_TONE[sign]} tone for {area[0].lower() + area[1:]}. Your {hb['house_label']} house: {house_meaning(hb['house'], ctx.tradition).lower()}."
    if key == "sun" and (ctx.vedic or sign_idx in SEASON):
        tip = "A natural reset point. " + tip
    w = {"sun": 2.0, "mercury": 1.5, "venus": 1.5, "mars": 2.0, "jupiter": 3.2, "saturn": 3.2,
         "uranus": 3.4, "neptune": 3.4, "pluto": 3.4, "rahu": 3.0}[key]
    if key == "sun" and (ctx.vedic or sign_idx in SEASON):
        w = 2.6
    return _event(ctx, jd, "Ingress", title, tip, w, key=f"ingress-{key}", body=key, sign=sign, **hb)


# --- lunations and eclipses --------------------------------------------------

def _elong(target: float) -> Callable[[float], float]:
    return lambda t: E.angle_diff(E.longitude(E.MOON, t) - E.longitude(E.SUN, t), target)


def _eclipses(start: float, end: float) -> list[tuple[float, str, str]]:
    """(jd of maximum, 'solar' | 'lunar', type) in [start, end]."""
    E._ensure_init()
    out = []
    for kind, fn in (("solar", swe.sol_eclipse_when_glob), ("lunar", swe.lun_eclipse_when)):
        t = start
        while True:
            ret, tret = fn(t, swe.FLG_SWIEPH, 0, False)
            jd = tret[0]
            if jd > end:
                break
            if ret & swe.ECL_TOTAL:
                typ = "total"
            elif ret & swe.ECL_ANNULAR_TOTAL:
                typ = "hybrid"
            elif ret & swe.ECL_ANNULAR:
                typ = "annular"
            elif ret & swe.ECL_PENUMBRAL:
                typ = "penumbral"
            else:
                typ = "partial"
            out.append((jd, kind, typ))
            t = jd + 20
    return out


def lunations(ctx: Ctx, start: float, end: float) -> list[dict]:
    eclipses = _eclipses(start - 1, end + 1)
    out = []
    for target, name in LUNATION_NAMES.items():
        for jd in _roots(_elong(target), start, end, 0.5):
            moon_lon = E.longitude(E.MOON, jd, ctx.tradition)
            sign = _sign_name(ctx, moon_lon)
            hb = _house_bits(ctx, moon_lon)
            ecl = next((e for e in eclipses if abs(e[0] - jd) < 1.0), None)
            local = dt_of(jd).astimezone(ctx.tz)
            title = f"{name} in {sign} · {fmt_time(local)}"
            meaning = house_meaning(hb["house"], ctx.tradition).lower()
            tip = L.LUNATION_TIP[target].format(area=meaning, house=hb["house_label"])
            w = 3.2 if target in (0, 180) else 2.0
            extra = {}
            if ecl:
                typ = ecl[2]
                title = f"{typ.capitalize()} {ecl[1]} eclipse in {sign} · {fmt_time(local)}"
                tip = (L.ECLIPSE_TIP[ecl[1]] + f" Your {hb['house_label']} house: {meaning}.")
                near = _near_points(ctx, moon_lon if ecl[1] == "solar" else moon_lon, 5.0)
                if near:
                    tip += f" Close to your natal {near[0]}."
                w = 4.5
                extra = {"eclipse": ecl[1], "eclipse_type": typ}
            out.append(_event(ctx, jd, "Lunation", title, tip, w, key=f"lunation-{target}", phase=name,
                              sign=sign, **hb, **extra))
    return out


def _near_points(ctx: Ctx, lon: float, orb: float) -> list[str]:
    """Natal points conjunct (or opposite) a longitude, nearest first."""
    hits = []
    for k, p in ctx.points.items():
        d = abs(E.angle_diff(lon, p["lon"]))
        if d <= orb:
            hits.append((d, p["name"]))
        elif abs(d - 180) <= orb:
            hits.append((abs(d - 180), p["name"] + " (opposite)"))
    return [n for _, n in sorted(hits)]


# --- void-of-course Moon ------------------------------------------------------

def void_moons(ctx: Ctx, start: float, end: float, min_hours: float = 2.0) -> list[dict]:
    """Void-of-course windows (tropical, a Western technique) that start in [start, end]."""
    out = []
    t = _moon_sign_change(start, -1, E.WESTERN)
    while t < end:
        nxt = _moon_sign_change(t + 1 / 24, 1, E.WESTERN)
        last = _last_moon_aspect(t, nxt)
        vs = last if last is not None else t
        hours = (nxt - vs) * 24
        if start <= vs < end and hours >= min_hours:
            s_loc, e_loc = dt_of(vs).astimezone(ctx.tz), dt_of(nxt).astimezone(ctx.tz)
            if s_loc.date() == e_loc.date():
                span = f"{fmt_time(s_loc)} – {fmt_time(e_loc)}"
            else:
                span = f"{fmt_time(s_loc)} – {e_loc:%a} {fmt_time(e_loc)}"
            next_sign = E.SIGNS[E.sign_of(E.longitude(E.MOON, nxt + 0.01))]
            tip = ("Finish tasks, rest, reflect. Avoid launching or signing in this window."
                   if hours >= 6 else "Low-stakes tasks only. Save launches for later.")
            out.append(_event(ctx, vs, "Void Moon", f"Void-of-course Moon · {span}", tip,
                              1.2 if hours < 6 else 1.6, key="voc", end_jd=nxt, hours=round(hours, 1),
                              next_sign=next_sign))
        t = nxt
    return out


# --- aspects ------------------------------------------------------------------

def _aspect_kind(transit_key: str, aspect: str) -> str:
    if aspect == "conjunction":
        return "Flow" if transit_key in SOFT_CONJ else "Tension"
    return "Flow" if aspect in ("trine", "sextile") else "Tension"


def _lon_fn(key: str, tradition: str) -> Callable[[float], float]:
    body = E.BODIES[key]
    return lambda t: E.longitude(body, t, tradition)


def natal_aspect_hits(ctx: Ctx, start: float, end: float, movers: list[str],
                      aspects: tuple[str, ...] = tuple(ASPECT_ANGLES), targets: list[str] | None = None) -> list[dict]:
    """Exact transit-to-natal aspects as raw hits (jd, mover, target, aspect)."""
    hits = []
    targets = [t for t in (targets or list(ctx.points)) if t in ctx.points]
    for key in movers:
        lon = _lon_fn(key, ctx.tradition)
        step = 1.0 if key in FAST or key == "jupiter" else 2.0
        asps = ("conjunction",) if key in ("rahu", "ketu") else aspects
        for tk in targets:
            nlon = ctx.points[tk]["lon"]
            for asp in asps:
                ang = ASPECT_ANGLES[asp]
                for signed in ({ang, -ang} if ang not in (0, 180) else {ang}):
                    f = (lambda s: lambda t: E.angle_diff(lon(t) - nlon, s))(signed)
                    for jd in _roots(f, start, end, step):
                        hits.append({"jd": jd, "mover": key, "target": tk, "aspect": asp})
    hits.sort(key=lambda h: h["jd"])
    return hits


def _natal_event(ctx: Ctx, h: dict) -> dict:
    body = E.BODIES[h["mover"]]
    target = ctx.points[h["target"]]["name"]
    kind = _aspect_kind(h["mover"], h["aspect"])
    title = f"{body.name} {ASPECT_WORD[h['aspect']]} your natal {target}"
    verb = L.ASPECT_VERB[h["aspect"]]
    point = L.NATAL_POINT[h["target"]]
    hint = (L.FLOW_HINT if kind == "Flow" else L.TENSION_HINT)[h["mover"]]
    tip = f"{cap(L.TRANSIT_VOICE[h['mover']])} {verb} {point}. {hint}"
    w = BODY_WEIGHT[h["mover"]] * TARGET_WEIGHT[h["target"]]
    return _event(ctx, h["jd"], kind, title, tip, w, key=f"natal-{h['mover']}-{h['target']}-{h['aspect']}",
                  body=h["mover"], target=h["target"], aspect=h["aspect"], personal=True)


def natal_aspects(ctx: Ctx, start: float, end: float) -> list[dict]:
    movers = MOVERS_V if ctx.vedic else MOVERS_W
    hits = natal_aspect_hits(ctx, start, end, movers)
    # Transiting Sun conjunct natal Sun is the solar return, shown in the year view.
    return [_natal_event(ctx, h) for h in hits
            if not (h["mover"] == "sun" and h["target"] == "sun" and h["aspect"] == "conjunction")]


SKY_PAIRS_FAST = ["sun", "mercury", "venus", "mars"]
SKY_PAIRS_SLOW = ["jupiter", "saturn", "uranus", "neptune", "pluto"]


def sky_aspects(ctx: Ctx, start: float, end: float) -> list[dict]:
    """Major aspects between planets in the sky (fast planets to slow ones, and slow pairs)."""
    slow = ["jupiter", "saturn"] if ctx.vedic else SKY_PAIRS_SLOW
    pairs = [(a, b) for a in SKY_PAIRS_FAST for b in slow]
    pairs += [(a, b) for i, a in enumerate(slow) for b in slow[i + 1:]]
    pairs += [("sun", "mars"), ("venus", "mars")]
    out = []
    for a, b in pairs:
        la, lb = _lon_fn(a, ctx.tradition), _lon_fn(b, ctx.tradition)
        for asp in ("conjunction", "opposition", "square", "trine"):
            ang = ASPECT_ANGLES[asp]
            for signed in ({ang, -ang} if ang not in (0, 180) else {ang}):
                f = (lambda s: lambda t: E.angle_diff(la(t) - lb(t), s))(signed)
                for jd in _roots(f, start, end, 0.5):
                    kind = _aspect_kind(a, asp)
                    if asp == "conjunction" and b in ("saturn", "pluto"):
                        kind = "Tension"
                    A, B = E.BODIES[a], E.BODIES[b]
                    hint = (L.FLOW_HINT if kind == "Flow" else L.TENSION_HINT)[a]
                    tip = f"{cap(L.TRANSIT_GIFT[a])} meet {L.TRANSIT_GIFT[b]}. {hint}"
                    w = 1.6 if a in FAST else 2.6
                    out.append(_event(ctx, jd, kind, f"{A.name} {ASPECT_WORD[asp]} {B.name}", tip, w,
                                      key=f"sky-{a}-{b}-{asp}", body=a, other=b, aspect=asp, personal=False))
    return out


# --- everything in a range ---------------------------------------------------

def events_between(ctx: Ctx, start: float, end: float, *, include_void: bool = True) -> list[dict]:
    evs = stations(ctx, start, end) + lunations(ctx, start, end) + ingresses(ctx, start, end)
    evs += natal_aspects(ctx, start, end) + sky_aspects(ctx, start, end)
    if include_void and not ctx.vedic:
        evs += void_moons(ctx, start, end)
    evs.sort(key=lambda e: e["utc"])
    return evs


def local_range(tz: ZoneInfo, first: date, last: date) -> tuple[float, float]:
    """Julian days for local midnight at the start of `first` to the end of `last`."""
    s = datetime.combine(first, datetime.min.time(), tzinfo=tz)
    e = datetime.combine(last + timedelta(days=1), datetime.min.time(), tzinfo=tz)
    return jd_of(s.astimezone(timezone.utc)), jd_of(e.astimezone(timezone.utc))


_EVENT_CACHE: dict[tuple, list[dict]] = {}


def events_for_dates(birth: BirthData, tradition: str, tz: ZoneInfo, first: date, last: date) -> list[dict]:
    """All events between two local dates (inclusive), memoised in-process."""
    key = (json.dumps(birth.to_dict(), sort_keys=True, default=str), tradition, tz.key, first, last)
    if key not in _EVENT_CACHE:
        if len(_EVENT_CACHE) > 64:
            _EVENT_CACHE.clear()
        ctx = make_ctx(birth, tradition, tz)
        s, e = local_range(tz, first, last)
        _EVENT_CACHE[key] = events_between(ctx, s, e)
    return [dict(e) for e in _EVENT_CACHE[key]]
