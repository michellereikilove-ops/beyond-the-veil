"""Calendar views for planning: a week of day rows with a "Plan this week" summary,
and a month grid with retrograde bands."""
from __future__ import annotations

import calendar as pycal
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from . import ephemeris as E
from .events import (KIND_COLORS, KINDS, events_for_dates, local_range, make_ctx, next_mercury_retrograde,
                     retrograde_periods)
from .profile import BirthData
from .reading import language as L

# Events below this weight are left off the calendar (minor fast-planet contacts).
MIN_WEIGHT = 1.5
PLAN_COLORS = {"Best to start": "#6cc4c0", "Talk it through": "#e2b65c", "Go gently": "#9fb0bf", "Review": "#b79cf0"}


def _calendar_events(birth: BirthData, tradition: str, tz: ZoneInfo, first: date, last: date) -> list[dict]:
    evs = events_for_dates(birth, tradition, tz, first, last)
    return [e for e in evs if e["weight"] >= MIN_WEIGHT or e["kind"] == "Void Moon"]


def _by_day(evs: list[dict], first: date, last: date) -> list[dict]:
    days = []
    d = first
    while d <= last:
        iso = d.isoformat()
        todays = [e for e in evs if e["date"] == iso]
        # Strongest first, so the grid's dots show what matters most.
        todays.sort(key=lambda e: (-e["weight"], e["utc"]))
        days.append({"date": iso, "dow": d.strftime("%a"), "n": d.day, "events": todays})
        d += timedelta(days=1)
    return days


def _day_label(iso: str) -> str:
    d = date.fromisoformat(iso)
    return f"{d:%a} {d.day}"


def _short(title: str) -> str:
    return title.split(" · ")[0].replace("your natal ", "your ")


def plan_week(days: list[dict], bands: list[dict], tradition: str) -> list[dict]:
    """A few plain planning lines from the week's events."""
    plan = []
    # Best to start: days whose supportive contacts outweigh the tense ones.
    scored = []
    for d in days:
        flow = [e for e in d["events"] if e["kind"] == "Flow"]
        tense = sum(e["weight"] for e in d["events"] if e["kind"] == "Tension")
        voids = [e for e in d["events"] if e["kind"] == "Void Moon"]
        score = sum(e["weight"] for e in flow) - tense
        if flow and score > 0:
            scored.append((score, d, flow[0], voids))
    scored.sort(key=lambda x: -x[0])
    best = []
    for _, d, ev, voids in sorted(scored[:2], key=lambda x: x[1]["date"]):
        text = f"{_day_label(d['date'])} ({_short(ev['title'])})"
        if voids and voids[0].get("end_date") == d["date"]:
            text += f", best after {voids[0]['end_time']}"
        best.append(text)
    if best:
        plan.append({"label": "Best to start", "text": " and ".join(best) + "."})
    # Talk it through: Mercury making a helpful contact.
    talk = [(d, e) for d in days for e in d["events"]
            if e.get("body") == "mercury" and e["kind"] == "Flow" and e.get("personal")]
    if talk:
        d, e = max(talk, key=lambda x: x[1]["weight"])
        plan.append({"label": "Talk it through", "text": f"{_day_label(d['date'])}, {_short(e['title'])}."})
    # Go gently: long void Moons in waking hours and the most tense day.
    gentle = []
    for d in days:
        for e in d["events"]:
            if e["kind"] == "Void Moon" and e.get("hours", 0) >= 4:
                start_h = datetime.fromisoformat(e["local"]).hour
                if 7 <= start_h <= 21:
                    gentle.append(f"{_day_label(d['date'])}, {e['title'].split(' · ')[1]}")
    tense_days = [(sum(e["weight"] for e in d["events"] if e["kind"] == "Tension"), d) for d in days]
    tense_days = [t for t in tense_days if t[0] >= 2.0]
    if tense_days:
        w, d = max(tense_days, key=lambda t: t[0])
        ev = max((e for e in d["events"] if e["kind"] == "Tension"), key=lambda e: e["weight"])
        gentle.append(f"{_day_label(d['date'])} ({_short(ev['title'])})")
    if gentle:
        plan.append({"label": "Go gently", "text": "; ".join(gentle[:3]) + "."})
    # Review: stations this week, or retrogrades in effect (Mercury first).
    stations = [e for d in days for e in d["events"] if e["kind"] == "Station"]
    if stations:
        s = stations[0]
        plan.append({"label": "Review", "text": f"{_short(s['title'])} on {_day_label(s['date'])}. {s['tip'].split(' Your ')[0]}"})
    elif bands:
        b = next((b for b in bands if b["body"] == "mercury"), bands[0])
        name = E.BODIES[b["body"]].name
        plan.append({"label": "Review", "text": f"{name} is retrograde: {L.RETRO_TIP[b['body']][0].lower()}{L.RETRO_TIP[b['body']][1:]}"})
    for p in plan:
        p["color"] = PLAN_COLORS[p["label"]]
    return plan


def week_view(birth: BirthData, tradition: str, tz: ZoneInfo, day: date, today: date) -> dict:
    first = day - timedelta(days=day.weekday())  # Monday
    last = first + timedelta(days=6)
    evs = _calendar_events(birth, tradition, tz, first, last)
    days = _by_day(evs, first, last)
    ctx = make_ctx(birth, tradition, tz)
    s, e = local_range(tz, first, last)
    bands = retrograde_periods(ctx, s, e)
    return {
        "view": "week",
        "tradition": tradition,
        "start": first.isoformat(),
        "end": last.isoformat(),
        "title": f"{first:%b} {first.day} – {last:%b} {last.day}",
        "today": today.isoformat(),
        "is_current": first <= today <= last,
        "days": days,
        "plan": plan_week(days, bands, tradition),
        "legend": _legend(tradition),
        "prev": (first - timedelta(days=7)).isoformat(),
        "next": (first + timedelta(days=7)).isoformat(),
    }


def _legend(tradition: str) -> list[dict]:
    kinds = [k for k in KINDS if not (tradition == E.VEDIC and k == "Void Moon")]
    return [{"kind": k, "color": KIND_COLORS[k]} for k in kinds]


def month_view(birth: BirthData, tradition: str, tz: ZoneInfo, year: int, month: int, today: date) -> dict:
    first = date(year, month, 1)
    last = date(year, month, pycal.monthrange(year, month)[1])
    evs = _calendar_events(birth, tradition, tz, first, last)
    ctx = make_ctx(birth, tradition, tz)
    s, e = local_range(tz, first, last)
    bands = retrograde_periods(ctx, s, e)
    mercury_note = None
    if not any(b["body"] == "mercury" for b in bands):
        nxt = next_mercury_retrograde(ctx, e)
        mercury_note = "Mercury is direct all month."
        if nxt:
            a, b = nxt
            mercury_note += f" Next retrograde {a:%b} {a.day} – {b:%b} {b.day}, {b.year}."
    prev_m = (first - timedelta(days=1)).replace(day=1)
    next_m = last + timedelta(days=1)
    return {
        "view": "month",
        "tradition": tradition,
        "month": f"{year:04d}-{month:02d}",
        "title": f"{first:%B %Y}",
        "today": today.isoformat(),
        "first_weekday": (first.weekday() + 1) % 7,  # 0 = Sunday, for a Sunday-first grid
        "days": _by_day(evs, first, last),
        "bands": bands,
        "mercury_note": mercury_note,
        "legend": _legend(tradition),
        "prev": prev_m.strftime("%Y-%m"),
        "next": next_m.strftime("%Y-%m"),
    }
