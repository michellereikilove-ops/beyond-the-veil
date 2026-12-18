"""Reference Guide: what each planet and house means, in general and in your chart.

The general text is fixed reference writing. The "In your chart" line is computed
from the natal chart for the chosen tradition, so it always matches the Chart screen."""
from __future__ import annotations

from . import ephemeris as E
from .chart import natal_chart
from .houses import house_label, house_meaning, house_of
from .profile import BirthData
from .vedic import nakshatra

PLANETS = [
    {"id": "sun", "g": "☉", "name": "Sun", "vedic": "Surya · the soul",
     "keys": "Identity, vitality, purpose, the father",
     "rules": "Rules Leo · exalted in Aries",
     "body": "The Sun is your core self: the light you came here to shine and the life force that keeps you going. "
             "Its sign shows how you express your will, and its house shows where in life you most need to be seen and to grow. "
             "When the Sun is supported you feel confident and clear; when it is challenged you may doubt your worth or chase approval. "
             "In Vedic astrology Surya is the atma, the soul, and also shows authority figures and your relationship with your father."},
    {"id": "moon", "g": "☽", "name": "Moon", "vedic": "Chandra · the mind",
     "keys": "Emotions, needs, instinct, the mother, home",
     "rules": "Rules Cancer · exalted in Taurus",
     "body": "The Moon is your emotional body: what you need to feel safe, how you react before you think, and the rhythms of your inner tide. "
             "Its sign shows your emotional style and its house shows where you seek comfort and belonging. "
             "The Moon moves fastest of all, so its transits color each day's mood. "
             "In Vedic astrology Chandra is the manas, the mind, and your Moon sign and nakshatra are as central as your Sun sign is in the West."},
    {"id": "mercury", "g": "☿", "name": "Mercury", "vedic": "Budha · the intellect",
     "keys": "Thinking, speech, learning, travel, trade",
     "rules": "Rules Gemini and Virgo · exalted in Virgo",
     "body": "Mercury is the messenger: how you think, learn, speak and connect ideas. "
             "Its sign shows your mental style, quick or careful, logical or intuitive, and its house shows what you most like to think and talk about. "
             "Mercury retrograde periods are traditionally a time to review rather than begin. "
             "In Vedic astrology Budha governs intelligence, commerce and youthful curiosity."},
    {"id": "venus", "g": "♀", "name": "Venus", "vedic": "Shukra · love and refinement",
     "keys": "Love, beauty, pleasure, values, money",
     "rules": "Rules Taurus and Libra · exalted in Pisces",
     "body": "Venus shows what you find beautiful, how you love and want to be loved, and what you value, including money. "
             "Its sign shows your style of affection and taste, and its house shows where you find pleasure and harmony. "
             "In Vedic astrology Shukra is the teacher of the asuras, ruling romance, art, luxury and partnership."},
    {"id": "mars", "g": "♂", "name": "Mars", "vedic": "Mangala · courage",
     "keys": "Drive, desire, anger, courage, action",
     "rules": "Rules Aries (and traditionally Scorpio) · exalted in Capricorn",
     "body": "Mars is your engine: how you go after what you want, how you fight, and where your energy rises. "
             "Its sign shows your style of action and its house shows where you push hardest. "
             "A strong Mars brings courage and stamina; a stressed Mars can show up as impatience or conflict. "
             "In Vedic astrology Mangala rules land, siblings and warriors, and its placement is checked for Manglik dosha in matching."},
    {"id": "jupiter", "g": "♃", "name": "Jupiter", "vedic": "Guru · wisdom and grace",
     "keys": "Growth, faith, luck, teachers, meaning",
     "rules": "Rules Sagittarius (and traditionally Pisces) · exalted in Cancer",
     "body": "Jupiter expands whatever it touches: it brings opportunity, generosity, optimism and the search for meaning. "
             "Its house shows where life tends to open doors for you. "
             "Jupiter spends about a year in each sign, so its transits mark yearly chapters of growth. "
             "In Vedic astrology Guru is the great benefic, the teacher, and shows wisdom, children and good fortune."},
    {"id": "saturn", "g": "♄", "name": "Saturn", "vedic": "Shani · time and karma",
     "keys": "Structure, discipline, limits, mastery, time",
     "rules": "Rules Capricorn (and traditionally Aquarius) · exalted in Libra",
     "body": "Saturn is the teacher of patience. It shows where you feel tested, where life asks for discipline, and where, with time, you build real mastery. "
             "Its return every 29 to 30 years marks a major coming of age. "
             "In Vedic astrology Shani is the lord of karma and justice; Sade Sati, Saturn's seven-and-a-half-year passage over your Moon, is a well-known period of maturing."},
    {"id": "uranus", "g": "♅", "name": "Uranus", "vedic": "Outer planet · not used traditionally",
     "keys": "Awakening, freedom, change, originality",
     "rules": "Modern ruler of Aquarius",
     "body": "Uranus brings the sudden and the new: breakthroughs, rebellions, inventions and liberation from what no longer fits. "
             "Because it moves slowly, its sign marks a generation, while its house shows where you personally need freedom and innovation. "
             "Uranus transits often arrive as surprises that wake you up."},
    {"id": "neptune", "g": "♆", "name": "Neptune", "vedic": "Outer planet · not used traditionally",
     "keys": "Dreams, spirituality, compassion, illusion",
     "rules": "Modern ruler of Pisces",
     "body": "Neptune dissolves boundaries. It is the planet of imagination, music, mysticism and unconditional love, and also of confusion and escape. "
             "Its house shows where you are most inspired and where you must be careful to see clearly. "
             "Neptune transits soften and spiritualize whatever they touch."},
    {"id": "pluto", "g": "♇", "name": "Pluto", "vedic": "Outer planet · not used traditionally",
     "keys": "Power, transformation, depth, rebirth",
     "rules": "Modern ruler of Scorpio",
     "body": "Pluto is the force of endings and rebirth: what you are ready to release so something truer can begin. "
             "Its house shows where you meet your deepest power and your shadow. "
             "Pluto transits are slow and profound, stripping away what is false."},
    {"id": "rahu", "g": "☊", "name": "North Node · Rahu", "vedic": "Rahu · desire and destiny",
     "keys": "Hunger, ambition, the unfamiliar path",
     "rules": "Shadow point · the Moon's north node",
     "body": "The North Node points toward growth that feels unfamiliar, a direction your soul is invited to grow into. "
             "In Vedic astrology Rahu is a powerful shadow graha that magnifies desire, ambition and obsession, and its dasha periods can bring sudden rises and restlessness. "
             "Its house shows where you hunger for more."},
    {"id": "ketu", "g": "☋", "name": "South Node · Ketu", "vedic": "Ketu · release and liberation",
     "keys": "Past mastery, detachment, spirituality",
     "rules": "Shadow point · the Moon's south node",
     "body": "The South Node shows gifts you already carry and patterns you are ready to release. "
             "In Vedic astrology Ketu is the headless shadow graha of moksha: it detaches, spiritualizes and cuts away. "
             "Its house shows where you feel naturally skilled yet strangely unsatisfied."},
]

