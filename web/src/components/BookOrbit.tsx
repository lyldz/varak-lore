import { useEffect, useMemo, useRef, useState } from "react";
import { api, isError } from "../api";
import { OPDS, UPLOAD, uploadError } from "../messages";
import {
  formatSeriesOrder, formatSeriesTag, isInLibrary, isSeriesEntry, libraryTitleKeys, matchSeries, sortSeriesEntries,
} from "../opds";
import type { Book, OpdsEntry, OpdsList, UploadError, UploadResult, World } from "../types";
import { worldForTitle } from "./FreeClassics";

const PER_BOOK = "per-book";
const DEBOUNCE_MS = 350;
const MAX_SERIES_PAGES = 50;
type View = "series" | "folders";
const VIEWS: View[] = ["series", "folders"];
type ApiError = { error: { code: string } };

const errorNote = (r: ApiError) => r.error.code === "opds_unauthorized" ? OPDS.unauthorized : OPDS.failed;
const countNote = (n: number, empty: string) => n ? OPDS.results(n) : empty;

// The Add book dialog's BookOrbit tab: browse BookOrbit's series/worlds or folders, search the
// configured OPDS catalogue, and add an EPUB. The server fetches BookOrbit; this page never sees
// its credentials, and every href goes through the origin-locked /api/opds/list proxy.
export function BookOrbit({ worlds, books = [], onAdded, onOpenBook }:
  { worlds: World[]; books?: Book[]; onAdded: (r: UploadResult) => void; onOpenBook: (bookId: string) => void }) {
  const [view, setView] = useState<View>("folders");
  const [query, setQuery] = useState("");
  const [world, setWorld] = useState(PER_BOOK);

  // Klasörler: the root feed and any folder opened from it.
  const [folders, setFolders] = useState<OpdsEntry[] | null>(null);
  const [foldersNote, setFoldersNote] = useState(OPDS.loading);
  const [folderHref, setFolderHref] = useState("");
  // Seriler / Dünyalar: the Series feed, and the books of the series the reader picked.
  const [series, setSeries] = useState<OpdsEntry[] | null>(null);
  const [seriesNote, setSeriesNote] = useState(OPDS.loadingSeries);
  const [seriesLoading, setSeriesLoading] = useState(false);
  const [activeSeries, setActiveSeries] = useState<OpdsEntry | null>(null);
  const [seriesBooks, setSeriesBooks] = useState<OpdsEntry[] | null>(null);
  const [seriesBooksNote, setSeriesBooksNote] = useState("");
  const [seriesBooksNext, setSeriesBooksNext] = useState<string | null>(null);
  const [seriesBooksMore, setSeriesBooksMore] = useState(false);
  // Üst arama: the catalogue search, independent of the open view.
  const [searchEntries, setSearchEntries] = useState<OpdsEntry[] | null>(null);
  const [searchNote, setSearchNote] = useState("");
  const [searching, setSearching] = useState(false);
  // Ekleme ve seçili dünyanın tek tık araması.
  const [adding, setAdding] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ href: string; error: UploadError } | null>(null);
  const [worldBusy, setWorldBusy] = useState(false);

  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  const rootPromise = useRef<Promise<OpdsList | ApiError> | null>(null);
  const rootData = useRef<OpdsList | null>(null);
  const foldersSeq = useRef(0);
  const seriesPromise = useRef<Promise<OpdsEntry[] | null> | null>(null);
  const seriesSeq = useRef(0);
  const booksSeq = useRef(0);
  const booksSeen = useRef<Set<string>>(new Set());
  const searchSeq = useRef(0);
  const lastSearch = useRef("");
  const skipDebounce = useRef<string | null>(null);

  const applyRoot = (r: OpdsList) => {
    rootData.current = r;
    setFolders(r.entries);
    setFoldersNote(countNote(r.entries.length, OPDS.empty));
  };

  const loadRoot = (): Promise<OpdsList | ApiError> => {
    if (rootData.current) return Promise.resolve(rootData.current);
    if (rootPromise.current) return rootPromise.current;
    const mine = ++foldersSeq.current;
    const p = (async () => {
      const r = await api.listOpds("", "");
      rootPromise.current = null;
      if (!alive.current) return r;
      if (isError(r)) {
        if (mine === foldersSeq.current) {
          setFolders(null);
          setFoldersNote(errorNote(r));
        }
        return r;
      }
      // Cache even a stale answer: returning to the root later can apply it at once.
      rootData.current = r;
      if (mine === foldersSeq.current) applyRoot(r);
      return r;
    })();
    rootPromise.current = p;
    return p;
  };

  const openFolder = async (href: string) => {
    const mine = ++foldersSeq.current;
    setFolderHref(href);
    setFolders(null);
    setFoldersNote(OPDS.loading);
    const r = await api.listOpds("", href);
    if (mine !== foldersSeq.current || !alive.current) return;
    if (isError(r)) {
      setFolders(null);
      setFoldersNote(errorNote(r));
      return;
    }
    setFolders(r.entries);
    setFoldersNote(countNote(r.entries.length, OPDS.empty));
  };

  const showRoot = () => {
    const mine = ++foldersSeq.current;
    setFolderHref("");
    setFailure(null);
    if (rootData.current) {
      // Invalidate a folder request in flight: its late answer must not replace the cached root.
      applyRoot(rootData.current);
      return;
    }
    setFolders(null);
    setFoldersNote(OPDS.loading);
    const pending = rootPromise.current;
    if (!pending) {
      void loadRoot();
      return;
    }
    // The first root request is still in flight: wait for it, then apply it only if this
    // return to the root is still the latest navigation (a newer folder/root wins).
    void pending.then((r) => {
      if (!alive.current || mine !== foldersSeq.current) return;
      if ("error" in r) {
        setFolders(null);
        setFoldersNote(errorNote(r));
        return;
      }
      applyRoot(r);
    });
  };

  const ensureSeries = (): Promise<OpdsEntry[] | null> => {
    if (series !== null) return Promise.resolve(series);
    if (seriesPromise.current) return seriesPromise.current;
    const p = (async () => {
      const mine = ++seriesSeq.current;
      setSeriesLoading(true);
      const root = await loadRoot();
      if (mine !== seriesSeq.current || !alive.current) return null;
      if ("error" in root) {
        setSeriesLoading(false);
        setSeriesNote(errorNote(root));
        seriesPromise.current = null;
        return null;
      }
      const link = root.entries.find(isSeriesEntry);
      if (!link) {
        setSeriesLoading(false);
        setSeries([]);
        setSeriesNote(OPDS.noSeries);
        return [];
      }
      const all: OpdsEntry[] = [];
      const seenUrls = new Set<string>();
      const seenEntries = new Set<string>();
      let nextHref: string | null = link.href;
      for (let page = 0; nextHref && page < MAX_SERIES_PAGES; page++) {
        if (seenUrls.has(nextHref)) break;
        seenUrls.add(nextHref);
        const r = await api.listOpds("", nextHref);
        if (mine !== seriesSeq.current || !alive.current) return null;
        if (isError(r)) {
          setSeriesLoading(false);
          setSeriesNote(errorNote(r));
          seriesPromise.current = null;
          return null;
        }
        for (const entry of r.entries) {
          const key = entry.id || entry.href;
          if (seenEntries.has(key)) continue;
          seenEntries.add(key);
          all.push(entry);
        }
        nextHref = r.next && !seenUrls.has(r.next) ? r.next : null;
      }
      setSeriesLoading(false);
      setSeries(all);
      setSeriesNote(all.length ? OPDS.seriesCount(all.length) : OPDS.noSeries);
      return all;
    })();
    seriesPromise.current = p;
    return p;
  };

  const openSeries = async (picked: OpdsEntry) => {
    const mine = ++booksSeq.current;
    setActiveSeries(picked);
    setSeriesBooks(null);
    setSeriesBooksNote(OPDS.loading);
    setSeriesBooksNext(null);
    setSeriesBooksMore(false);
    booksSeen.current = new Set([picked.href]);
    setFailure(null);
    const r = await api.listOpds("", picked.href);
    if (mine !== booksSeq.current || !alive.current) return;
    if (isError(r)) {
      setSeriesBooks(null);
      setSeriesBooksNote(errorNote(r));
      return;
    }
    setSeriesBooks(r.entries);
    const next = r.next && !booksSeen.current.has(r.next) ? r.next : null;
    if (next) booksSeen.current.add(next);
    setSeriesBooksNext(next);
    setSeriesBooksNote(countNote(r.entries.length, OPDS.empty));
  };

  const loadMoreSeries = async () => {
    if (!seriesBooksNext || seriesBooksMore) return;
    const mine = booksSeq.current;
    const pageUrl = seriesBooksNext;
    setSeriesBooksMore(true);
    const r = await api.listOpds("", pageUrl);
    if (mine !== booksSeq.current || !alive.current) return;
    setSeriesBooksMore(false);
    if (isError(r)) {
      setSeriesBooksNote(errorNote(r));
      return;
    }
    const total = (seriesBooks?.length ?? 0) + r.entries.length;
    setSeriesBooks((prev) => [...(prev ?? []), ...r.entries]);
    const next = r.next && !booksSeen.current.has(r.next) ? r.next : null;
    if (next) booksSeen.current.add(next);
    setSeriesBooksNext(next);
    setSeriesBooksNote(countNote(total, OPDS.empty));
  };

  const backToSeries = () => {
    ++booksSeq.current;
    setActiveSeries(null);
    setSeriesBooks(null);
    setSeriesBooksNote("");
    setSeriesBooksNext(null);
    setSeriesBooksMore(false);
    booksSeen.current = new Set();
    setFailure(null);
  };

  const runSearch = async (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    const mine = ++searchSeq.current;
    lastSearch.current = q;
    setSearching(true);
    setSearchNote(OPDS.searching);
    const r = await api.listOpds(q, "");
    if (mine !== searchSeq.current || !alive.current) return;
    setSearching(false);
    if (isError(r)) {
      setSearchEntries(null);
      setSearchNote(errorNote(r));
      return;
    }
    setSearchEntries(r.entries);
    setSearchNote(countNote(r.entries.length, OPDS.noResults));
  };

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      ++searchSeq.current;
      lastSearch.current = "";
      setSearching(false);
      setSearchEntries(null);
      setSearchNote("");
      return;
    }
    if (skipDebounce.current === q) {
      skipDebounce.current = null;
      return;
    }
    if (lastSearch.current === q) return;
    const t = setTimeout(() => { if (lastSearch.current !== q) void runSearch(q); }, DEBOUNCE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    void loadRoot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchView = (next: View) => {
    setView(next);
    setQuery("");
    setFailure(null);
    if (next === "series") {
      if (series === null) void ensureSeries();
    } else {
      setActiveSeries(null);
      showRoot();
    }
  };

  const moveView = (e: React.KeyboardEvent, i: number) => {
    const next = e.key === "ArrowRight" ? (i + 1) % VIEWS.length
      : e.key === "ArrowLeft" ? (i + VIEWS.length - 1) % VIEWS.length : -1;
    if (next < 0) return;
    e.preventDefault();
    const target = VIEWS[next];
    switchView(target);
    document.getElementById(`opds-tab-${target}`)?.focus();
  };

  const openNav = (entry: OpdsEntry) => {
    setQuery("");
    setActiveSeries(null);
    setView("folders");
    void openFolder(entry.href);
  };

  const selectedWorld = world === PER_BOOK ? null : worlds.find((w) => String(w.id) === world) ?? null;
  const showWorld = async () => {
    if (!selectedWorld || worldBusy) return;
    setWorldBusy(true);
    setFailure(null);
    try {
      const list = await ensureSeries();
      if (!alive.current) return;
      const match = list ? matchSeries(list, selectedWorld.name) : null;
      if (match) {
        setQuery("");
        setView("series");
        await openSeries(match);
        return;
      }
      // No exact series: fall back to the catalogue search for the world's name.
      const want = selectedWorld.name;
      skipDebounce.current = query.trim() === want ? null : want;
      setQuery(want);
      await runSearch(want);
    } finally {
      if (alive.current) setWorldBusy(false);
    }
  };

  const add = async (book: OpdsEntry) => {
    if (adding !== null || !book.download) return;
    setAdding(book.href); setFailure(null);
    const target = world === PER_BOOK ? worldForTitle(book.title) : world;
    const r = await api.addOpds(book.download, target);
    if (!alive.current) return;
    setAdding(null);
    if ("error" in r) { setFailure({ href: book.href, error: r as UploadError }); return; }
    onAdded(r);
  };

  const titleKeys = useMemo(() => libraryTitleKeys(books, worlds), [books, worlds]);

  const q = query.trim();
  const searchActive = q.length > 0;
  const showSeriesList = !searchActive && view === "series" && !activeSeries;
  const inSeriesView = !searchActive && view === "series" && activeSeries !== null;
  const orderedSeriesBooks = useMemo(() => (seriesBooks ? sortSeriesEntries(seriesBooks) : null), [seriesBooks]);
  const shownEntries = searchActive ? searchEntries
    : view === "series" ? (activeSeries ? orderedSeriesBooks : series) : folders;
  const shownNote = searchActive ? searchNote
    : view === "series" ? (activeSeries ? seriesBooksNote : seriesNote) : foldersNote;
  const showBack = !searchActive && ((view === "folders" && folderHref) || (view === "series" && activeSeries));

  const renderEntries = (entries: OpdsEntry[], seriesView: boolean) => (
    <ul className="classics-results" aria-label={OPDS.tab}>
      {entries.map((b) => {
        const order = seriesView ? formatSeriesOrder(b.series_index) : "";
        const seriesMeta = seriesView ? "" : formatSeriesTag(b.series, b.series_index);
        return (
          <li key={b.id || b.href} className="classics-item">
            <div className="classics-text">
              <div className="opds-titleline">
                {order && <span className="opds-order" title={OPDS.seriesOrderHint}>{order}</span>}
                <strong>{b.title}</strong>
                {b.kind === "book" && isInLibrary(b.title, titleKeys) && (
                  <span className="opds-badge" title={OPDS.inLibraryHint}>{OPDS.inLibrary}</span>
                )}
              </div>
              <span className="meta">{OPDS.byline(b.authors.length ? b.authors : [OPDS.unknownAuthor])}</span>
              {seriesMeta && <span className="meta opds-series-meta">{seriesMeta}</span>}
              {failure?.href === b.href && (
                <span className="hint upload-error" role="alert">
                  {uploadError(failure.error.error)}
                  {failure.error.error.code === "already_added" && failure.error.book_id && (
                    <> <button className="linkbtn" type="button" onClick={() => onOpenBook(failure.error.book_id!)}>{UPLOAD.openLibrary}</button></>
                  )}
                </span>
              )}
            </div>
            {b.kind === "book" ? (
              <button className="tbtn primary" type="button" disabled={adding !== null} aria-busy={adding === b.href}
                aria-label={OPDS.addLabel(b.title)} onClick={() => add(b)}>
                {adding === b.href ? OPDS.adding : OPDS.add}
              </button>
            ) : (
              <button className="tbtn" type="button" disabled={adding !== null}
                aria-label={OPDS.openLabel(b.title)} onClick={() => openNav(b)}>
                {OPDS.open}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="classics">
      <p className="hint">{OPDS.intro}</p>
      <form role="search" className="classics-search" onSubmit={(e) => { e.preventDefault(); void runSearch(query); }}>
        <label htmlFor="opds-q">{OPDS.searchLabel}</label>
        <div className="classics-row">
          <input id="opds-q" type="search" value={query} placeholder={OPDS.searchPlaceholder}
            autoComplete="off" maxLength={200} onChange={(e) => setQuery(e.target.value)} />
          {query && (
            <button className="tbtn opds-clear" type="button" aria-label={OPDS.clearSearch}
              onClick={() => setQuery("")}>×</button>
          )}
          <button className="tbtn" type="submit" disabled={searching}>{searching ? OPDS.searching : OPDS.search}</button>
        </div>
      </form>
      <div className="tabs opds-tabs" role="tablist" aria-label={OPDS.viewLabel}>
        {VIEWS.map((v, i) => (
          <button key={v} id={`opds-tab-${v}`} role="tab" type="button" aria-selected={view === v}
            aria-controls="opds-view" tabIndex={view === v ? 0 : -1}
            onClick={() => switchView(v)} onKeyDown={(e) => moveView(e, i)}>
            {v === "series" ? OPDS.seriesTab : OPDS.foldersTab}
          </button>
        ))}
      </div>
      <div id="opds-view" role="tabpanel" aria-labelledby={`opds-tab-${view}`}>
        {showBack && (
          <div className="opds-head">
            {view === "series" && activeSeries ? (
              <>
                <button className="linkbtn" type="button" onClick={backToSeries}>{OPDS.seriesBack}</button>
                <strong>{activeSeries.title}</strong>
              </>
            ) : (
              <button className="linkbtn" type="button" onClick={showRoot}>{OPDS.back}</button>
            )}
          </div>
        )}
        <div className="addworld">
          <label htmlFor="opds-world">{OPDS.worldLabel}</label>
          <select id="opds-world" value={world} disabled={adding !== null} onChange={(e) => setWorld(e.target.value)}>
            <option value={PER_BOOK}>{OPDS.worldPerBook}</option>
            {worlds.map((w) => <option key={w.id} value={String(w.id)}>{w.name}</option>)}
          </select>
          <p className="hint">{OPDS.worldHint}</p>
          {selectedWorld && (
            <button className="tbtn opds-world-btn" type="button" disabled={worldBusy || adding !== null}
              aria-busy={worldBusy} onClick={() => void showWorld()}>
              {OPDS.worldShow(selectedWorld.name)}
            </button>
          )}
        </div>
        <p className="hint" role="status" aria-live="polite">{shownNote}</p>
        {showSeriesList && shownEntries && shownEntries.length > 0 && (
          <ul className="classics-results opds-series-list" aria-label={OPDS.seriesTab}>
            {shownEntries.map((s) => (
              <li key={s.id || s.href}>
                <button className="opds-series-item" type="button" disabled={seriesLoading}
                  aria-label={OPDS.openSeriesLabel(s.title)} onClick={() => void openSeries(s)}>
                  <span>{s.title}</span>
                  <span className="opds-series-open" aria-hidden="true">{OPDS.open}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!showSeriesList && shownEntries && shownEntries.length > 0 && renderEntries(shownEntries, inSeriesView)}
        {!searchActive && view === "series" && activeSeries && seriesBooks && seriesBooksNext && (
          <div className="opds-more">
            <button className="tbtn" type="button" disabled={seriesBooksMore} aria-busy={seriesBooksMore}
              onClick={() => void loadMoreSeries()}>
              {seriesBooksMore ? OPDS.loadingMore : OPDS.loadMore}
            </button>
          </div>
        )}
      </div>
      <p className="hint">{OPDS.note}</p>
    </div>
  );
}
