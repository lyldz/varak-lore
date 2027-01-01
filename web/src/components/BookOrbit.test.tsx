import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Book } from "../types";
import { AddBookDialog } from "./AddBookDialog";
import { CLASSICS, OPDS, UPLOAD } from "../messages";
import { typeInto } from "../testUtils";

const worlds = [
  { id: 1, name: "Alpha Saga", books: [] },
  { id: 2, name: "Robert Langdon", books: [] },
  { id: 3, name: "Дюна", books: [] },
];
const book = { id: "urn:book:1", title: "The Orbit", authors: ["An Author"], kind: "book" as const,
  href: "https://books.test/api/v1/opds/download/1.epub",
  download: "https://books.test/api/v1/opds/download/1.epub" };
const seriesFolder = { id: "urn:nav:series", title: "Series", authors: [], kind: "nav" as const,
  href: "https://books.test/api/v1/opds/series", download: null };
const seriesEntry = { id: "series:9", title: "Robert Langdon", authors: [], kind: "nav" as const,
  href: "https://books.test/api/v1/opds/catalog?seriesId=9", download: null };
const seriesBook = { id: "urn:book:9", title: "Da Vinci Şifresi", authors: ["Dan Brown"], kind: "book" as const,
  href: "https://books.test/api/v1/opds/download/9.epub",
  download: "https://books.test/api/v1/opds/download/9.epub" };
const secondSeriesBook = { id: "urn:book:10", title: "Kayıp Sembol", authors: ["Dan Brown"], kind: "book" as const,
  href: "https://books.test/api/v1/opds/download/10.epub",
  download: "https://books.test/api/v1/opds/download/10.epub" };
const folderEntry = { id: "urn:nav:all", title: "All Books", authors: [], kind: "nav" as const,
  href: "https://books.test/api/v1/opds/catalog?view=all", download: null };
const folderBook = { id: "urn:book:folder", title: "Folder Book", authors: ["A Writer"], kind: "book" as const,
  href: "https://books.test/api/v1/opds/download/folder.epub",
  download: "https://books.test/api/v1/opds/download/folder.epub" };
const added = { book_id: "bk1", title: book.title, world: { id: 9, name: "The Orbit" }, filename: "The_Orbit.epub",
  processing: { state: "queued", job: 3 } };

type Reply = { status?: number; body: unknown };
type Handler = (url: string, init?: RequestInit) => Reply | Promise<Reply>;
let routes: Record<string, Handler>;
const calls: { url: string; init?: RequestInit }[] = [];
const feed = (entries: unknown[]) => ({ title: "BookOrbit", entries, next: null });
const params = (url: string) => new URL(url, "http://localhost").searchParams;

beforeEach(() => {
  calls.length = 0;
  routes = {
    "/api/classics": () => ({ status: 404, body: { error: { code: "not_found", message: "" } } }),
    "/api/opds": () => ({ body: { enabled: true } }),
    "/api/opds/list": (url) => {
      const p = params(url);
      if (p.get("q")) return { body: feed([book]) };
      if (p.get("href") === seriesFolder.href) return { body: feed([seriesEntry]) };
      if (p.get("href") === seriesEntry.href) return { body: feed([seriesBook]) };
      if (p.get("href")) return { body: feed([book]) };
      return { body: feed([book, seriesFolder]) };
    },
    "/api/opds/add": () => ({ status: 202, body: added }),
  };
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const path = url.split("?")[0];
    const r = await (routes[path]?.(url, init) ?? { status: 404, body: { error: { code: "not_found", message: "" } } });
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200, headers: { "Content-Type": "application/json" } });
  }));
  document.cookie = "lore_csrf=tok123";
});
afterEach(() => { vi.unstubAllGlobals(); });

const open = async (extra: { books?: Book[] } = {}) => {
  const props = { onClose: vi.fn(), onUploaded: vi.fn(), onOpenBook: vi.fn(), ...extra };
  render(<AddBookDialog open worlds={worlds} {...props} />);
  await screen.findByRole("tab", { name: OPDS.tab });
  await userEvent.click(screen.getByRole("tab", { name: OPDS.tab }));
  return props;
};

