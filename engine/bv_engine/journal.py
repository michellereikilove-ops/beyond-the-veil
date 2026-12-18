"""Journal entries, one per day, kept on the server for each person who signs in so they
show on every device."""
from __future__ import annotations

import json
import os
import threading
from pathlib import Path

from . import users

JOURNAL_DIR = Path(os.environ.get(
    "BV_JOURNAL_DIR",
    Path(os.environ["BV_DATA"]) / "journal" if os.environ.get("BV_DATA")
    else Path(__file__).resolve().parent.parent / "journal",
))
_lock = threading.Lock()


def _file() -> Path:
    return JOURNAL_DIR / f"{users.current.get()[0]}.json"


def load() -> dict[str, dict]:
    f = _file()
    return json.loads(f.read_text()) if f.exists() else {}


def _save(entries: dict[str, dict]) -> None:
    f = _file()
    f.parent.mkdir(parents=True, exist_ok=True)
    tmp = f.with_suffix(".tmp")
    tmp.write_text(json.dumps(entries, ensure_ascii=False, indent=1))
    tmp.replace(f)


def put(entry: dict) -> None:
    with _lock:
        entries = load()
        entries[entry["date"]] = entry
        _save(entries)


def merge(new: list[dict]) -> int:
    """Adds entries copied from a device; a day already saved here keeps the newer one."""
    with _lock:
        entries = load()
        added = 0
        for e in new:
            old = entries.get(e["date"])
            if not old or e.get("saved", "") > old.get("saved", ""):
                entries[e["date"]] = e
                added += 1
        _save(entries)
    return added


def delete(date: str) -> None:
    with _lock:
        entries = load()
        if entries.pop(date, None) is not None:
            _save(entries)
