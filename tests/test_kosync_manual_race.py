"""K-1: a manual reading-position change made while a sync pass is running
wins over an older device record, and the web write and sync apply serialize
on one SQLite write transaction (isolated temporary libraries, no network)."""
import json
import threading
import time

import httpx
import pytest
from fastapi.testclient import TestClient

from lore.config import LoreConfig
from lore.db.sqlite import open_db
from lore.ingest.chunker import chunk_book
from lore.ingest.epub import parse_epub
from lore.ingest.matter import classify_book
from lore.ingest.registry import book_rows, chapter_anchors_of, ingest_book
from lore.kosync import links
from lore.kosync.client import STANDARD, Account, KosyncClient
from lore.kosync.hashing import partial_md5
from lore.kosync.sync import sync_library
from lore.query import visible
from lore.reading_position import get_position
from lore.web.app import create_app
from lore.worlds import books_in, world_of
from tests.auth_fixtures import BASE_URL
from tests.fixtures import make_epub

CHAPTERS = [(f"Chapter {n}", f"<p>{'Words of chapter %d. ' % n * 40}</p>") for n in range(1, 5)]
ACCOUNT = Account("http://sync.lan", "ann", STANDARD, secret="k")


class Server:
    """A fake KOSync server whose GET can block on `hook` (no network)."""

    def __init__(self, hook=None):
        self.records: dict[str, dict] = {}
        self.hook = hook

    def transport(self):
        def handle(request):
            doc = request.url.path.rsplit("/", 1)[-1]
            if self.hook:
                self.hook(doc)
            return httpx.Response(200, content=json.dumps(self.records.get(doc, {})).encode())
        return httpx.MockTransport(handle)


@pytest.fixture
def library(tmp_path):
    cfg = LoreConfig(data_dir=tmp_path / "lib")
    cfg.ensure_dirs()
    client = TestClient(create_app(cfg), base_url=BASE_URL)
    return cfg, client


def add_book(cfg, tmp_path, name, *, world_id=None):
    path = make_epub(tmp_path / f"{name}.epub", title=name, author="A", chapters=CHAPTERS)
    parsed = parse_epub(path)
    book_id = name.lower()
    conn = open_db(cfg.sqlite_path)
    try:
        ingest_book(conn, book_id=book_id, title=name, author="A", source="upload",
                    file_path=str(path), chunks=chunk_book(parsed, book_id),
                    sections=classify_book(parsed),
                    anchors=chapter_anchors_of(parsed.chapters), world_id=world_id)
        world = world_of(conn, book_id).id
    finally:
        conn.close()
    return book_id, path, world


def manual_reading(client, world, book, chapter=None):
    change = {"book_id": book, "state": "reading"}
    if chapter is not None:
        change["chapter"] = chapter
    r = client.put("/api/reading-position", params={"world": str(world)},
                   json={"change": change})
    assert r.status_code == 200, r.text
    return r


def snapshot(cfg, book_id):
    conn = open_db(cfg.sqlite_path)
    try:
        world = world_of(conn, book_id)
        pos = get_position(conn, world.id)
        progress = pos.progress if pos else visible.Progress()
        infos = book_rows(conn)
        state = visible.book_states(books_in(conn, world.id), progress, infos)[book_id]
        seen = visible.visible_books(frozenset(books_in(conn, world.id)), pos, infos) \
            if pos is not None else None
        return state, pos, links.links(conn), (seen[0] if seen else None), world.id
    finally:
        conn.close()


def start_sync(cfg, server):
    out = {}

    def go():
        try:
            with KosyncClient(ACCOUNT, transport=server.transport()) as client:
                out["report"] = sync_library(cfg.sqlite_path, ACCOUNT, client)
        except BaseException as exc:  # surface in the test thread's assertion
            out["error"] = exc

    thread = threading.Thread(target=go, daemon=True)
    thread.start()
    return thread, out


def finish_sync(thread, out):
    thread.join(5)
    assert not thread.is_alive()
    assert "error" not in out, out.get("error")
    return out["report"]


def test_manual_change_during_the_books_own_request_wins(library, tmp_path):
    cfg, client = library
    book, path, world = add_book(cfg, tmp_path, "Hound")
    doc = partial_md5(path)
    entered, release = threading.Event(), threading.Event()

    def hook(doc_seen):
        if doc_seen == doc and not entered.is_set():
            entered.set()
            assert release.wait(5)

    server = Server(hook)
    server.records[doc] = {"percentage": 1.0, "device": "Kobo",
                           "timestamp": int(time.time()) - 3600}
    thread, out = start_sync(cfg, server)
    try:
        assert entered.wait(5)
        manual_reading(client, world, book)
    finally:
        release.set()
    report = finish_sync(thread, out)
    assert report.moved == []
    state, _pos, book_links, books, _ = snapshot(cfg, book)
    assert (state.state, state.chapter) == ("reading", 1)
    assert books.sees(book, 1) and not books.sees(book, 2)  # spoiler limit kept
    assert book_links[book].manual_at


