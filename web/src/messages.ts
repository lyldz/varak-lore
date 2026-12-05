import type { ApiError, Depth, StepName } from "./types";

// `settings`: a Settings tab that fixes it (a link to `#settings/<tab>` is shown under the message).
export interface Msg { text: string; retry?: boolean; command?: string; settings?: "providers" | "usage" }
export const OLLAMA_START = "CUDA_VISIBLE_DEVICES=-1 OLLAMA_VULKAN=0 ~/.local/ollama/bin/ollama serve";

export const STEP_LABEL: Record<StepName, string> = {
  split: "Soru parçalara ayrılıyor", seeds: "Başlangıç varlıkları bulunuyor", search: "Bilgi ağı taranıyor",
  rank: "Pasajlar sıralanıyor", write: "Cevap yazılıyor", compose: "Cevap düzenleniyor", check: "İddialar pasajlarla doğrulanıyor",
};

export const STAGE_LABEL: Record<string, string> = {
  chunk: "Pasajlara ayrılıyor", extract: "Pasajlar okunuyor", load: "Bilgi ağı kuruluyor",
  remove: "Ağdan çıkarılıyor", reassign: "Dünya değiştiriliyor",
  disambiguate: "Aynı isimler birleştiriliyor", beats: "Olay akışı çıkarılıyor", codex: "Varlık profilleri yazılıyor", ready: "Tamamlanıyor",
};

// Deep answers: the Deep dive toggle, the sectioned answer and its steps.
export const DEEP = {
  toggleLabel: "Derin analiz",
  options: { auto: "Otomatik", deep: "Açık", focused: "Kapalı" } as Record<Depth, string>,
  toggleHint: {
    auto: "LORE sorunun uzun, bölümlü bir cevap gerektirip gerektirmediğine kendisi karar verir.",
    deep: "Her soru için uzun ve bölümlü bir analiz hazırlanır.",
    focused: "Her soru için kısa ve öz bir cevap verilir.",
  } as Record<Depth, string>,
  costNote: "Derin bir analiz yapay zeka sağlayıcından birkaç düzine istek harcayabilir.",
  contents: "İçindekiler",
  writing: "Yazılıyor…",
  claimsOnly: "Doğrulanan gerçekler gösteriliyor; yazılan bölüm doğrulamadan geçemedi.",
  shortAnswer: "Kısa cevap",
  unwritten: (n: number) => `${n} bölüm yazılamadı`,
  skipped: { budget: "Yazılmadı: tek cevap için istek sınırına ulaşıldı.",
    reserve: "Yazılmadı: bugünkü kalan hak diğer sorular için ayrıldı.",
    stopped: "Yazılmadı: cevabı durdurdun." },
  requests: "Kullanılan istek",
  requestCount: (n: number) => `${n} istek`,
};

export const STEPS_DEEP = {
  plan: "Bölümler planlanıyor",
  // A recap: the story's span gathered in order (its chapters and story beats) before its sections are written.
  recap: "Hikâye sırayla toplanıyor",
  // A story-map answer: every story beat the reader has read, read once, before its sections are planned.
  storymap: "Hikâyenin okunan kısmı inceleniyor",
  section: (n: number, heading: string | null) => heading ? `Bölüm ${n}: ${heading}` : `Bölüm ${n}`,
  group: (question: string) => question,
  summary: (parts: number, sections: number, seconds: number) =>
    ["Nasıl bulundu", `${parts} parça`,
      ...(sections > 0 ? [`${sections} bölüm`] : []), `${seconds} sn`].join(" \u00b7 "),
  splitLabel: "Soru şu parçalara ayrıldı",
  split: (parts: number) => `Soru ayrıldı \u00b7 ${parts} parça`,
  lensLabel: "incelenen açı:",
  failed: "yazılamadı",
  skipped: "yazılmadı",
  lensDetail: (entities: number, relationships: number) =>
    `${entities} varlık \u00b7 ${relationships} ilişki`,
  partsLabel: "Sorunun parçaları",
};

// "A, B ve C".
const listOf = (items: string[]) =>
  items.length <= 2 ? items.join(" ve ") : `${items.slice(0, -1).join(", ")} ve ${items[items.length - 1]}`;

export const PROCESSING = {
  readyEmptyServer: "The books that are ready don't contain enough to answer that.",
  readyEmpty: "Hazır olan kitaplarda bunu cevaplamaya yetecek bilgi yok.",
  partsRead: (done: number, total: number) => `${done.toLocaleString("tr-TR")} / ${total.toLocaleString("tr-TR")} parça okundu`,
  stageCount: (label: string, done: number, total: number) =>
    `${label}, ${done.toLocaleString("tr-TR")} / ${total.toLocaleString("tr-TR")}`,
  stillBeing: (progress: string | null) =>
    `hâlâ işleniyor${progress ? ` (${progress})` : ""}, bu yüzden henüz aranamıyor.`,
  notStarted: "henüz işlenmediği için aranamıyor.",
  running: "Şu an işleniyor.",
  resumesAfter: (time: string, left: string) => `LORE ${time} sonrasında (${left} içinde) otomatik devam edecek.`,
  resumingSoon: "LORE birazdan devam edecek.",
  pausedKey: "Ayarlar'da yapay zeka API anahtarı düzeltilene kadar duraklatıldı.",
  failed: "İşleme hata ile durdu: Kütüphane'den Tekrar Dene'ye bas.",
  paused: "Duraklatıldı: Kütüphane'den Devam Et'e bas.",
  askAgain: (_n: number) => "Hazır olunca tekrar sorabilirsin.",
  leftOut: "hâlâ işlendiği için bu cevapta yer almadı.",
  noteLabel: "Hâlâ işlenen kitaplar",
  askOne: (progress: string | null) =>
    `hâlâ işleniyor; tamamlanınca bu kitap hakkında soru sorabileceksin${progress ? ` (${progress})` : ""}.`,
  askOneNotStarted: "henüz işlenmedi; işlenince soru sorabileceksin.",
  askMany: (n: number) => `${n} kitap hâlâ işleniyor; tamamlanınca haklarında soru sorabileceksin:`,
  askCount: (done: number, total: number) => `${done.toLocaleString("tr-TR")}/${total.toLocaleString("tr-TR")}`,
};

export const POSITION = {
  label: "Okuma ilerlemesi",
  heading: (world: string) => `İlerlemen \u00b7 ${world}`,
  allWorlds: "Tüm dünyalar",
  states: { finished: "Bitti", reading: "Okunuyor", not_started: "Başlanmadı" } as Record<"finished" | "reading" | "not_started", string>,
  seriesTag: (series: string, index: number, sameAsWorld: boolean) => (sameAsWorld ? `Kitap ${index}` : `${series} · kitap ${index}`),
  chapterLabel: "Bölüm",
  chapterLabelFor: (title: string) => `${title} kitabında geldiğin bölüm`,
  chapterOption: (n: number, heading?: string | null) => (n === 0 ? "1. bölümden önce" : heading ? `${n} \u00b7 ${heading}` : `${n}`),
  forced: "Seride şu an okuduğun kitaptan daha ileride.",
  filled: (parts: { title: string; state: "finished" | "reading" | "not_started" }[]) => {
    const by = (s: "finished" | "not_started") => parts.filter((p) => p.state === s).map((p) => p.title);
    const said = [by("finished").length ? `${listOf(by("finished"))} bitti` : "",
      by("not_started").length ? `${listOf(by("not_started"))} başlanmadı` : ""].filter(Boolean);
    return `Seri sırasına göre ayrıca işaretlendi: ${said.join("; ")}.`;
  },
  lead: "LORE yalnızca okuduğun yere kadar olan metni kullanır.",
  stopAt: (places: { chapter: number; title: string }[]) =>
    `Cevaplar, grafik ve profiller şurada durur: ${listOf(places.map((p) => (p.chapter === 0 ? `${p.title} (başlangıç)` : `${p.title} (${p.chapter}. bölüm)`)))}.`,
  leaveOut: (titles: string[]) => `Cevaplar, grafik ve profiller bunları dışarıda bırakır: ${listOf(titles)}.`,
  usesAll: "LORE bu kitapların tamamını kullanıyor.",
  usesNone: "Bir kitaba başlayana kadar hiçbir metin kullanılmaz.",
  chapterBadge: (n: number, title: string) => (n === 0 ? `Başlangıç \u00b7 ${title}` : `Böl. ${n} \u00b7 ${title}`),
  more: (k: number) => `+${k}`,
  allRead: "Hepsi okundu",
  someRead: (finished: number, total: number) => `${finished} / ${total} okundu`,
  buttonLabel: (summary: string) => `Okuma ilerlemesi: ${summary}`,
  spoilerToggle: "Bu soru için spoiler'ları göster",
  ahead: "Kitapta bu sorunun cevabının geçtiği yere henüz gelmedin. Yine de görmek için “Bu soru için spoiler'ları göster” kutusunu işaretle.",
  spoilerOn: "Bu soru tüm kitabı (okuma ilerlemenin ötesini) kullanır. Sonrasında tekrar kaldığın yere döner.",
  noteLabel: "Okuma konumu notu",
  summaryHidden: "Özet tüm hikâyeyi kapsadığı için okuma konumu açıkken gizlendi. Aşağıda yalnızca okuduğun kısımdan bilgiler yer alıyor.",
  loading: "Yükleniyor\u2026",
  failed: "İlerlemen kaydedilemedi.",
  loadFailed: "İlerlemen yüklenemedi.",
  noBooks: "Bu dünyada henüz kitap yok.",
};

export const WORLDS = {
  selectLabel: "Dünya", all: "Tüm dünyalar",
  legendLabel: "Dünyalar",
  nodeLabel: (name: string, world: string) => `${name} \u00b7 ${world}`,
  newWorld: "Yeni dünya\u2026", newWorldName: "Yeni dünya adı",
  addWorldLabel: "Bu kitabın dünyası",
  addWorldHint: "Aynı dünyadaki kitaplar karakter ve mekânları paylaşır; farklı dünyalar birbirine karışmaz.",

  noBooksInWorld: "Bu dünyada henüz kitap yok.",
  ungrouped: "Dünyasız",
  series: (names: string[]) => `Seri: ${names.join(", ")}`,
  groupLabel: (name: string) => `Dünya: ${name}`,
  moveOpen: "Başka dünyaya taşı\u2026",
  moveOpenLabel: (title: string) => `${title} kitabını başka dünyaya taşı`,
  moveTargetLabel: (title: string) => `${title} kitabının taşınacağı dünya`,
  moveConfirm: (title: string, world: string, isNew: boolean) =>
    `“${title}” kitabı ${isNew ? "yeni oluşturulan " : ""}“${world}” dünyasına taşınsın mı? Kayıtlı okuma verisi kullanıldığı için yeni API isteği harcanmaz.`,
  moveConfirmButton: "Taşımayı onayla", moveCancel: "İptal",
  moveSame: "Bu kitap zaten bu dünyada.",
  moveFailed: "Taşıma başlatılamadı.",
  rename: "Yeniden adlandır", renameLabel: (name: string) => `${name} dünyasını yeniden adlandır`,
  renameInput: (name: string) => `${name} için yeni ad`,
  save: "Kaydet", cancel: "İptal",
  delete: "Sil", deleteLabel: (name: string) => `${name} dünyasını sil`,
  deleteConfirm: (name: string) => `Boş olan “${name}” dünyası silinsin mi?`,
  deleteConfirmButton: "Dünyayı sil", deleteFailed: "Dünya silinemedi.",
  changeFailed: "Değişiklik kaydedilemedi.",
};

function duration(seconds: number | null): string {
  if (seconds == null) return "birkaç dakika";
  if (seconds < 60) return "1 dakikadan az";
  const min = seconds / 60;
  if (min < 10) return `~${Math.max(1, Math.round(min))} dk`;
  if (min < 55) return `~${Math.round(min / 5) * 5} dk`;
  const h = Math.round((seconds / 3600) * 2) / 2;
  return `~${h % 1 ? h.toFixed(1) : h.toFixed(0)} sa`;
}