HOUSES = [
    {"n": 1, "vedic": "Tanu bhava", "keys": "Body, appearance, first impressions, how you begin things", "natural": ("Aries", "Mars"),
     "body": "The 1st house starts at your Ascendant, the sign rising at your birth. It is your body, your presence and the lens you meet the world through. "
             "Planets here are strongly felt by you and seen by others. In Vedic astrology the Lagna is the most important point of the chart."},
    {"n": 2, "vedic": "Dhana bhava", "keys": "Money, possessions, self-worth, speech, family", "natural": ("Taurus", "Venus"),
     "body": "The 2nd house holds what you value and what you own: income, resources and your sense of worth. "
             "In Vedic astrology it also governs speech, food and the family you grow up in."},
    {"n": 3, "vedic": "Sahaja bhava", "keys": "Mind, siblings, neighbors, writing, short trips", "natural": ("Gemini", "Mercury"),
     "body": "The 3rd house is the everyday mind: how you speak, learn, write and move around your neighborhood. It includes siblings and close peers. "
             "In Vedic astrology it is also the house of courage and self-effort."},
    {"n": 4, "vedic": "Sukha bhava", "keys": "Home, family, roots, mother, inner peace", "natural": ("Cancer", "Moon"),
     "body": "The 4th house sits at the bottom of the chart: your roots, private life, ancestry and emotional foundation. "
             "In Vedic astrology Sukha means happiness and contentment, and this house also shows property and vehicles."},
    {"n": 5, "vedic": "Putra bhava", "keys": "Joy, romance, children, play, self-expression", "natural": ("Leo", "Sun"),
     "body": "The 5th house is where you create for the joy of it: art, play, romance and children. "
             "In Vedic astrology it is also the house of intelligence, past-life merit (purva punya) and mantra."},
    {"n": 6, "vedic": "Ari bhava", "keys": "Work, routines, health, service, pets", "natural": ("Virgo", "Mercury"),
     "body": "The 6th house governs daily work, habits and the body's maintenance. It is where you serve and improve. "
             "In Vedic astrology it is the house of effort against obstacles (rivals, debts and health), and strong planets here give you the strength to meet them."},
    {"n": 7, "vedic": "Kalatra bhava", "keys": "Partners, marriage, contracts, open rivals", "natural": ("Libra", "Venus"),
     "body": "The 7th house begins at your Descendant, opposite the Ascendant. It shows what you seek in others and how you relate one to one, in love and business. "
             "In Vedic astrology it describes the spouse."},
    {"n": 8, "vedic": "Ayu bhava", "keys": "Intimacy, shared resources, death and rebirth, the hidden", "natural": ("Scorpio", "Mars and Pluto"),
     "body": "The 8th house is the realm of what is hidden and shared: intimacy, inheritance, debt, crisis and regeneration. "
             "In Vedic astrology Ayu means longevity, and this house also shows sudden events and esoteric knowledge."},
    {"n": 9, "vedic": "Dharma bhava", "keys": "Beliefs, higher learning, travel, teachers, faith", "natural": ("Sagittarius", "Jupiter"),
     "body": "The 9th house is the search for meaning: philosophy, religion, long journeys and higher education. "
             "In Vedic astrology it is the most fortunate house, showing dharma, the guru and the father."},
    {"n": 10, "vedic": "Karma bhava", "keys": "Career, reputation, public role, achievement", "natural": ("Capricorn", "Saturn"),
     "body": "The 10th house starts at the Midheaven, the top of the chart. It is your public life, vocation and legacy. "
             "In Vedic astrology Karma bhava shows your actions in the world and your profession."},
    {"n": 11, "vedic": "Labha bhava", "keys": "Friends, networks, hopes, gains, causes", "natural": ("Aquarius", "Saturn and Uranus"),
     "body": "The 11th house is your circle: friends, groups and the future you hope for. "
             "In Vedic astrology Labha means gain, and planets here tend to bring income and fulfilled desires."},
    {"n": 12, "vedic": "Vyaya bhava", "keys": "Solitude, dreams, the unconscious, endings, surrender", "natural": ("Pisces", "Jupiter and Neptune"),
     "body": "The 12th house is the place behind the veil: retreat, sleep, hidden matters, spirituality and letting go. "
             "In Vedic astrology Vyaya means loss or expense, and also moksha, final liberation, and foreign lands."},
]

