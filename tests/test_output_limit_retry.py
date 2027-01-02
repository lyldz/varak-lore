"""Bounded auto-resume when a provider hits its output cap.

The first ProviderOutputLimitError at a progress point pauses the book for a
short automatic retry (never failed, saved parts kept); a second one at the
same progress fails it for good; forward progress resets the allowance; and a
retry time outside the nightly window waits for the next opening."""
from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest

from lore.central.models import Job
from lore.config import LoreConfig, ProcessingWindowConfig
from lore.db.sqlite import open_db
from lore.extract.runner import ExtractionHalted
from lore.extract.schemas import ChunkExtraction, ExtractedEntity, ExtractedTriplet
from lore.inference.providers.base import OPENAI_COMPATIBLE, ProviderOutputLimitError
from lore.ingest.models import Chunk
from lore.ingest.registry import ingest_book
from lore.orchestrator import jobs, pipeline, schedule
from lore.orchestrator.extract_stage import ExtractStage
from lore.orchestrator.local import GeminiTier, parts_dir, parts_done
from lore.orchestrator.pipeline import run_book
from lore.orchestrator.run import unit_state
from lore.orchestrator.workunit import pack_units
from tests.central_fixtures import central_sessions
from tests.test_worker import book_job, enqueue, library, make_worker

UTC = timezone.utc
NOW = datetime(2026, 11, 16, 12, 0, tzinfo=UTC)
BOOK = "abcdef0123456789"


@pytest.fixture
def conn(tmp_path: Path):
    c = open_db(tmp_path / "lore.db")
    c.execute("INSERT INTO books (id, title, file_path) VALUES ('b1','B','/x')")
    c.commit()
    yield c
    c.close()


@pytest.fixture
def config(tmp_path: Path) -> LoreConfig:
    return LoreConfig(data_dir=tmp_path)


def _limit() -> ProviderOutputLimitError:
    return ProviderOutputLimitError(
        "qwen-28b ran out of output space (it may be spending it on reasoning):"
        " set reasoning to off in the local model settings, or raise"
        " max_output_tokens", provider=OPENAI_COMPATIBLE)


def _as_extraction_reports_it(cause: ProviderOutputLimitError):
    """The real chain: RuntimeError from the unit, from ExtractionHalted,
    from the provider's error."""
    def make():
        try:
            try:
                raise cause
            except Exception as exc:
                raise ExtractionHalted(
                    f"The local model cannot extract right now: {exc}") from exc
        except ExtractionHalted as halted:
            try:
                raise RuntimeError(str(halted)) from halted
            except RuntimeError as outer:
                return outer
    return make


class Stage:
    """Extract: items 1..5; raises `error()` once it reaches `at`."""

    name = "extract"

    def __init__(self, error=None, at=3, total=5):
        self.error, self.at, self.count, self.done = error, at, total, set()
        self.runs = 0

    def total(self, ctx):
        return self.count

    def run(self, ctx, job_ctl):
        self.runs += 1
        job_ctl.advance(len(self.done))
        for i in range(1, self.count + 1):
            if i in self.done:
                continue
            if self.error is not None and i == self.at:
                raise self.error()
            self.done.add(i)
            job_ctl.advance(len(self.done))


def test_first_output_limit_pauses_for_a_short_auto_resume_not_failed(conn, config):
    stage = Stage(_as_extraction_reports_it(_limit()), at=3)
    job = run_book(conn, config, "b1", [stage], now=NOW)
    assert job.state == jobs.WAITING_QUOTA and job.state != jobs.FAILED
    assert job.auto_resumes and job.short_pause
    assert job.resumable_at == NOW + pipeline.OUTPUT_LIMIT_DELAY
    assert (job.retries, job.output_limit_retries) == (1, 1)
    assert "kısa süre sonra otomatik devam edilecek" in job.stopped_reason
    assert "Kayıtlı parçalar korunuyor" in job.stopped_reason
    assert "extract: 2/5" in job.stopped_reason
    assert jobs.can_continue(job, NOW + timedelta(seconds=5)) == (True, "")
    assert not job.resumable_at <= NOW

    # Continue may go now; the retry completes the rest.
    stage.error = None
    done = run_book(conn, config, "b1", [stage], now=NOW + timedelta(seconds=5))
    assert done.state == jobs.DONE and done.output_limit_retries == 0
    assert stage.done == {1, 2, 3, 4, 5}