test("the BookOrbit tab stays hidden when the server is unconfigured", async () => {
  routes["/api/opds"] = () => ({ body: { enabled: false } });
  render(<AddBookDialog open worlds={worlds} onClose={vi.fn()} />);
  await waitFor(() => expect(calls.some((c) => c.url === "/api/opds")).toBe(true));
  expect(screen.queryByRole("tab", { name: OPDS.tab })).toBeNull();
  expect(screen.getByRole("button", { name: /EPUB veya PDF dosyasını buraya bırak/ })).toBeInTheDocument();
});

test("the BookOrbit tab lists a book in folders and imports it in one click", async () => {
  const props = await open();
  expect(await screen.findByText(book.title)).toBeInTheDocument();
  expect(screen.getByText("An Author")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: OPDS.addLabel(book.title) }));
  await waitFor(() => expect(props.onUploaded).toHaveBeenCalled());
  const add = calls.find((c) => c.url === "/api/opds/add");
  expect(add?.init?.method).toBe("POST");
  expect(JSON.parse(String(add?.init?.body))).toEqual({ href: book.download, world: "The Orbit" });
});

test("the Series / Worlds tab lists every series and opens one with a clean back button", async () => {
  await open();
  expect(screen.getByRole("tab", { name: OPDS.foldersTab })).toHaveAttribute("aria-selected", "true");
  await userEvent.click(screen.getByRole("tab", { name: OPDS.seriesTab }));
  const series = await screen.findByRole("button", { name: OPDS.openSeriesLabel("Robert Langdon") });
  expect(calls.some((c) => params(c.url).get("href") === seriesFolder.href)).toBe(true);
  await userEvent.click(series);
  expect(await screen.findByText(seriesBook.title)).toBeInTheDocument();
  expect(calls.some((c) => params(c.url).get("href") === seriesEntry.href)).toBe(true);
  await userEvent.click(screen.getByRole("button", { name: OPDS.seriesBack }));
  expect(await screen.findByRole("button", { name: OPDS.openSeriesLabel("Robert Langdon") })).toBeInTheDocument();
  expect(screen.queryByText(seriesBook.title)).toBeNull();
});

test("the selected world shortcut finds its series case-insensitively and opens it", async () => {
  const props = await open();
  await userEvent.selectOptions(screen.getByRole("combobox", { name: OPDS.worldLabel }), "2");
  const button = screen.getByRole("button", { name: "BookOrbit'te Robert Langdon kitaplarını göster" });
  await userEvent.click(button);
  expect(await screen.findByText(seriesBook.title)).toBeInTheDocument();
  expect(calls.some((c) => params(c.url).get("href") === seriesEntry.href)).toBe(true);
  expect(calls.some((c) => params(c.url).has("q") && params(c.url).get("q"))).toBe(false);
  expect(props.onUploaded).not.toHaveBeenCalled();
});

test("the selected world shortcut falls back to a catalogue search when no series matches", async () => {
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    if (p.get("href") === seriesFolder.href) return { body: feed([seriesEntry]) };
    if (p.get("q") === "Alpha Saga") return { body: feed([book]) };
    return { body: feed([book, seriesFolder]) };
  };
  await open();
  await userEvent.selectOptions(screen.getByRole("combobox", { name: OPDS.worldLabel }), "1");
  await userEvent.click(screen.getByRole("button", { name: "BookOrbit'te Alpha Saga kitaplarını göster" }));
  expect(await screen.findByText(book.title)).toBeInTheDocument();
  await waitFor(() => expect(calls.some((c) => params(c.url).get("q") === "Alpha Saga")).toBe(true));
  expect(params(calls.find((c) => params(c.url).get("q") === "Alpha Saga")!.url).get("href")).toBeNull();
  expect(screen.getByRole("searchbox", { name: OPDS.searchLabel })).toHaveValue("Alpha Saga");
});

test("books already in LORE carry the LORE'da badge", async () => {
  const shelfBook = { id: "b1", title: "Da Vinci Şifresi", author: "Dan Brown", status: "graphed",
    chunk_count: 10, entity_count: 5 } satisfies Book;
  await open({ books: [shelfBook] });
  await userEvent.click(screen.getByRole("tab", { name: OPDS.seriesTab }));
  await userEvent.click(await screen.findByRole("button", { name: OPDS.openSeriesLabel("Robert Langdon") }));
  expect(await screen.findByText(seriesBook.title)).toBeInTheDocument();
  expect(screen.getByText(OPDS.inLibrary)).toBeInTheDocument();
});

