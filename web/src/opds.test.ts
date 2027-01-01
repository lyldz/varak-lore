import type { Book, OpdsEntry, World } from "./types";
import {
  foldTr, formatSeriesIndex, formatSeriesOrder, formatSeriesTag, isInLibrary, isSeriesEntry,
  libraryTitleKeys, matchSeries, sortSeriesEntries,
} from "./opds";

const nav = (title: string, href: string): OpdsEntry => ({ id: href, title, authors: [], kind: "nav", href, download: null });

test("Turkish-normalized fold compares case, accents and punctuation", () => {
  expect(foldTr("ŞİFRE")).toBe("sifre");
  expect(foldTr("Sırların Sırrı")).toBe("sirlarin sirri");
  expect(foldTr("  Robert – LANGDON ")).toBe("robert langdon");
  expect(foldTr("Gizli Öğreti")).toBe(foldTr("GİZLİ ÖĞRETİ"));
  expect(foldTr("Işık")).toBe(foldTr("ISIK"));
});

test("non-Latin letters and numbers stay in the normalized key", () => {
  expect(foldTr("Дюна")).toBe("дюна");
  expect(foldTr("ДЮНА")).toBe(foldTr("Дюна"));
  expect(foldTr("Дюна 2")).toBe("дюна 2");
  expect(foldTr("العربية")).toBe("العربية");
  expect(foldTr("日本語")).toBe("日本語");
  expect(foldTr("Οδύσσεια")).toBe("οδυσσεια");
  expect(foldTr("Дюна")).not.toBe("");
  expect(foldTr("Дюна 1")).not.toBe(foldTr("Дюна 2"));
});

test("a series folder is recognized by its /series href or its title", () => {
  expect(isSeriesEntry(nav("Series", "https://books.test/api/v1/opds/series"))).toBe(true);
  expect(isSeriesEntry(nav("Kitaplar", "https://books.test/api/v1/opds/series/"))).toBe(true);
  expect(isSeriesEntry(nav("All Books", "https://books.test/api/v1/opds/catalog?view=all"))).toBe(false);
});

test("the selected world matches a series exactly after Turkish normalization", () => {
  const list = [nav("Robert Langdon", "https://books.test/api/v1/opds/catalog?seriesId=9"),
    nav("Gizli Öğreti", "https://books.test/api/v1/opds/catalog?seriesId=10")];
  expect(matchSeries(list, "robert langdon")?.title).toBe("Robert Langdon");
  expect(matchSeries(list, "GİZLİ ÖĞRETİ")?.title).toBe("Gizli Öğreti");
  expect(matchSeries(list, "Robert")).toBeNull();
});

test("non-Latin series match their own normalized title, not an empty key", () => {
  const list = [nav("Дюна", "https://books.test/api/v1/opds/catalog?seriesId=42"),
    nav("Война и мир", "https://books.test/api/v1/opds/catalog?seriesId=43")];
  expect(matchSeries(list, "дюна")?.title).toBe("Дюна");
  expect(matchSeries(list, "ВОЙНА И МИР")?.title).toBe("Война и мир");
  expect(matchSeries(list, "Другая книга")).toBeNull();
});

test("library keys include the shelf and every world's books", () => {
  const shelf = [{ id: "b1", title: "Da Vinci Şifresi" } as Book];
  const worlds = [{ id: 1, name: "Langdon", books: [{ id: "b2", title: "Melekler ve Şeytanlar", series: null, series_index: null }] }] as World[];
  const keys = libraryTitleKeys(shelf, worlds);
  expect(isInLibrary("DA VİNCİ ŞİFRESİ", keys)).toBe(true);
  expect(isInLibrary("Melekler ve Şeytanlar", keys)).toBe(true);
  expect(isInLibrary("Cehennem", keys)).toBe(false);
});

test("non-Latin titles are kept as library keys and get the badge", () => {
  const shelf = [{ id: "b1", title: "Дюна" } as Book];
  const worlds = [{ id: 1, name: "Kitaplar", books: [
    { id: "b2", title: "Война и мир", series: null, series_index: null },
    { id: "b3", title: "日本語", series: null, series_index: null },
    { id: "b4", title: "العربية", series: null, series_index: null },
  ] }] as World[];
  const keys = libraryTitleKeys(shelf, worlds);
  expect(keys.has("дюна")).toBe(true);
  expect(isInLibrary("ДЮНА", keys)).toBe(true);
  expect(isInLibrary("Война и мир", keys)).toBe(true);
  expect(isInLibrary("日本語", keys)).toBe(true);
  expect(isInLibrary("العربية", keys)).toBe(true);
  expect(isInLibrary("Другая книга", keys)).toBe(false);
});

test("series tags format whole, decimal and missing numbers without trailing .0", () => {
  expect(formatSeriesIndex(1)).toBe("1");
  expect(formatSeriesIndex(2.5)).toBe("2.5");
  expect(formatSeriesIndex(2.0)).toBe("2");
  expect(formatSeriesIndex(null)).toBe("");
  expect(formatSeriesOrder(1)).toBe("#1");
  expect(formatSeriesOrder(2.5)).toBe("#2.5");
  expect(formatSeriesOrder(null)).toBe("");
  expect(formatSeriesOrder(undefined)).toBe("");
  expect(formatSeriesTag("Robert Langdon", 1)).toBe("Robert Langdon #1");
  expect(formatSeriesTag("Hizmetci", 2.5)).toBe("Hizmetci #2.5");
  expect(formatSeriesTag("Bill Hodges", null)).toBe("Bill Hodges");
  expect(formatSeriesTag(null, 2)).toBe("");
  expect(formatSeriesTag("  ", 2)).toBe("");
});

const seriesBook = (id: string, title: string, series_index?: number | null): OpdsEntry => ({
  id, title, authors: ["An Author"], kind: "book", href: `https://books.test/${id}.epub`,
  download: `https://books.test/${id}.epub`, series: "Robert Langdon", series_index,
});

test("series entries sort by index ascending with unnumbered last and ties in original order", () => {
  const entries = [
    seriesBook("half", "Half", 2.5),
    seriesBook("none-a", "None A", null),
    seriesBook("two-a", "Two A", 2),
    seriesBook("three", "Three", 3),
    seriesBook("one", "One", 1),
    seriesBook("two-b", "Two B", 2),
    seriesBook("none-b", "None B", undefined),
  ];
  const original = [...entries];
  expect(sortSeriesEntries(entries).map((e) => e.id)).toEqual([
    "one", "two-a", "two-b", "half", "three", "none-a", "none-b",
  ]);
  expect(entries).toEqual(original);
  expect(sortSeriesEntries([])).toEqual([]);
});
