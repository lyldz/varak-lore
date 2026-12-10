"""Local Ollama provider — structured output via /api/chat `format` schema."""
from __future__ import annotations

from array import array
import asyncio
import hashlib
import os
from pathlib import Path
import re
import sqlite3

import httpx
from pydantic import BaseModel

from lore.config import OllamaConfig
from lore.db.lance_store import EMBED_DIM
from lore.extract.schemas import MAX_OUTPUT_TOKENS
from lore.inference.base import ProviderOutputError

_EMBED_BATCH_SIZE = 50
_NOMIC_PREFIXES = ("search_document: ", "search_query: ")
_RETRY_DELAY_RE = re.compile(r"(?:Please retry in |\"retryDelay\"\s*:\s*\")([0-9]+(?:\.[0-9]+)?)s")
_RETRY_HOURS_RE = re.compile(r"Please retry in ([0-9]+)h")


def _parse_retry_wait(response: httpx.Response, attempt: int) -> tuple[float, bool]:
    """Return (wait_seconds, is_daily_exhausted) for a 429/5xx embedding response."""
    body = ""
    try:
        body = response.text or ""
    except Exception:
        body = ""
    lower = body.lower()
    if response.status_code == 429 and ("per day" in lower or _RETRY_HOURS_RE.search(body)):
        return 0.0, True
    retry_after = response.headers.get("retry-after")
    if retry_after and retry_after.replace(".", "", 1).isdigit():
        return min(float(retry_after) + 1.0, 65.0), False
    match = _RETRY_DELAY_RE.search(body)
    if match:
        return min(float(match.group(1)) + 2.0, 65.0), False
    return min(65.0, 10.0 * (attempt + 1)), False


class _EmbedCache:
    """Persistent SQLite cache for cloud embeddings to avoid re-billing/re-burning quota."""

    def __init__(self, db_path: str) -> None:
        self._path = db_path
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(db_path, timeout=30.0, check_same_thread=False)
        self._conn.execute("PRAGMA journal_mode=WAL")
        self._conn.execute(
            "CREATE TABLE IF NOT EXISTS embeddings (k TEXT PRIMARY KEY, v BLOB NOT NULL)"
        )
        self._conn.commit()

    @staticmethod
    def _key(model: str, text: str) -> str:
        return hashlib.sha256(f"{model}|{EMBED_DIM}|{text}".encode("utf-8")).hexdigest()

    def get_many(self, model: str, texts: list[str]) -> dict[str, list[float]]:
        if not texts:
            return {}
        keys = {t: self._key(model, t) for t in texts}
        found: dict[str, list[float]] = {}
        key_list = list(set(keys.values()))
        raw: dict[str, list[float]] = {}
        for i in range(0, len(key_list), 500):
            chunk = key_list[i:i + 500]
            placeholders = ",".join("?" for _ in chunk)
            for k, blob in self._conn.execute(
                f"SELECT k, v FROM embeddings WHERE k IN ({placeholders})", chunk
            ):
                arr = array("f")
                arr.frombytes(blob)
                if len(arr) == EMBED_DIM:
                    raw[k] = arr.tolist()
        for t, k in keys.items():
            if k in raw:
                found[t] = raw[k]
        return found

    def put_many(self, model: str, items: list[tuple[str, list[float]]]) -> None:
        rows = []
        for text, vec in items:
            if len(vec) == EMBED_DIM:
                rows.append((self._key(model, text), array("f", vec).tobytes()))
        if not rows:
            return
        self._conn.executemany(
            "INSERT OR REPLACE INTO embeddings (k, v) VALUES (?, ?)", rows
        )
        self._conn.commit()

    def close(self) -> None:
        self._conn.close()


def _resolve_embed_api_key(embed_base_url: str) -> str | None:
    key = os.environ.get("LORE_EMBED_API_KEY")
    if key:
        return key
    if "generativelanguage.googleapis.com" in embed_base_url:
        return os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    return None


def _strip_nomic_prefix(text: str) -> str:
    for prefix in _NOMIC_PREFIXES:
        if text.startswith(prefix):
            return text[len(prefix):]
    return text