test("non-Latin series match their world and show the LORE'da badge", async () => {
  const duneSeries = { id: "series:42", title: "Дюна", authors: [], kind: "nav" as const,
    href: "https://books.test/api/v1/opds/catalog?seriesId=42", download: null };
  const duneBook = { id: "urn:book:42", title: "Дюна", authors: ["Фрэнк Герберт"], kind: "book" as const,
    href: "https://books.test/api/v1/opds/download/42.epub",
    download: "https://books.test/api/v1/opds/download/42.epub" };
  const shelfBook = { id: "b-dune", title: "Дюна", author: "Фрэнк Герберт", status: "graphed",
    chunk_count: 10, entity_count: 5 } satisfies Book;
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    if (p.get("href") === seriesFolder.href) return { body: feed([duneSeries]) };
    if (p.get("href") === duneSeries.href) return { body: feed([duneBook]) };
    if (p.get("href")) return { body: feed([book]) };
    return { body: feed([book, seriesFolder]) };
  };
  await open({ books: [shelfBook] });
  await userEvent.selectOptions(screen.getByRole("combobox", { name: OPDS.worldLabel }), "3");
  await userEvent.click(screen.getByRole("button", { name: "BookOrbit'te Дюна kitaplarını göster" }));
  expect(await screen.findByRole("button", { name: OPDS.addLabel("Дюна") })).toBeInTheDocument();
  expect(calls.some((c) => params(c.url).get("href") === duneSeries.href)).toBe(true);
  expect(calls.some((c) => params(c.url).has("q") && params(c.url).get("q"))).toBe(false);
  expect(screen.getByText(OPDS.inLibrary)).toBeInTheDocument();
});

test("search asks the OPDS list, works on Enter, and has a clear button when filled", async () => {
  await open();
  routes["/api/opds/list"] = (url) => url.includes("q=zzz")
    ? { body: feed([]) }
    : { body: feed([book]) };
  const input = screen.getByRole("searchbox", { name: OPDS.searchLabel });
  typeInto(input, "zzz");
  expect(await screen.findByText(OPDS.noResults)).toBeInTheDocument();
  expect(input).toHaveValue("zzz");
  await userEvent.click(screen.getByRole("button", { name: OPDS.clearSearch }));
  expect(input).toHaveValue("");
  expect(screen.getByRole("button", { name: OPDS.search })).toBeInTheDocument();
  routes["/api/opds/list"] = () => ({ body: feed([book]) });
  typeInto(input, "orbit");
  await userEvent.type(input, "{Enter}");
  await waitFor(() => expect(calls.some((c) => params(c.url).get("q") === "orbit")).toBe(true));
  expect(await screen.findByText(book.title)).toBeInTheDocument();
});

test("a list error is shown in Turkish", async () => {
  await open();
  routes["/api/opds/list"] = () => ({ status: 502, body: { error: { code: "opds_unavailable", message: "" } } });
  await userEvent.click(screen.getByRole("tab", { name: OPDS.seriesTab }));
  expect(await screen.findByText(OPDS.failed)).toBeInTheDocument();
});

test("returning to the cached root while a folder request is pending ignores the late folder response", async () => {
  let release: (r: Reply) => void = () => {};
  const pendingFolder = new Promise<Reply>((resolve) => { release = resolve; });
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    if (p.get("href") === folderEntry.href) return pendingFolder;
    if (p.get("href") === seriesFolder.href) return { body: feed([seriesEntry]) };
    if (p.get("href") === seriesEntry.href) return { body: feed([seriesBook]) };
    if (p.get("href")) return { body: feed([book]) };
    return { body: feed([book, folderEntry, seriesFolder]) };
  };
  await open();
  expect(await screen.findByText(book.title)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: OPDS.openLabel(folderEntry.title) }));
  expect(await screen.findByRole("button", { name: OPDS.back })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: OPDS.back }));
  expect(await screen.findByText(book.title)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: OPDS.back })).toBeNull();
  await act(async () => {
    release({ body: feed([folderBook]) });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(screen.queryByText(folderBook.title)).toBeNull();
  expect(screen.getByText(book.title)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: OPDS.back })).toBeNull();
});

