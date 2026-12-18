"""House names and meanings, as approved in the UI mockups (number then name)."""
from __future__ import annotations

WESTERN_HOUSES = {
    1: ("Self", "Body, presence, how you meet the world"),
    2: ("Values", "Money, worth, what you treasure"),
    3: ("Communication", "Conversations, siblings, short trips"),
    4: ("Home", "Roots, family, your inner foundation"),
    5: ("Creativity", "Joy, romance, play and self-expression"),
    6: ("Health", "Daily rhythm, work, the body's care"),
    7: ("Partnership", "Partners, contracts, the other"),
    8: ("Transformation", "Intimacy, shared resources, change"),
    9: ("Wisdom", "Beliefs, study, long journeys"),
    10: ("Career", "Career, calling, public life"),
    11: ("Community", "Friends, networks, hopes"),
    12: ("Spirit", "Rest, the unseen, retreat"),
}

VEDIC_HOUSES = {
    1: ("Tanu · Self", "Body, character, vitality"),
    2: ("Dhana · Wealth", "Wealth, speech, family"),
    3: ("Sahaja · Courage", "Courage, effort, siblings"),
    4: ("Sukha · Home", "Home, mother, inner peace"),
    5: ("Putra · Creativity", "Creativity, children, intelligence"),
    6: ("Ari · Health", "Health, service, obstacles"),
    7: ("Kalatra · Partnership", "Partnership, marriage"),
    8: ("Randhra · Transformation", "Transformation, longevity, the hidden"),
    9: ("Dharma · Wisdom", "Dharma, teachers, fortune"),
    10: ("Karma · Career", "Career, action, status"),
    11: ("Labha · Gains", "Gains, networks, wishes"),
    12: ("Vyaya · Release", "Release, retreat, foreign lands"),
}


def house_table(tradition: str) -> dict[int, tuple[str, str]]:
    return VEDIC_HOUSES if tradition == "vedic" else WESTERN_HOUSES


def house_label(n: int, tradition: str) -> str:
    """'10 Career' or '10 Karma · Career'."""
    return f"{n} {house_table(tradition)[n][0]}"


def house_meaning(n: int, tradition: str) -> str:
    return house_table(tradition)[n][1]


def house_of(lon: float, cusps: list[float]) -> int:
    """House number (1-12) containing a longitude, for any cusp list."""
    for i in range(12):
        start = cusps[i]
        end = cusps[(i + 1) % 12]
        span = (end - start) % 360.0
        if (lon - start) % 360.0 < span:
            return i + 1
    return 12
