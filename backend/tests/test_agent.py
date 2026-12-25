import pytest
from fastapi.testclient import TestClient

from app import agent, api, main, rag
from app.llm import LLMError


@pytest.fixture()
def client(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setattr(main.rag, "build_index", lambda: 0)
    api._hits.clear()
    with TestClient(main.app) as c:
        yield c


def ask(client, query):
    return client.post("/api/chat", json={"query": query}).json()


def test_faq_without_key_uses_text_search(client):
    body = ask(client, "Bagaimana cara reset password VPN perusahaan?")
    assert body["mode"] == "offline" and body["status"] == "success"
    assert body["trace"][1]["sources"][0]["faq_id"] == "8"


def test_out_of_scope_is_refused(client):
    body = ask(client, "Bagaimana prediksi cuaca di Jakarta besok?")
    assert body["status"] == "no_answer" and body["answer"] == rag.NO_ANSWER_MESSAGE


def test_ticket_trace_shows_tool_call(client):
    body = ask(client, "cek TICKET-5")
    assert body["trace"][1]["args"] == {"ticket_id": "TICKET-0005"}
    assert body["trace"][1]["result"]["status"] == "Diproses"


def test_ticket_not_found(client):
    assert ask(client, "status tiket TICKET-0042")["status"] == "not_found"


def test_gemini_failure_falls_back(client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")

    def boom(*_args, **_kwargs):
        raise LLMError("quota")

    monkeypatch.setattr(agent.rag, "semantic_search", boom)
    body = ask(client, "Berapa jatah cuti tahunan karyawan tetap?")
    assert body["mode"] == "fallback" and "12 hari" in body["answer"]


def test_rate_limit(client):
    for _ in range(api.RATE_LIMIT):
        assert client.post("/api/chat", json={"query": "cek TICKET-1"}).status_code == 200
    assert client.post("/api/chat", json={"query": "cek TICKET-1"}).status_code == 429


def test_data_endpoints(client):
    assert len(client.get("/api/kb").json()) == 31
    assert len(client.get("/api/tickets").json()) == 15
