import pytest
from fastapi.testclient import TestClient

from bv_engine import voice
from bv_engine.api import app


def test_passages_keep_whole_sentences_and_paragraphs():
    text = "One. " * 200 + "\n\nA new paragraph begins here."
    parts = voice.passages(text)
    assert all(len(t) <= voice.MAX_CHARS for t, _ in parts)
    assert parts[-1] == ("A new paragraph begins here.", True)
    assert parts[-2][1] is True and parts[0][1] is False
    assert " ".join(t for t, _ in parts).count("One.") == 200


def test_unknown_passage_is_404(tmp_path, monkeypatch):
    monkeypatch.setattr(voice, "CACHE", tmp_path)
    c = TestClient(app)
    assert c.get("/api/voice/" + "0" * 32 + ".mp3").status_code == 404
    assert c.get("/api/voice/nothex.mp3").status_code in (404, 422)


@pytest.mark.skipif(not voice.available(), reason="voice model not downloaded")
def test_speaks_mp3(tmp_path, monkeypatch):
    monkeypatch.setattr(voice, "CACHE", tmp_path)
    c = TestClient(app)
    r = c.post("/api/voice", json={"text": "Breathe in. Let the day unfold."})
    assert r.status_code == 200
    (p,) = r.json()["passages"]
    a = c.get(f"/api/voice/{p['id']}.mp3")
    assert a.status_code == 200 and a.headers["content-type"] == "audio/mpeg" and len(a.content) > 2000
