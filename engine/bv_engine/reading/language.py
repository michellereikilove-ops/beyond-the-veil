"""Plain-language building blocks shared by the template writer and the fact sheet
that Claude writes from. No numbers here: the story must never carry degrees."""
from __future__ import annotations

TRANSIT_VOICE = {
    "sun": "the Sun", "moon": "the Moon", "mercury": "Mercury", "venus": "Venus", "mars": "Mars",
    "jupiter": "Jupiter", "saturn": "Saturn", "uranus": "Uranus", "neptune": "Neptune", "pluto": "Pluto",
}

TRANSIT_GIFT = {
    "sun": "light and purpose", "moon": "feeling and mood", "mercury": "words and ideas",
    "venus": "tenderness and pleasure", "mars": "drive and heat", "jupiter": "faith and expansion",
    "saturn": "structure and patience", "uranus": "freedom and awakening", "neptune": "dreams and softening",
    "pluto": "depth and renewal",
}

NATAL_POINT = {
    "sun": "who you are becoming", "moon": "your emotional needs", "mercury": "your mind and voice",
    "venus": "your heart and values", "mars": "your drive", "jupiter": "your faith and growth",
    "saturn": "your sense of structure", "uranus": "your need for freedom", "neptune": "your dreams",
    "pluto": "your depths", "asc": "the way you meet the world", "mc": "your calling",
}

ASPECT_VERB = {
    "conjunction": "joins", "opposition": "stands across from", "square": "presses on",
    "trine": "flows easily toward", "sextile": "opens a door to",
}

SPAN_PHRASE = {
    "Hours": "for today", "Days": "over the next few days",
    "Weeks": "over the coming weeks", "Months": "as a slow tide that lasts for months",
}

# Story imagery per transiting body.
STORY_IMAGE = {
    "sun": "a warm light at the top of the sky",
    "moon": "the Moon rising over still water",
    "mercury": "a messenger walking the road toward you",
    "venus": "a soft music drifting across the water",
    "mars": "a small fire that wants tending",
    "jupiter": "a wide door standing open",
    "saturn": "an old stone wall, steady under your hand",
    "uranus": "a sudden clear wind",
    "neptune": "a mist that softens every edge",
    "pluto": "a deep well, quiet and dark and full",
}

# One-word themes. Kat: "Precise, living, be-ing, embody, embrace."
WORDS = {
    ("moon", "Fusion"): ["FEEL", "RECEIVE"], ("moon", "Flow"): ["NOURISH", "RECEIVE"], ("moon", "Tension"): ["MIRROR", "FEEL"],
    ("sun", "Fusion"): ["SHINE", "EMBODY"], ("sun", "Flow"): ["RADIATE", "EMBRACE"], ("sun", "Tension"): ["CHOOSE", "ALIGN"],
    ("mercury", "Fusion"): ["SPEAK", "NAME"], ("mercury", "Flow"): ["LISTEN", "ARTICULATE"], ("mercury", "Tension"): ["CLARIFY", "LISTEN"],
    ("venus", "Fusion"): ["ADORE", "SAVOR"], ("venus", "Flow"): ["SOFTEN", "SAVOR"], ("venus", "Tension"): ["VALUE", "SOFTEN"],
    ("mars", "Fusion"): ["KINDLE", "ACT"], ("mars", "Flow"): ["MOVE", "KINDLE"], ("mars", "Tension"): ["CHANNEL", "TEMPER"],
    ("jupiter", "Fusion"): ["EXPAND", "WELCOME"], ("jupiter", "Flow"): ["TRUST", "EXPAND"], ("jupiter", "Tension"): ["DISCERN", "STRETCH"],
    ("saturn", "Fusion"): ["ANCHOR", "BUILD"], ("saturn", "Flow"): ["ROOT", "BUILD"], ("saturn", "Tension"): ["ENDURE", "ANCHOR"],
    ("uranus", "Fusion"): ["AWAKEN", "UNBIND"], ("uranus", "Flow"): ["LIBERATE", "AWAKEN"], ("uranus", "Tension"): ["UNBIND", "ALLOW"],
    ("neptune", "Fusion"): ["DISSOLVE", "SURRENDER"], ("neptune", "Flow"): ["DREAM", "ATTUNE"], ("neptune", "Tension"): ["SOFTEN", "SURRENDER"],
    ("pluto", "Fusion"): ["BECOME", "RENEW"], ("pluto", "Flow"): ["DEEPEN", "RENEW"], ("pluto", "Tension"): ["RELEASE", "TRANSFORM"],
}

# Quote tags that fit each transiting body.
QUOTE_TAGS = {
    "sun": ["purpose", "self", "joy"], "moon": ["feeling", "heart", "body", "home"],
    "mercury": ["voice", "communication", "attention"], "venus": ["love", "heart", "relationship", "joy"],
    "mars": ["courage", "action"], "jupiter": ["growth", "trust", "hope", "wisdom"],
    "saturn": ["structure", "patience", "work"], "uranus": ["freedom", "change", "beginnings"],
    "neptune": ["dreams", "spirit", "release", "rest"], "pluto": ["depth", "change", "release"],
}

# Today's practice, keyed by the element of the transiting Moon's sign.
ELEMENT_OF_SIGN = {
    "Aries": "fire", "Leo": "fire", "Sagittarius": "fire",
    "Taurus": "earth", "Virgo": "earth", "Capricorn": "earth",
    "Gemini": "air", "Libra": "air", "Aquarius": "air",
    "Cancer": "water", "Scorpio": "water", "Pisces": "water",
}
PRACTICE = {
    "fire": {
        "crystal": ("Carnelian", "Warms courage without burning out"),
        "color": ("Deep garnet", "#8a3b2e", "Fire held with steadiness"),
        "breath": ("Breath · 4 minutes", "Box breathing: in for four, hold for four, out for four, hold for four. Feel your feet on the floor with each round."),
        "act": "Begin one thing you have been circling, and stop when it feels complete, not when it is perfect.",
    },
    "earth": {
        "crystal": ("Hematite", "Grounds you in the body"),
        "color": ("Moss green", "#4f6b3a", "Slow growth, steady roots"),
        "breath": ("Breath · 5 minutes", "Breathe in for four and out for six, letting each exhale sink into your hips and feet."),
        "act": "Tend one physical thing: a drawer, a meal, a walk. Let your hands lead.",
    },
    "air": {
        "crystal": ("Clear quartz", "Clarifies thought and intention"),
        "color": ("Sky blue", "#5f8fb8", "Space to think and speak"),
        "breath": ("Breath · 3 minutes", "Alternate nostril breathing: in through the left, out through the right, then switch."),
        "act": "Write one honest sentence you have been waiting to say, and decide who needs to hear it.",
    },
    "water": {
        "crystal": ("Moonstone", "Softens and steadies feeling"),
        "color": ("Deep teal", "#2f7f86", "Feeling without drowning"),
        "breath": ("Breath · 4 minutes", "Breathe in slowly through the nose and sigh out through the mouth. Let the sound carry what you feel."),
        "act": "Give yourself twenty quiet minutes with no input. Notice what rises.",
    },
}