# Sign rulers: traditional for Vedic, modern for Western.
RULER_TRAD = {"Aries": "mars", "Taurus": "venus", "Gemini": "mercury", "Cancer": "moon", "Leo": "sun", "Virgo": "mercury",
              "Libra": "venus", "Scorpio": "mars", "Sagittarius": "jupiter", "Capricorn": "saturn", "Aquarius": "saturn",
              "Pisces": "jupiter"}
RULER_MODERN = dict(RULER_TRAD, Scorpio="pluto", Aquarius="uranus", Pisces="neptune")

EXALT = {"sun": "Aries", "moon": "Taurus", "mars": "Capricorn", "mercury": "Virgo", "jupiter": "Cancer", "venus": "Pisces", "saturn": "Libra"}
OWN = {"sun": ["Leo"], "moon": ["Cancer"], "mars": ["Aries", "Scorpio"], "mercury": ["Gemini", "Virgo"],
       "jupiter": ["Sagittarius", "Pisces"], "venus": ["Taurus", "Libra"], "saturn": ["Capricorn", "Aquarius"]}

# How each sign colours a planet, in a few plain words.
SIGN_STYLE = {
    "Aries": "bold and direct", "Taurus": "steady and sensual", "Gemini": "curious and quick",
    "Cancer": "tender and protective", "Leo": "warm and generous", "Virgo": "precise and caring",
    "Libra": "graceful and fair", "Scorpio": "deep and intense", "Sagittarius": "free and seeking",
    "Capricorn": "patient and purposeful", "Aquarius": "original and humane", "Pisces": "dreamy and compassionate",
}

OUTERS = ("uranus", "neptune", "pluto")


def _ord(n: int) -> str:
    return f"{n}{'th' if 11 <= n % 100 <= 13 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


THEME = {
    "sun": "sense of self", "moon": "emotional life", "mercury": "mind", "venus": "way of loving",
    "mars": "drive", "jupiter": "faith", "saturn": "discipline", "uranus": "need for freedom",
    "neptune": "imagination", "pluto": "deepest power", "rahu": "hunger for growth", "ketu": "old mastery",
}


def _dignity(key: str, sign: str, tradition: str) -> str | None:
    if key not in EXALT:
        return None
    if EXALT[key] == sign:
        return "exalted"
    if E.SIGNS[(E.SIGNS.index(EXALT[key]) + 6) % 12] == sign:
        return "debilitated" if tradition == E.VEDIC else "in fall"
    if sign in OWN[key]:
        return "in its own sign"
    return None


def _area(n: int, tradition: str) -> str:
    """'partners, contracts and the other' from the house meaning."""
    parts = [x.strip() for x in house_meaning(n, tradition).lower().split(",")]
    return _join(parts)


