"""HTTP API for the app (FastAPI). Run: uvicorn bv_engine.api:app --reload"""
from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from . import ephemeris as E
from .chart import natal_chart
from .profile import load_profile
from .reading.writer import has_claude_credentials
from .today import reading_moment, today

app = FastAPI(title="BEYONDtheVEIL engine", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("BV_CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["GET"],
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
def get_chart(profile: str = "kat", tradition: str = Tradition):
    birth = _profile(profile)
    return natal_chart(birth, tradition, now=reading_moment(birth))
