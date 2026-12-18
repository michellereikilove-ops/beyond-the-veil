"""Ashtakoota (eight-fold) Moon compatibility, out of 36.

Classical tables seat the two people as groom and bride. Several kootas
(Varna, Vashya, Gana) are directional, so we score them both ways and average:
the app never assumes anyone's gender. Tara already counts both directions.
"""
from __future__ import annotations

from .vedic import NAKSHATRAS, nakshatra

SIGN_LORDS = ["mars", "venus", "mercury", "moon", "sun", "mercury",
              "venus", "mars", "jupiter", "saturn", "saturn", "jupiter"]

# Varna by Moon sign: 4 Brahmin (water), 3 Kshatriya (fire), 2 Vaishya (earth), 1 Shudra (air)
VARNA = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4]
VARNA_NAMES = {4: "Brahmin", 3: "Kshatriya", 2: "Vaishya", 1: "Shudra"}

# Vashya group by sign (Sagittarius and Capricorn split at 15°).
CH, MA, JA, VA, KE = "Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"
VASHYA_MATRIX = {
    CH: {CH: 2, MA: 1, JA: 1, VA: 0.5, KE: 1},
    MA: {CH: 1, MA: 2, JA: 0.5, VA: 0, KE: 1},
    JA: {CH: 1, MA: 0.5, JA: 2, VA: 1, KE: 1},
    VA: {CH: 0.5, MA: 0, JA: 1, VA: 2, KE: 0},
    KE: {CH: 1, MA: 1, JA: 1, VA: 0, KE: 2},
}


