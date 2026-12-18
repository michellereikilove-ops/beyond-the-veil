"""Offline place search for birth places (GeoNames cities with population >= 5000,
bundled by the geonamescache package). No network calls, so birth data stays private.
Places too small to be listed can still be entered with latitude, longitude and time zone."""
from __future__ import annotations

import unicodedata
from functools import lru_cache

import geonamescache


def _norm(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFKD", s.lower()) if not unicodedata.combining(c))


@lru_cache(maxsize=1)
def _index():
    gc = geonamescache.GeonamesCache(min_city_population=5000)
    countries = {k: v["name"] for k, v in gc.get_countries().items()}
    states = {v["code"]: v["name"] for v in gc.get_us_states().values()}
    rows = []
    for c in gc.get_cities().values():
        region = states.get(c.get("admin1code"), "") if c["countrycode"] == "US" else ""
        country = countries.get(c["countrycode"], c["countrycode"])
        label = ", ".join(x for x in (c["name"], region, "USA" if c["countrycode"] == "US" else country) if x)
        rows.append({
            "label": label,
            "name": c["name"],
            "lat": round(float(c["latitude"]), 4),
            "lon": round(float(c["longitude"]), 4),
            "tz": c["timezone"],
            "population": int(c.get("population") or 0),
            "_key": _norm(c["name"]),
            "_label": _norm(label + " " + (c.get("admin1code") or "") + " " + c["countrycode"]),
        })
    rows.sort(key=lambda r: -r["population"])
    return rows


def search_places(query: str, limit: int = 8) -> list[dict]:
    q = _norm(query.strip())
    if len(q) < 2:
        return []
    city, _, rest = q.partition(",")
    city, rest = city.strip(), rest.strip()
    exact, prefix = [], []
    for r in _index():
        if rest and not all(w in r["_label"].replace(",", " ").split() or w in r["_label"] for w in rest.split()):
            continue
        if r["_key"] == city:
            exact.append(r)
        elif r["_key"].startswith(city):
            prefix.append(r)
        if len(exact) >= limit:
            break
    out = (exact + prefix)[:limit]
    return [{k: v for k, v in r.items() if not k.startswith("_")} for r in out]