export const LIBRARY = {
  open: "Kitaplar", manage: "Kütüphaneyi yönet\u2026", title: "Kütüphane", close: "Kapat", loading: "Kütüphane yükleniyor…", empty: "Henüz kitap yok.",
  unreachable: "LORE sunucusuna ulaşılamıyor. Servisin çalıştığını kontrol et.",
  ready: "Hazır", paused: "Duraklatıldı", failed: "Hata", unprocessed: "Henüz işlenmedi",
  stage: (stage: string) => STAGE_LABEL[stage] ?? stage,
  stageOn: (stage: string, provider: string) => `${STAGE_LABEL[stage] ?? stage} · ${provider}`,
  progress: (done: number, total: number) => `${done.toLocaleString("tr-TR")} / ${total.toLocaleString("tr-TR")}`,
  slowStep: "Bu adım CPU üzerinde biraz zaman alabilir.",
  stepOf: (step: number, of: number, label: string, left: string | null) =>
    `Adım ${step}/${of} \u00b7 ${label}${left ? ` \u00b7 ${left}` : ""}`,
  stepsLabel: "Tüm adımlar",
  stepDone: "tamam",
  stepSkipped: "atlandı",
  stepCount: (done: number, total: number) => `${done.toLocaleString("tr-TR")} / ${total.toLocaleString("tr-TR")}`,
  duration,
  left: (seconds: number | null, unknown: boolean) =>
    seconds == null ? null : `${duration(seconds)} kaldı${unknown ? " (+ birkaç dk)" : ""}`,
  progressLabel: (stage: string) => `${STAGE_LABEL[stage] ?? stage} ilerlemesi`,
  continuesAfter: (time: string, left: string) => `${time} sonrasında (${left} içinde) devam eder`,
  resumesAfter: (time: string, left: string) =>
    `LORE ${time} sonrasında (${left} içinde) otomatik devam edecek.`,
  resumesSoon: (left: string) => `LORE ${left} içinde otomatik devam edecek; hemen denemek için Devam Et'e basabilirsin.`,
  inHM: (mins: number) => `${Math.floor(mins / 60)} sa ${mins % 60} dk`,
  freeTier: (work: string | null, runsOutAt: number | null, finish: string) =>
    `${work ? `Yaklaşık ${work.replace(/^~/, "")} sürer. ` : ""}Ücretsiz Gemini günlük limiti `
    + `${runsOutAt !== null ? `yaklaşık ${runsOutAt.toLocaleString("tr-TR")}. parçada` : "bitmeden"} dolabilir; `
    + `tahmini bitiş: ${finish}. LORE otomatik devam eder.`,
  finishTomorrowAt: (time: string) => `yarın ${time} civarı`,
  finishTomorrow: (part: "morning" | "afternoon" | "evening") => `yarın ${{ morning: "sabah", afternoon: "öğleden sonra", evening: "akşam" }[part]}`,
  finishToday: (time: string) => `bugün ${time} civarı`,
  finishInDays: (days: number) => `yaklaşık ${days} gün içinde`,
  roughGuess: " (tahmini)",
  sampleLead: "Nereden başlayacağını bilmiyor musun? Hemen keşfetmek için örnek kitap ekleyebilirsin.",
  addSample: "Örnek kitap ekle", addingSample: "Ekleniyor\u2026",
  sampleFailed: "Örnek kitap eklenemedi.",
  sampleTag: "Örnek",
  sampleTagHint: "LORE'un keşfetmen için eklediği örnek kitap.",
  gutenbergSource: "Kaynak: Project Gutenberg",
  gutenbergSourceLabel: (title: string) => `Project Gutenberg'de “${title}” (yeni sekmede açılır)`,
  sampleNotice: (title: string) => `Hemen deneyebilmen için ${title} kitabını ekledik: soru sorabilir veya grafiğe tıklayabilirsin.`,
  sampleNoticeAdd: "Kendi kitaplarını istediğin zaman + Kitap ekle ile yükleyebilirsin.",
  sampleNoticeLabel: "Örnek kitap",
  sampleNoticeAddButton: "Kitap ekle",
  sampleNoticeDismiss: "Anladım",
  continue: "Devam Et", retry: "Tekrar Dene", process: "İşle",
  action: (verb: string, title: string) => `${title}: ${verb}`,
  pausedDefault: "Günlük istek hakkı yenilenene kadar duraklatıldı.",
  pausedKey: "Duraklatıldı: yapay zeka API anahtarını kontrol et.",
  failedDefault: "İşleme başarısız oldu.",
  startFailed: "İşleme başlatılamadı.",
  deleteBook: "Kitabı sil",
  deleteBookLabel: (title: string) => `${title} kitabını sil`,
  deleteBookConfirm: (title: string) =>
    `“${title}” silinsin mi? Bu işlem geri alınamaz; geri getirmek için kitabı yeniden yükleyip işlemen gerekir.`,
  deleteBookConfirmButton: "Kitabı sil", deleteBookCancel: "İptal", deletingBook: "Siliniyor\u2026",
  deleteBookBusy: "İşlenmekte olan kitap silinemez.",
  deleteBookFailed: "Kitap silinemedi.",
  gemini: (used: number, limit: number, reserve: number, internals: boolean) =>
    `Bugünkü ${internals ? "Gemini istekleri" : "soru hakkı"}: ${used} / ${limit} kullanıldı \u00b7 ${reserve} tanesi soru-cevap için ayrıldı`,
  metered: (provider: string, tokens: number | null, usd: number | null, cap: number | null) =>
    tokens == null ? `${provider} \u00b7 kendi hesabından faturalandırılır`
      : `${provider} \u00b7 bugün: ${tokens.toLocaleString("tr-TR")} token`
        + (usd != null ? ` (yaklaşık $${usd > 0 && usd < 0.01 ? "0.01" : usd.toFixed(2)})` : "")
        + (cap ? ` \u00b7 günlük sınır ${cap.toLocaleString("tr-TR")}` : ""),
};

// A graph link's label (graphView.ts): each relationship with its count, the rest as "+k", and both directions.
export const EDGE_LABEL = {
  one: (name: string, n: number) => (n > 1 ? `${name} ×${n}` : name),
  top: (named: string, rest: number) => named + (rest > 0 ? ` +${rest}` : ""),
  mutual: (name: string, there: number, back: number) => `${name} ×${there} · ×${back}`,
  ways: (there: string, back: string) => `${there} / ${back}`,
};

export const UI = {
  askPlaceholder: "Kitapların hakkında soru sor…",
  ask: "Sor",
  stop: "Durdur",
  stopHint: "Cevabı durdur (Esc)",
  showAnswer: "Cevabı göster",
  showAnswerHint: "Cevap hazır: tamamını göster (Esc)",
  stopped: "Durduruldu",
  stoppedNote: "Bu cevabı durdurdun. Devam etmek için tekrar sor.",
  noBooks: "Grafiğini görmek için en az bir kitap seç.",
  refusal: "Kitaplarda bunu cevaplamaya yetecek bilgi yok. Grafik LORE'un baktığı yerleri gösterir.",
  evidence: (n: number) => `Kanıt (${n} iddia)`,
  unanswered: "Bulunan pasajlar şunları cevaplamıyor:",
  readingNote: "Alıntılanan gerçeklerden çıkarılan bir yorum; kitapta doğrudan yazan bir ifade değil.",
  counterNote: "Alıntılanan gerçeklerden çıkarılan karşı görüş: bir yorum, doğrudan kitap ifadesi değil.",
  limitNote: "Bulunan pasajların netleştiremediği kısım.",
  kindLabel: { reading: "LORE'un yorumu", counter: "Diğer bakış açısı", limit: "Kitapların açık bıraktığı" },
  proseFallback: "Doğrulanan gerçekler gösteriliyor; yazılı cevap doğrulamadan geçemedi.",
  partial: (parts: string[]) => `Kitaplarda bulunamadı: ${parts.join("; ")}`,
  showingEdges: (shown: number, total: number) => `${total} ilişkiden ${shown} tanesi gösteriliyor`,
  graphIdle: "Kanıt grafiği",
  overviewStage: "Kütüphane özeti · en çok bağlantılı karakterler, mekânlar ve gruplar",
  overviewHint: "LORE'un taradığı grafik bölümünü görmek için bir soru sor.",
  emptyIntro: "Kitapların hakkında bir soru sor. LORE metinden alıntılarla cevaplar ve taradığı ilişki grafiğini gösterir.",
  examplesLabel: "Şunlardan birini dene",
  legendStart: "Başlangıç varlığı",
  legendPart: (n: number) => `Parça ${n}`,
  legendKinds: [["--k-character", "Karakter"], ["--k-place", "Mekân"], ["--k-faction", "Grup"], ["--k-object", "Nesne"],
    ["--k-concept", "Kavram"], ["--k-event", "Olay"], ["--k-other", "Diğer"]] as const,
  legendCited: "Alıntılı",
  fitGraph: "Ekrana sığdır",
  answeredIn: (seconds: number) => `${seconds.toFixed(1)} sn içinde cevaplandı · alıntılı ilişkiler vurgulu`,
  ingestHint: "LORE'un çalıştığı makinede terminalde çalıştır:",
  ingestWorldNote: "Komut yeni bir dünya oluşturmadan önce onay ister.",
  mcpNotRunning: "HTTP sunucusu çalışmıyor",
  mcpRunning: "HTTP sunucusu çalışıyor",
  wrongFileType: (name: string) => `${name} bir EPUB veya PDF değil. .epub veya .pdf dosyası seç.`,
};

// Adding a book in the browser (AddBookDialog, web/src/upload.ts).
// How to get a Gemini key: a collapsed guide wherever a Gemini key is asked for (onboarding, Settings, self-host admin).
export const GEMINI_GUIDE = {
  toggle: "How do I get a free Gemini key?",
  url: "https://aistudio.google.com/apikey",
  stepsLabel: "Getting a Gemini key",
  open: "Open Google AI Studio\u2019s API keys page",
  openRest: " and sign in with any Google account.",
  newTab: "(opens in a new tab)",
  create: "Click Create API key. If it asks, choose Create API key in new project.",
  copy: "Copy the key (it starts with AIza).",
  paste: "Paste it here and save.",
  reassure: "The free tier needs no credit card. Your key is stored encrypted, and LORE only ever shows its last four"
    + " characters. The free tier allows about 1,000 requests a day, enough to process roughly a novel a day; LORE pauses"
    + " and continues on its own.",
  // A pasted value that doesn't look like one; a hint only, never a block.
  notAGeminiKey: "That doesn\u2019t look like a Gemini key: they start with \u201cAIza\u201d. Check you copied the whole key.",
};

/** The hint for a pasted value that doesn't look like a Gemini key, or null. */
export const geminiKeyHint = (value: string): string | null =>
  value.trim() !== "" && !value.trim().startsWith("AIza") ? GEMINI_GUIDE.notAGeminiKey : null;

export const UPLOAD = {
  title: "Kitap ekle",
  drop: "EPUB veya PDF dosyasını buraya bırak", dropOr: "veya dosya seçmek için dokun",
  limits: "EPUB veya PDF, en fazla 50 MB. Yalnızca sahip olduğun kitapları ekle.",
  chosen: (name: string, bytes: number) => `${name} \u00b7 ${formatSize(bytes)}`,
  upload: "Yükle", uploading: "Yükleniyor\u2026", checking: "Kitap kontrol ediliyor\u2026",
  cancel: "İptal", close: "Kapat", another: "Başka kitap ekle",
  progressLabel: "Yükleme ilerlemesi",
  progress: (loaded: number, total: number) => `${formatSize(loaded)} / ${formatSize(total)}`,
  intro: "LORE kitabı pasajlara ayırır, ardından karakterleri, mekânları ve ilişkileri çıkarır.",
  started: "İşleme başladı",
  waitingTitle: "Kitap eklendi",
  next: {
    processing: "LORE kitabı şu an okuyor. İlerlemeyi Kütüphane'den izleyebilirsin.",
    queued: "Kitap sıraya alındı ve birazdan başlayacak. İlerlemeyi Kütüphane'den izleyebilirsin.",
    busy: "Başka bir kitap işleniyor. O bitince Kütüphane'den bu kitap için Devam Et'e bas.",
    waiting: (time: string) => `Bugünkü günlük limit doldu. ${time} sonrasında Kütüphane'den devam eder.`,
    waitingCap: (time: string) => `Günlük token sınırına ulaşıldı. ${time} sonrasında Kütüphane'den devam eder.`,
  },
  bigBook: (parts: number, when: string, sample: boolean) =>
    `Bu büyük bir kitap (yaklaşık ${parts.toLocaleString("tr-TR")} parça). Ücretsiz Gemini katmanında tahmini bitiş: ${when};`
    + ` LORE kendisi devam eder${sample ? ", bu sırada örnek kitabı keşfedebilirsin" : ""}.`,
  addedTo: (title: string, world: string | null) => world ? `“${title}” kitabı “${world}” dünyasına eklendi.` : `“${title}” kütüphanene eklendi.`,
  openLibrary: "Kütüphanede aç",
  startFailed: "İşleme başlatılamadı. Kütüphane'den Devam Et'e bas.",
  terminal: "Veya terminalden ekle",
  tooBig: (name: string) => `${name} dosyası 50 MB'dan büyük.`,
};