def test_second_output_limit_at_the_same_progress_fails_permanently(conn, config):
    stage = Stage(_as_extraction_reports_it(_limit()), at=3)
    job = run_book(conn, config, "b1", [stage], now=NOW)
    assert job.state == jobs.WAITING_QUOTA and job.auto_resumes

    failed = run_book(conn, config, "b1", [stage], now=job.resumable_at)
    assert failed.state == jobs.FAILED
    assert failed.resumable_at is None and not failed.auto_resumes
    assert stage.runs == 2
    assert "otomatik yeniden deneme hakkı tükendi" in failed.stopped_reason
    assert "Tekrar Dene" in failed.stopped_reason
    assert "kısa süre sonra otomatik devam edilecek" not in failed.stopped_reason
    # No infinite loop: a manual retry at the same progress fails again.
    again = run_book(conn, config, "b1", [stage], now=job.resumable_at + timedelta(minutes=1))
    assert again.state == jobs.FAILED and stage.runs == 3


def test_forward_progress_resets_the_output_limit_allowance(conn, config):
    stage = Stage(_as_extraction_reports_it(_limit()), at=3)
    first = run_book(conn, config, "b1", [stage], now=NOW)
    assert first.state == jobs.WAITING_QUOTA and first.done_items == 2
    assert first.output_limit_retries == 1

    # The retry completes chunks 3 and 4 before a later output-limit stop:
    # forward progress gives it a fresh allowance.
    stage.at = 5
    second = run_book(conn, config, "b1", [stage], now=first.resumable_at)
    assert second.state == jobs.WAITING_QUOTA and second.auto_resumes
    assert second.done_items == 4 and not second.done_items == first.done_items
    assert second.output_limit_retries == 1
    assert second.resumable_at == first.resumable_at + pipeline.OUTPUT_LIMIT_DELAY
    assert second.stopped_reason.startswith("Duraklatıldı:")

    stage.error = None
    final = run_book(conn, config, "b1", [stage], now=second.resumable_at)
    assert final.state == jobs.DONE and stage.done == {1, 2, 3, 4, 5}


@pytest.mark.processing_window
def test_output_limit_retry_outside_the_window_waits_for_the_next_opening(conn, tmp_path):
    window = ProcessingWindowConfig(enabled=True, timezone="UTC",
                                    start="00:05", end="08:00")
    cfg = LoreConfig(data_dir=tmp_path, processing_window=window)
    inside = datetime(2026, 12, 31, 7, 58, tzinfo=UTC)  # retry at 08:01 is out
    opening = datetime(2027, 1, 1, 0, 5, tzinfo=UTC)
    assert schedule.open_for(cfg, inside) is True
    assert schedule.open_for(cfg, inside + pipeline.OUTPUT_LIMIT_DELAY) is False
    assert schedule.next_window_start(cfg, inside + pipeline.OUTPUT_LIMIT_DELAY) == opening

    stage = Stage(_as_extraction_reports_it(_limit()), at=3)
    job = run_book(conn, cfg, "b1", [stage], now=inside)
    assert job.state == jobs.WAITING_WINDOW and job.auto_resumes
    assert job.resumable_at == opening
    assert job.output_limit_retries == 1
    assert "gece işleme penceresinde" in job.stopped_reason
    assert "00:05" in job.stopped_reason

    stage.error = None
    done = run_book(conn, cfg, "b1", [stage], now=opening)
    assert done.state == jobs.DONE


# --- the real extraction path keeps its saved parts and never dead-letters -------


def _extraction_setup(tmp_path: Path, n: int = 5):
    base = LoreConfig.load()
    cfg = base.model_copy(update={
        "data_dir": tmp_path / "extract",
        "extraction_provider": "gemini",
        "extraction": base.extraction.model_copy(update={"work_unit_size": 2}),
        "processing": base.processing.model_copy(update={"answer_reserve": 0}),
    })
    cfg.ensure_dirs()
    c = open_db(cfg.sqlite_path)
    chunks = [Chunk(id=f"{BOOK}:1:{i}", book_id=BOOK, chapter_seq=1,
                    scene_seq=0, seq=i, text=f"text {i}") for i in range(n)]
    ingest_book(c, book_id=BOOK, title="T", author=None, source="upload",
                file_path="/x/b.epub", chunks=chunks)
    return cfg, c


