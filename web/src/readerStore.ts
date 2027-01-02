// What Read mode and the shell remember in this browser: the mode, the chat panel, the text settings and, per book, the
// last chapter and scroll position. Storage can be unavailable (private mode): everything then just starts afresh.

export type Mode = "explore" | "read";
export type FontFamily = "serif" | "sans" | "literata" | "charis-sil" | "source-serif" | "lora" | "lexend";
export type Width = "narrow" | "medium" | "wide";
export type ReadMode = "scroll" | "pages";
export type LineHeight = "tight" | "relaxed" | "loose";
export type ReaderAlign = "left" | "justify";
// turnAnim: the page-turn animation; unset, it is on for a touch screen and off otherwise.
export interface TextSettings { size: number; family: FontFamily; width: Width; mode: ReadMode; spread: boolean; lineHeight: LineHeight; align: ReaderAlign; turnAnim?: boolean }
export const FONT_FAMILIES: readonly FontFamily[] = ["serif", "sans", "literata", "charis-sil", "source-serif", "lora", "lexend"];
// Varak's "Okuma İçin Önerilenler" list, minus Charter (it has no Turkish ğ/ş/İ glyphs).
export const RECOMMENDED_FONTS: readonly FontFamily[] = ["literata", "charis-sil", "source-serif", "lora", "lexend"];
export const FONT_STACKS: Record<FontFamily, string> = {
  serif: "Newsreader, Georgia, serif",
  sans: '"Public Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
  literata: '"Literata", Newsreader, Georgia, serif',
  "charis-sil": '"Charis SIL", Newsreader, Georgia, serif',
  "source-serif": '"Source Serif 4", Newsreader, Georgia, serif',
  lora: '"Lora", Newsreader, Georgia, serif',
  lexend: '"Lexend", "Public Sans", system-ui, sans-serif',
};
export const fontStack = (family: FontFamily): string => FONT_STACKS[family] ?? FONT_STACKS.serif;
export const LINE_HEIGHTS: Record<LineHeight, number> = { tight: 1.55, relaxed: 1.75, loose: 2.05 };
export const isFontFamily = (v: unknown): v is FontFamily => typeof v === "string" && (FONT_FAMILIES as readonly string[]).includes(v);
// `synced`: the sync server's own timestamp of the place it last had from this browser (a push) or that was answered
// about (a pull); remote places are compared with that, never with this browser's clock.
export interface BookPlace { seq: number; scroll: number; at?: number; synced?: number }

export const MODE_KEY = "lore.mode";
export const CHAT_KEY = "lore.chatOpen";
export const CHAT_READ_KEY = "lore.chatOpen.read";
export const TEXT_KEY = "lore.reader.text";
export const PLACE_KEY = "lore.reader.places";
export const LAST_BOOK_KEY = "lore.reader.book";
export const SIZE_MIN = 14;
export const SIZE_MAX = 28;
export const DEFAULT_TEXT: TextSettings = { size: 18, family: "serif", width: "medium", mode: "pages", spread: false, lineHeight: "relaxed", align: "justify" };

const get = (key: string): string | null => { try { return localStorage.getItem(key); } catch { return null; } };
const set = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* not saved */ } };

/** The remembered mode; null when the reader never chose one. */
export const loadMode = (): Mode | null => { const v = get(MODE_KEY); return v === "read" || v === "explore" ? v : null; };
export const saveMode = (m: Mode) => set(MODE_KEY, m);

/** The chat panel: the saved choice, else open on a wide screen and closed on a narrow one (where it is an overlay). */
export function loadChatOpen(wide: boolean): boolean {
  const v = get(CHAT_KEY);
  return v === "1" ? true : v === "0" ? false : wide;
}
export const saveChatOpen = (open: boolean) => set(CHAT_KEY, open ? "1" : "0");
/** In Read mode the chat is out of the way until it is asked for: closed unless the reader left it open there. */
export const loadReadChat = (): boolean => get(CHAT_READ_KEY) === "1";
export const saveReadChat = (open: boolean) => set(CHAT_READ_KEY, open ? "1" : "0");

/** Whether the progress of a book being set up shows in full under the page (or as a small chip). */
export const PROGRESS_KEY = "lore.reader.progress";
export const loadProgressOpen = (): boolean => get(PROGRESS_KEY) !== "0";
export const saveProgressOpen = (open: boolean) => set(PROGRESS_KEY, open ? "1" : "0");

export function loadText(): TextSettings {
  try {
    const raw = JSON.parse(get(TEXT_KEY) ?? "null");
    if (!raw || typeof raw !== "object") return DEFAULT_TEXT;
    const size = Number(raw.size);
    const mode: ReadMode = raw.mode === "scroll" ? "scroll" : "pages";
    return {
      size: Number.isFinite(size) ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, size)) : DEFAULT_TEXT.size,
      family: isFontFamily(raw.family) ? raw.family : "serif",
      width: raw.width === "narrow" || raw.width === "wide" ? raw.width : "medium",
      mode,
      spread: raw.spread === true,
      lineHeight: raw.lineHeight === "tight" || raw.lineHeight === "loose" ? raw.lineHeight : "relaxed",
      // Older saves had no alignment: Pages was justified and Scroll was left-aligned.
      align: raw.align === "left" || raw.align === "justify" ? raw.align : (mode === "pages" ? "justify" : "left"),
      ...(typeof raw.turnAnim === "boolean" ? { turnAnim: raw.turnAnim } : {}),
    };
  } catch { return DEFAULT_TEXT; }
}
// How much of the ideal page (pageCount's estimate) real text fills; measured in Pages, then used by Scroll too.
const FILL_KEY = "lore.reader.fill";
export const FILL_DEFAULT = 0.6;
export const loadFill = (): number => { const v = Number(get(FILL_KEY)); return v >= 0.3 && v <= 1.2 ? v : FILL_DEFAULT; };
export const saveFill = (fill: number) => set(FILL_KEY, String(fill));
export const saveText = (t: TextSettings) => set(TEXT_KEY, JSON.stringify(t));

const places = (): Record<string, BookPlace> => {
  try { const p = JSON.parse(get(PLACE_KEY) ?? "{}"); return p && typeof p === "object" ? p : {}; } catch { return {}; }
};
export const loadPlace = (bookId: string): BookPlace | null => {
  const p = places()[bookId];
  // `scroll`: how far through the chapter (0 to 1).
  return p && Number.isFinite(p.seq) ? { seq: p.seq, scroll: Number.isFinite(p.scroll) && p.scroll >= 0 && p.scroll <= 1 ? p.scroll : 0, at: Number.isFinite(p.at) ? p.at : undefined,
    synced: Number.isFinite(p.synced) ? p.synced : undefined } : null;
};
export function savePlace(bookId: string, place: BookPlace) {
  const synced = place.synced ?? places()[bookId]?.synced;
  set(PLACE_KEY, JSON.stringify({ ...places(), [bookId]: { ...place, ...(synced !== undefined ? { synced } : {}), at: Math.floor(Date.now() / 1000) } }));
  set(LAST_BOOK_KEY, bookId);
}
/** Remember the sync server's timestamp for this book's place (kept when the place is saved again). */
export function saveSynced(bookId: string, synced: number) {
  const p = places()[bookId];
  if (p) set(PLACE_KEY, JSON.stringify({ ...places(), [bookId]: { ...p, synced } }));
}
export const loadLastBook = () => get(LAST_BOOK_KEY);
