import httpx
import pytest
from fastapi.testclient import TestClient

from app import agent, api, main, providers, rag
from app.llm import LLMError


@pytest.fixture()
def client(monkeypatch):
    for name in ("GEMINI_API_KEY", "GROQ_API_KEY", "OPENROUTER_API_KEY", "CLOUDFLARE_API_TOKEN",
                 "MISTRAL_API_KEY", "LLM_PROVIDERS"):
        monkeypatch.delenv(name, raising=False)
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


def test_backup_provider_answers_when_first_fails(client, monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    calls = []

    def fake(name, _prompt):
        calls.append(name)
        if name == "groq":
            raise RuntimeError("429")
        return {"text": "Jawaban model.", "provider": name, "model": "m"}

    monkeypatch.setattr(providers, "complete", fake)
    body = ask(client, "Bagaimana cara reset password VPN perusahaan?")
    assert calls == ["groq", "openrouter"]
    assert body["mode"] == "llm" and body["answer"] == "Jawaban model."
    assert body["trace"][1]["method"] == "tfidf"
    assert body["trace"][2]["provider"] == "openrouter"


def test_all_providers_fail_uses_faq_answer(client, monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "test-key")

    def boom(*_args):
        raise RuntimeError("down")

    monkeypatch.setattr(providers, "complete", boom)
    body = ask(client, "Berapa jatah cuti tahunan karyawan tetap?")
    assert body["mode"] == "fallback" and "12 hari" in body["answer"]


def test_provider_request_shape(monkeypatch):
    monkeypatch.setenv("CLOUDFLARE_API_TOKEN", "t")
    monkeypatch.setenv("CLOUDFLARE_ACCOUNT_ID", "acc")
    seen = {}

    def fake_post(url, **kwargs):
        seen.update(url=url, **kwargs)
        return httpx.Response(200, json={"choices": [{"message": {"content": " OK "}}]},
                              request=httpx.Request("POST", url))

    monkeypatch.setattr(providers.httpx, "post", fake_post)
    reply = providers.complete("cloudflare", "halo")
    assert reply["text"] == "OK" and "/accounts/acc/ai/v1/" in seen["url"]
    assert seen["headers"] == {"Authorization": "Bearer t"}