// The Add book dialog's "Free classics" tab: public-domain books from Project Gutenberg (lore.gutenberg).
export const CLASSICS = {
  tabsLabel: "Kitap kaynağı",
  tabFile: "Dosyan", tabClassics: "Ücretsiz klasikler",
  intro: "Project Gutenberg'den ücretsiz, telifsiz klasikler.",
  searchLabel: "Ücretsiz klasiklerde başlık veya yazar ara",
  searchPlaceholder: "Başlık veya yazar, ör. Frankenstein",
  search: "Ara", searching: "Aranıyor\u2026",
  languageLabel: "Dil", anyLanguage: "Herhangi bir dil",
  worldLabel: "Eklenen kitabın dünyası",
  worldPerBook: "Kitabın adıyla yeni bir dünya",
  results: (n: number) => `${n} kitap bulundu`,
  noResults: "Eşleşen klasik bulunamadı. Daha az kelimeyle dene.",
  preparing: "Klasikler kataloğu hazırlanıyor. 1–2 dakika sonra tekrar dene.",
  unavailable: "Project Gutenberg kataloğuna şu an ulaşılamıyor.",
  failed: "Arama tamamlanamadı. Tekrar dene.",
  add: "Ekle", adding: "Ekleniyor\u2026",
  addLabel: (title: string) => `“${title}” kitabını kütüphanene ekle`,
  fetching: (title: string) => `“${title}” Project Gutenberg'den indiriliyor ve kontrol ediliyor\u2026`,
  received: (received: string, total: string | null) =>
    total ? `${received} / ${total} indirildi` : `${received} indirildi`,
  fetchLabel: "İndirme ilerlemesi",
  checking: "İndirildi. Kitap kontrol ediliyor\u2026",
  source: "Kaynak: Project Gutenberg",
  sourceLabel: (title: string) => `Project Gutenberg'de “${title}” (yeni sekmede açılır)`,
  byline: (authors: string[], language: string) => [authors.join(", "), language].filter(Boolean).join(" \u00b7 "),
  unknownAuthor: "Bilinmeyen yazar",
  note: "LORE kitabı Project Gutenberg'de yayımlandığı hâliyle saklar.",
};

const UPLOAD_ERRORS: Record<string, string> = {
  too_large: "Dosya 50 MB'dan büyük.",
  not_a_book: "Bu dosya okunabilir bir EPUB veya PDF değil. Metin içermeyen taranmış PDF'ler okunamaz.",
  unsafe_file: "Dosya yapısı güvenli görünmediği için reddedildi. Başka bir kopya dene.",
  encrypted: "Bu kitap şifreli veya DRM korumalı. Korumasız bir kopya yükle.",
  too_complex: "Bu kitap güvenli işlemek için çok büyük veya karmaşık.",
  too_many_pages: "Bu PDF'te işlenemeyecek kadar fazla sayfa var.",
  too_many_books: "Kütüphanen dolu. Yeni kitap eklemeden önce bir kitap sil.",
  daily_limit: "Bugünkü kitap ekleme sınırına ulaştın. Yarın tekrar dene.",
  rate_limited: "Kısa sürede çok fazla yükleme yaptın. Biraz bekleyip tekrar dene.",
  already_added: "Bu kitap zaten kütüphanende mevcut.",
  busy: "Başka bir yükleme devam ediyor. Bitmesini bekle.",
  key_required: "Kitap eklemeden önce yapay zeka sağlayıcını bağla.",
  key_invalid: "Yapay zeka sağlayıcın API anahtarını reddetti. Ayarlar'dan yenile.",
  bad_upload: "Yükleme tam ulaşmadı. Tekrar dene.",
  unknown_world: "Bu dünya artık yok. Başka bir dünya seç.",
  invalid_world: "Bu dünya adı kullanılamaz. Başka bir ad dene.",
  unreachable: "LORE sunucusuna ulaşılamıyor. Bağlantını kontrol et.",
  forbidden: "Bu sayfadan yükleme izni yok. Sayfayı yenileyip tekrar dene.",
  unauthorized: "Oturumun sona erdi. Tekrar giriş yap.",
  aborted: "Yükleme iptal edildi.",
  not_in_catalogue: "Bu kitap ücretsiz klasikler kataloğunda yok.",
  not_on_mirror: "Bu kitabın EPUB sürümü bulunamadı.",
  mirror_unavailable: "Project Gutenberg sunucusu yanıt vermedi. Biraz sonra dene.",
  catalogue_preparing: "Katalog hâlâ hazırlanıyor. 1–2 dakika sonra dene.",
};

