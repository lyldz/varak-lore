import type { Book, OpdsEntry, World } from "./types";
import { foldTr, isInLibrary, isSeriesEntry, libraryTitleKeys, matchSeries } from "./opds";

const nav = (title: string, href: string): OpdsEntry => ({ id: href, title, authors: [], kind: "nav", href, download: null });

test("Turkish-normalized fold compares case, accents and punctuation", () => {
  expect(foldTr("ŞİFRE")).toBe("sifre");
  expect(foldTr("Sırların Sırrı")).toBe("sirlarin sirri");
  expect(foldTr("  Robert – LANGDON ")).toBe("robert langdon");
  expect(foldTr("Gizli Öğreti")).toBe(foldTr("GİZLİ ÖĞRETİ"));
  expect(foldTr("Işık")).toBe(foldTr("ISIK"));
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

test("library keys include the shelf and every world's books", () => {
  const shelf = [{ id: "b1", title: "Da Vinci Şifresi" } as Book];
  const worlds = [{ id: 1, name: "Langdon", books: [{ id: "b2", title: "Melekler ve Şeytanlar", series: null, series_index: null }] }] as World[];
  const keys = libraryTitleKeys(shelf, worlds);
  expect(isInLibrary("DA VİNCİ ŞİFRESİ", keys)).toBe(true);
  expect(isInLibrary("Melekler ve Şeytanlar", keys)).toBe(true);
  expect(isInLibrary("Cehennem", keys)).toBe(false);
});
