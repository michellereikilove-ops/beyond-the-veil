"""HTTP API for the app (FastAPI). Run: uvicorn bv_engine.api:app --reload"""
from __future__ import annotations

import os

import json
from datetime import date as date_cls, datetime, timezone
from zoneinfo import available_timezones

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

from . import ephemeris as E
from .chart import natal_chart
from .people import RELATIONSHIPS, birth_of, delete_person, get_person, list_people, save_person
from .places import search_places
from .profile import BirthData, load_profile
from .reading.pair import write_pair
from .reading.writer import QUOTES_BY_ID, has_claude_credentials
from .synastry import synastry
from .today import CACHE_DIR, display_zone, reading_moment, today
from .transits import transits_for

app = FastAPI(title="BEYONDtheVEIL engine", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("BV_CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"],
)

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


@app.get("/api/today")
def get_today(
    profile: str = "kat",
    tradition: str = Tradition,
    date: str | None = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$"),
    fresh: bool = False,
):
    return today(_profile(profile), tradition, date, use_cache=not fresh)


@app.get("/api/chart")
def get_chart(profile: str = "kat", tradition: str = Tradition, overlay: bool = False):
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


# --- places and people (synastry) -------------------------------------------

@app.get("/api/places")
def get_places(q: str = Query(..., min_length=2, max_length=80)):
    return {"results": search_places(q)}


class PersonIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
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
def get_synastry(person: str, profile: str = "kat", tradition: str = Tradition, fresh: bool = False):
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
