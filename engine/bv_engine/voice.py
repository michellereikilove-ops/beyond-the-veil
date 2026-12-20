"""The narrator: one soft, natural female voice that reads the story aloud (Kat, 2026-12-19).

Runs Kokoro (open model, Apache-2.0) inside the app, so there is no voice service and no cost.
Text is split into short passages; each passage is spoken once, saved as MP3 and reused, so the
player can start on the first passage while the next ones are still being made.
"""
from __future__ import annotations

import hashlib
import io
import os
import re
import threading
import time
from pathlib import Path

VOICE = "af_heart"  # Kat's pick from the samples; swap the name to change the narrator.
SPEED = 0.9         # a touch slower than normal speech, unhurried
LANG = "en-us"
MAX_CHARS = 320     # passage length: short enough that the first one is ready in a few seconds

MODEL_DIR = Path(os.environ.get("BV_VOICE_DIR", Path(__file__).resolve().parent.parent / "voice"))
CACHE = Path(os.environ.get("BV_CACHE_DIR", Path(__file__).resolve().parent.parent / "cache")) / "voice"
KEEP_DAYS = 10      # spoken passages older than this are cleared away

_model = None
_load_lock = threading.Lock()
_speak_lock = threading.Lock()  # one passage at a time keeps a single small CPU responsive


def available() -> bool:
    return (MODEL_DIR / "kokoro-v1.0.onnx").is_file() and (MODEL_DIR / "voices-v1.0.bin").is_file()


def _kokoro():
    global _model
    with _load_lock:
        if _model is None:
            from kokoro_onnx import Kokoro
            _model = Kokoro(str(MODEL_DIR / "kokoro-v1.0.onnx"), str(MODEL_DIR / "voices-v1.0.bin"))
        return _model


def passages(text: str) -> list[tuple[str, bool]]:
    """Split text into (passage, ends_paragraph) pieces of whole sentences, at most ~MAX_CHARS."""
    out: list[tuple[str, bool]] = []
    for para in re.split(r"\n\s*\n|\n", text.strip()):
        para = " ".join(para.split())
        if not para:
            continue
        sentences = re.split(r"(?<=[.!?…])\s+", para)
        cur = ""
        for s in sentences:
            if cur and len(cur) + 1 + len(s) > MAX_CHARS:
                out.append((cur, False))
                cur = s
            else:
                cur = f"{cur} {s}".strip()
        if cur:
            out.append((cur, True))
    return out


def _pid(text: str, pause: bool) -> str:
    return hashlib.sha256(f"{VOICE}|{SPEED}|{int(pause)}|{text}".encode()).hexdigest()[:32]


def plan(text: str) -> list[dict]:
    """Register the passages of a text and return their ids, in reading order."""
    CACHE.mkdir(parents=True, exist_ok=True)
    _prune()
    items = []
    for t, pause in passages(text):
        pid = _pid(t, pause)
        src = CACHE / f"{pid}.txt"
        if src.exists():
            src.touch()
            if (CACHE / f"{pid}.mp3").exists():
                (CACHE / f"{pid}.mp3").touch()
        else:
            src.write_text(("P" if pause else "-") + t, encoding="utf-8")
        items.append({"id": pid, "chars": len(t)})
    return items


_last_prune = 0.0


def _prune() -> None:
    global _last_prune
    now = time.time()
    if now - _last_prune < 6 * 3600:
        return
    _last_prune = now
    for f in CACHE.iterdir():
        try:
            if now - f.stat().st_mtime > KEEP_DAYS * 86400:
                f.unlink()
        except OSError:
            pass


def _valid(pid: str) -> bool:
    return bool(re.fullmatch(r"[0-9a-f]{32}", pid))


def audio(pid: str) -> bytes | None:
    """The MP3 for one passage, made on first request. None if the passage is unknown."""
    if not _valid(pid):
        return None
    mp3 = CACHE / f"{pid}.mp3"
    if mp3.exists():
        return mp3.read_bytes()
    src = CACHE / f"{pid}.txt"
    if not src.exists():
        return None
    raw = src.read_text(encoding="utf-8")
    pause, text = raw[0] == "P", raw[1:]
    with _speak_lock:
        if mp3.exists():  # made by the warm-up while we waited
            return mp3.read_bytes()
        import numpy as np
        import soundfile as sf
        samples, rate = _kokoro().create(text, voice=VOICE, speed=SPEED, lang=LANG)
        # A breath between paragraphs, a shorter one between passages.
        samples = np.concatenate([samples, np.zeros(int(rate * (0.6 if pause else 0.2)), dtype=samples.dtype)])
        buf = io.BytesIO()
        sf.write(buf, samples, rate, format="MP3")
        tmp = mp3.with_suffix(".part")
        tmp.write_bytes(buf.getvalue())
        tmp.replace(mp3)
        return buf.getvalue()


def warm(ids: list[str]) -> None:
    """Make the passages in the background, in order, so the player rarely waits."""
    def run():
        for pid in ids:
            try:
                audio(pid)
            except Exception:  # the player asks again and reports the error itself
                return
    threading.Thread(target=run, daemon=True).start()