def _theme_name(n: int, tradition: str) -> str:
    return house_label(n, tradition).split(" ", 1)[1].split(" · ")[-1].lower()


def _the(key: str) -> str:
    name = E.BODIES[key].name
    return f"the {name}" if key in ("sun", "moon") else name


def _join(parts: list[str]) -> str:
    return parts[0] if len(parts) == 1 else ", ".join(parts[:-1]) + " and " + parts[-1]


def _placements(birth: BirthData, tradition: str) -> tuple[dict, list[dict]]:
    """The natal chart plus every guide body, nodes included in both traditions."""
    chart = natal_chart(birth, tradition)
    bodies = {p["key"]: dict(p) for p in chart["planets"]}
    if "rahu" not in bodies:  # Western chart has no nodes in its planet list
        lon, _ = E.position(E.RAHU, chart["jd"], tradition)
        for key, l in (("rahu", lon), ("ketu", (lon + 180) % 360)):
            h = house_of(l, chart["cusps"])
            bodies[key] = {"key": key, "lon": l, "sign": E.SIGNS[E.sign_of(l)], "house": h,
                           "house_label": house_label(h, tradition), "retrograde": False}
    return chart, list(bodies.values())


def planet_in_chart(p: dict, tradition: str) -> str:
    sign, key = p["sign"], p["key"]
    head = f"{sign} in your {p['house_label']} house"
    extras = []
    if tradition == E.VEDIC:
        extras.append(f"nakshatra {nakshatra(p['lon'])['name']}")
    dig = _dignity(key, sign, tradition)
    if dig:
        extras.append(dig)
    if p.get("retrograde"):
        extras.append("retrograde")
    if extras:
        head += f" ({', '.join(extras)})"
    return f"{head}. Your {THEME[key]} is {SIGN_STYLE[sign]}, and it plays out through {_area(p['house'], tradition)}."


def house_in_chart(n: int, chart: dict, bodies: list[dict], tradition: str) -> str:
    cusp = chart["cusps"][n - 1]
    sign = E.SIGNS[E.sign_of(cusp)]
    rulers = RULER_TRAD if tradition == E.VEDIC else RULER_MODERN
    ruler_key = rulers[sign]
    ruler = next((b for b in bodies if b["key"] == ruler_key), None)
    if n == 1:
        lead = f"{sign} {'Lagna' if tradition == E.VEDIC else 'rising'}: you meet the world in a way that is {SIGN_STYLE[sign]}."
    else:
        lead = f"{sign} {'fills' if tradition == E.VEDIC else 'on the cusp'}{' this house' if tradition == E.VEDIC else ''}: you meet this part of life in a way that is {SIGN_STYLE[sign]}."
    inside = [b for b in bodies if b["house"] == n]
    order = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto", "rahu", "ketu"]
    inside.sort(key=lambda b: order.index(b["key"]))
    names = [_the(b["key"]) for b in inside]
    if names:
        verb = "is" if len(names) == 1 else "are"
        who = _join(names)
        lead += f" {who[0].upper() + who[1:]} {verb} here, so {_theme_name(n, tradition)} is a strong theme for you."
    else:
        lead += " No planets here, so this area is shaped by its ruler."
    if ruler:
        lead += f" Its ruler, {_the(ruler_key)}, sits in your {ruler['house_label']} house."
    return lead


def guide(birth: BirthData, tradition: str) -> dict:
    chart, bodies = _placements(birth, tradition)
    by_key = {b["key"]: b for b in bodies}
    planets = []
    for p in PLANETS:
        entry = dict(p)
        if tradition == E.VEDIC and p["id"] in OUTERS:
            entry["yours"] = "Not part of the traditional Vedic chart. Switch to Western to see its placement."
            entry["in_chart"] = False
        else:
            entry["yours"] = planet_in_chart(by_key[p["id"]], tradition)
            entry["in_chart"] = True
            entry["house"] = by_key[p["id"]]["house"]
            entry["sign"] = by_key[p["id"]]["sign"]
        planets.append(entry)
    houses = []
    for h in HOUSES:
        n = h["n"]
        sign, ruler = h["natural"]
        houses.append({
            "id": f"h{n}", "g": str(n), "name": house_label(n, tradition),
            "vedic": h["vedic"], "keys": h["keys"], "rules": f"Natural sign and ruler: {sign} · {ruler}",
            "body": h["body"], "yours": house_in_chart(n, chart, bodies, tradition),
            "cusp_sign": E.SIGNS[E.sign_of(chart["cusps"][n - 1])],
        })
    if birth.time_unknown:
        note = "Your birth time is unknown, so houses are estimated from noon."
    else:
        note = None
    return {"tradition": tradition, "planets": planets, "houses": houses, "note": note,
            "house_system": chart["house_system"], "zodiac": chart["zodiac"]}
