"""Gentle alerts for a day: the morning Word, stations tomorrow, void-of-course Moon,
exact transits to the natal chart, and New and Full Moons. Also the data for the
home-screen widget. The app shows these as notifications; it decides which kinds
are on, quiet hours and the daily limit."""
from __future__ import annotations

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from .events import events_for_dates
from .profile import BirthData

# Kinds match the toggles on the Notifications screen.
KINDS = ["word", "retro", "void", "exact", "lunation"]
MAX_PER_DAY = 3


def _at(d: date, hh: int, mm: int, tz: ZoneInfo) -> str:
    return datetime.combine(d, time(hh, mm), tzinfo=tz).isoformat()


def alerts_for(birth: BirthData, tradition: str, tz: ZoneInfo, day: date, today_reading: dict | None) -> list[dict]:
    evs = events_for_dates(birth, tradition, tz, day, day + timedelta(days=1))
    todays = [e for e in evs if e["date"] == day.isoformat()]
    tomorrow = [e for e in evs if e["date"] == (day + timedelta(days=1)).isoformat()]
    out = []
    if today_reading:
        moon = today_reading.get("moon", {})
        out.append({
            "kind": "word", "at": _at(day, 7, 0, tz), "priority": 1,
            "title": "BEYONDtheVEIL",
            "body": f"Your word today is {today_reading['word']}. {moon.get('title', '')}. Tap to listen.".replace(". .", "."),
            "url": "/",
        })
    for e in tomorrow:
        if e["kind"] == "Station":
            out.append({"kind": "retro", "at": _at(day, 9, 0, tz), "priority": 2, "title": "BEYONDtheVEIL",
                        "body": f"{e['title']} tomorrow. {e['tip'].split(' Your ')[0]}", "url": "/calendar"})
    for e in todays:
        if e["kind"] == "Void Moon" and e.get("hours", 0) >= 3:
            out.append({"kind": "void", "at": e["local"], "priority": 4, "title": "Void-of-course Moon",
                        "body": f"Until {e['end_time']}. {e['tip']}", "url": "/calendar"})
        elif e.get("personal") and e["weight"] >= 2.0:
            out.append({"kind": "exact", "at": _at(day, 8, 0, tz), "priority": 3, "title": e["title"],
                        "body": e["tip"], "url": "/calendar"})
        elif e["kind"] == "Lunation" and e.get("phase") in ("New Moon", "Full Moon"):
            prompt = ("What do you want to begin?" if e.get("phase") == "New Moon" else "What is ready to be released?")
            out.append({"kind": "lunation", "at": e["local"], "priority": 2, "title": e["title"].split(" · ")[0],
                        "body": f"{prompt} {e['tip'].split(' Your ')[0]}", "url": "/"})
    out.sort(key=lambda a: a["at"])
    return out


def widget_for(birth: BirthData, tradition: str, tz: ZoneInfo, day: date, today_reading: dict) -> dict:
    """Small and medium widget content: Word, Moon, and the next personal transit."""
    evs = events_for_dates(birth, tradition, tz, day, day + timedelta(days=6))
    nxt = next((e for e in evs if e.get("personal") and e["weight"] >= 1.5 and e["date"] > day.isoformat()), None)
    moon = today_reading["moon"]
    out = {
        "word": today_reading["word"],
        "moon_title": moon["title"],
        "moon_sign": moon["sign"],
        "illumination": moon["illumination"],
        "waxing": moon["waxing"],
        "date": day.isoformat(),
    }
    if nxt:
        d = date.fromisoformat(nxt["date"])
        out["next"] = {"title": nxt["title"].replace("your natal ", "your "), "day": d.strftime("%a"), "date": nxt["date"]}
    return out
