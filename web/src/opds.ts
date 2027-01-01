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