def test_manual_change_to_another_book_during_the_pass_wins(library, tmp_path):
    cfg, client = library
    hound, hound_path, world = add_book(cfg, tmp_path, "Hound")
    valley, valley_path, _ = add_book(cfg, tmp_path, "Valley", world_id=world)
    hound_doc, valley_doc = partial_md5(hound_path), partial_md5(valley_path)
    entered, release = threading.Event(), threading.Event()

    def hook(doc_seen):
        if doc_seen == hound_doc and not entered.is_set():
            entered.set()
            assert release.wait(5)

    server = Server(hook)
    t0 = int(time.time())
    server.records[hound_doc] = {"percentage": 0.5, "progress": "/body/DocFragment[3].0",
                                 "device": "Kobo", "timestamp": t0 - 3600}
    server.records[valley_doc] = {"percentage": 1.0, "device": "Kobo",
                                  "timestamp": t0 - 3600}
    thread, out = start_sync(cfg, server)
    try:
        assert entered.wait(5)
        manual_reading(client, world, valley)
    finally:
        release.set()
    report = finish_sync(thread, out)
    assert [m.book_id for m in report.moved] == [hound]
    hstate, _hpos, book_links, books, _ = snapshot(cfg, hound)
    vstate, _vpos, _vlinks, _vbooks, _ = snapshot(cfg, valley)
    assert (hstate.state, hstate.chapter) == ("reading", 2)
    assert (vstate.state, vstate.chapter) == ("reading", 1)
    assert books.sees(valley, 1) and not books.sees(valley, 2)
    assert book_links[valley].manual_at


def test_manual_change_before_the_pass_is_still_preserved(library, tmp_path):
    cfg, client = library
    book, path, world = add_book(cfg, tmp_path, "Hound")
    manual_reading(client, world, book)
    server = Server()
    server.records[partial_md5(path)] = {"percentage": 1.0, "device": "Kobo",
                                         "timestamp": int(time.time()) - 3600}
    with KosyncClient(ACCOUNT, transport=server.transport()) as sync_client:
        report = sync_library(cfg.sqlite_path, ACCOUNT, sync_client)
    assert report.moved == []
    state, _pos, _book_links, books, _ = snapshot(cfg, book)
    assert (state.state, state.chapter) == ("reading", 1)
    assert books.sees(book, 1) and not books.sees(book, 2)


@pytest.mark.parametrize("body_kind", ["change", "legacy"])
def test_put_reading_position_writes_manual_at_and_position(library, tmp_path, body_kind):
    cfg, client = library
    book, _path, world = add_book(cfg, tmp_path, "Hound")
    if body_kind == "change":
        body = {"change": {"book_id": book, "state": "reading", "chapter": 2}}
    else:
        body = {"enabled": True, "book_id": book, "chapter": 2}
    r = client.put("/api/reading-position", params={"world": str(world)}, json=body)
    assert r.status_code == 200, r.text
    conn = open_db(cfg.sqlite_path)
    try:
        pos = get_position(conn, world)
        assert pos.progress is not None and pos.progress.chapters == {book: 2}
        assert links.links(conn)[book].manual_at
    finally:
        conn.close()


@pytest.mark.parametrize("body_kind", ["change", "legacy"])
def test_put_reading_position_rolls_back_both_writes_on_failure(
        library, tmp_path, monkeypatch, body_kind):
    cfg, client = library
    book, _path, world = add_book(cfg, tmp_path, "Hound")
    import lore.web.app as app_module

    def boom(*args, **kwargs):
        raise RuntimeError("write failed")

    monkeypatch.setattr(app_module, "set_position", boom)
    if body_kind == "change":
        body = {"change": {"book_id": book, "state": "reading", "chapter": 2}}
    else:
        body = {"enabled": True, "book_id": book, "chapter": 2}
    with pytest.raises(RuntimeError):
        client.put("/api/reading-position", params={"world": str(world)}, json=body)
    conn = open_db(cfg.sqlite_path)
    try:
        assert get_position(conn, world) is None
        assert book not in links.links(conn)
    finally:
        conn.close()


def test_put_reading_position_invalid_body_leaves_no_writes(library, tmp_path):
    cfg, client = library
    book, _path, world = add_book(cfg, tmp_path, "Hound")
    r = client.put("/api/reading-position", params={"world": str(world)},
                   json={"change": {"book_id": book, "state": "reading", "chapter": 99}})
    assert r.status_code == 400
    conn = open_db(cfg.sqlite_path)
    try:
        assert get_position(conn, world) is None
        assert book not in links.links(conn)
    finally:
        conn.close()


def test_put_reading_position_works_without_the_kosync_table(library, tmp_path):
    cfg, client = library
    book, _path, world = add_book(cfg, tmp_path, "Hound")
    conn = open_db(cfg.sqlite_path)
    try:
        conn.execute("DROP TABLE book_kosync")
        conn.commit()
    finally:
        conn.close()
    r = client.put("/api/reading-position", params={"world": str(world)},
                   json={"change": {"book_id": book, "state": "reading", "chapter": 2}})
    assert r.status_code == 200, r.text
    conn = open_db(cfg.sqlite_path)
    try:
        pos = get_position(conn, world)
        assert pos.progress is not None and pos.progress.chapters == {book: 2}
    finally:
        conn.close()
