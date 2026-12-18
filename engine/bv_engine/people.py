"""Other people's birth data for synastry, stored as private JSON files on the
engine's machine (engine/people/, not committed)."""
from __future__ import annotations

import json
import os
import re
import uuid
from dataclasses import asdict
from pathlib import Path

from .profile import BirthData

PEOPLE_DIR = Path(os.environ.get("BV_PEOPLE_DIR", Path(__file__).resolve().parent.parent / "people"))
RELATIONSHIPS = ["Partner", "Family", "Friend", "Colleague", "Other"]


def _path(pid: str) -> Path:
    if not re.fullmatch(r"[a-z0-9-]{1,64}", pid):
        raise ValueError("bad person id")
    return PEOPLE_DIR / f"{pid}.json"


def list_people() -> list[dict]:
    if not PEOPLE_DIR.exists():
        return []
    out = [json.loads(p.read_text()) for p in sorted(PEOPLE_DIR.glob("*.json"))]
    return sorted(out, key=lambda p: p.get("created", ""))


def get_person(pid: str) -> dict:
    path = _path(pid)
    if not path.exists():
        raise FileNotFoundError(pid)
    return json.loads(path.read_text())


def birth_of(person: dict) -> BirthData:
    return BirthData(**person["birth"])


def save_person(name: str, relationship: str, birth: BirthData, created: str) -> dict:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:40] or "person"
    pid = f"{slug}-{uuid.uuid4().hex[:6]}"
    person = {"id": pid, "name": name, "relationship": relationship, "birth": asdict(birth), "created": created}
    PEOPLE_DIR.mkdir(parents=True, exist_ok=True)
    _path(pid).write_text(json.dumps(person, ensure_ascii=False, indent=1))
    return person


def delete_person(pid: str) -> None:
    path = _path(pid)
    if path.exists():
        path.unlink()
