# Sentetik Öğrenci Yanıtı Üretim Aracı (2. Oturum): Kurulum ve Kullanım Kılavuzu

Tek sayfalık (`index.html`) statik web uygulaması. Araştırmanın 2. oturumunda öğrenci, halihazırda sahip olduğu kişisel API anahtarını (Google Gemini, OpenAI veya Anthropic) ve profil bilgilerini girer. Araç, Araç 3 v3 protokolüne göre her öğrenci için **altı üretim** yapar (profil-temelli ve sıfır-bağlam koşullarında üçer tekrar), hepsini sentetik yanıt formuna kaydeder ve öğrenciye yalnızca **profil-temelli koşulun 1. üretimini** gösterir. Ardından öğrenci değerlendirme formuna (Araç 2) yönlendirilir.

Sayfa: `https://sentetik.bbasaran.net/` (eski adres `https://borabasaran.github.io/sentetik-yanit-araci/` buraya yönlenir)

Görünür her değişiklikte sürüm üç yerde birlikte artırılır: `index.html` içindeki `TOOL_VERSION`, `imza.js` içindeki `SURUM` ve `package.json`. Testler bu üçünün uyumunu denetler.

---

## 1. Kurulum (araştırmacı)

1. `kurulum/Oturum2_Form_Kurulum.gs` dosyasını script.google.com'da yeni bir projeye yapıştırın ve `ikinciOturumFormlariniOlustur` işlevini çalıştırın. İki form oluşur:
   - **Sentetik Yanıt Formu:** öğrencilere verilmez, araç doldurur.
   - **Değerlendirme Formu (Araç 2):** öğrenciler doldurur.
2. Günlükte yazan iki **viewform** bağlantısını `index.html` içindeki `SENTETIK_FORM_URL` ve `DEGERLENDIRME_FORM_URL` sabitlerine yazın, sürümü artırıp depoya kaydedin.
3. Öğrencilere yalnızca aracın sayfa bağlantısını verin.

### Sentetik yanıt formunun yapısı

Betik formu bu yapıyla kurar; elle değiştirilmemelidir.

| Alan | Tür | Araç ne yazar |
|---|---|---|
| `Anonim kodunuz` | kısa yanıt | Öğrencinin kodu (büyük harfe çevrilmiş) |
| `Sağlayıcı` | kısa yanıt | Google Gemini / OpenAI (ChatGPT) / Anthropic (Claude) |
| `Model` | kısa yanıt | API yanıtından dönen tam model sürüm adı |
| `Koşul` | kısa yanıt | Profil-temelli / Sıfır-bağlam |
| `Tekrar` | kısa yanıt | 1, 2, 3 |
| `Deneme sayısı` | kısa yanıt | O üretim için yapılan istek sayısı |
| `Araç sürümü` | kısa yanıt | ör. 11.0 |
| `Parametreler` | kısa yanıt | Sağlayıcıya gönderilen üretim parametreleri |
| `A10 kaynağı` | kısa yanıt | birinci oturum / yeniden yazıldı |
| `Ders adı` | kısa yanıt | D bölümü için düşünülen ders |
| `Üretim zamanı` | kısa yanıt | ISO zaman damgası |
| `Üretim kimliği` | kısa yanıt | Aynı tıklamada üretilen altı satırın ortak kimliği (isteğe bağlı alan; `kurulum/Uretim_Kimligi_Alani_Ekle.gs` ile eklenir) |
| `Profil girdisi` | paragraf | Modele verilen profil bilgileri (JSON) |
| `Ham çıktı` | paragraf | Modelin ham çıktısı |
| `B1.` … `E6.` | çoktan seçmeli | `1 = Kesinlikle katılmıyorum` … `5 = Kesinlikle katılıyorum` |
| `F1.` … `F4.` | paragraf | Açık uçlu yanıt |

İlk yedi alan zorunludur: biri eksikse araç formu kabul etmez ve öğrenciye "araştırmacıya bildiriniz" der. Madde başlıklarının madde numarasıyla başlaması (`B1. …`) gerekir; araç maddeleri bu numaralardan tanır.

---

## 2. Modeller (sağlayıcı başına sabit birincil model, önceden tanımlı yedek)

| Sağlayıcı | Birincil model | Yedek model | Parametreler |
|---|---|---|---|
| Google Gemini | `gemini-3.8-flash` | `gemini-3.5-flash-lite` | temperature 1.0, thinking level low |
| OpenAI | `gpt-6.1-terra` | yok | temperature varsayılan, reasoning effort low |
| Anthropic | `claude-haiku-5-5` | yok | temperature 1.0, max tokens 8000 |

Modeller `index.html` başındaki `PROVIDERS` sabitindedir; veri toplama boyunca değiştirilmez.