test("returning to the root waits for the first root request after opening a folder from search", async () => {
  let releaseRoot: (r: Reply) => void = () => {};
  const pendingRoot = new Promise<Reply>((resolve) => { releaseRoot = resolve; });
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    if (!p.get("href") && !p.get("q")) return pendingRoot;
    if (p.get("q")) return { body: feed([folderEntry]) };
    if (p.get("href") === folderEntry.href) return { body: feed([folderBook]) };
    if (p.get("href")) return { body: feed([book]) };
    return { body: feed([book]) };
  };
  await open();
  const input = screen.getByRole("searchbox", { name: OPDS.searchLabel });
  typeInto(input, "all");
  await userEvent.type(input, "{Enter}");
  await userEvent.click(await screen.findByRole("button", { name: OPDS.openLabel(folderEntry.title) }));
  expect(await screen.findByText(folderBook.title)).toBeInTheDocument();
  expect(await screen.findByRole("button", { name: OPDS.back })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: OPDS.back }));
  expect(screen.queryByText(folderBook.title)).toBeNull();
  await act(async () => {
    releaseRoot({ body: feed([book, folderEntry, seriesFolder]) });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(await screen.findByText(book.title)).toBeInTheDocument();
  expect(screen.queryByText(folderBook.title)).toBeNull();
  expect(screen.queryByRole("button", { name: OPDS.back })).toBeNull();
});

test("a failed first root request is cleared so returning to the root can retry it", async () => {
  let releaseRoot: (r: Reply) => void = () => {};
  const pendingRoot = new Promise<Reply>((resolve) => { releaseRoot = resolve; });
  let rootCalls = 0;
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    if (!p.get("href") && !p.get("q")) {
      rootCalls += 1;
      return rootCalls === 1 ? pendingRoot : { body: feed([book, folderEntry]) };
    }
    if (p.get("q")) return { body: feed([folderEntry]) };
    if (p.get("href") === folderEntry.href) return { body: feed([folderBook]) };
    if (p.get("href")) return { body: feed([book]) };
    return { body: feed([book]) };
  };
  await open();
  const input = screen.getByRole("searchbox", { name: OPDS.searchLabel });
  typeInto(input, "all");
  await userEvent.type(input, "{Enter}");
  await userEvent.click(await screen.findByRole("button", { name: OPDS.openLabel(folderEntry.title) }));
  expect(await screen.findByText(folderBook.title)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: OPDS.back }));
  await act(async () => {
    releaseRoot({ status: 502, body: { error: { code: "opds_unavailable", message: "" } } });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(await screen.findByText(OPDS.failed)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("tab", { name: OPDS.foldersTab }));
  expect(await screen.findByText(book.title)).toBeInTheDocument();
  expect(rootCalls).toBe(2);
});

test("the series list follows every next page, stops on a loop, and matches series from later pages", async () => {
  const secondSeries = { id: "series:10", title: "Gizli Öğreti", authors: [], kind: "nav" as const,
    href: "https://books.test/api/v1/opds/catalog?seriesId=10", download: null };
  const thirdSeries = { id: "series:11", title: "Alpha Saga", authors: [], kind: "nav" as const,
    href: "https://books.test/api/v1/opds/catalog?seriesId=11", download: null };
  const page2 = "https://books.test/api/v1/opds/series?page=2";
  const page3 = "https://books.test/api/v1/opds/series?page=3";
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    const href = p.get("href");
    if (href === seriesFolder.href) return { body: { title: "Series", entries: [seriesEntry], next: page2 } };
    if (href === page2) return { body: { title: "Series", entries: [secondSeries], next: page3 } };
    if (href === page3) return { body: { title: "Series", entries: [thirdSeries], next: seriesFolder.href } };
    if (href === thirdSeries.href) return { body: feed([seriesBook]) };
    if (href) return { body: feed([book]) };
    return { body: feed([book, seriesFolder]) };
  };
  await open();
  await userEvent.click(screen.getByRole("tab", { name: OPDS.seriesTab }));
  expect(await screen.findByRole("button", { name: OPDS.openSeriesLabel("Gizli Öğreti") })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: OPDS.openSeriesLabel("Alpha Saga") })).toBeInTheDocument();
  const pageCalls = () => calls
    .map((c) => params(c.url).get("href"))
    .filter((href) => href === seriesFolder.href || href === page2 || href === page3);
  expect(pageCalls()).toEqual([seriesFolder.href, page2, page3]);

  await userEvent.selectOptions(screen.getByRole("combobox", { name: OPDS.worldLabel }), "1");
  await userEvent.click(screen.getByRole("button", { name: "BookOrbit'te Alpha Saga kitaplarını göster" }));
  expect(await screen.findByText(seriesBook.title)).toBeInTheDocument();
  expect(calls.some((c) => params(c.url).get("href") === thirdSeries.href)).toBe(true);
  expect(calls.some((c) => params(c.url).has("q") && params(c.url).get("q"))).toBe(false);
});

