"""HTTP API for the app (FastAPI). Run: uvicorn bv_engine.api:app --reload"""
from __future__ import annotations

import os

import json
from datetime import date as date_cls, datetime, timezone
from zoneinfo import available_timezones

from fastapi import Body, FastAPI, HTTPException, Path, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

from . import ephemeris as E
from .chart import natal_chart
from .events import dt_of
from .alerts import KINDS as ALERT_KINDS, MAX_PER_DAY, alerts_for, widget_for
from .guide import guide
from .forecast import month_forecast, personal_year, year_forecast
from .planner import month_view, week_view
from .people import RELATIONSHIPS, birth_of, delete_person, get_person, list_people, save_person
from .places import search_places
from .profile import BirthData, load_profile, save_profile
from .reading.pair import write_pair
from .reading.writer import QUOTES_BY_ID, has_claude_credentials
from .skycard import sky_card
from .synastry import synastry
from .today import CACHE_DIR, display_zone, reading_moment, today
from .transits import transits_for
from . import journal, users, voice

app = FastAPI(title="BEYONDtheVEIL engine", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("BV_CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)
app.add_middleware(users.UserMiddleware)

Tradition = Query(E.WESTERN, pattern="^(western|vedic)$")


def _profile(slug: str):
    try:
        return load_profile(slug)
    except FileNotFoundError as e:
        raise HTTPException(404, str(e))


@app.get("/api/health")
def health():
    return {
        "ok": True,
        "ephemeris_path": str(E.EPHE_PATH),
        "writer": "claude" if has_claude_credentials() else "template",
    }


# --- sign-ins ----------------------------------------------------------------

class Credentials(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    password: str = Field(min_length=1, max_length=200)


class MemberIn(BaseModel):
    name: str = Field(min_length=1, max_length=40, pattern=r".*[A-Za-z0-9].*")
    password: str = Field(min_length=6, max_length=200)


@app.post("/api/internal/verify")
def verify_member(c: Credentials):
    """Called by the web app's login route only (the web app never forwards /api/internal)."""
    found = users.verify(c.name, c.password)
    if not found:
        raise HTTPException(401, "No match")
    return found


class SignupIn(MemberIn):
    code: str = Field(min_length=1, max_length=60)


@app.post("/api/internal/signup", status_code=201)
def sign_up(s: SignupIn):
    """Called by the web app's sign-up route only. Needs the owner's invite code."""
    try:
        return users.sign_up(s.name, s.password, s.code)
    except users.SignupError as e:
        raise HTTPException(400, str(e))


class InviteIn(BaseModel):
    code: str | None = Field(default=None, min_length=6, max_length=60)


@app.get("/api/users/invite")
def get_invite():
    _owner_only()
    return {"code": users.get_invite()}


@app.put("/api/users/invite")
def put_invite(i: InviteIn):
    _owner_only()
    users.set_invite(i.code.strip() if i.code else None)
    return {"code": users.get_invite()}


@app.get("/api/me")
def who_am_i():
    slug, is_owner, signed_in = users.current.get()
    m = None if is_owner else users.find(slug)
    return {"slug": slug, "owner": is_owner, "signed_in": signed_in, "name": m["name"] if m else None}


def _owner_only():
    if not users.current.get()[1]:
        raise HTTPException(403, "Only the app's owner can change who signs in")


@app.get("/api/users")
def get_users():
    _owner_only()
    return {"members": users.list_members()}


@app.post("/api/users", status_code=201)
def add_user(m: MemberIn):
    _owner_only()
    return users.add_member(m.name, m.password)


@app.delete("/api/users/{slug}", status_code=204)
def remove_user(slug: str):
    _owner_only()
    if not users.remove_member(slug):
        raise HTTPException(404, "No such member")


@app.get("/api/today")
def get_today(
    profile: str = "me",
    tradition: str = Tradition,
    date: str | None = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    fresh: bool = False,
):
    return today(_profile(profile), tradition, date, use_cache=not fresh)


class VoiceIn(BaseModel):
    text: str = Field(min_length=1, max_length=20000)


@app.post("/api/voice")
def voice_plan(body: VoiceIn):
    """Split a text into passages for the narrator and start speaking them in the background."""
    if not voice.available():
        raise HTTPException(503, "The narrator voice isn't installed (engine/scripts/fetch_voice.sh)")
    items = voice.plan(body.text)
    voice.warm([i["id"] for i in items])
    return {"passages": items}


@app.get("/api/voice/{pid}.mp3")
def voice_audio(pid: str = Path(pattern=r"^[0-9a-f]{32}$")):
    data = voice.audio(pid)
    if data is None:
        raise HTTPException(404, "Unknown passage")
    return Response(data, media_type="audio/mpeg", headers={"Cache-Control": "private, max-age=604800"})


@app.get("/api/chart")
def get_chart(profile: str = "me", tradition: str = Tradition, overlay: bool = False):
    """Natal chart; with overlay=true also today's planets placed in the natal houses."""
    birth = _profile(profile)
    now = reading_moment(birth)
    chart = natal_chart(birth, tradition, now=now)
    out = {"chart": chart}
    if overlay:
        day = transits_for(birth, now, tradition, display_zone(birth))
        out["sky"] = [{k: p[k] for k in ("key", "g", "name", "lon", "pos", "house", "house_number", "retrograde")} for p in day["planets"]]
        out["sky_date"] = day["local_date"]
    return out


class ProfileIn(BaseModel):
    name: str = Field(min_length=1, max_length=60, pattern=r"^[^/\\]+$")  # used in cache file names
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: str | None = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    time_unknown: bool = False
    place: str = Field(min_length=1, max_length=120)
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    tz: str
    utc_offset: str | None = Field(default=None, pattern=r"^[+-]\d{2}:\d{2}$")

    @field_validator("tz")
    @classmethod
    def known_zone(cls, v: str) -> str:
        if v not in available_timezones():
            raise ValueError("unknown time zone")
        return v

    @field_validator("date")
    @classmethod
    def real_date(cls, v: str) -> str:
        d = date_cls.fromisoformat(v)
        if not (1800 <= d.year <= 2399):
            raise ValueError("date outside the ephemeris range (1800-2399)")
        return v


@app.get("/api/profile")
def get_profile(profile: str = "me"):
    """Your own birth data, with the clock offset that applied at birth."""
    b = _profile(profile)
    d = b.to_dict()
    d["offset_used"] = b.birth_local().strftime("%z")[:3] + ":" + b.birth_local().strftime("%z")[3:]
    d["zone_abbr"] = b.birth_local().tzname()
    return d


@app.put("/api/profile")
def put_profile(p: ProfileIn, profile: str = Query("me", pattern=r"^[a-z0-9_-]{1,40}$")):
    if not p.time_unknown and not p.time:
        raise HTTPException(422, "Give a birth time or tick 'time unknown'")
    birth = BirthData(
        name=p.name.strip(), date=p.date, time=p.time if not p.time_unknown else "12:00", place=p.place,
        lat=p.lat, lon=p.lon, tz=p.tz, utc_offset=p.utc_offset, time_unknown=p.time_unknown,
    )
    save_profile(profile, birth)
    return get_profile(profile)


@app.get("/api/alerts")
def get_alerts(profile: str = "me", tradition: str = Tradition,
               date: str | None = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$")):
    """Notifications that are due on a day (the app applies toggles, quiet hours and the limit)."""
    birth = _profile(profile)
    tz = display_zone(birth)
    day = date_cls.fromisoformat(date) if date else _today_local(birth)
    reading = today(birth, tradition, day.isoformat())
    return {"date": day.isoformat(), "kinds": ALERT_KINDS, "max_per_day": MAX_PER_DAY,
            "alerts": alerts_for(birth, tradition, tz, day, reading)}


@app.get("/api/widget")
def get_widget(profile: str = "me", tradition: str = Tradition):
    birth = _profile(profile)
    tz = display_zone(birth)
    day = _today_local(birth)
    return widget_for(birth, tradition, tz, day, today(birth, tradition, day.isoformat()))


@app.get("/api/sky-card")
def get_sky_card(
    profile: str = "me",
    tradition: str = Tradition,
    date: str | None = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
):
    """The shareable daily sky card: the day for everyone, nothing from anyone's chart.
    The profile only sets which local day is today."""
    birth = _profile(profile)
    day = date_cls.fromisoformat(date) if date else _today_local(birth)
    if not (1801 <= day.year <= 2398):
        raise HTTPException(422, "date out of range")
    return sky_card(day, display_zone(birth), tradition)


@app.get("/api/guide")
def get_guide(profile: str = "me", tradition: str = Tradition):
    """Planet and house reference, with the placements in your chart."""
    return guide(_profile(profile), tradition)


# --- calendar and forecast ----------------------------------------------------

def _today_local(birth) -> date_cls:
    return datetime.now(display_zone(birth)).date()


def _month_arg(month: str | None, birth) -> tuple[int, int]:
    if month is None:
        t = _today_local(birth)
        return t.year, t.month
    y, m = (int(x) for x in month.split("-"))
    if not (1801 <= y <= 2398 and 1 <= m <= 12):
        raise HTTPException(422, "month out of range")
    return y, m


@app.get("/api/calendar")
def get_calendar(
    profile: str = "me",
    tradition: str = Tradition,
    view: str = Query("week", pattern="^(week|month)$"),
    date: str | None = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    month: str | None = Query(None, pattern=r"^\d{4}-\d{2}$"),
):
    """Week (Mon-Sun around `date`) or month grid of sky events, with planning notes."""
    birth = _profile(profile)
    tz = display_zone(birth)
    today_local = _today_local(birth)
    if view == "week":
        day = date_cls.fromisoformat(date) if date else today_local
        if not (1801 <= day.year <= 2398):
            raise HTTPException(422, "date out of range")
        return week_view(birth, tradition, tz, day, today_local)
    y, m = _month_arg(month, birth)
    return month_view(birth, tradition, tz, y, m, today_local)


def _cached(name: str, build):
    f = CACHE_DIR / name
    if f.exists():
        return json.loads(f.read_text())
    out = build()
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(out, ensure_ascii=False, default=str))
    return out


@app.get("/api/forecast")
def get_forecast(
    profile: str = "me",
    tradition: str = Tradition,
    view: str = Query("month", pattern="^(month|year)$"),
    month: str | None = Query(None, pattern=r"^\d{4}-\d{2}$"),
    year: int | None = Query(None, ge=1801, le=2397),
    fresh: bool = False,
):
    """Month overview, or the personal year from the solar return (`year` = the birthday's year)."""
    birth = _profile(profile)
    tz = display_zone(birth)
    stamp = f"{birth.birth_utc():%Y%m%d%H%M}"
    if view == "month":
        y, m = _month_arg(month, birth)
        name = f"fc-{birth.name.lower()}-m{y:04d}{m:02d}-{tradition}-{stamp}.json"
        build = lambda: month_forecast(birth, tradition, tz, y, m)  # noqa: E731
    else:
        today_local = _today_local(birth)
        y = year if year is not None else dt_of(personal_year(birth, tradition, today_local)[0]).year
        name = f"fc-{birth.name.lower()}-y{y}-{tradition}-{stamp}.json"
        build = lambda: year_forecast(birth, tradition, tz, today_local, y)  # noqa: E731
    if fresh:
        (CACHE_DIR / name).unlink(missing_ok=True)
    return _cached(name, build)


# --- journal (per person, on the server) -----------------------------------

class JournalIn(BaseModel):
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    word: str = Field(default="", max_length=60)
    tags: list[str] = Field(default_factory=list, max_length=40)
    keys: list[str] | None = Field(default=None, max_length=40)
    prompt: str | None = Field(default=None, max_length=600)
    tradition: str | None = Field(default=None, max_length=20)
    text: str = Field(max_length=20000)
    evening: str | None = Field(default=None, max_length=20000)  # evening close, same day
    mood: str | None = Field(default=None, max_length=30)        # energy check-in
    shared: bool | None = None                                    # shared today's sky card (lights the day's star)
    saved: str = Field(max_length=40)


@app.get("/api/journal")
def get_journal():
    return {"entries": journal.load()}


@app.put("/api/journal/{day}")
def put_journal(day: str, e: JournalIn):
    if day != e.date:
        raise HTTPException(400, "date mismatch")
    journal.put(e.model_dump(exclude_none=True))
    return {"ok": True}


@app.post("/api/journal/import")
def import_journal(entries: list[JournalIn] = Body(max_length=5000)):
    return {"added": journal.merge([e.model_dump(exclude_none=True) for e in entries])}


@app.delete("/api/journal/{day}", status_code=204)
def delete_journal(day: str = Path(pattern=r"^\d{4}-\d{2}-\d{2}$")):
    journal.delete(day)


# --- places and people (synastry) -------------------------------------------

@app.get("/api/places")
def get_places(q: str = Query(..., min_length=2, max_length=80)):
    return {"results": search_places(q)}


class PersonIn(BaseModel):
    name: str = Field(min_length=1, max_length=60, pattern=r"^[^/\\]+$")  # used in cache file names
    relationship: str = "Other"
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: str | None = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    time_unknown: bool = False
    place: str = Field(min_length=1, max_length=120)
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    tz: str

    @field_validator("tz")
    @classmethod
    def known_zone(cls, v: str) -> str:
        if v not in available_timezones():
            raise ValueError("unknown time zone")
        return v

    @field_validator("relationship")
    @classmethod
    def known_relationship(cls, v: str) -> str:
        return v if v in RELATIONSHIPS else "Other"

    @field_validator("date")
    @classmethod
    def real_date(cls, v: str) -> str:
        d = date_cls.fromisoformat(v)
        if not (1800 <= d.year <= 2399):
            raise ValueError("date outside the ephemeris range (1800-2399)")
        return v


@app.get("/api/people")
def get_people():
    return {"people": list_people(), "relationships": RELATIONSHIPS}


@app.post("/api/people", status_code=201)
def add_person(p: PersonIn):
    if not p.time_unknown and not p.time:
        raise HTTPException(422, "Give a birth time or tick 'time unknown'")
    birth = BirthData(
        name=p.name, date=p.date, time=p.time if not p.time_unknown else "12:00", place=p.place,
        lat=p.lat, lon=p.lon, tz=p.tz, time_unknown=p.time_unknown,
    )
    return save_person(p.name, p.relationship, birth, datetime.now(timezone.utc).isoformat())


@app.delete("/api/people/{pid}", status_code=204)
def remove_person(pid: str):
    try:
        delete_person(pid)
    except ValueError:
        raise HTTPException(400, "bad id")
    for f in CACHE_DIR.glob(f"syn-*-{pid}-*.json"):
        f.unlink()


@app.get("/api/synastry")
def get_synastry(person: str, profile: str = "me", tradition: str = Tradition, fresh: bool = False):
    me = _profile(profile)
    try:
        other = get_person(person)
    except (FileNotFoundError, ValueError):
        raise HTTPException(404, "No such person")
    them = birth_of(other)
    cache = CACHE_DIR / f"syn-{me.name.lower()}-{other['id']}-{tradition}.json"
    if cache.exists() and not fresh:
        return json.loads(cache.read_text())
    syn = synastry(me, them, tradition)
    written, writer = write_pair(syn, other["name"])
    quote = QUOTES_BY_ID[written.quote_id]
    a_notes = {n.title: n.note for n in written.aspect_notes}
    o_notes = {n.title: n.note for n in written.overlay_notes}
    result = {
        "person": other,
        "tradition": tradition,
        "writer": writer,
        "word": written.word,
        "quote": {k: quote[k] for k in ("id", "text", "author", "source")},
        "connection": written.connection,
        "story": written.story,
        "aspects": [dict({k: a[k] for k in ("title", "glyph", "kind", "col", "their", "mine", "their_lon", "my_lon")}, note=a_notes.get(a["title"], "")) for a in syn["aspects"]],
        "overlays": [dict(o, note=o_notes.get(o["name"], "")) for o in syn["overlays"]],
        "ashtakoota": syn.get("ashtakoota"),
        "their_time_unknown": syn["their_time_unknown"],
        "mine": syn["mine"],
        "theirs": {k: syn["theirs"][k] for k in ("planets", "ascendant", "time_unknown")},
    }
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(result, ensure_ascii=False, default=str))
    return result