def vashya_group(lon: float) -> str:
    sign = int(lon // 30) % 12
    deg = lon % 30
    return {
        0: CH, 1: CH, 2: MA, 3: JA, 4: VA, 5: MA, 6: MA, 7: KE,
        8: MA if deg < 15 else CH, 9: CH if deg < 15 else JA, 10: MA, 11: JA,
    }[sign]


YONI_OF = ["Horse", "Elephant", "Sheep", "Serpent", "Serpent", "Dog", "Cat", "Sheep", "Cat",
           "Rat", "Rat", "Cow", "Buffalo", "Tiger", "Buffalo", "Tiger", "Deer", "Deer",
           "Dog", "Monkey", "Mongoose", "Monkey", "Lion", "Horse", "Lion", "Cow", "Elephant"]
YONI_ORDER = ["Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat", "Cow",
              "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion"]
YONI_MATRIX = [
    [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
    [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
    [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
    [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
    [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
    [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
    [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
    [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
    [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
    [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
    [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
    [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
    [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
    [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
]

# Natural planetary friendship: friends / enemies (everything else neutral).
FRIENDS = {
    "sun": {"moon", "mars", "jupiter"}, "moon": {"sun", "mercury"},
    "mars": {"sun", "moon", "jupiter"}, "mercury": {"sun", "venus"},
    "jupiter": {"sun", "moon", "mars"}, "venus": {"mercury", "saturn"},
    "saturn": {"mercury", "venus"},
}
ENEMIES = {
    "sun": {"venus", "saturn"}, "moon": set(), "mars": {"mercury"},
    "mercury": {"moon"}, "jupiter": {"mercury", "venus"},
    "venus": {"sun", "moon"}, "saturn": {"sun", "moon", "mars"},
}


def _relation(a: str, b: str) -> str:
    if b in FRIENDS[a]:
        return "friend"
    if b in ENEMIES[a]:
        return "enemy"
    return "neutral"


def graha_maitri_score(lord_a: str, lord_b: str) -> float:
    if lord_a == lord_b:
        return 5
    pair = sorted([_relation(lord_a, lord_b), _relation(lord_b, lord_a)])
    return {
        ("friend", "friend"): 5, ("friend", "neutral"): 4, ("neutral", "neutral"): 3,
        ("enemy", "friend"): 1, ("enemy", "neutral"): 0.5, ("enemy", "enemy"): 0,
    }[tuple(pair)]


DEVA, MANUSHYA, RAKSHASA = "Deva", "Manushya", "Rakshasa"
GANA_OF = [DEVA, MANUSHYA, RAKSHASA, MANUSHYA, DEVA, MANUSHYA, DEVA, DEVA, RAKSHASA,
           RAKSHASA, MANUSHYA, MANUSHYA, DEVA, RAKSHASA, DEVA, RAKSHASA, DEVA, RAKSHASA,
           RAKSHASA, MANUSHYA, MANUSHYA, DEVA, RAKSHASA, RAKSHASA, MANUSHYA, MANUSHYA, DEVA]
GANA_MATRIX = {  # first person's gana (row, groom's seat) vs second's (column)
    DEVA: {DEVA: 6, MANUSHYA: 6, RAKSHASA: 1},
    MANUSHYA: {DEVA: 5, MANUSHYA: 6, RAKSHASA: 0},
    RAKSHASA: {DEVA: 1, MANUSHYA: 0, RAKSHASA: 6},
}

# Nadi zig-zags through the nakshatras: Adi, Madhya, Antya, Antya, Madhya, Adi, ...
_NADI_CYCLE = ["Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi"]


def nadi_of(nak_index: int) -> str:
    return _NADI_CYCLE[nak_index % 6]


def _tara_ok(from_nak: int, to_nak: int) -> bool:
    count = (to_nak - from_nak) % 27 + 1
    return count % 9 not in (3, 5, 7)


def ashtakoota(moon_a: float, moon_b: float) -> dict:
    """Sidereal Moon longitudes of the two people."""
    na, nb = nakshatra(moon_a), nakshatra(moon_b)
    ia, ib = na["index"], nb["index"]
    sa, sb = int(moon_a // 30) % 12, int(moon_b // 30) % 12

    def both_ways(f) -> float:
        return (f(sa, sb, moon_a, moon_b, ia, ib) + f(sb, sa, moon_b, moon_a, ib, ia)) / 2

    varna = both_ways(lambda x, y, *_: 1.0 if VARNA[x] >= VARNA[y] else 0.0)
    vashya = both_ways(lambda x, y, lx, ly, *_: float(VASHYA_MATRIX[vashya_group(lx)][vashya_group(ly)]))
    tara = (1.5 if _tara_ok(ia, ib) else 0) + (1.5 if _tara_ok(ib, ia) else 0)
    ya, yb = YONI_ORDER.index(YONI_OF[ia]), YONI_ORDER.index(YONI_OF[ib])
    yoni = float(YONI_MATRIX[ya][yb])
    maitri = float(graha_maitri_score(SIGN_LORDS[sa], SIGN_LORDS[sb]))
    gana = both_ways(lambda *a: float(GANA_MATRIX[GANA_OF[a[4]]][GANA_OF[a[5]]]))
    d1 = (sb - sa) % 12 + 1
    d2 = (sa - sb) % 12 + 1
    bhakoot = 0.0 if {d1, d2} in ({2, 12}, {5, 9}, {6, 8}) else 7.0
    nadi = 0.0 if nadi_of(ia) == nadi_of(ib) else 8.0

    rows = [
        ("Varna", "Spiritual compatibility", varna, 1),
        ("Vashya", "Mutual attraction", vashya, 2),
        ("Tara", "Destiny and wellbeing", tara, 3),
        ("Yoni", "Physical harmony", yoni, 4),
        ("Graha Maitri", "Friendship of minds", maitri, 5),
        ("Gana", "Temperament", gana, 6),
        ("Bhakoot", "Family and finances", bhakoot, 7),
        ("Nadi", "Health and lineage", nadi, 8),
    ]
    total = sum(r[2] for r in rows)
    return {
        "total": round(total, 2),
        "max": 36,
        "kootas": [
            {"name": n, "meaning": m, "score": round(s, 2), "max": mx, "w": f"{round(100 * s / mx)}%"}
            for n, m, s, mx in rows
        ],
        "moon_a": {"nakshatra": NAKSHATRAS[ia], "yoni": YONI_OF[ia], "gana": GANA_OF[ia], "nadi": nadi_of(ia)},
        "moon_b": {"nakshatra": NAKSHATRAS[ib], "yoni": YONI_OF[ib], "gana": GANA_OF[ib], "nadi": nadi_of(ib)},
        "note": "Directional kootas (Varna, Vashya, Gana) are scored both ways and averaged.",
    }