# A raw response within ~5% of this many characters is plausibly a
# truncated MAX_OUTPUT_TOKENS-token completion rather than a malformed
# one. This mirrors the ~3.1-3.4 chars/token ratio measured across the
# 26 dead letters that motivated raising the cap (6367-8329 characters
# for ~1800-2400 tokens): a cheap diagnostic hint, not a guarantee.
_CHARS_PER_TOKEN = 3.2
_TRUNCATION_HINT_CHARS = MAX_OUTPUT_TOKENS * _CHARS_PER_TOKEN


# Texts per embedding request (see OllamaProvider.embed).
EMBED_BATCH = 64


class OllamaProvider:
    _embed_client: httpx.AsyncClient | None = None
    _embed_cache: _EmbedCache | None = None
    _embed_is_gemini: bool = False

    def __init__(self, config: OllamaConfig, *, timeout: float = 120.0) -> None:
        self._model = config.model
        self._client = httpx.AsyncClient(base_url=config.host, timeout=timeout)
        if config.embed_base_url:
            key = _resolve_embed_api_key(config.embed_base_url)
            self._embed_is_gemini = "generativelanguage.googleapis.com" in config.embed_base_url
            self._embed_client = httpx.AsyncClient(
                base_url=config.embed_base_url, timeout=timeout,
                headers={"Authorization": f"Bearer {key}"} if key else None)
            cache_path = os.environ.get("LORE_EMBED_CACHE_PATH")
            if not cache_path and self._embed_is_gemini:
                data_dir = os.environ.get("LORE_DATA_DIR", "/root/lore/data")
                cache_path = os.path.join(data_dir, "embed_cache.sqlite")
            if cache_path:
                self._embed_cache = _EmbedCache(cache_path)

    async def generate(
        self,
        prompt: str,
        schema: type[BaseModel],
        *,
        options: dict | None = None,
    ) -> BaseModel:
        # `options` is merged over the default, caller keys winning. A
        # decision that must be reproducible passes temperature 0 AND
        # seed 0: see lore/graph/adjudicate.py for why both are needed.
        response = await self._client.post(
            "/api/chat",
            json={
                "model": self._model,
                "messages": [{"role": "user", "content": prompt}],
                "format": schema.model_json_schema(),
                "stream": False,
                "options": {"num_predict": MAX_OUTPUT_TOKENS, **(options or {})},
            },
        )
        response.raise_for_status()
        content = response.json()["message"]["content"]
        try:
            return schema.model_validate_json(content)
        except Exception as exc:
            message = str(exc)
            if abs(len(content) - _TRUNCATION_HINT_CHARS) <= 0.05 * _TRUNCATION_HINT_CHARS:
                message = (
                    f"{message} (raw output is {len(content)} chars, near the "
                    f"~{_TRUNCATION_HINT_CHARS:.0f}-char span for a "
                    f"MAX_OUTPUT_TOKENS={MAX_OUTPUT_TOKENS} completion - this "
                    "looks like truncation, not malformed JSON)"
                )
            raise ProviderOutputError(message, raw_output=content) from exc

    async def embed(self, texts: list[str], model: str) -> list[list[float]]:
        if not texts:
            return []
        if self._embed_client is not None:
            # Strip nomic-specific task prefixes when calling non-nomic cloud models
            # (e.g. Gemini gemini-embedding-001) and batch to stay within API limits.
            payload_texts = (
                texts if "nomic" in model.lower()
                else [_strip_nomic_prefix(t) for t in texts]
            )
            cached = self._embed_cache.get_many(model, payload_texts) if self._embed_cache else {}
            missing_unique = list(dict.fromkeys(t for t in payload_texts if t not in cached))
            for start in range(0, len(missing_unique), _EMBED_BATCH_SIZE):
                if start > 0 and self._embed_is_gemini:
                    await asyncio.sleep(0.3)
                batch = missing_unique[start:start + _EMBED_BATCH_SIZE]
                for attempt in range(12):
                    response = await self._embed_client.post(
                        "/embeddings",
                        json={"model": model, "input": batch, "dimensions": EMBED_DIM},
                    )
                    if response.status_code in (429, 502, 503, 504) and attempt < 11:
                        wait_s, daily_exhausted = _parse_retry_wait(response, attempt)
                        if daily_exhausted:
                            response.raise_for_status()
                        await asyncio.sleep(wait_s)
                        continue
                    response.raise_for_status()
                    data_rows = response.json()["data"]
                    rows = [row for _, row in sorted(enumerate(data_rows), key=lambda pair: pair[1].get("index", pair[0]))]
                    batch_vecs = [row["embedding"] for row in rows]
                    for vector in batch_vecs:
                        if len(vector) != EMBED_DIM:
                            raise ValueError(
                                f"{model} returned {len(vector)} dimensions; LORE needs {EMBED_DIM}."
                                " Use a model that supports `dimensions`, or one that is"
                                f" {EMBED_DIM} wide.")
                    pairs = list(zip(batch, batch_vecs))
                    for text, vec in pairs:
                        cached[text] = vec
                    if self._embed_cache is not None:
                        self._embed_cache.put_many(model, pairs)
                    break
            vectors = [cached[t] for t in payload_texts]
        else:
            # EMBED_BATCH at a time: one request for a long book's thousands of
            # texts times out on a busy one-CPU server. A timed-out batch is
            # asked once more.
            vectors = []
            for start in range(0, len(texts), EMBED_BATCH):
                batch = texts[start:start + EMBED_BATCH]
                try:
                    vectors += await self._embed_local(batch, model)
                except httpx.TimeoutException:
                    vectors += await self._embed_local(batch, model)
        # Caught here, LanceDB's error on a wrong-width vector names neither the model nor the fix.
        for vector in vectors:
            if len(vector) != EMBED_DIM:
                raise ValueError(
                    f"{model} returned {len(vector)} dimensions; LORE needs {EMBED_DIM}."
                    " Use a model that supports `dimensions`, or one that is"
                    f" {EMBED_DIM} wide.")
        return vectors

    async def _embed_local(self, texts: list[str], model: str) -> list[list[float]]:
        response = await self._client.post("/api/embed", json={"model": model, "input": texts})
        response.raise_for_status()
        return response.json()["embeddings"]

    async def healthy(self) -> bool:
        try:
            if self._embed_client is not None:
                response = await self._embed_client.get("/models", timeout=5.0)
            else:
                response = await self._client.get("/api/tags", timeout=5.0)
            return response.status_code == 200
        except httpx.HTTPError:
            return False

    async def aclose(self) -> None:
        await self._client.aclose()
        if self._embed_client is not None:
            await self._embed_client.aclose()
        if self._embed_cache is not None:
            self._embed_cache.close()


