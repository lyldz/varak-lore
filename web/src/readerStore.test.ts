import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_TEXT, FONT_FAMILIES, FONT_STACKS, fontStack, isFontFamily, LINE_HEIGHTS, loadText, RECOMMENDED_FONTS,
  saveText, SIZE_MAX, SIZE_MIN, TEXT_KEY, type FontFamily,
} from "./readerStore";

beforeEach(() => localStorage.clear());

describe("reader font mapping", () => {
  it("maps every family to a stack and falls back to serif for an unknown one", () => {
    for (const family of FONT_FAMILIES) {
      expect(FONT_STACKS[family]).toBeTruthy();
      expect(fontStack(family)).toBe(FONT_STACKS[family]);
    }
    expect(fontStack("serif")).toContain("Newsreader");
    expect(fontStack("sans")).toContain("Public Sans");
    expect(fontStack("unknown" as FontFamily)).toBe(FONT_STACKS.serif);
  });

  it("offers Varak's recommended fonts as local stacks with Turkish-capable fallbacks", () => {
    expect([...RECOMMENDED_FONTS]).toEqual(["literata", "charis-sil", "source-serif", "lora", "lexend"]);
    expect(fontStack("literata")).toBe('"Literata", Newsreader, Georgia, serif');
    expect(fontStack("charis-sil")).toBe('"Charis SIL", Newsreader, Georgia, serif');
    expect(fontStack("source-serif")).toBe('"Source Serif 4", Newsreader, Georgia, serif');
    expect(fontStack("lora")).toBe('"Lora", Newsreader, Georgia, serif');
    expect(fontStack("lexend")).toBe('"Lexend", "Public Sans", system-ui, sans-serif');
    for (const family of RECOMMENDED_FONTS) expect(FONT_FAMILIES).toContain(family);
  });

  it("validates font family names", () => {
    for (const family of FONT_FAMILIES) expect(isFontFamily(family)).toBe(true);
    expect(isFontFamily("charter")).toBe(false);
    expect(isFontFamily("")).toBe(false);
    expect(isFontFamily(null)).toBe(false);
  });

  it("defines increasing line heights", () => {
    expect(LINE_HEIGHTS.tight).toBeLessThan(LINE_HEIGHTS.relaxed);
    expect(LINE_HEIGHTS.relaxed).toBeLessThan(LINE_HEIGHTS.loose);
  });
});

describe("reader text settings storage", () => {
  it("starts with the existing defaults plus relaxed line height and justified Pages", () => {
    expect(loadText()).toEqual(DEFAULT_TEXT);
    expect(DEFAULT_TEXT).toEqual({ size: 18, family: "serif", width: "medium", mode: "pages", spread: false, lineHeight: "relaxed", align: "justify" });
  });

  it("migrates a legacy serif/Pages save to the new fields", () => {
    localStorage.setItem(TEXT_KEY, JSON.stringify({ size: 22, family: "serif", width: "narrow", mode: "pages", spread: true }));
    expect(loadText()).toEqual({ size: 22, family: "serif", width: "narrow", mode: "pages", spread: true, lineHeight: "relaxed", align: "justify" });
  });

  it("migrates a legacy sans/Scroll save, keeping left alignment as Scroll had", () => {
    localStorage.setItem(TEXT_KEY, JSON.stringify({ size: 16, family: "sans", width: "wide", mode: "scroll", spread: false }));
    expect(loadText()).toEqual({ size: 16, family: "sans", width: "wide", mode: "scroll", spread: false, lineHeight: "relaxed", align: "left" });
  });

  it("round-trips the new font, line-height, alignment and page-turn choices", () => {
    saveText({ ...DEFAULT_TEXT, family: "source-serif", lineHeight: "tight", align: "left", mode: "pages", turnAnim: true });
    expect(loadText()).toEqual({ ...DEFAULT_TEXT, family: "source-serif", lineHeight: "tight", align: "left", mode: "pages", turnAnim: true });
    expect(JSON.parse(localStorage.getItem(TEXT_KEY)!)).toMatchObject({ family: "source-serif", lineHeight: "tight", align: "left" });
  });

  it("falls back on unknown values and clamps the size", () => {
    localStorage.setItem(TEXT_KEY, JSON.stringify({ size: 99, family: "charter", width: "huge", mode: "scroll", lineHeight: "huge", align: "center" }));
    expect(loadText()).toEqual({ ...DEFAULT_TEXT, size: SIZE_MAX, mode: "scroll", align: "left" });
    localStorage.setItem(TEXT_KEY, JSON.stringify({ size: 1 }));
    expect(loadText().size).toBe(SIZE_MIN);
    localStorage.setItem(TEXT_KEY, "{not json");
    expect(loadText()).toEqual(DEFAULT_TEXT);
  });

  it("honours an explicit alignment even when it differs from the mode default", () => {
    localStorage.setItem(TEXT_KEY, JSON.stringify({ mode: "pages", align: "left" }));
    expect(loadText().align).toBe("left");
    localStorage.setItem(TEXT_KEY, JSON.stringify({ mode: "scroll", align: "justify" }));
    expect(loadText().align).toBe("justify");
  });
});
