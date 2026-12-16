# GitHub Copilot Çalışma ve Kodlama Kuralları

Bu repodaki tüm issue çözümleri ve Pull Request (PR) değişiklikleri aşağıdaki kurallara kesin olarak uymalıdır.

## 1. Proje Özeti ve Mimari (Repoya Özel)
- **Proje Amacı:** E-kitapları karakter, mekân, grup ve olaylardan oluşan bir bilgi grafiğine dönüştürerek okuma ilerlemesine göre spoiler'sız, her cümlesi metinden kaynaklı soru-cevap, grafik keşfi ve MCP erişimi sunan yerel öncelikli yapay zekâ okuyucu (LORE).
- **Teknoloji Yığını:** Python 3.12+ (`uv`) + FastAPI + Uvicorn + Pydantic + Kuzu (graf) + LanceDB (vektör) + SQLAlchemy / Alembic (SQLite / PostgreSQL) + Typer CLI + MCP + EbookLib / PyMuPDF; TypeScript + React 18 + Vite + Sigma.js / Graphology (`web/`, Vitest + Playwright); Docker Compose.
- **Mimari Desen:** İstemci-Sunucu modüler monolit; Python arka ucu (`lore/`) çıkarım boru hattı, sorgu/grafik motoru, işçi kuyruğu, FastAPI web API'si ve MCP sunucusunu barındırırken, `web/` React SPA statik çıktı olarak `lore/web/static/` altına derlenir.
- **Kritik Dizinler:**
  - `lore/` — Python çekirdek paketi (çıkarım, bilgi grafiği, sorgu motoru, web API, CLI, MCP sunucusu)
  - `web/src/` — TypeScript + React + Sigma.js web arayüzü kaynak kodları ve Vitest testleri
  - `tests/` ve `web/e2e/` — Python (`pytest`) ve uçtan uca (`Playwright`) test dosyaları
  - `deploy/`, `docker-compose.yml`, `lore.toml`, `.github/workflows/` — Dağıtım, Docker, yapılandırma ve CI iş akışı dosyaları

## 2. Issue Sözleşmesi ve Kapsam Kuralları
Bu repodaki issue'lar standart bir teknik reçete formatıyla açılır. Kodlamaya başlamadan önce issue'nun tamamını oku ve şu kurallara uy:
1. **Planı Takip Et:** Issue içindeki **"Uygulama Planı"** adımlarını belirtilen dosya yolları üzerinde sırayla uygula.
2. **Sınırları İhlal Etme:** **"Dokunulmaması Gereken Alanlar"** bölümünde listelenen dosya, modül ve davranışlara kesinlikle dokunma.
3. **Gereksiz Refactor Yasağı:** İlgili issue kapsamı dışındaki dosyalarda kod temizliği, yeniden adlandırma, import sıralama veya formatlama değişikliği yapma; `git diff` yalnızca istenen değişikliği içermelidir.
4. **Belirsizlik Durumu:** Issue'daki bir dosya yolu veya sembol mevcut kod tabanıyla uyuşmuyorsa tahmini bir çözüm uydurma; PR veya issue yorumunda uyumsuzluğu açıkça raporla.

## 3. Kod Stili ve Dil Kuralları
- **Kod Dili:** Değişken, fonksiyon, sınıf, dosya adları ve teknik kod içi yorumlar **İngilizce** yazılır.
- **Kullanıcı Arayüzü (UI) Dili:** Uygulama içi metinler, hata mesajları ve kullanıcıya görünen etiketler **Türkçe** yazılır (aksi issue'da belirtilmedikçe). Mevcut metin kaynakları (`strings.xml`, `i18n` vb.) varsa sabit metin (hardcoded string) yazmak yerine bunları kullan.
- **Mevcut Desene Uyum:** Yeni bir mimari yaklaşım getirmek yerine dosyanın ve projenin mevcut adlandırma, durum yönetimi (state management) ve stil alışkanlıklarını koru.
- **Hata ve Uç Durum Yönetimi:** Boş veri, `null`, ağ kopması ve geçersiz kullanıcı girdisi gibi uç durumları sessizce yutma; güvenli varsayılanlarla veya anlamlı hata yakalama ile yönet.
- **Ölü Kod Bırakma:** Kullanılmayan import, yorum satırına alınmış eski kod bloğu veya geçici debug logları bırakma.

## 4. Bağımlılık ve Güvenlik Kuralları
- **Yeni Paket Yasağı:** Issue metninde açıkça onaylanmadıkça yeni harici kütüphane, SDK veya bağımlılık ekleme.
- **Gizli Bilgi Koruması:** API anahtarı, token, şifre, sunucu IP'si veya `.env` içeriğini asla koda gömme ve repoya ekleme.
- **Derleme Çıktıları:** Build artifaktlarını (`.apk`, `dist/`, `node_modules/`, `__pycache__/`, `.gradle/` vb.) commit etme.

## 5. Derleme, Lint ve Test Komutları
PR açmadan önce ilgili komutları çalıştır ve hatasız tamamlandığını doğrula (issue içinde özel bir **"Doğrulama Komutları"** bölümü varsa öncelik onundur):

```bash
# Node / Web (tip kontrolü, birim testleri ve derleme):
cd web && npx tsc --noEmit && npm test && npm run build

# Python (yerel Ollama gerektirmeyen testler):
uv run pytest -q -m "not live"
```

## 6. Pull Request ve Raporlama Kuralları
- Değişiklikleri doğrudan `main` dalına değil, yeni bir branch üzerinden Pull Request olarak gönder.
- PR açıklamasını **Türkçe** yaz ve aşağıdaki şablonu kullan:
  - **Özet:** Yapılan değişikliğin 2-3 maddelik net özeti ve ilgili issue bağlantısı (`Closes #ISSUE_NO`).
  - **Değişen Dosyalar:** Dokunulan her dosyanın ve yapılan işlemin tek satırlık listesi.
  - **Kabul Kriterleri Kontrolü:** Issue'daki her kabul kriterinin karşılandığına dair kısa teyit.
  - **Doğrulama Çıktısı:** Çalıştırılan build/lint/test komutları ve sonuçları (ortam kısıtı nedeniyle çalıştırılamayan komut varsa açıkça belirt).
