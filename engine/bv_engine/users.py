"""Separate sign-ins for the hosted app.

The owner signs in with the app password (BV_PASSWORD, checked by the web app) and uses
the profile slug "me". The owner can add members: each has a name, a password (stored as a
scrypt hash in users.json) and their own birth data, people list and readings.

The web app checks the session cookie and tells the engine who is asking with the
x-bv-user / x-bv-stamp headers. The engine listens only on 127.0.0.1, so only the web app
can set them. Without those headers (running locally with no password) everyone is the owner.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import re
import secrets
import threading
from contextvars import ContextVar
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qsl, urlencode

OWNER = "me"
OWNER_STAMP = "owner"

USERS_FILE = Path(os.environ.get(
    "BV_USERS_FILE",
    Path(os.environ["BV_DATA"]) / "users.json" if os.environ.get("BV_DATA")
    else Path(__file__).resolve().parent.parent / "users.json",
))

# Who the current request is for: (slug, is_owner, signed_in). Set by UserMiddleware.
current: ContextVar[tuple[str, bool, bool]] = ContextVar("bv_user", default=(OWNER, True, False))

_lock = threading.Lock()


def _load() -> dict:
    if not USERS_FILE.exists():
        return {"members": []}
    return json.loads(USERS_FILE.read_text())


def _save(data: dict) -> None:
    USERS_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = USERS_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1))
    tmp.replace(USERS_FILE)


def _hash(password: str, salt: bytes) -> str:
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32).hex()


def slug_for(name: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")[:30]
    return f"u-{base or 'member'}"


def _public(m: dict) -> dict:
    return {k: m[k] for k in ("slug", "name", "created")}


def list_members() -> list[dict]:
    return [_public(m) for m in _load()["members"]]


def find(slug: str) -> dict | None:
    return next((m for m in _load()["members"] if m["slug"] == slug), None)


def add_member(name: str, password: str) -> dict:
    """Add someone, or give an existing member (same name) a new password."""
    name = name.strip()
    slug = slug_for(name)
    salt = secrets.token_bytes(16)
    with _lock:
        data = _load()
        data["members"] = [m for m in data["members"] if m["slug"] != slug]
        member = {
            "slug": slug, "name": name, "salt": salt.hex(), "hash": _hash(password, salt),
            # A new stamp signs out every device that used the old password.
            "stamp": secrets.token_hex(8),
            "created": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
        data["members"].append(member)
        _save(data)
    return _public(member)


def get_invite() -> str | None:
    return _load().get("invite") or None


def set_invite(code: str | None) -> None:
    """The code people type on the sign-up page to make their own login. None closes sign-up."""
    with _lock:
        data = _load()
        data["invite"] = code or None
        _save(data)


class SignupError(ValueError):
    pass


def sign_up(name: str, password: str, code: str) -> dict:
    invite = get_invite()
    if not invite or not hmac.compare_digest(code.strip().lower(), invite.lower()):
        raise SignupError("That invite code didn’t match")
    if find(slug_for(name)):
        raise SignupError("That name is taken. Try adding your last initial")
    add_member(name, password)
    return verify(name, password)


def remove_member(slug: str) -> bool:
    """Removes the sign-in only. Their birth data and people stay on disk, so adding the
    same name again brings them back."""
    with _lock:
        data = _load()
        before = len(data["members"])
        data["members"] = [m for m in data["members"] if m["slug"] != slug]
        _save(data)
    return len(data["members"]) < before


def verify(name: str, password: str) -> dict | None:
    m = find(slug_for(name))
    if not m:
        _hash(password, b"0" * 16)  # same work either way
        return None
    if not hmac.compare_digest(_hash(password, bytes.fromhex(m["salt"])), m["hash"]):
        return None
    return {"slug": m["slug"], "stamp": m["stamp"], "name": m["name"]}


def session_ok(slug: str, stamp: str) -> bool:
    if slug == OWNER:
        return stamp == OWNER_STAMP
    m = find(slug)
    return bool(m) and hmac.compare_digest(m["stamp"], stamp)


class UserMiddleware:
    """Pure ASGI: reads the web app's user headers, checks the member still exists, forces
    the `profile` query parameter to that user's slug and sets `current` for the request."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = dict(scope.get("headers") or [])
        user = headers.get(b"x-bv-user", b"").decode()
        if not user:
            current.set((OWNER, True, False))
            return await self.app(scope, receive, send)
        stamp = headers.get(b"x-bv-stamp", b"").decode()
        if not session_ok(user, stamp):
            body = b'{"detail":"Please sign in again"}'
            await send({"type": "http.response.start", "status": 401,
                        "headers": [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]})
            await send({"type": "http.response.body", "body": body})
            return
        current.set((user, user == OWNER, True))
        q = [(k, v) for k, v in parse_qsl(scope.get("query_string", b"").decode(), keep_blank_values=True) if k != "profile"]
        q.append(("profile", user))
        scope = dict(scope, query_string=urlencode(q).encode())
        return await self.app(scope, receive, send)