export function uploadError(error: ApiError): string {
  return UPLOAD_ERRORS[error.code] ?? "Yükleme tamamlanamadı. Tekrar dene.";
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Example questions for the empty chat, filled with the library's most-connected entities (see examples.ts).
export const EXAMPLES = {
  connected: (a: string, b: string) => `${a} ile ${b} arasındaki bağlantı nedir?`,
  about: (a: string) => `${a} hakkında bilgi ver`,
  place: (p: string) => `${p} mekanında neler oluyor?`,
  group: (g: string) => `${g} hikâyede nasıl bir rol oynuyor?`,
};

const pretty = (p: string) => p.toLowerCase().replace(/_/g, " ");
/** The predicate a reader sees: an "uncategorized" edge shows its own extracted verb ("resembles"). */
export const shownPredicate = (predicate: string, raw?: string | null) =>
  predicate === "UNCATEGORIZED" && raw ? raw : predicate;
export const EXPLORE = {
  modeLabel: "Grafik görünümü", modeAnswer: "Bu cevap", modeLibrary: "Kütüphane",
  panelLabel: "Varlık", edgeLabel: "İlişki", close: "Kapat", back: "Geri",
  expand: "Komşuları genişlet", expanding: "Genişletiliyor\u2026", expandFailed: "Komşular yüklenemedi.",
  loading: "Yükleniyor\u2026", failed: "Yüklenemedi.",
  tabsLabel: "Varlık ayrıntıları",
  tabs: { profile: "Profil", timeline: "Kronoloji", relations: "İlişkiler", ask: "Sor" },
  startingEntity: "başlangıç varlığı",
  noProfile: "Bu varlık için henüz profil yok.",
  noProfileHint: "Bunun yerine grafikte bulunan gerçekler gösteriliyor.",
  rawFactsTitle: "Grafikteki gerçekler",
  noFacts: "Bu varlık için kayıtlı gerçek yok.",
  counts: (c: { beats: number; relations: number; chapters: number }) =>
    [`${c.beats} olay`, `${c.relations} bağlantı`, `${c.chapters} bölüm`].join(" \u00b7 "),
  aspect: (name: string) => name.charAt(0).toUpperCase() + name.slice(1).replace(/_/g, " "),
  chip: (book: string, chapter: number) => `${book} böl.${chapter}`,
  chipLabel: (book: string, chapter: number) => `${book}, ${chapter}. bölüm pasajını aç`,
  passageLoading: "Pasaj yükleniyor\u2026", passageFailed: "Pasaj yüklenemedi.",
  passageSource: (title: string | null, chapter: number) => `${title ?? "Kitap"} \u00b7 ${chapter}. bölüm`,
  noBeats: "Bu varlık için kayıtlı olay yok.",
  chapter: (n: number) => `Bölüm ${n}`,
  beatKind: (kind: string) => kind.charAt(0).toUpperCase() + kind.slice(1).replace(/_/g, " "),
  withOthers: "Birlikte",
  openEntity: (name: string) => `${name} profilini aç`,
  noRelations: "Bu varlık için kayıtlı ilişki yok.",
  predicateLabel: (p: { predicate: string; count: number; direction: "out" | "in" }) =>
    `${p.direction === "in" ? "\u2190 " : ""}${pretty(p.predicate)}${p.count > 1 ? ` \u00d7${p.count}` : ""}${p.direction === "out" ? " \u2192" : ""}`,
  chapterSpan: (a: string, b: string) => (a === b ? a : `${a} \u2013 ${b}`),
  showEdge: (a: string, b: string) => `${a} ile ${b} arasındaki bağı göster`,
  askIntro: "Bu varlık hakkında LORE'a sor. Her soru kitaplardan alıntıyla cevaplanır.",
  askCost: "Yapay zeka sağlayıcını kullanır: ücretsiz Gemini hakkından veya ücretli plandan.",
  askCostDeep: "Derin analiz birkaç düzine istek harcayabilir.",
  askBusy: "LORE önceki soruyu hâlâ cevaplıyor.",
  deepDive: (name: string) => `${name} hakkında derin analiz`,
  change: (name: string) => `${name} hikâye boyunca nasıl değişiyor?`,
  role: (name: string) => `${name} nasıl bir rol oynuyor?`,
  relationship: (a: string, b: string) => `${a} ile ${b} arasındaki ilişki nasıl gelişiyor?`,
  edgeBetween: (a: string, b: string) => `${a} ve ${b}`,
  noEdges: "Bu ikisi arasında kayıtlı ilişki yok.",
  edgeStatement: (subject: string, predicate: string, object: string, raw?: string | null) =>
    `${subject} ${pretty(shownPredicate(predicate, raw))} ${object}`,
  searchLabel: "Varlık ara", searchPlaceholder: "Varlık ara\u2026", searchResults: "Eşleşen varlıklar",
  noMatches: "Eşleşen varlık bulunamadı.", searching: "Aranıyor\u2026",
  matchedAlias: (alias: string) => `diğer adı: ${alias}`,
  connect: "Bağ bul\u2026", connectLabel: "Bu varlığı başkasıyla bağla", connectPick: "İkinci varlığı ara",
  connectCancel: "İptal", connecting: "Bağlantı aranıyor\u2026",
  pathTitle: (from: string, to: string) => `${from} → ${to}`,
  pathHops: (n: number) => `${n} adım`,
  pathNone: (from: string, to: string) => `${from} ile ${to} arasında 4 adım içinde bağlantı bulunamadı.`,
  pathTimedOut: "Arama çok uzun sürdü. Daha yakın iki kişi dene.",
  pathFailed: "Bağlantı aranamadı.",
  pathSame: "Aynı varlığı seçtin.",
  clearPath: "Yolu temizle", pathLabel: "Bağlantı",
  hop: (n: number) => `Adım ${n}`,
  filters: "Filtreler", filtersLabel: "Grafik filtreleri", kindsLabel: "Türleri göster", booksLabel: "Kitapları göster",
  filtersActive: (n: number) => `Filtreler (${n} gizli)`,
  resetFilters: "Hepsini göster",
  kindLabel: { Character: "Karakter", Place: "Mekân", Faction: "Grup", Object: "Nesne", Concept: "Kavram", Event: "Olay" } as Record<string, string>,
  filteredOut: (nodes: number) => `${nodes} varlık filtreyle gizlendi`,
  linksLabel: "Bağları göster", uncategorized: "Kategorisiz",
  uncategorizedHint: (n: number) => `Adlandırılamayan ${n} ilişki`,
  focusLabel: "Grafik detayı",
  focused: "Odaklı",
  showAll: (total: number) => `Tümünü göster (${total})`,
  focusAgain: (shown: number) => `Odaklan (${shown})`,
  focusedHint: (shown: number, total: number) => `Cevabın dayandığı ${shown} / ${total} varlık gösteriliyor`,
  fullHint: "Aramanın bulduğu her şey gösteriliyor",
  sectionShown: (heading: string) => `Bölüm: ${heading}`,
};

export const HISTORY = {
  title: "Geçmiş", open: "Geçmiş", close: "Geçmişi kapat",
  toggleLabel: (open: boolean) => (open ? "Geçmişi gizle" : "Geçmişi göster"),
  newQuestion: "Yeni sohbet", newQuestionHint: "Yeni sohbet başlat: cevabı temizle ve soru kutusuna odaklan.",
  search: "Geçmişte ara", searchPlaceholder: "Sorularda ara\u2026",
  groups: { today: "Bugün", yesterday: "Dün", week: "Bu hafta", earlier: "Daha önce" },
  empty: "Sorduğun sorular burada listelenir.",
  noMatch: (q: string) => `“${q}” ile eşleşen soru yok.`,
  yesterday: "Dün",
  deep: "Derin analiz",
  quickHint: (mac: boolean) => (mac ? "\u2318K" : "Ctrl K"), quickHintLabel: (mac: boolean) => `Hızlı geçiş: ${mac ? "Command K" : "Ctrl K"}`,
  allWorlds: "Tüm dünyalar",
  delete: (q: string) => `Sil: ${q}`, deleteShort: "\u00d7",
  clear: "Geçmişi temizle",
  clearConfirm: (n: number) => `Kayıtlı ${n} sorunun tümü silinsin mi? Geri alınamaz.`,
  clearConfirmLabel: "Geçmişi temizlemeyi onayla", clearYes: "Temizle", clearNo: "Vazgeç",
  entries: "Önceki sorular",
  importOffer: (n: number) => `Bu tarayıcıdaki ${n} kayıtlı sohbeti içe aktar`,
  importYes: "İçe aktar",
  importNo: "Şimdi değil",
};

export const CHAT = {
  followupPlaceholder: "Devam sorusu sor\u2026",
  newChat: "Yeni sohbet",
  newChatHint: "Yeni konuşma başlat: sonraki soru bunun devamı olmaz.",
  understoodAs: "Anlaşılan soru:",
  showEarlier: (n: number) => `Önceki ${n} soruyu göster`,
  expand: (q: string) => `Cevabı göster: ${q}`,
  collapse: (q: string) => `Cevabı gizle: ${q}`,
  earlierLabel: "Bu sohbette daha önce",
  noAnswer: "Bu soru için kayıtlı cevap yok.",
};

export const QUICK = {
  title: "Hızlı geçiş", search: "Geçmiş sorularda ara veya yeni soru yaz", placeholder: "Ara veya sor\u2026",
  list: "Eşleşen sorular", ask: (q: string) => `Sor: ${q}`, empty: "Eşleşen eski soru yok.",
};

function until(resetsAt: string | undefined, now: Date): string {
  if (!resetsAt) return "";
  const mins = Math.max(0, Math.round((new Date(resetsAt).getTime() - now.getTime()) / 60000));
  return ` (in about ${Math.floor(mins / 60)}h ${mins % 60}m)`;
}

export function errorMessage(error: ApiError, ctx: { showInternals: boolean; resetsAt?: string; now?: Date }): Msg {
  const i = ctx.showInternals;
  switch (error.code) {
    case "budget_exhausted":
      return { text: `Today's ${i ? "Gemini requests are" : "question allowance is"} used up. `
        + `${i ? "They reset" : "It resets"} at midnight Pacific${until(ctx.resetsAt, ctx.now ?? new Date())}.`, settings: "usage" };
    case "upstream_unavailable":
      // The backend has no separate Ollama code: an outage is upstream_unavailable naming Ollama.
      if (/ollama/i.test(error.message))
        return i ? { text: "LORE can't reach Ollama. Start it, then ask again.", command: OLLAMA_START, retry: true }
          : { text: "LORE's search service isn't running. Start it, then ask again.", retry: true };
      return { text: `${i ? "Gemini" : "The answer service"} is busy right now. Try again in a minute.`, retry: true };
    case "busy":
      return { text: "LORE is still answering the previous question." };
    case "interrupted":
      return { text: "The connection dropped before the answer finished.", retry: true };
    case "unreachable":
      return { text: i ? "LORE isn't reachable. Check that `lore ui` is still running." : "LORE isn't reachable right now. Check your connection and try again.", retry: true };
    case "forbidden":
      return { text: i ? "This page isn't allowed to talk to LORE. Open it from the address lore ui printed." : "That isn't allowed. Reload the page and try again." };
    case "rate_limited":
      return { text: error.message || "Too many requests. Please wait a moment and try again.", retry: true };
    case "no_graph":
      return { text: error.message || "There's no graph yet. Process a book first." };
    case "bad_request":
      return { text: error.message || "That question couldn't be sent. Questions are 1 to 2,000 characters." };
    case "key_required":
      return { text: "Connect your AI provider to ask questions.", settings: "providers" };
    case "key_invalid":
      return { text: "Your AI provider refused your API key. Replace it to carry on.", settings: "providers" };
    case "model_refused":
      return { text: "The AI model declined to answer this. Try asking it another way." };
    case "too_large":
      return { text: "This answer was too large to keep in your history." };
    case "chat_not_found":
      return { text: "This chat is no longer in your history. Start a new chat to ask again." };
    default: {
      // A friendly server error quotes its reference already; otherwise add it when there is one.
      const text = error.message || "Something went wrong.";
      return { text: text.includes("Reference:") ? text : text + reference(error.request_id), retry: true };
    }
  }
}

// Theme picker (Settings, Appearance).
export const THEME = {
  system: "System",
  systemHint: "Follows your device",
};

// Sign-in, the waitlist and the public pages (multi-user mode).
// "Did you mean …?" under email fields (emailSuggest.ts).
export const EMAIL_SUGGEST = {
  didYouMean: "Did you mean",
  use: "Use it",
};

export const AUTH = {
  brand: "LORE",
  brandTag: "Reader",
  homeLabel: "LORE home",
  signIn: "Sign in",
  requestInvite: "Request an invite",
  // The night brand panel beside every sign-in page (a phone shows only the logo and the first line).
  brandLine: "Ask your books anything.",
  brandLineGlow: "Every answer checked against the page.",
  graphBookOfLife: "The Book of Life",
  signInTitle: "Welcome back",
  signInLead: "Sign in to pick up your reading where you left off.",
  invitedTitle: "You've been invited",
  invited: "Sign in any way below to create your account.",
  withGoogle: "Continue with Google",
  withGithub: "Continue with GitHub",
  or: "or continue with email",
  emailLabel: "Email address",
  emailPlaceholder: "you@example.com",
  sendLink: "Email me a sign-in link",
  sending: "Sending link…",
  // The sent state. It reads the same whoever asks, so it never says whether an address has an account.
  checkInbox: "Check your inbox",
  sentBefore: "We sent a sign-in link to ",
  sentAfter: ". It expires in an hour.",
  sentHint: "Not there? Check your Updates, Promotions and spam folders. If you were invited, use the same email you asked for the invite with: a link only goes to an address with an account or an invite.",
  didntGet: "Didn't get it?",
  resendIn: (s: number) => `Resend in ${s}s`,
  resend: "Resend link",
  resent: "A new link is on its way.",
  differentEmail: "Use a different email",
  agreeBefore: "By continuing, you agree to LORE's ",
  agreeAnd: " and ",
  agreeAfter: ".",
  termsLink: "Terms",
  privacyLink: "Privacy Policy",
  newHere: "New to LORE?",
  emailMissing: "Enter your email address.",
  invalidEmail: "That doesn't look like an email address.",
  rateLimited: "Too many requests. Please try again in a little while.",
  sendFailed: "The request couldn't be sent. Check your connection and try again.",
  errors: {
    oauth_failed: "Sign-in with that provider didn't complete. Please try again.",
    oauth_denied: "Sign-in was cancelled.",
    email_unverified: "That provider didn't give us a verified email address, so we can't sign you in with it.",
    link_invalid: "That sign-in link has expired or was already used. Ask for a new one.",
    account_disabled: "This account is not active.",
  } as Record<string, string>,
  waitlistTitle: "Request an invite",
  waitlistLead: "LORE is invite-only while it's in beta. Leave your email and we'll write when there's a place.",
  waitlistDone: "You're on the list",
  haveAccount: "Already invited?",
  waitlistUnknown: "We don't have an account for that sign-in yet. LORE is invite-only while it's in beta, so request an invite below.",
  readingLabel: "What are you reading? (optional)",
  // Pressing the button is the consent: the line says plainly what it allows.
  consentLine: "We’ll email you once, when your invite is ready. Nothing else.",
  submit: "Request an invite",
  submitting: "Sending…",
  thanks: "Thanks. We'll email you when there's a place for you.",
  spamHint: "Your invite will come from login@jrvn.site. LORE is new, so it may land in your spam folder: if it isn't in your inbox, look there and mark it \"Not spam\".",
  signOut: "Sign out",
  account: "Account",
  admin: "Admin",
  back: "Back",
  privacy: "Privacy",
  terms: "Terms",
  notFound: "There's nothing at this address.",
};

// Connecting an AI provider (multi-user mode): the onboarding screen ("Connect your AI provider") and the provider and
// usage panels the Settings popup shows. Prices are US dollars per million tokens, input / output.
export const PROVIDERS = {
  connectTitle: "Connect your AI provider",
  replaceTitle: "Your AI provider needs a new key",
  rejected: "Your provider refused your saved key. It may have been deleted or expired. Paste a new one to carry on; your paused books continue once it works.",
  names: { gemini: "Gemini", anthropic: "Claude", openai: "OpenAI", openai_compatible: "Local model" } as Record<string, string>,
  makers: { gemini: "Google", anthropic: "Anthropic", openai: "OpenAI" } as Record<string, string>,
  getKey: { gemini: "Get a free key from Google AI Studio", anthropic: "Get a key: console.anthropic.com → API Keys",
    openai: "Get a key: platform.openai.com → API keys" } as Record<string, string>,
  getKeyUrl: { gemini: "https://aistudio.google.com/app/apikey", anthropic: "https://console.anthropic.com/settings/keys",
    openai: "https://platform.openai.com/api-keys" } as Record<string, string>,
  cost: { gemini: "Free tier: about 1,000 requests a day, resetting at midnight Pacific.",
    anthropic: "Billed to your own account by the provider.", openai: "Billed to your own account by the provider." } as Record<string, string>,
  fieldLabel: (name: string) => `${name} API key`,
  placeholder: "Paste your key here",
  save: "Check and save",
  checking: "Checking…",
  errors: {
    key_format: "That doesn't look like a key for this provider. Copy the whole key and paste it again.",
    key_invalid: "The provider didn't accept that key. Check you copied all of it, or create a new one.",
    rate_limited: "Too many tries. Please wait a while and try again.",
    unreachable: "LORE isn't reachable right now. Check your connection and try again.",
    bad_request: "That choice couldn't be saved. Please try again.",
  } as Record<string, string>,
  saveFailed: "That couldn't be saved. Please try again.",
  modelLabel: "Model",
  fastModelLabel: "Model for short steps (optional)",
  fastModelSame: "Same as above",
  fastModelHint: "Searching, splitting questions and checking answers can run on a cheaper model.",
  openaiSuggested: "Suggested: the cheapest general model your key lists. You can pick another.",
  claudeModels: [
    { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", price: "$2 in · $10 out per million tokens" },
    { id: "claude-opus-5-5", name: "Claude Opus 5.5", price: "$4 in · $20 out per million tokens" },
    { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", price: "$0.10 in · $0.50 out per million tokens" },
  ],
  priceHeading: "Price",
  priceExplain: "\u201cIn\u201d is what LORE sends the model (passages and your question); \u201cout\u201d is what it writes back. A million tokens is roughly 750,000 words.",
  novelEstimate: "Estimate, not a measurement: processing a typical novel (about 100,000 words) uses roughly 1.2 million tokens, about $5 on Sonnet 5.5, $10 on Opus 5.5 or $0.30 on Haiku 5.5. Each question uses far fewer.",
  saved: "Key saved.",
  startReading: "Start reading",
  continue: "Continue",
  cancel: "Cancel",
  // Settings: connected providers.
  section: "AI providers",
  active: "In use",
  use: (name: string) => `Use ${name}`,
  endingIn: (last4: string) => `Key ending in …${last4}`,
  needsReplacing: "The provider refused this key. Replace it to carry on.",
  unchecked: "Not confirmed yet: it will be checked on your next question.",
  replace: "Replace key",
  remove: "Remove",
  removeConfirm: (name: string) => `Remove your ${name} key? If it is the one in use, LORE switches to another connected provider, or stops until you add one.`,
  removeYes: "Remove key",
  addAnother: "Add another provider",
  // Gemini: the paid-plan switch and the hint.
  geminiPaid: "I'm on a paid Gemini plan",
  geminiPaidHelp: "Removes LORE's free-tier daily limit and shows token usage and estimated cost instead. Google bills you for usage.",
  geminiPaidCost: "Paid plan: Google bills your account for usage. No LORE daily limit.",
  geminiPaidHint: "Your key seems to be on a paid plan. Turn on 'I'm on a paid Gemini plan' to remove LORE's daily limit.",
  dismiss: "Dismiss",
};

// The two-step onboarding screen (KeyOnboarding): choose a provider, then add its key. Titles, errors, the model
// picker and the prices come from PROVIDERS above, so onboarding and Settings say the same things.
export const ONBOARD = {
  progressLabel: "Progress",
  stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
  steps: ["Choose a provider", "Add your key"],
  chooseLead: "LORE answers from your books with an AI model, using your own key. Pick one to start.",
  providersLabel: "AI provider",
  marks: { gemini: "G", anthropic: "C", openai: "O" } as Record<string, string>,
  pitch: { gemini: "Free tier, about 1,000 requests a day", anthropic: "Best answers · billed by Anthropic",
    openai: "Use your OpenAI account" } as Record<string, string>,
  freeBadge: "Free to start",
  continue: "Continue",
  changeProvider: "Change provider",
  keyTitle: (name: string) => `Add your ${name} key`,
  keyLead: { gemini: "Create a free key in Google AI Studio, then paste it below.",
    anthropic: "Create a key in the Anthropic Console, then paste it below.",
    openai: "Create a key on the OpenAI platform, then paste it below." } as Record<string, string>,
  getKeyAt: { gemini: "Get a key at aistudio.google.com", anthropic: "Get a key at console.anthropic.com",
    openai: "Get a key at platform.openai.com" } as Record<string, string>,
  newTab: "(opens in a new tab)",
  showKey: "Show key", hideKey: "Hide key",
  check: "Check and continue",
  connected: (name: string) => `Your ${name} key works.`,
  savedUnchecked: "Key saved.",
  chooseHint: "You can change this anytime in Settings.",
  seePrices: "See prices",
  geminiPrices: "Gemini's free tier allows about 1,000 requests a day, resetting at midnight Pacific. On a paid Google plan, Google bills your account for usage.",
  openaiPrices: "OpenAI bills your own account at its published prices for the model you pick. Searching and checking can run on a cheaper model.",
  footer: "Your key is encrypted and only used for your requests. You can change provider anytime in Settings.",
};

// Settings: what the user has used, and their own optional daily token cap (Claude and OpenAI).
export const USAGE = {
  section: "Kullanım",
  requestsToday: (used: number, limit: number) => `Bugünkü Gemini istekleri: ${used.toLocaleString("tr-TR")} / ~${limit.toLocaleString("tr-TR")}`,
  resets: "Ücretsiz günlük hak her gün Türkiye saatiyle 11:00'de (Pasifik gece yarısı) yenilenir.",
  tokens: (label: string, tokens: number) => `${label}: ${tokens.toLocaleString("tr-TR")} token`,
  today: "Bugün", month: "Bu ay",
  cost: (usd: number) => `yaklaşık $${usd > 0 && usd < 0.01 ? "0.01" : usd.toFixed(2)} (tahmini)`,
  capLabel: "Günlük token sınırı",
  capHint: "İsteğe bağlı. Bugünkü token bu sınıra ulaşınca sorular durur ve kitaplar ertesi günü bekler.",
  capOff: "Kapalı",
  capSave: "Sınırı kaydet",
  capClear: "Kapat",
  capReached: "Bugünkü token sınırına ulaşıldı.",
  capInvalid: "Tam sayı bir token değeri gir veya sınırı kapat.",
};

// Before a book is processed on a paid provider (Claude, OpenAI).
export const ESTIMATE = {
  text: (tokens: number, usd: number | null) =>
    `Processing this book should use about ${(tokens / 1e6).toFixed(1)} million tokens${usd != null ? `, roughly $${usd.toFixed(2)}` : ""}, billed to your own account. This is an estimate; nothing has started yet.`,
  confirm: "Process it",
};

// The admin page.
export const ADMIN = {
  title: "Admin",
  forbidden: "This page is for administrators.",
  loadFailed: "Couldn't load this. Reload the page to try again.",
  waitlist: "Waitlist",
  noRequests: "No requests yet.",
  columns: { email: "Email", reading: "Reading", requested: "Requested", status: "Status", actions: "" },
  status: { pending: "Pending", invited: "Invited", declined: "Declined" } as Record<string, string>,
  approve: "Approve",
  decline: "Decline",
  approved: (email: string) => `Invitation sent to ${email}. Mail from a new domain often lands in spam, so you may want to tell them to check there.`,
  declined: (email: string) => `Declined ${email}.`,
  actionFailed: "That didn't work. Nothing was changed.",
  invites: "Invites",
  invitesLead: "Make a code to hand to someone directly. It's shown once.",
  days: "Valid for (days)",
  createInvite: "Create invite",
  inviteCode: "Invite code",
  inviteLink: "Sign-in link",
  copy: "Copy",
  copied: "Copied",
  users: "Users",
  userColumns: { email: "Email", name: "Name", role: "Role", status: "Status", joined: "Joined", key: "AI key", today: "Requests today", actions: "" },
  reports: "Reported answers",
  noReports: "No reports yet.",
  reportColumns: { when: "When", email: "Email", question: "Question", note: "Note", status: "Status", actions: "" },
  reportStatus: { open: "Open", resolved: "Resolved" } as Record<string, string>,
  openTrace: "Open trace",
  resolve: "Resolve",
  traceGone: "This trace has expired (traces are kept 30 days).",
  traceTitle: "Trace",
  traceQuestion: "Question",
  traceDecomposition: "Decomposition",
  traceCalls: (n: number) => `Model calls (${n})`,
  traceAnswer: "Answer",
  traceError: "Error",
  tracePrompt: "Prompt",
  traceReply: "Reply",
  traceClose: "Close trace",
  hasKey: "Saved", noKey: "None",
};

// The entity profile's introduction under a reading position (written only from what has been read).
export const PROFILE = {
  introLabel: "Introduction so far",
  introHint: "Written only from what you have read so far.",
};


// "Report this answer" under each answer (release step 4).
export const REPORT = {
  link: "Bu cevabı bildir",
  title: "Bu cevabı bildir",
  lead: "İstersen neyin yanlış olduğunu yazabilirsin. Bildirim, cevabın nasıl oluşturulduğunu görebilmemiz için bu sorunun kaydını içerir.",
  noteLabel: "Ne yanlıştı? (isteğe bağlı)",
  send: "Bildirimi gönder",
  sending: "Gönderiliyor…",
  cancel: "İptal",
  thanks: "Teşekkürler, bildirimin gönderildi.",
  failed: "Bildirim gönderilemedi. Lütfen tekrar dene.",
};

// Release step 6: the mailed sign-in link opens this page; only its button spends the link (mail scanners open links too).
export const SIGNIN_LINK = {
  title: "Continue signing in",
  lead: "Press the button to finish signing in to LORE. The link works once.",
  why: "We ask for this one click so that a mail scanner opening the link can't use it up before you do.",
  button: "Continue signing in",
  missing: "This sign-in link is incomplete. Ask for a new one.",
  again: "Ask for a new link",
};

// The consent page an MCP client (claude.ai, Claude Desktop, Claude Code) sends the reader to (/oauth/consent).
export const CONSENT = {
  title: (name: string) => `${name} wants to read your LORE library`,
  titleUnnamed: "An app wants to read your LORE library",
  lead: "If you allow it, it can:",
  can: [
    "Search your books and read the characters, places and connections LORE found in them",
    "Ask LORE questions, which uses your own AI provider key and allowance",
  ],
  cannot: "It can't change your library, and it can't see your account, your settings or your keys. Your reading position still applies.",
  back: (host: string) => `Allowing sends you back to ${host}.`,
  allow: "Allow",
  allowing: "Connecting…",
  cancel: "Cancel",
  later: "You can disconnect it any time in Settings, under MCP connector.",
  loading: "Loading the request…",
  expired: "This connection request has expired or isn't valid. Start connecting again from your app.",
  failed: "That didn't work. Try again.",
};

// Release step 6: deleting one's own account (account menu) and the admin's user controls.
export const ACCOUNT_DELETE = {
  open: "Delete my account",
  title: "Delete your account",
  lead: "This deletes your library (books, graph and history), your saved AI provider keys and your sign-ins. It can't be undone.",
  confirmLabel: (email: string) => `Type ${email} to confirm`,
  confirm: "Delete my account for good",
  deleting: "Deleting…",
  cancel: "Cancel",
  failed: "The account couldn't be deleted. Please try again.",
};

// The Settings popup: one dialog over the app (never a page), opened from the ⚙ button, the account menu, or a
// `#settings/<tab>` link. Every string the popup and its tabs show, except the provider and usage panels' own.
export const SETTINGS = {
  title: "Ayarlar",
  open: "Ayarlar",
  close: "Ayarları kapat",
  tabsLabel: "Ayar bölümleri",
  tabs: {
    account: "Hesap", providers: "Yapay Zeka", usage: "Kullanım", appearance: "Görünüm", reading: "Okuma",
    mcp: "MCP bağlantısı", data: "Verilerin", admin: "Yönetim",
  } as Record<string, string>,
  leads: {
    account: "Hesap ve oturum bilgilerin.",
    providers: "LORE'un kitapların ve soruların için kullandığı yapay zeka sağlayıcısı.",
    providersLocal: "LORE'un kitapların ve soruların için kullandığı model (sunucuda veya bulut API).",
    usage: "Bugün ve bu ay ne kadar kullandığın (ücretsiz Gemini: günde 1.000 istek).",
    appearance: "LORE'un bu cihazdaki görünümü.",
    reading: "LORE'un açılış ve cevaplama davranışları.",
    mcp: "LORE kütüphaneni Claude Desktop, Claude Code veya diğer MCP istemcilerinde kullan.",
    data: "Verilerini indir veya sil.",
    dataLocal: "Kütüphanen kendi sunucunda saklanıyor. Yedekleme bilgileri aşağıda.",
    admin: "Bekleme listesi, davetler, kullanıcılar ve bildirimler.",
  } as Record<string, string>,
  // Account
  accountMenu: "Account menu",
  name: "Name", email: "Email", noName: "Not set",
  methods: "Sign-in methods",
  methodNames: { google: "Google", github: "GitHub", email: "Email link" } as Record<string, string>,
  linkedSince: (when: string) => `Linked ${when}`,
  justNow: "just now",
  onDate: (date: string) => `on ${date}`,
  emailAlways: (email: string) => `You can always sign in with a link emailed to ${email}.`,
  connect: (name: string) => `Connect ${name}`,
  connectHint: (email: string) => `Sign in with the account that uses ${email}; it is linked to this account by that address.`,
  devices: "Signed-in devices",
  thisDevice: "This device",
  lastActive: (when: string) => `Last active ${when}`,
  signedInAt: (when: string) => `Signed in ${when}`,
  revoke: "Sign out",
  revokeLabel: (device: string) => `Sign out ${device}`,
  revokeOthers: "Sign out of other devices",
  revokedOthers: (n: number) => (n === 1 ? "Signed out of 1 other device." : `Signed out of ${n} other devices.`),
  onlyThisDevice: "You're signed in on this device only.",
  devicesFailed: "Your devices couldn't be loaded. Try again.",
  revokeFailed: "That device couldn't be signed out. Try again.",
  signOutHere: "Sign out of this device",
  // Usage (local mode: the Gemini daily budget)
  geminiToday: (left: number, limit: number) => `Bugün kalan Gemini isteği: ${left.toLocaleString("tr-TR")} / ${limit.toLocaleString("tr-TR")}`,
  requestsToday: (left: number, limit: number) => `Bugün kalan istek: ${left.toLocaleString("tr-TR")} / ${limit.toLocaleString("tr-TR")}`,
  perModel: (model: string, count: number, limit: number) => `${model}: ${count.toLocaleString("tr-TR")} / ${limit.toLocaleString("tr-TR")} kullanıldı`,
  resets: (time: string) => `Pasifik gece yarısında (burada ${time}) sıfırlanır.`,
  localModels: "Bu kütüphane yerel model kullanıyor: günlük istek sınırı yok.",
  billed: (provider: string) => `Bu kütüphane ${provider} üzerinden çalışıyor: LORE günlük sınır koymaz.`,
  geminiNoneYet: "Bugün henüz Gemini isteği harcanmadı.",
  noneYet: "Bugün henüz istek harcanmadı.",
  usageUnavailable: "Kullanım bilgisi şu an alınamıyor.",
  // Appearance
  theme: "Tema",
  themeBasics: "Sistem, açık ve koyu",
  themeGroups: { dark: "Koyu temalar", light: "Açık temalar" } as Record<string, string>,
  motion: "Animasyonlar",
  motionOptions: { system: "Cihazı takip et", reduce: "Hareketi azalt" } as Record<string, string>,
  motionHint: "Hareketi azalt, animasyonları ve akış efektini kapatır.",
  // Reading
  world: "Açılış dünyası",
  worldHint: "Üst çubuktaki Dünya seçimiyle aynıdır.",
  allWorlds: "Tüm dünyalar",
  position: "Okuma ilerlemesi",
  positionHint: "Her kitabı bitti, okunuyor (kaldığın bölüm) veya başlanmadı olarak işaretle. LORE yalnızca okuduğun yere kadar olan metni kullanır.",
  positionOpen: "İlerlemeni aç",
  steps: "Nasıl bulunduğunu göster",
  stepsHint: "Her cevabın altında adımlar panelini varsayılan olarak açık tut.",
  depth: "Varsayılan cevap derinliği",
  depthHint: "Soru kutusunun altındaki Derin analiz ayarıyla aynıdır.",
  depthOptions: { auto: "Otomatik", deep: "Derin açık", focused: "Derin kapalı" } as Record<string, string>,
  internals: "Teknik detayları göster",
  internalsHint: "Model adları, istek sayıları ve teknik hata mesajları.",
  // MCP connector
  mcpWhat: "LORE runs an MCP server on this computer. Connect it and Claude (or any MCP client) can search your library, look up characters and walk the graph, with your reading position applied.",
  mcpWhatHosted: "An MCP connector lets Claude Desktop, Claude Code or any MCP client search your library, look up characters and walk the graph, with your reading position applied.",
  mcpDesktop: "Claude Desktop",
  mcpDesktopHint: "Add this to claude_desktop_config.json (Settings, Developer, Edit Config), then restart Claude Desktop.",
  mcpCode: "Claude Code",
  mcpCodeHint: "Run once in a terminal. Claude Code starts LORE itself when it needs it.",
  mcpHttp: "HTTP",
  mcpHttpHint: "For clients that connect over HTTP. Start the server, then point the client at the address. Loopback only.",
  mcpHttpClaude: "Then, for Claude Code:",
  mcpHttpCommand: "the HTTP start command", mcpHttpAddress: "the HTTP address", mcpCodeHttp: "the Claude Code HTTP command",
  mcpCheck: "Check",
  mcpChecking: "Checking…",
  mcpOk: "The MCP server starts here.",
  mcpFailed: "The MCP server can't start here.",
  mcpCheckFailed: "The check couldn't run. Is LORE still running?",
  mcpNoLibrary: "No library was found at this data directory yet.",
  mcpTools: (n: number) => `The ${n} tools it exposes`,
  mcpLoading: "Loading the connection details…",
  // MCP connector, hosted accounts
  mcpAddress: "Server address",
  mcpAddressLabel: "the MCP server address",
  mcpTokens: "Access tokens",
  mcpTokensHint: "A token lets one MCP client read your library: search it, look up characters and ask questions on your own AI provider key. It can't change anything or see your account settings. Make one per app, and revoke any you no longer use.",
  mcpTokenName: "Token name",
  mcpTokenNamePlaceholder: "e.g. Claude Code on my laptop",
  mcpCreate: "Create token",
  mcpCreating: "Creating…",
  mcpTokenOnce: "Copy this token now. It won't be shown again.",
  mcpTokenLabel: "the new token",
  mcpTokenNone: "No tokens yet.",
  mcpTokenMax: (n: number) => `You have ${n} tokens, the most allowed. Revoke one to make another.`,
  mcpTokenWhen: (created: string, used: string | null) => `Created ${created}, ${used ? `last used ${used}` : "never used"}`,
  mcpTokenPrefix: (prefix: string) => `${prefix}…`,
  mcpTokenRevoke: "Revoke",
  mcpTokenRevokeLabel: (name: string) => `Revoke ${name}`,
  mcpTokenFailed: "The token couldn't be made. Try again.",
  mcpTokenNameNeeded: "Give the token a name first.",
  mcpTokensFailed: "Your tokens couldn't be loaded. Try again.",
  mcpRevokeFailed: "That token couldn't be revoked. Try again.",
  mcpSetup: "Connect a client",
  mcpSetupHint: "Each snippet has the server address filled in. Create a token first and they include it; otherwise put your token where it says <your token>.",
  mcpSetupCode: "Claude Code",
  mcpSetupCodeHint: "Run once in a terminal.",
  mcpSetupJson: "Any MCP client (JSON config)",
  mcpSetupJsonHint: "For clients configured with an mcpServers file, such as a project's .mcp.json.",
  mcpSetupCursor: "Cursor",
  mcpSetupCursorHint: "Add this to ~/.cursor/mcp.json (or the project's .cursor/mcp.json).",
  mcpTokenPlaceholder: "<your token>",
  mcpCheckHosted: "LORE's MCP server is ready.",
  mcpClaudeAi: "claude.ai and Claude Desktop",
  mcpClaudeAiSteps: [
    "In claude.ai, open Settings, then Connectors, and choose Add custom connector.",
    "Name it LORE and paste the server address above. Leave the advanced settings empty.",
    "Claude opens a LORE page: sign in if asked, then choose Allow.",
    "Claude Desktop uses the same connectors as your claude.ai account.",
  ],
  mcpClaudeAiOff: "Connecting from claude.ai needs this LORE server on an https address. Access tokens work everywhere else.",
  mcpConnections: "Connected apps",
  mcpConnectionsHint: "Apps you allowed from a LORE consent page. Disconnecting one ends its access at once.",
  mcpConnectionsNone: "No apps connected yet.",
  mcpConnectionWhen: (created: string, used: string | null) => `Connected ${created}, ${used ? `last used ${used}` : "not used yet"}`,
  mcpDisconnect: "Disconnect",
  mcpDisconnectLabel: (name: string) => `Disconnect ${name}`,
  mcpConnectionsFailed: "Your connected apps couldn't be loaded. Try again.",
  mcpDisconnectFailed: "That app couldn't be disconnected. Try again.",
  copy: "Copy", copied: "Copied",
  // Your data
  download: "Download my data",
  downloadHint: "A zip of your chats (every question and answer) and your books' details: titles, authors, series and worlds. Your AI provider keys are never included.",
  downloading: "Preparing…",
  downloadFailed: "Your data couldn't be downloaded. Try again.",
  libraryAt: "Your library lives here",
  chatsAt: "Your chats are kept here",
  backup: "To back it up",
  backupHint: "Stop lore ui and any lore mcp first, then copy the folder. To restore, put it back in the same place.",
  // Admin
  adminLink: "Open the admin page",
  openTab: (tab: string) => `Open ${tab} in Settings`,
  adminHint: "Opens in this tab.",
};

// A friendly server error carries a reference the user can quote.
export const reference = (id?: string) => (id ? ` Reference: ${id}` : "");

// Release step 6: the admin page's user controls and its log of admin actions.
export const ADMIN_USERS = {
  disable: "Disable", enable: "Enable", revoke: "Sign out everywhere", remove: "Delete",
  confirmRemove: (email: string) => `Delete ${email} and all their data? This can't be undone.`,
  yes: "Yes, delete", cancel: "Cancel",
  disabled: (email: string) => `${email} is disabled and signed out.`,
  enabled: (email: string) => `${email} can sign in again.`,
  revoked: (email: string) => `${email} is signed out everywhere.`,
  removed: (email: string) => `${email} was deleted.`,
  events: "Admin log", noEvents: "No admin actions yet.",
  eventColumns: { when: "When", admin: "Admin", action: "Action", target: "User" },
};

// The public homepage (release step 7): every string from docs/design/homepage.html, word for word. A segment list
// is a run of text with inline marks: a string is plain text; {cite} a citation chip; {mark} a highlighted quote;
// {b}, {i}, {em} bold, the glow-coloured relation and an emphasised title.
export type Seg = string | { cite: string } | { mark: string } | { b: string } | { i: string } | { em: string };

export const HOME = {
  title: "LORE · Ask your books",
  brand: "LORE",
  brandTag: "Reader",
  brandLabel: "LORE home",
  navLabel: "Main",
  navHow: "How it works",
  navBeta: "The beta",
  signIn: "Sign in",
  requestInvite: "Request an invite",
  openLore: "Open LORE",
  githubUrl: "https://github.com/Jatin-Roopchandani/LORE",
  githubLabel: "LORE on GitHub",
  github: "GitHub",
  eyebrow: "Private beta",
  headline: "Every story is a web.",
  headlineGlow: "LORE draws it.",
  lede: "Ask about the books you own. LORE answers from the text, cites every sentence, and lights up the people and links behind the answer.",
  seeHow: "See how it answers",
  heroGraphLabel: "A graph of the first two chapters of A Study in Scarlet: Watson meets Stamford at the Criterion Bar, Stamford introduces him to Sherlock Holmes, and the two share rooms at 221B Baker Street.",
  heroGraph: {
    watson: "John Watson", stamford: "Stamford", criterion: "Criterion Bar", lab: "the hospital laboratory",
    afghanistan: "Afghanistan", maiwand: "Battle of Maiwand", murray: "Murray", baker: "221B Baker Street",
    lestrade: "Lestrade", yard: "Scotland Yard", holmes: "Sherlock Holmes",
    meetsAgain: "meets again", introduces: "introduces", sharesRooms: "shares rooms with",
  },
  youAsked: "You asked",
  scrollCue: "Scroll to see how it answers",

  howTitle: "How LORE answers a question",
  howIntro: ["Five steps, the same for every book you add. Here's one question about ", { em: "A Study in Scarlet" }, "."] as Seg[],
  steps: [
    { n: "01 · YOU ASK", h: "Ask it like you'd ask a friend who's read the book.", p: "Vague, specific, about one chapter or the whole series. LORE splits it into the parts that need answering." },
    { n: "02 · IT SEARCHES THE GRAPH", h: "It finds the people, places and links that matter.", p: "Every book becomes a map of who knows whom, where things happen and what happens when. The answer starts there, not with a guess." },
    { n: "03 · IT READS THE PASSAGES", h: "It goes back to the text.", p: "The exact passages behind those links are pulled from the book, and every fact must quote one." },
    { n: "04 · IT CHECKS EVERY SENTENCE", h: "A second pass cuts anything the book doesn't say.", p: "Every fact is checked against its passage. What the book doesn't say is cut, and you never see it." },
    { n: "05 · IT WRITES THE ANSWER", h: "Then it tells you, like a reader would.", p: "The checked facts become a short answer and a few clear paragraphs, every sentence cited. Where it offers its own reading, it says so." },
  ],
  stepsLabel: "Steps",
  stepDot: (n: number) => `Step ${n}`,
  // Read out when the scene moves to a step (the pinned card changes without a page change).
  stepNow: (n: number, total: number, heading: string) => `Step ${n} of ${total}: ${heading}`,
  progressLabel: "Step",
  progress: ["Ask", "Graph", "Passages", "Checked", "Written"],
  howQuestion: "How did Watson meet Sherlock Holmes?",
  graphLabel: "The graph",
  miniGraphLabel: "Watson met Stamford at the Criterion Bar; Stamford introduced him to Holmes",
  miniGraph: {
    watson: "Watson", stamford: "Stamford", holmes: "Sherlock Holmes", criterion: "Criterion Bar",
    afghanistan: "Afghanistan", baker: "Baker Street", lab: "the laboratory",
  },
  fromBook: "From the book",
  passages: [
    { text: ["“…I was standing at the ", { mark: "Criterion Bar" }, ", when some one tapped me on the shoulder, and turning round I recognized ", { mark: "young Stamford" }, ", who had been a dresser under me at Barts.”"] as Seg[], where: "A Study in Scarlet · ch. 1" },
    { text: ["“", { mark: "Dr. Watson, Mr. Sherlock Holmes" }, ",” said Stamford, introducing us."] as Seg[], where: "A Study in Scarlet · ch. 1" },
  ],
  checkedLabel: "The answer, checked",
  checked: [
    ["Watson runs into Stamford, who had been a dresser under him at Barts, at the Criterion Bar. ", { cite: "1" }] as Seg[],
    ["Stamford takes him to the hospital laboratory and introduces him to Sherlock Holmes. ", { cite: "2" }] as Seg[],
  ],
  cutClaim: "Holmes had already heard of Watson’s service.",
  cutWhy: "Cut: no passage says so",
  tick: "✓",
  cross: "✕",
  writtenLabel: "The written answer",
  shortAnswerLabel: "Short answer",
  shortAnswer: ["Through Stamford: an old dresser of Watson’s from Barts, met by chance at the Criterion Bar, who knew a man at the hospital laboratory looking for someone to share rooms. ", { cite: "1" }, { cite: "3" }] as Seg[],
  written: [
    ["Back in London and short of money, Watson was standing at the Criterion Bar when someone tapped him on the shoulder: young Stamford, who had been a dresser under him at Barts. ", { cite: "1" }, " When Watson said he was looking for cheap lodgings, “That’s a strange thing,” Stamford remarked: he was the second man that day to say so. The first was a fellow at the chemical laboratory up at the hospital, who couldn’t find anyone to go halves with him on some rooms. ", { cite: "3" }] as Seg[],
    ["Stamford took him there. “Dr. Watson, Mr. Sherlock Holmes,” he said, introducing them, and Holmes, gripping his hand, told him at once that he had been in Afghanistan. ", { cite: "2" }] as Seg[],
  ],
  readingKind: "LORE’s reading",
  reading: "The first thing Holmes ever does in the book is read Watson at a glance. Watson’s astonishment is the reader’s introduction to his method.",

  whyTitle: "Not another chatbot that skimmed the summary",
  whySub: "LORE only knows what's in the books you give it, and it shows its work.",
  features: [
    { num: "01", title: "Checked against the page", body: "Every sentence cites the passage it stands on, and a second pass cuts anything the passage doesn’t say. What you read, you can check.",
      eg: ["“You have been in Afghanistan, I perceive.” "] as Seg[], egNote: "ch. 1 · cited" },
    { num: "02", title: "Answers that think", body: "Ask why, or how someone changed. You get LORE’s reading and the other side, each labelled, and what the books leave open.",
      eg: [{ b: "LORE’s reading" }, " · ", { b: "The other side" }, " · ", { b: "What the books don’t settle" }] as Seg[] },
    { num: "03", title: "Explore the graph", body: "Characters, places and groups, and how they connect. Click any link to read the passage behind it.",
      eg: ["Watson —", { i: "meets again" }, "→ Stamford —", { i: "introduces" }, "→ Holmes"] as Seg[] },
    { num: "04", title: "Spoiler-safe", body: "Tell LORE which chapter you’re on. Answers, the graph and every character profile stop there, so nothing ahead leaks out.",
      eg: ["Your progress: ", { b: "Ch. 2" }, " · nothing past it"] as Seg[] },
    { num: "05", title: "Your private library", body: "Your books stay in your own library, read with your own key. Nothing is shared between readers.",
      eg: ["EPUB or PDF · books you own"] as Seg[] },
  ] as { num: string; title: string; body: string; eg: Seg[]; egNote?: string }[],

  betaTitle: "How the beta works",
  betaSub: "Invite-only for now, while we let readers in in small groups.",
  betaSteps: [
    { b: "Request an invite", span: "Leave your email. We'll send a sign-in link when your spot opens." },
    { b: "Bring your own AI key", span: "Connect a key from your AI provider, so your questions run on your own account. Gemini (including its free tier), Claude and OpenAI all work today." },
    { b: "Add a book you own", span: "EPUB or PDF, up to 50 MB. LORE reads it once, then you can explore it and ask anything." },
  ],
  formTitle: "Request an invite",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  readingLabel: "What are you reading?",
  optional: "(optional)",
  readingPlaceholder: "The Wheel of Time, book 4",
  consentLine: "We’ll email you once, when your invite is ready. Nothing else.",
  submit: "Request an invite",
  sending: "Sending…",
  done: "You’re on the list ✓",
  doneNote: "We’ll email your invite from login@jrvn.site. LORE is new, so check your spam folder if it isn’t in your inbox.",
  // The form's own messages (the mockup's form only said thanks).
  invalidEmail: "That doesn't look like an email address. Check it and try again.",
  rateLimited: "Too many requests from here just now. Please try again in a little while.",
  offline: "We couldn't reach LORE. Check your connection and try again.",
  failed: "Something went wrong sending that. Please try again.",

  copyright: "© 2026 LORE",
  privacy: "Privacy",
  terms: "Terms",
};

// The blog and FAQ (web/content): pre-rendered written pages in the homepage's style.
export const BLOG = {
  title: "Blog",
  docTitle: "Blog · LORE",
  lede: "Notes on reading with LORE: asking about books without spoilers, using your library from Claude, and how it works.",
  byline: "By Jatin Roopchandani",
  back: "← All posts",
  faqLink: "Questions about LORE? Read the FAQ",
  notFound: "Post not found",
  footerBlog: "Blog",
  footerFaq: "FAQ",
};

// Privacy and terms (release step 7): short, plain and accurate to how LORE works. A section is a heading and its
// paragraphs; a paragraph given as a list of strings is a bulleted list.
export interface LegalSection { h: string; body: (string | string[])[] }
export const LEGAL = {
  updatedLabel: "Last updated",
  updated: "5 November 2026",
  // TODO(user): confirm this address exists and is read before the beta opens.
  contact: "privacy@jrvn.site",
  privacy: {
    title: "Privacy",
    docTitle: "Privacy · LORE",
    lede: "What LORE keeps about you, where it goes, and how to delete it, in plain English.",
    sections: [
      { h: "What we store", body: [[
        "Your account: your email address and your name.",
        "How you sign in: the Google or GitHub account, or the email address, linked to your account.",
        "Your books, in your own library, and everything LORE makes from them: the text, the graph of people, places and events, and the search index. Nothing is shared between readers.",
        "Your chats: the questions you ask and LORE’s answers.",
        "A trace of each question, for 30 days: your question, the book passages LORE read and the AI model’s replies, so that an answer you report can be looked into. Only LORE’s administrators can read traces.",
        "Reports you send with “Report this answer”, and your note.",
        "Usage counts: how many AI requests you make each day.",
        "Your AI key, encrypted. After you add it, LORE only ever shows its last four characters.",
        "Waitlist requests: your email and, if you tell us, what you’re reading.",
      ]] },
      { h: "Where it goes", body: [
        "Your books and questions go to your own AI provider, under your own key: Gemini (Google), Claude (Anthropic) or OpenAI, whichever you connect. To build a book’s graph, LORE sends the book’s text; when you ask, it sends your question and the passages it found. Your provider’s terms cover what it receives: on Gemini’s free tier, for example, Google may use it to improve its products.",
        "The search index (the embeddings) is made on our own server, not by an outside service.",
        "Sign-in and invite emails are sent through Resend, an email delivery service, which receives your email address to deliver them. If you sign in with Google or GitHub, they tell us your email address and name.",
        "Our server keeps logs of requests, including your IP address, to keep LORE running and safe.",
        "Nothing is sold or shared. There are no ads and no third-party analytics.",
      ] },
      { h: "Cookies", body: [
        "Two cookies, both needed to sign you in: a session cookie that keeps you signed in, and a CSRF cookie that stops other sites from making requests as you. While you sign in with Google or GitHub, one more cookie holds that sign-in for up to 10 minutes. There are no tracking cookies.",
        "Your browser also keeps a few display choices, such as your theme, on your own device.",
      ] },
      { h: "Keeping and deleting", body: [
        "Traces are deleted after 30 days.",
        "You can remove your AI key at any time from the account menu.",
        "Deleting a chat hides it at once and deletes its traces. Its text is removed for good when your history needs the room, or when you delete your account.",
        "“Delete my account”, in the account menu, removes everything: your library and books, chats, traces, reports, usage counts, your key and your sign-ins. A waitlist request under your email is anonymised.",
      ] },
      { h: "Contact", body: ["Questions about your data, or a request to see or delete it: write to privacy@jrvn.site."] },
    ] as LegalSection[],
  },
  terms: {
    title: "Terms",
    docTitle: "Terms · LORE",
    lede: "The few rules of LORE’s beta, in plain English.",
    sections: [
      { h: "The beta", body: [
        "LORE is in a private, invite-only beta. It is provided as is: it may have bugs or get things wrong, and it may change or stop at any time.",
        "Answers are written by an AI model from your books. LORE cites the passages behind every sentence, so check anything that matters against them.",
        "If these terms change, the date at the top changes too.",
      ] },
      { h: "Your books", body: [
        "Upload only books you own, for your own personal use. Your books stay yours: LORE uses them only to answer your questions.",
      ] },
      { h: "Your AI key", body: [
        "You are responsible for your AI key and its usage, including any limits or charges from your provider. LORE uses it only for your own books and questions.",
      ] },
      { h: "Fair use", body: [
        "Use LORE as a reader would. No abuse and no scraping: no automated or bulk requests, no attempts to reach other readers’ data, and nothing that overloads or attacks the service.",
      ] },
      { h: "Accounts", body: [
        "We can disable an account that misuses the service. You can delete yours at any time with “Delete my account”.",
      ] },
      // TODO(user): who provides LORE (name or company), the governing law and where disputes are heard.
      { h: "The legal details", body: [
        "Who provides LORE, and the law that governs these terms, will be set out here before invitations go out. Questions meanwhile: privacy@jrvn.site.",
      ] },
    ] as LegalSection[],
  },
};

// Settings → AI providers in local mode: a self-hosted model on an OpenAI-compatible server (lore/web/local_model.py).
export const LOCAL_MODEL = {
  nowUsing: "Now using",
  source: { saved: "chosen here", "lore.toml": "from lore.toml" } as Record<string, string>,
  activeLine: (name: string, model: string | null, where: string | null) =>
    [name, model, where ? `at ${where}` : null].filter(Boolean).join(" · "),
  cloudTitle: "Gemini, Claude or OpenAI",
  cloudHint: "Cloud providers are set in lore.toml ([lore.llm] provider), with the key in an environment variable or ~/.config/lore. See docs/guide.md.",
  title: "Local model",
  lead: "A model on your own computer or network, served by llama-server, vLLM, LM Studio or Ollama (its /v1 address). Nothing leaves your machine.",
  addressLabel: "Server address",
  modelLabel: "Model name",
  modelHint: "As the server knows it, e.g. qwen2.5:3b-instruct-q4_K_M on Ollama.",
  keyLabel: "API key (optional)",
  keyKept: "A key is saved. Leave this empty to keep it.",
  keyPlaceholder: "Only if your server asks for one",
  clearKey: "Forget the saved key",
  test: "Test connection",
  testing: "Testing… (a first request may load the model)",
  testOk: (model: string, seconds: number) => `Connected: ${model} answered in ${seconds.toLocaleString("en")} s.`,
  testFailed: "Couldn't connect.",
  save: "Use this model",
  saving: "Saving…",
  saved: "Saved. Book processing and questions now use this model.",
  overrides: "A model chosen here overrides [lore.llm] in lore.toml and runs every step: reading books, building the graph, and answering.",
  remove: "Stop using it (back to lore.toml)",
  removed: "Back to lore.toml.",
  sizeNote: "Small models (under ~14B) make noticeably weaker graphs and answers; bigger is better.",
  errors: {
    bad_request: "Check the address (it starts with http:// or https://) and the model name.",
    unreachable: "LORE isn't reachable right now. Try again.",
  } as Record<string, string>,
  saveFailed: "That couldn't be saved. Please try again.",
};

// Self-host mode (LORE_SELFHOST): first-run setup, password sign-in, people and the AI provider for everyone.
export const SELFHOST = {
  setupTitle: "Create your admin account",
  setupLead: "This is a new LORE server. The account you create now runs it: you can add people and choose the AI model everyone uses.",
  codeLabel: "Setup code",
  codeHint: "LORE printed a one-time code in the server's log when it started. With Docker: docker compose logs lore | grep \"setup code\"",
  codeMissing: "Enter the setup code from the server's log.",
  wrongCode: "That setup code isn't right. Copy it from the server's log: docker compose logs lore | grep \"setup code\"",
  nameLabel: "Your name (optional)",
  emailLabel: "Email address",
  passwordLabel: "Password",
  confirmLabel: "Confirm password",
  newPasswordLabel: "New password",
  currentPasswordLabel: "Current password",
  passwordHint: "At least 8 characters.",
  createAdmin: "Create admin account",
  creating: "Creating…",
  mismatch: "The two passwords don't match.",
  tooShort: "Use at least 8 characters.",
  emailMissing: "Enter your email address.",
  setupDone: "The admin account already exists.",
  goSignIn: "Sign in",
  failed: "That didn't work. Check the server is running and try again.",
  signInTitle: "Sign in",
  signInLead: "Sign in to your LORE library.",
  signInButton: "Sign in",
  signingIn: "Signing in…",
  invalid: "That email and password don't match.",
  rateLimited: "Too many tries. Wait a few minutes and try again.",
  forgot: "Forgot your password? Ask the person who runs this server to reset it.",
  setTitle: "Choose your password",
  setLead: (email: string) => `For ${email}. You'll use it to sign in to this LORE server.`,
  setButton: "Save password and sign in",
  saving: "Saving…",
  linkInvalid: "This link has expired or was already used. Ask the person who runs this server for a new one.",
  // Settings → Account
  passwordSection: "Password",
  changePassword: "Change password",
  changed: "Password changed. Your other devices were signed out.",
  wrongCurrent: "Your current password isn't right.",
  // The admin page
  people: "People",
  peopleLead: "Each person gets their own private library and reading progress.",
  addPerson: "Add a person",
  personEmail: "Email",
  personName: "Name (optional)",
  personPassword: "Password (optional)",
  personPasswordHint: "Leave it empty to get a link they open to choose their own password.",
  add: "Add",
  added: (email: string) => `${email} can now sign in.`,
  addedWithLink: (email: string) => `Send ${email} this link (it works once, for 7 days):`,
  exists: "Someone with that email already has an account.",
  resetPassword: "Reset password",
  resetLink: "Get a reset link",
  resetDone: (email: string) => `${email}'s password was changed and their devices signed out.`,
  resetLinkFor: (email: string) => `Send ${email} this link to choose a new password (it works once, for 7 days):`,
  newPasswordFor: (email: string) => `New password for ${email}`,
  set: "Set",
  cancel: "Cancel",
  noPassword: "no password yet",
  // The admin page → AI provider for everyone
  providerTitle: "AI provider for everyone",
  providerLead: "The model that answers questions and processes books for everyone who hasn't added a key of their own.",
  providerNone: "Not set yet: each person needs their own key until you choose one.",
  providerNow: (label: string, model: string | null) => `Now: ${label}${model ? ` (${model})` : ""}`,
  choices: { gemini: "Gemini", anthropic: "Claude", openai: "OpenAI", openai_compatible: "Local model" } as Record<string, string>,
  providerLabel: "Provider",
  keyLabel: "API key",
  keyKept: (last4: string) => `Saved key ending ${last4}. Leave empty to keep it.`,
  keyFromEnv: "Using the key from LORE_LLM_API_KEY on the server. A key saved here replaces it.",
  modelLabel: "Model",
  modelHintCloud: "Optional for Gemini; for Claude or OpenAI, the model id (leave empty for LORE's suggestion).",
  addressLabel: "Server address",
  addressHint: "An OpenAI-compatible server, for example llama.cpp's llama-server. From inside Docker, a server on this computer is http://host.docker.internal:<its port>/v1 (llama-server must listen on 0.0.0.0).",
  localModelHint: "The model name as the server knows it (llama-server: any name works).",
  localKeyLabel: "API key (optional)",
  test: "Test connection",
  testing: "Testing…",
  testOk: (model: string, seconds: number) => `It works: ${model} answered in ${seconds} s.`,
  testFailed: "The test failed.",
  save: "Save for everyone",
  remove: "Remove",
  saved: "Saved. Everyone without their own key now uses it.",
  removed: "Removed. Each person needs their own key now.",
  usingServer: (label: string) => `Using the server's ${label}, set by your admin. You can still add your own key below.`,
  onboardAdmin: "You run this server: choose the AI model for everyone on the admin page.",
  onboardAdminLink: "Open the admin page",
  onboardUser: "Or ask the person who runs this server to set a model for everyone.",
};

// Reading progress sync from KOReader (Settings → Reading, the Library and the progress list). Pull only.
// Settings → Reading progress sync: the step-by-step guide for someone who has never set up KOReader sync. Open until
// sync is set up, then folded away. Menu names are KOReader's own.
export const KOSYNC_GUIDE = {
  toggle: "How do I set this up? (step by step)",
  stepsLabel: "Setting up KOReader progress sync",
  koreader: "KOReader",
  koreaderUrl: "https://koreader.rocks",
  newTab: "(opens in a new tab)",
  install: "on your e-reader or phone (it\u2019s free; on Android it\u2019s in F-Droid and on its GitHub releases page).",
  installPre: "Install ",
  sameFile: "Put the same book file in both places: upload it to LORE, and copy that exact file to your device. Don\u2019t download"
    + " the book again from somewhere else; KOReader recognises a book by its file, and another copy won\u2019t match.",
  register: "In KOReader, open the book, tap the top of the screen, then Tools (the wrench) \u2192 Progress sync \u2192"
    + " Register / Login. Make up a user name and password. KOReader\u2019s free server (sync.koreader.rocks) is used unless"
    + " you set a Custom sync server.",
  push: "In the same Progress sync menu, tick Automatically keep documents in sync, or read a little and choose Push"
    + " progress from this device now.",
  connect: "Here: enter the same server, user name and password, keep Standard and File contents, then Test connection,"
    + " Save and Sync now.",
  check: "The book shows Linked below, and your reading progress follows the chapter you\u2019re on in KOReader.",
  notFound: "Shows \u201cNot found on the server\u201d? Push progress from KOReader once more, and check it\u2019s the same file.",
  full: "The full guide",
  fullUrl: "https://github.com/Jatin-Roopchandani/LORE/blob/main/docs/guide.md#syncing-reading-progress-from-koreader",
  fullRest: " covers other servers (Booklore, Komga, Kavita, Calibre-Web Automated) and how positions map to chapters.",
};

export const KOSYNC = {
  title: "Reading progress sync",
  lead: "Read on KOReader? Connect it here and LORE follows where you are in each book by itself, so answers never"
    + " spoil what\u2019s ahead. LORE only reads your progress; it never changes it.",
  servers: "Besides KOReader\u2019s free server, this works with your own koreader-sync-server, Booklore, Komga, Kavita"
    + " and Calibre-Web Automated.",
  advanced: "Other sync servers and options",
  addressLabel: "Sync server",
  addressPlaceholder: "https://sync.koreader.rocks",
  // KOReader's own free sync server, the one its Progress sync uses unless told otherwise.
  defaultServer: "https://sync.koreader.rocks",
  useDefault: "Use KOReader\u2019s free server",
  addressHint: "The server you signed in to in KOReader (Tools \u2192 Progress sync). Signed up there without changing"
    + " anything? Use KOReader\u2019s free server.",
  addressOther: "Another server: use the address you gave KOReader, with its path, e.g. \u2026/api/koreader (Booklore),"
    + " \u2026/koreader (Komga) or \u2026/kosync (Calibre-Web Automated).",
  addressHosted: "On lore.jrvn.site the address must start with https:// and be on the public internet.",
  userLabel: "User name",
  userHint: "Komga: put your Komga API key in User name.",
  passwordLabel: "Password",
  passwordKept: "A password is saved. Leave this empty to keep it.",
  modeLabel: "Server type",
  modes: { standard: "Standard KOSync", cwa: "Calibre-Web Automated (Basic auth)" } as Record<"standard" | "cwa", string>,
  modeHint: "Standard servers get only a hash of your password, and LORE keeps only that. Calibre-Web Automated signs in with the password itself, so LORE keeps it, encrypted.",
  hashLabel: "Match books by",
  hashes: { binary: "File contents (KOReader's default)", filename: "File name" } as Record<"binary" | "filename", string>,
  sameFile: "A book links only when the file on your e-reader is exactly the file you uploaded to LORE. A copy that was"
    + " converted, downloaded again or edited by a library app (e.g. Calibre adding metadata) won\u2019t match.",
  test: "Test connection",
  testing: "Testing…",
  testOk: "Connected: the sync server accepted your sign-in.",
  testFailed: "Couldn't connect.",
  save: "Save",
  saving: "Saving…",
  saved: "Saved. LORE syncs before each question and every 10 minutes.",
  remove: "Turn off sync",
  removed: "Sync is off. Your reading progress stays where it is.",
  saveFailed: "That couldn't be saved. Please try again.",
  syncNow: "Sync now",
  syncing: "Syncing…",
  never: "Not synced yet.",
  lastSynced: (when: string) => `Last synced ${when}.`,
  lastError: (message: string) => `The last sync didn't work: ${message}`,
  moved: (titles: string[]) => (titles.length ? `Moved your progress in ${titles.join(", ")}.` : "Nothing new on the server."),
  booksTitle: "Your books",
  statuses: {
    linked: "Linked",
    not_found: "Not found on the server",
    unhashable: "Can't be linked (no original file)",
    unchecked: "Not checked yet",
    error: "Couldn't check",
  } as Record<"linked" | "not_found" | "unhashable" | "unchecked" | "error", string>,
  statusHints: {
    not_found: "Open it on your e-reader, or check it's the same file you uploaded.",
    unhashable: "LORE no longer has the file you uploaded, so it can't work out KOReader's id for it.",
  } as Partial<Record<"linked" | "not_found" | "unhashable" | "unchecked" | "error", string>>,
  percent: (fraction: number) => `${Math.round(fraction * 100)}%`,
  // The progress list and the Library: one short line per book.
  synced: (percent: string | null, device: string | null) =>
    `Synced from KOReader${percent ? ` · ${percent}` : ""}${device ? ` · ${device}` : ""}`,
  libraryTag: { linked: "KOReader: linked", not_found: "KOReader: not found", unhashable: "KOReader: can't link" } as
    Partial<Record<"linked" | "not_found" | "unhashable" | "unchecked" | "error", string>>,
  privacy: "LORE stores the server address, your user name, the password (or only its hash), and for each book its KOReader id and the last position it read.",
};