test("the series list stops at its safe page limit", async () => {
  const page = (n: number) => `https://books.test/api/v1/opds/series?page=${n}`;
  routes["/api/opds/list"] = (url) => {
    const href = params(url).get("href");
    if (href === seriesFolder.href) return { body: { title: "Series", entries: [seriesEntry], next: page(2) } };
    const match = /[?&]page=(\d+)/.exec(href ?? "");
    if (match) {
      const n = Number(match[1]);
      const entry = { id: `series:${n}`, title: `Series ${n}`, authors: [], kind: "nav" as const,
        href: `https://books.test/api/v1/opds/catalog?seriesId=${n}`, download: null };
      return { body: { title: "Series", entries: [entry], next: page(n + 1) } };
    }
    if (href) return { body: feed([book]) };
    return { body: feed([book, seriesFolder]) };
  };
  await open();
  await userEvent.click(screen.getByRole("tab", { name: OPDS.seriesTab }));
  expect(await screen.findByRole("button", { name: OPDS.openSeriesLabel("Series 50") })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: OPDS.openSeriesLabel("Series 51") })).toBeNull();
  const pages = calls.map((c) => params(c.url).get("href"))
    .filter((href) => href === seriesFolder.href || (href?.includes("/series?page=") ?? false));
  expect(pages).toHaveLength(50);
});

test("a paged series loads more books through its next link", async () => {
  const nextPage = "https://books.test/api/v1/opds/catalog?seriesId=9&page=2";
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    const href = p.get("href");
    if (href === seriesFolder.href) return { body: feed([seriesEntry]) };
    if (href === seriesEntry.href) return { body: { title: "Robert Langdon", entries: [seriesBook], next: nextPage } };
    if (href === nextPage) return { body: { title: "Robert Langdon", entries: [secondSeriesBook], next: null } };
    if (href) return { body: feed([book]) };
    return { body: feed([book, seriesFolder]) };
  };
  await open();
  await userEvent.click(screen.getByRole("tab", { name: OPDS.seriesTab }));
  await userEvent.click(await screen.findByRole("button", { name: OPDS.openSeriesLabel("Robert Langdon") }));
  expect(await screen.findByText(seriesBook.title)).toBeInTheDocument();
  await userEvent.click(await screen.findByRole("button", { name: OPDS.loadMore }));
  expect(await screen.findByText(secondSeriesBook.title)).toBeInTheDocument();
  expect(screen.getByText(seriesBook.title)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: OPDS.loadMore })).toBeNull();
  expect(calls.some((c) => params(c.url).get("href") === nextPage)).toBe(true);
});

test("the view tabs use roving focus, arrow keys, and label the controlled tabpanel", async () => {
  await open();
  const seriesTab = screen.getByRole("tab", { name: OPDS.seriesTab });
  const foldersTab = screen.getByRole("tab", { name: OPDS.foldersTab });
  expect(foldersTab).toHaveAttribute("tabindex", "0");
  expect(seriesTab).toHaveAttribute("tabindex", "-1");
  expect(screen.getByRole("tabpanel", { name: OPDS.foldersTab })).toHaveAttribute("id", "opds-view");
  expect(screen.getByRole("tabpanel", { name: OPDS.foldersTab })).toHaveAttribute("aria-labelledby", "opds-tab-folders");

  foldersTab.focus();
  fireEvent.keyDown(foldersTab, { key: "ArrowLeft" });
  expect(seriesTab).toHaveAttribute("aria-selected", "true");
  expect(seriesTab).toHaveAttribute("tabindex", "0");
  expect(foldersTab).toHaveAttribute("tabindex", "-1");
  expect(seriesTab).toHaveFocus();
  expect(screen.getByRole("tabpanel", { name: OPDS.seriesTab })).toHaveAttribute("aria-labelledby", "opds-tab-series");

  fireEvent.keyDown(seriesTab, { key: "ArrowRight" });
  expect(foldersTab).toHaveAttribute("aria-selected", "true");
  expect(foldersTab).toHaveFocus();
  expect(screen.getByRole("tabpanel", { name: OPDS.foldersTab })).toHaveAttribute("aria-labelledby", "opds-tab-folders");
});