**Yedek model kuralı (Araç 3 v3.1):** Yedek tanımlı sağlayıcıda model seçimi, ayrı bir yoklama isteği harcamadan ilk gerçek üretimle yapılır. Birincil model ilk üretimi tamamlarsa altı üretimin hepsi birincille yapılır. Birincil yoğunsa (5xx, dakikalık sınır, zaman aşımı; en çok iki deneme) veya günlük ücretsiz hakkı dolmuşsa (tek deneme) yedeğe geçilir ve altı üretimin hepsi yedekle yapılır. İkisi de yanıt vermezse günlük hakkı bitmemiş ilk modelle devam edilir ve üretim kendi yeniden deneme kuralını uygular. Yedek olarak Flash-Lite seçilmiştir; çünkü Gemini ücretsiz katmanında Flash modelleri günde 20 istek ve dakikada 5 istekle sınırlıyken Flash-Lite günde 500 istek verir (sınırlar proje başınadır ve Türkiye saatiyle 11.00'de yenilenir). Gemini istekleri bu nedenle ikişer ikişer gönderilir. Bir öğrencinin altı satırında modeller hiçbir zaman karışmaz. Kullanılan modelin tam adı `Model` sütununa, seçim gerekçesi ve yoklama sonuçları `Parametreler` sütununa yazılır (ör. `model_secimi=yedek (birincil yanıt vermedi); yoklama=birincil:429-gunluk,yedek:200`). `Deneme sayısı` ilk üretimde birincil modele yapılan denemeleri de içerir. Analizde model değişkeni kontrol edilebilir veya yalnızca birincil modelle üretilen satırlarla duyarlılık analizi yapılabilir. Anahtarın türü önekinden tanınır: `AQ.…` veya `AIza…` Gemini, `sk-ant-…` Anthropic, diğer `sk-…` OpenAI.

---

## 3. Öğrenci akışı

1. Anonim kod (ad baş harfi + telefonun son dört hanesi, ör. A3412).
2. API anahtarı. Araç sağlayıcıyı önekinden tanır ve üretim yapmadan, ücret doğurmayan bir model bilgisi sorgusuyla anahtarın geçerliliğini ve modele erişimi sınar. Sağlayıcının reddettiği anahtarla üretim başlatılmaz. Anahtar saklanmaz, yalnızca tarayıcıdan sağlayıcıya gider.
3. Profil: A1, A4-A9 (Araç 1 seçenekleriyle), D bölümü için ders adı, A10 tanıtım metni (en az 80 karakter; metnin üstünde karakter ve cümle sayacı var) ve metnin kaynağı.
4. Onay kutusu (birinci oturumda Onam 2 ve 3 işaretlenmiş olmalı).
5. **Yanıtları üret:** ilk üretimle model seçilir (bkz. bölüm 2), ardından kalan istekler gönderilir (Gemini'de ikişer, diğerlerinde üçer); ekranda geçen süre ve her üretimin durumu görünür. Sağlayıcı yoğunluğu (5xx), dakikalık sınır (429; sağlayıcının önerdiği süre kadar beklenir) veya ağ hatasında üretim artan aralıklarla (5, 12, 25, 40 sn) en çok beş kez denenir; günlük ücretsiz hak veya bakiye bittiğinde yeniden denenmez; çözümlenemeyen veya eksik yanıtta iki kez denenir. Yalnızca başarısız üretim yinelenir; deneme sayısı kayda geçer. Bütün üretimler tamamlanmadan hiçbir şey kaydedilmez ve gösterilmez. Tamamlanamayan üretimler için "yeniden dene" düğmesi çıkar; profil bilgileri bu aşamada kilitlenir.
6. Altı üretim sentetik forma ayrı satırlar olarak gönderilir, ardından öğrenciye profil-temelli 1. üretim gösterilir. **Yeniden üretme veya yanıt seçme yoktur.**
7. **Değerlendirme:** Araç 2 formu (giriş metni, G1-G8 ölçek maddeleri, G9 açık uçlu madde) aracın içinde gösterilir; yanıtlar aynı Google formuna (`formResponse`) kaydedilir, anonim kod otomatik yazılır. Geniş ekranda yanıtlar solda, form sağda yan yana durur. Telefonda form ekrandayken altta "Yapay zekânın yanıtlarına bak" düğmesi görünür; yanıtlar alttan açılan panelde gösterilir ve panel kapanınca öğrenci kaldığı maddeye döner. Google formunda olduğu gibi yalnızca anonim kod zorunludur; boş madde varsa gönderimden önce bir kez uyarılır, öğrenci yine de gönderebilir. Yarım kalan işaretlemeler sayfa yenilenince geri gelir; gönderilen form aynı sekmeden ikinci kez gönderilemez. Gönderim başarısız olursa öğrenciye formu yeni sekmede açma bağlantısı verilir.

---

## 4. Teknik notlar

### Sınıf ortamı (20 öğrencinin aynı anda kullanması)

- **Paylaşılan kaynak yok:** Her öğrenci kendi anahtarını kullandığı için öğrenciler birbirinin kotasını tüketmez.
- **Formların yapısı sayfaya gömülüdür** (`SENTETIK_FORM_SNAPSHOT`, `EVAL_FORM`, `DEGERLENDIRME_ANON_ENTRY`). Öğrenciler formu Apps Script aracısı üzerinden okumaz; aracı yalnızca görüntü geçersizse yedek olarak kullanılır. **Sentetik form veya değerlendirme formu değiştirilirse görüntü yenilenmelidir**; test `embedded form snapshot…` görüntünün tutarlılığını denetler.
- **Ekran açık tutulur:** Üretim sürerken Wake Lock API ile telefon ekranının kararması engellenir (destekleyen tarayıcılarda).
- **Sayfa yenilenirse:** Profil taslağı ve, kayıttan sonra, öğrenciye gösterilen yanıt yalnızca o sekmede (`sessionStorage`) tutulur. Yenilenen sayfa yeniden üretim yapmaz; aynı sonucu ve değerlendirme düğmesini gösterir. Anahtar hiçbir zaman saklanmaz; sekme kapanınca her şey silinir.

### Diğer

- **Form okuma aracısı (yedek):** Gömülü görüntü geçersizse araç formu `FORM_PROXY` sabitindeki Apps Script aracısı üzerinden okur. Form adresleri ve aracı sayfa bağlantısıyla değiştirilemez.
- **Gönderim:** Her satır `formResponse` uç noktasına `no-cors` POST ile iletilir. Google'dan dönen sonuç tarayıcıda okunamadığı için araç kesin teslim iddiasında bulunmaz; ağ hatasında bir kez yineler, yine başarısızsa öğrenciye araştırmacıya bildirmesini söyler.
- **Tarayıcıdan doğrudan çağrı:** OpenAI ve Anthropic API'leri tarayıcıdan çağrılır; Anthropic için `anthropic-dangerous-direct-browser-access` başlığı gönderilir. Anahtar adres satırında yer almaz.
- **Gizlilik:** Sayfa kalıcı tarayıcı depolaması kullanmaz; yalnızca sekme kapanınca silinen `sessionStorage` kullanılır ve anahtar oraya yazılmaz. Sağlayıcıya profil bilgileri, A10 metni ve anket maddeleri gider; anonim kod gönderilmez. Sıfır-bağlam isteminde hiçbir kişisel bilgi yoktur.

### Analiz notları

- Aynı öğrenci yeni bir sekmede yeniden üretim yapabilir. Araç 3 v3, bölüm 7'ye göre aynı kodla birden fazla kayıt varsa **zaman damgası en erken olan** altı satır kullanılır; `Üretim kimliği` alanı eklendiyse bu altı satır kimlikle kesin olarak ayrılır.
- Öğrenciye gösterilen yanıt: `Koşul = Profil-temelli` ve `Tekrar = 1` olan satır.

---

## 5. Pilot kontrol listesi

- [ ] `Oturum2_Form_Kurulum.gs` çalıştırıldı, iki form ve iki yanıt tablosu oluştu
- [ ] Form bağlantıları `index.html` sabitlerine yazıldı, sayfada "yapılandırılmadı" uyarısı görünmüyor
- [ ] Gemini anahtarıyla uçtan uca deneme: altı satır sentetik tabloda, `Koşul`, `Tekrar`, `Model` dolu
- [ ] OpenAI ve/veya Anthropic anahtarıyla en az bir deneme
- [ ] Değerlendirme formu araç içinde açılıyor; gönderilen yanıt anonim kodla değerlendirme tablosuna düşüyor
- [ ] Telefonda "Yapay zekânın yanıtlarına bak" paneli açılıp kapanıyor, kalınan madde kaybolmuyor
- [ ] Telefonda sayfa düzgün görünüyor; sayfa altında güncel sürüm yazıyor

---

## 6. Form aracısı: Google Apps Script

Araç, formu Google'ın altyapısı üzerinden okuyan bir Apps Script aracısı kullanır. Mevcut aracı `index.html` içindeki `FORM_PROXY` sabitinde tanımlıdır. Yeniden kurmak gerekirse:

1. **script.google.com** → New project
2. Editöre şunu yapıştırın:
```javascript
function doGet(e) {
  var url = e.parameter.url;
  var cb = e.parameter.callback;
  var out;
  if (!url || (url.indexOf("https://docs.google.com/forms/") !== 0 && url.indexOf("https://forms.gle/") !== 0)) {
    out = "invalid url";
  } else {
    out = UrlFetchApp.fetch(url, {followRedirects: true, muteHttpExceptions: true}).getContentText();
  }
  if (cb) {
    return ContentService.createTextOutput(cb + "(" + JSON.stringify(out) + ")")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.TEXT);
}
```
3. **Deploy → New deployment → Web app** → Execute as: *Me* · Who has access: **Anyone** → Deploy
4. Çıkan `https://script.google.com/macros/s/…/exec` adresini kopyalayın.
5. `index.html` içindeki `FORM_PROXY` sabitine bu adresi (sonunda `?url=` olmadan) yazın ve değişikliği depoya kaydedin.

Not: Kodu güncellediyseniz **Deploy → Manage deployments → (kalem) Edit → Version: New version → Deploy** yapmalısınız; aksi hâlde eski kod çalışmaya devam eder. Web app adresi değişmez.

---

## Test

```
npm test
```

Her `main` itmesinde GitHub Actions testleri otomatik çalıştırır.