class ModelPullError(RuntimeError):
    """The embedding model could not be made available on that Ollama."""


def _has_model(tags: dict, name: str) -> bool:
    pulled = {m.get("name", "") for m in tags.get("models", [])}
    return name in pulled or f"{name}:latest" in pulled


def ensure_model(host: str, name: str, *, wait_s: float = 300.0, client: httpx.Client | None = None,
                 sleep=None, now=None) -> bool:
    """Make sure the Ollama at `host` has model `name`, pulling it through
    Ollama's own HTTP API when it is missing. Waits up to `wait_s` for the
    server to answer (it may still be starting). Returns True when it pulled,
    False when the model was already there; raises ModelPullError otherwise.

    The self-hosted compose file runs this (`lore pull-models`) on LORE's own
    image, so an Ollama you already run is enough: no Ollama image is needed
    just to fetch the model."""
    import time
    sleep = sleep or time.sleep
    now = now or time.monotonic
    own = client is None
    client = client or httpx.Client(base_url=host.rstrip("/"), timeout=30.0)
    try:
        deadline = now() + wait_s
        while True:
            try:
                tags = client.get("/api/tags").json()
                break
            except (httpx.HTTPError, ValueError) as exc:
                if now() >= deadline:
                    raise ModelPullError(
                        f"no Ollama answered at {host} within {int(wait_s)}s ({exc}). "
                        "Is it running, and is LORE_OLLAMA_HOST right?") from exc
                sleep(3.0)
        if _has_model(tags, name):
            return False
        try:
            r = client.post("/api/pull", json={"model": name, "stream": False},
                            timeout=httpx.Timeout(30.0, read=1800.0))
        except httpx.HTTPError as exc:
            raise ModelPullError(f"pulling {name} on {host} failed: {exc}") from exc
        if r.status_code >= 400:
            raise ModelPullError(f"pulling {name} on {host} failed: HTTP {r.status_code} "
                                 f"{r.text[:200]}")
        if not _has_model(client.get("/api/tags").json(), name):
            raise ModelPullError(f"{host} reported success but does not list {name}")
        return True
    finally:
        if own:
            client.close()