test("file upload stays available beside the BookOrbit tab", async () => {
  await open();
  await userEvent.click(screen.getByRole("tab", { name: CLASSICS.tabFile }));
  expect(screen.getByRole("button", { name: /EPUB veya PDF dosyasını buraya bırak/ })).toBeInTheDocument();
  expect(screen.getByText(UPLOAD.limits)).toBeInTheDocument();
});

const orbitBook = (id: string, title: string, series: string | null, series_index: number | null) => ({
  id, title, authors: ["Dan Brown"], kind: "book" as const,
  href: `https://books.test/api/v1/opds/download/${id}.epub`,
  download: `https://books.test/api/v1/opds/download/${id}.epub`,
  series, series_index,
});

test("the series view sorts by series_index and shows #1/#2/#2.5 badges with no empty badge", async () => {
  const b25 = orbitBook("b25", "Hizmetci 2.5", "Hizmetci", 2.5);
  const bNone = orbitBook("bnone", "Asla Geri Adım Atma", "Bill Hodges", null);
  const b3 = orbitBook("b3", "Kayıp Sembol", "Robert Langdon", 3);
  const b1 = orbitBook("b1", "Melekler ve Şeytanlar", "Robert Langdon", 1);
  const b2 = orbitBook("b2", "Da Vinci Şifresi", "Robert Langdon", 2);
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    const href = p.get("href");
    if (href === seriesFolder.href) return { body: feed([seriesEntry]) };
    if (href === seriesEntry.href) return { body: feed([b25, bNone, b3, b1, b2]) };
    if (href) return { body: feed([book]) };
    return { body: feed([book, seriesFolder]) };
  };
  const shelfBook = { id: "shelf", title: b2.title, author: "Dan Brown", status: "graphed",
    chunk_count: 10, entity_count: 5 } satisfies Book;
  await open({ books: [shelfBook] });
  await userEvent.click(screen.getByRole("tab", { name: OPDS.seriesTab }));
  await userEvent.click(await screen.findByRole("button", { name: OPDS.openSeriesLabel("Robert Langdon") }));
  expect(await screen.findByText(b25.title)).toBeInTheDocument();
  const list = screen.getByRole("list", { name: OPDS.tab });
  const items = within(list).getAllByRole("listitem");
  expect(items.map((li) => li.querySelector("strong")?.textContent)).toEqual([
    b1.title, b2.title, b25.title, b3.title, bNone.title,
  ]);
  expect(within(items[0]).getByText("#1")).toHaveClass("opds-order");
  expect(within(items[1]).getByText("#2")).toHaveClass("opds-order");
  expect(within(items[2]).getByText("#2.5")).toHaveClass("opds-order");
  expect(within(items[3]).getByText("#3")).toHaveClass("opds-order");
  expect(items[4].querySelector(".opds-order")).toBeNull();
  expect(within(list).getByText(OPDS.inLibrary)).toBeInTheDocument();
});

test("search and folder views show the series tag in the meta line", async () => {
  const numbered = orbitBook("s2", "Da Vinci Şifresi", "Robert Langdon", 2);
  const unnumbered = orbitBook("s3", "Asla Geri Adım Atma", "Bill Hodges", null);
  const plain = { id: "s4", title: "The Orbit", authors: ["An Author"], kind: "book" as const,
    href: "https://books.test/api/v1/opds/download/4.epub",
    download: "https://books.test/api/v1/opds/download/4.epub" };
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    if (p.get("q")) return { body: feed([numbered, unnumbered, plain]) };
    if (p.get("href")) return { body: feed([book]) };
    return { body: feed([numbered, unnumbered, plain, seriesFolder]) };
  };
  await open();
  expect(await screen.findByText("Robert Langdon #2")).toBeInTheDocument();
  expect(screen.getByText("Bill Hodges")).toBeInTheDocument();
  expect(screen.queryByText("#2")).toBeNull();
  const list = screen.getByRole("list", { name: OPDS.tab });
  expect(within(list).getByText("Robert Langdon #2")).toHaveClass("opds-series-meta");
  expect(within(list).getByText("Bill Hodges")).toHaveClass("opds-series-meta");

  const input = screen.getByRole("searchbox", { name: OPDS.searchLabel });
  typeInto(input, "langdon");
  await userEvent.type(input, "{Enter}");
  await waitFor(() => expect(calls.some((c) => params(c.url).get("q") === "langdon")).toBe(true));
  expect(await screen.findByText("Robert Langdon #2")).toBeInTheDocument();
  expect(screen.getByText("Bill Hodges")).toBeInTheDocument();
  expect(screen.queryByText("#2")).toBeNull();
});

