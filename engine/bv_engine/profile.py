"""Birth data and the conversion of local birth time to UTC."""
from __future__ import annotations

import json
from dataclasses import dataclass, asdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

PROFILES_DIR = Path(__file__).resolve().parent.parent / "profiles"


@dataclass
class BirthData:
    name: str
    date: str  # YYYY-MM-DD, local
    time: str  # HH:MM (24h), local clock time
    place: str
    lat: float  # north positive
    lon: float  # east positive (west is negative)
    tz: str  # IANA zone, e.g. America/Chicago; used when utc_offset is not set
    utc_offset: str | None = None  # e.g. "-05:00" to force a fixed offset (overrides tz)
    note: str | None = None
    time_unknown: bool = False  # birth time not known: noon is used, houses and angles are left out

    def birth_local(self) -> datetime:
        naive = datetime.fromisoformat(f"{self.date}T{self.time}")
        if self.utc_offset:
            sign = -1 if self.utc_offset.startswith("-") else 1
            hh, mm = self.utc_offset.lstrip("+-").split(":")
            tz = timezone(sign * timedelta(hours=int(hh), minutes=int(mm)))
            return naive.replace(tzinfo=tz)
        return naive.replace(tzinfo=ZoneInfo(self.tz))

    def birth_utc(self) -> datetime:
        return self.birth_local().astimezone(timezone.utc)

    def to_dict(self) -> dict:
        d = asdict(self)
        d["birth_utc"] = self.birth_utc().isoformat()
        d["birth_local"] = self.birth_local().isoformat()
        return d


def load_profile(slug: str) -> BirthData:
    path = PROFILES_DIR / f"{slug}.json"
    if not path.exists():
        raise FileNotFoundError(f"No profile named {slug!r} in {PROFILES_DIR}")
    data = json.loads(path.read_text())
    data.pop("$comment", None)
    return BirthData(**data)
