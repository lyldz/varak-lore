import type { Book, OpdsEntry, World } from "./types";

// A comparison key for Turkish titles and world names: case-insensitive,
// accent-insensitive and punctuation-insensitive ("ŞİFRE" -> "sifre",
// "Sırların Sırrı" -> "sirlarin sirri"). Letters and numbers from other
// scripts stay in the key ("Дюна" -> "дюна") instead of vanishing.
export function foldTr(text: string): string {
  return text
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .replace(/ı/g, "i")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// The BookOrbit root's "Series" folder: BookOrbit calls it Series and links
// to /api/v1/opds/series (a localized title is accepted too).
export function isSeriesEntry(entry: OpdsEntry): boolean {
  if (entry.kind !== "nav") return false;
  try {
    const path = new URL(entry.href).pathname.replace(/\/+$/, "");
    if (/\/series$/i.test(path)) return true;
  } catch {
    if (/\/series\/?$/i.test(entry.href)) return true;
  }
  return ["series", "seriler", "dunyalar", "series dunyalar", "seriler dunyalar"].includes(foldTr(entry.title));
}

// Exact (Turkish-normalized) series match for "BookOrbit'te <Dünya> kitaplarını göster".
export function matchSeries(series: OpdsEntry[], worldName: string): OpdsEntry | null {
  const wanted = foldTr(worldName);
  if (!wanted) return null;
  return series.find((entry) => foldTr(entry.title) === wanted) ?? null;
}

// Every title already in LORE: the current shelf plus all worlds' books, so a
// book moved to another world still counts as added.
export function libraryTitleKeys(books: Book[], worlds: World[]): Set<string> {
  const keys = new Set<string>();
  for (const book of books) keys.add(foldTr(book.title));
  for (const world of worlds) for (const book of world.books) keys.add(foldTr(book.title));
  keys.delete("");
  return keys;
}

export const isInLibrary = (title: string, keys: Set<string>): boolean => {
  const key = foldTr(title);
  return key.length > 0 && keys.has(key);
};

// Whole series numbers stay whole ("#1", never "#1.0"); decimals keep their point ("#2.5").
export function formatSeriesIndex(index: number | null | undefined): string {
  if (index == null || !Number.isFinite(index)) return "";
  return String(index);
}

// The small badge in the series view: "#1", "#2.5", or "" when the book has no number.
export function formatSeriesOrder(index: number | null | undefined): string {
  const number = formatSeriesIndex(index);
  return number ? `#${number}` : "";
}

// The meta tag in search/folders: "Robert Langdon #2", or just "Bill Hodges" without a number.
export function formatSeriesTag(series: string | null | undefined, index: number | null | undefined): string {
  const name = (series ?? "").trim();
  if (!name) return "";
  const number = formatSeriesIndex(index);
  return number ? `${name} #${number}` : name;
}

// Series books in reading order: numbered ascending, unnumbered last, ties keep their original order.
export function sortSeriesEntries(entries: OpdsEntry[]): OpdsEntry[] {
  const indexOf = (entry: OpdsEntry): number | null => {
    const value = entry.series_index;
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  };
  return entries
    .map((entry, position) => ({ entry, position, index: indexOf(entry) }))
    .sort((a, b) => {
      if (a.index === null && b.index === null) return a.position - b.position;
      if (a.index === null) return 1;
      if (b.index === null) return -1;
      return a.index - b.index || a.position - b.position;
    })
    .map(({ entry }) => entry);
}