test("books loaded with Daha fazla yükle join the series order and keep the LORE'da badge", async () => {
  const nextPage = "https://books.test/api/v1/opds/catalog?seriesId=9&page=2";
  const b1 = orbitBook("m1", "Melekler ve Şeytanlar", "Robert Langdon", 1);
  const b2 = orbitBook("m2", "Da Vinci Şifresi", "Robert Langdon", 2);
  const b25 = orbitBook("m25", "Hizmetci 2.5", "Hizmetci", 2.5);
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    const href = p.get("href");
    if (href === seriesFolder.href) return { body: feed([seriesEntry]) };
    if (href === seriesEntry.href) return { body: { title: "Robert Langdon", entries: [b25, b2], next: nextPage } };
    if (href === nextPage) return { body: { title: "Robert Langdon", entries: [b1], next: null } };
    if (href) return { body: feed([book]) };
    return { body: feed([book, seriesFolder]) };
  };
  const shelfBook = { id: "shelf", title: b2.title, author: "Dan Brown", status: "graphed",
    chunk_count: 10, entity_count: 5 } satisfies Book;
  await open({ books: [shelfBook] });
  await userEvent.click(screen.getByRole("tab", { name: OPDS.seriesTab }));
  await userEvent.click(await screen.findByRole("button", { name: OPDS.openSeriesLabel("Robert Langdon") }));
  expect(await screen.findByText(b25.title)).toBeInTheDocument();
  let list = screen.getByRole("list", { name: OPDS.tab });
  expect(within(list).getAllByRole("listitem").map((li) => li.querySelector("strong")?.textContent))
    .toEqual([b2.title, b25.title]);
  expect(within(list).getByText(OPDS.inLibrary)).toBeInTheDocument();

  await userEvent.click(await screen.findByRole("button", { name: OPDS.loadMore }));
  expect(await screen.findByText(b1.title)).toBeInTheDocument();
  list = screen.getByRole("list", { name: OPDS.tab });
  const items = within(list).getAllByRole("listitem");
  expect(items.map((li) => li.querySelector("strong")?.textContent)).toEqual([
    b1.title, b2.title, b25.title,
  ]);
  expect(within(items[0]).getByText("#1")).toBeInTheDocument();
  expect(within(items[1]).getByText("#2")).toBeInTheDocument();
  expect(within(items[2]).getByText("#2.5")).toBeInTheDocument();
  expect(within(list).getByText(OPDS.inLibrary)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: OPDS.loadMore })).toBeNull();
});

test("the world shortcut opens its series in series-index order", async () => {
  const b3 = orbitBook("w3", "Kayıp Sembol", "Robert Langdon", 3);
  const b1 = orbitBook("w1", "Melekler ve Şeytanlar", "Robert Langdon", 1);
  const b2 = orbitBook("w2", "Da Vinci Şifresi", "Robert Langdon", 2);
  routes["/api/opds/list"] = (url) => {
    const p = params(url);
    const href = p.get("href");
    if (href === seriesFolder.href) return { body: feed([seriesEntry]) };
    if (href === seriesEntry.href) return { body: feed([b3, b1, b2]) };
    if (href) return { body: feed([book]) };
    return { body: feed([book, seriesFolder]) };
  };
  await open();
  await userEvent.selectOptions(screen.getByRole("combobox", { name: OPDS.worldLabel }), "2");
  await userEvent.click(screen.getByRole("button", { name: "BookOrbit'te Robert Langdon kitaplarını göster" }));
  expect(await screen.findByText(b1.title)).toBeInTheDocument();
  const list = screen.getByRole("list", { name: OPDS.tab });
  expect(within(list).getAllByRole("listitem").map((li) => li.querySelector("strong")?.textContent))
    .toEqual([b1.title, b2.title, b3.title]);
});
