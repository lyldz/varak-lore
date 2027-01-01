import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Book } from "../types";
import { AddBookDialog } from "./AddBookDialog";
import { CLASSICS, OPDS, UPLOAD } from "../messages";
import { typeInto } from "../testUtils";

const worlds = [
  { id: 1, name: "Alpha Saga", books: [] },
  { id: 2, name: "Robert Langdon", books: [] },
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
const added = { book_id: "bk1", title: book.title, world: { id: 9, name: "The Orbit" }, filename: "The_Orbit.epub",
  processing: { state: "queued", job: 3 } };

type Reply = { status?: number; body: unknown };
let routes: Record<string, (url: string, init?: RequestInit) => Reply>;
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
    const r = routes[path]?.(url, init) ?? { status: 404, body: { error: { code: "not_found", message: "" } } };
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

test("file upload stays available beside the BookOrbit tab", async () => {
  await open();
  await userEvent.click(screen.getByRole("tab", { name: CLASSICS.tabFile }));
  expect(screen.getByRole("button", { name: /EPUB veya PDF dosyasını buraya bırak/ })).toBeInTheDocument();
  expect(screen.getByText(UPLOAD.limits)).toBeInTheDocument();
});
