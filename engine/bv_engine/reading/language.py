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

# --- calendar and forecast ---------------------------------------------------

TRANSIT_VOICE.update({"rahu": "Rahu", "ketu": "Ketu"})
TRANSIT_GIFT.update({"rahu": "hunger and new direction", "ketu": "release and inner knowing"})

SIGN_TONE = {
    "Aries": "bold, quick", "Taurus": "steady, sensual", "Gemini": "curious, talkative",
    "Cancer": "tender, protective", "Leo": "warm, expressive", "Virgo": "careful, practical",
    "Libra": "graceful, fair-minded", "Scorpio": "deep, intense", "Sagittarius": "big-picture, honest",
    "Capricorn": "practical, structured", "Aquarius": "original, future-minded", "Pisces": "dreamy, compassionate",
}

INGRESS_AREA = {
    "sun": "your focus", "mercury": "Thinking and talking", "venus": "Love and money", "mars": "Your drive",
    "jupiter": "Growth", "saturn": "Responsibility", "uranus": "Change", "neptune": "Imagination",
    "pluto": "Deep transformation", "rahu": "the pull of destiny",
}

STATION_TIP = {
    "mercury": {"retrograde": "Slow down: review, revise, reconnect. Back up files and reread contracts.",
                "direct": "Plans move forward again. Sign and send once the dust settles."},
    "venus": {"retrograde": "Revisit what and whom you value. Hold off on big purchases and makeovers.",
              "direct": "Heart and money matters clear. Relationships find their footing."},
    "mars": {"retrograde": "Energy turns inward. Finish projects rather than starting fights or new ones.",
             "direct": "Momentum returns. Act on what you rethought."},
    "jupiter": {"retrograde": "Review growth plans before expanding.",
                "direct": "Growth picks up again. Say yes to what you prepared."},
    "saturn": {"retrograde": "Revisit commitments and structures. Lessons settle in.",
               "direct": "Steady progress resumes. Commitments made now hold."},
    "uranus": {"retrograde": "Inner change before outer change.",
               "direct": "Change moves outward. Expect breakthroughs."},
    "neptune": {"retrograde": "Dreams turn inward. Notice what is no longer true.",
                "direct": "Fog lifts slowly. Dreams start to clarify."},
    "pluto": {"retrograde": "Quiet inner work. Let old patterns surface.",
              "direct": "Transformation moves forward. What you let go stays gone."},
}

RETRO_TIP = {
    "mercury": "Review, revise, reconnect. Double-check travel, tech and contracts.",
    "venus": "Revisit love and money. Hold off on big purchases.",
    "mars": "Finish rather than start. Redirect anger into effort.",
    "jupiter": "Review expansion plans; slow down on big leaps.",
    "saturn": "Revisit commitments; lessons settle in.",
    "uranus": "Inner change before outer change. Expect delays with tech.",
    "neptune": "Dreams turn inward; clarity comes as it turns direct.",
    "pluto": "Quiet inner work; let old patterns surface.",
}

LUNATION_TIP = {
    0: "Set intentions for {area}. Good day to begin. Your {house} house.",
    90: "Take action on what you started at the New Moon. Your {house} house.",
    180: "Release and celebrate. Feelings run high around {area}, so plan gentle time. Your {house} house.",
    270: "Clear, sort and simplify before the next New Moon. Your {house} house.",
}

ECLIPSE_TIP = {
    "solar": "A powerful new beginning that may arrive on its own timing. Plant seeds quietly.",
    "lunar": "A turning point: something completes or is revealed. Let it go with grace.",
}

FLOW_HINT = {
    "sun": "Good for being seen and asking for what you want.",
    "mercury": "Good for honest talks, writing and signing.",
    "venus": "Good for love, beauty, money and making peace.",
    "mars": "Good for starting, effort and bold moves.",
    "jupiter": "Good for opening doors and saying yes.",
    "saturn": "Good for commitments that are built to last.",
    "uranus": "Good for trying the new approach.",
    "neptune": "Good for art, music, prayer and rest.",
    "pluto": "Good for deep work and honest change.",
    "rahu": "Follow the new hunger, with care.",
    "ketu": "Let go of what you have outgrown.",
}

TENSION_HINT = {
    "sun": "Notice where you push; choose rather than react.",
    "mercury": "Double-check words and plans; listen first.",
    "venus": "Go gently with love and money.",
    "mars": "Channel heat into effort; avoid quarrels and rushing.",
    "jupiter": "Watch for overdoing it; promise less.",
    "saturn": "Slow and steady: a test of patience.",
    "uranus": "Expect the unexpected; leave room to adjust.",
    "neptune": "Things may be unclear; wait before deciding.",
    "pluto": "Let go of control; something wants to change.",
    "rahu": "Watch for restless craving.",
    "ketu": "Detachment can feel like loss; let it be.",
}

DASHA_TONE = {
    "Sun": "Purpose, visibility and self-trust.", "Moon": "Feeling, home and nourishment.",
    "Mars": "Courage, effort and drive.", "Rahu": "Hunger, ambition and the unfamiliar.",
    "Jupiter": "Wisdom, teachers and growth.", "Saturn": "Discipline, duty and patience.",
    "Mercury": "Learning, words and trade.", "Ketu": "Inward, spiritual months of letting go.",
    "Venus": "Love, beauty and comfort.",
}