class _Embedder:
    async def embed(self, texts, model):
        return [[0.0] * 768 for _ in texts]

    async def aclose(self):
        return None


class _LocalModel:
    """Answers chunks in order; raises ProviderOutputLimitError at `fail_at`."""

    def __init__(self, fail_at=None):
        self.fail_at = fail_at
        self.models = ("qwen-28b",)
        self.last_model = None
        self.answered: list[str] = []

    async def generate_json(self, prompt, schema, *, exhausted_hint=None, avoid=None):
        if self.fail_at is not None and len(self.answered) >= self.fail_at:
            raise _limit()
        self.last_model = "qwen-28b"
        self.answered.append(prompt)
        return ChunkExtraction(
            entities=[ExtractedEntity(name="Watson", kind="Character")],
            triplets=[ExtractedTriplet(subject="Watson", predicate="INTERACTS_WITH",
                                       object="Holmes", evidence="e", confidence=0.9)])

    async def aclose(self):
        return None


def _tier_factory(model: _LocalModel):
    def make(cfg):
        return GeminiTier(config=cfg, client=model, embedder=_Embedder())
    return make


def test_saved_chunks_stay_intact_and_are_not_dead_lettered_then_resume(tmp_path):
    cfg, c = _extraction_setup(tmp_path)
    first = _LocalModel(fail_at=3)
    stage = ExtractStage(gemini_tier_factory=_tier_factory(first))
    job = run_book(c, cfg, BOOK, [stage])

    assert job.state == jobs.WAITING_QUOTA and job.auto_resumes
    assert (job.done_items, job.total_items) == (3, 5)
    _u0, u1, _u2 = pack_units(BOOK, [
        Chunk(id=f"{BOOK}:1:{i}", book_id=BOOK, chapter_seq=1,
              scene_seq=0, seq=i, text=f"text {i}") for i in range(5)], 2)
    dest1 = cfg.extractions_dir / BOOK / u1.unit_id
    assert parts_done(dest1, u1) == 1
    assert len(list(parts_dir(dest1).glob("*.json"))) == 1
    assert not (dest1 / "triplets.parquet").exists()
    assert unit_state(c, u1.unit_id) == "failed"
    # No chunk was dead-lettered: the saved part is a real extraction.
    part = json.loads(next(parts_dir(dest1).glob("*.json")).read_text())
    assert part["dead"] is None and part["extraction"] is not None
    assert first.answered and len(first.answered) == 3

    second = _LocalModel()
    resumed = run_book(c, cfg, BOOK, [ExtractStage(
        gemini_tier_factory=_tier_factory(second))], now=job.resumable_at)
    assert resumed.state == jobs.DONE
    assert len(second.answered) == 2  # only the chunks without a saved part
    manifest = json.loads((dest1 / "manifest.json").read_text())
    assert manifest["chunks_ok"] == 2 and manifest["chunks_dead"] == 0


# --- the worker keeps the central job queued until the retry is due ------------


@pytest.fixture
def base(tmp_path):
    return LoreConfig(data_dir=tmp_path / "root")


@pytest.fixture
def sessions(tmp_path):
    return central_sessions(tmp_path, users=("alice",))[0]


def test_worker_requeues_output_limit_pause_then_fails_at_same_progress(base, sessions):
    library(base, "alice", "b1")
    job = enqueue(sessions, "alice", "b1")
    stage = Stage(_as_extraction_reports_it(_limit()), at=3, total=3)
    clock = {"now": NOW}
    worker = make_worker(base, sessions, [stage], clock=lambda: clock["now"])

    worker.run_once()
    row = book_job(base, "alice", "b1")
    assert row.state == jobs.WAITING_QUOTA and row.auto_resumes
    with sessions() as db:
        central = db.get(Job, job.id)
        assert central.state == "queued" and central.not_before == row.resumable_at
        assert central.attempts == 0

    clock["now"] = row.resumable_at - timedelta(seconds=1)
    assert worker.run_once() is None  # not claimed before its time

    clock["now"] = row.resumable_at
    failed = worker.run_once()
    assert failed.state == "failed"
    assert "otomatik yeniden deneme hakkı tükendi" in failed.error
    assert book_job(base, "alice", "b1").state == jobs.FAILED
