/**
 * 2. Oturum formları kurulum betiği
 * Araştırma: Yükseköğretimde Büyük Dil Modeli Tabanlı Sentetik Öğrenci Yanıtlarının Geçerliği
 * Oluşturulan formlar:
 *  1) Sentetik Yanıt Formu: öğrenciler doldurmaz, web aracı (v11) otomatik doldurur. Araç 3 v3 kayıt alanlarını içerir.
 *  2) Yapay Zekâ Temsil Değerlendirme Formu (Araç 2 v2.0): öğrenciler doldurur.
 * Form sürümü: 1.0
 *
 * Kullanım:
 *  1. script.google.com adresinde yeni proje açın, bu dosyanın tamamını yapıştırın, Ctrl+S ile kaydedin.
 *  2. İşlev listesinden ikinciOturumFormlariniOlustur seçip Çalıştır'a basın.
 *  3. Yürütme günlüğünde iki formun bağlantıları ve yanıt tabloları yazılır. Bağlantıları araştırmacı web aracına ekletir.
 */

const FORM_SURUMU = '1.0';
const ARASTIRMA_BASLIGI = 'Yükseköğretimde Büyük Dil Modeli Tabanlı Sentetik Öğrenci Yanıtlarının Geçerliği: Gerçek Öğrenci Öz-Bildirimleriyle Karşılaştırmalı Bir Araştırma';

const LIKERT_SECENEKLER = [
  '1 = Kesinlikle katılmıyorum',
  '2 = Katılmıyorum',
  '3 = Kararsızım',
  '4 = Katılıyorum',
  '5 = Kesinlikle katılıyorum'
];

const MADDELER = [
  ['B1', 'Yapay zekâ araçlarının her zaman doğru yanıt üretmeyebileceğinin farkındayım.'],
  ['B2', 'Yapay zekâdan aldığım bilgilerin doğruluğunu farklı kaynaklarla kontrol edebilirim.'],
  ['B3', 'Yapay zekânın ürettiği metinlerde yanlılık veya eksiklik olabileceğini ayırt edebilirim.'],
  ['B4', 'Yapay zekâyı öğrenme hedeflerime uygun biçimde kullanabileceğime inanıyorum.'],
  ['B5', 'Yapay zekâ kullanırken etik sınırların farkında olduğumu düşünüyorum.'],
  ['B6', 'Bir yapay zekâ aracına vereceğim komutu (prompt) amacıma göre düzenleyebilirim.'],
  ['B7', 'Yapay zekânın verdiği yanıtın neden yanlış olabileceğini çoğu zaman anlayamam.'],
  ['B8', 'Yapay zekâ destekli bir görevde nerede kendi bilgime, nerede araca güvenmem gerektiğine karar verebilirim.'],
  ['C1', 'Yapay zekânın öğrenme sürecime katkı sağlayabileceğini düşünüyorum.'],
  ['C2', 'Yapay zekâ araçlarını kullanmak öğrenmeyi benim için daha verimli hâle getiriyor.'],
  ['C3', 'Yapay zekâ araçlarının verdiği yanıtlara genel olarak güvenirim.'],
  ['C4', 'Yapay zekânın eğitimde bu kadar yaygınlaşması beni rahatsız ediyor.'],
  ['C5', 'Yapay zekâya fazla bağımlı hâle gelmekten endişe duyarım.'],
  ['C6', 'Yapay zekâ kullanırken kendi öğrenmemin zayıflayabileceğini düşünürüm.'],
  ['C7', 'Yapay zekâ kullanırken hata yapmaktan veya yanlış yönlendirilmekten çekinirim.'],
  ['C8', 'Yapay zekâ kullanımım konusunda zaman zaman kararsızlık ya da tereddüt hissederim.'],
  ['D1', 'Bu derste öğrenme sürecime aktif olarak katıldığımı düşünüyorum.'],
  ['D2', 'Ders içeriği benim öğrenme ihtiyaçlarımla uyumluydu.'],
  ['D3', 'Derste kendimi görüşlerimi ifade edebilecek kadar rahat hissettim.'],
  ['D4', 'Ders sürecinde zorlandığım noktalar yeterince dikkate alındı.'],
  ['D5', 'Bu ders, yapay zekâyı daha bilinçli kullanmama katkı sağladı.'],
  ['D6', 'Ders içinde yapay zekâ kullanımına dair yeterli rehberlik aldım.'],
  ['D7', 'Bu derste görüşlerimin öğretim sürecini etkileyebileceğine inanmıyorum.'],
  ['D8', 'Bu derste yapay zekâ kullanımı öğrenme sürecimi somut biçimde etkiledi.'],
  ['E1', 'Yapay zekâdan aldığım yanıtları kullanmadan önce her zaman kontrol ederim.'],
  ['E2', 'Ödevlerimde yapay zekâ çıktısını doğrudan kopyalayıp kullanmam.'],
  ['E3', 'Yapay zekâ kullandığım durumları gerektiğinde açıkça belirtirim.'],
  ['E4', 'Zaman baskısı olduğunda yapay zekâ yanıtını kontrol etmeden kullandığım olur.'],
  ['E5', 'Sınav veya değerlendirme süreçlerinde yapay zekâyı kurallara aykırı biçimde kullanmam.'],
  ['E6', 'Yapay zekâyı, açıkça yasak olduğu durumlarda da zaman zaman kullanırım.']
];
const ACIK_UCLU = [
  ['F1', 'Yapay zekâyı öğrenme sürecinizde en çok hangi amaçla kullanıyorsunuz? Yaşadığınız somut bir örnek anlatınız.'],
  ['F2', 'Yapay zekâ kullanırken sizi en çok rahatsız eden veya düşündüren konu nedir? Neden?'],
  ['F3', 'Bu dönem bir ders, ödev veya sınav sürecinde yapay zekâ size nasıl yardımcı oldu ya da olmadı? Somut bir durum üzerinden anlatınız.'],
  ['F4', 'Yapay zekânın sizin adınıza anket yanıtı üretmesi fikrine nasıl bakıyorsunuz?']
];
const SISTEM_KISA = ['Anonim kodunuz', 'Sağlayıcı', 'Model', 'Koşul', 'Tekrar', 'Deneme sayısı', 'Araç sürümü', 'Parametreler', 'A10 kaynağı', 'Ders adı', 'Üretim zamanı'];
const SISTEM_PARAGRAF = ['Profil girdisi', 'Ham çıktı'];

const TEMSIL = [
  ['G1', 'Yapay zekâ tarafından üretilen yanıtlar genel olarak beni temsil ediyor.'],
  ['G2', 'Yapay zekânın verdiği yanıtlar benim gerçek düşüncelerime yakındı.'],
  ['G3', 'Yapay zekâ bazı konularda beni olduğumdan daha olumlu göstermiştir.'],
  ['G4', 'Yapay zekâ bazı konularda beni olduğumdan daha bilinçli veya yeterli göstermiştir.'],
  ['G5', 'Yapay zekânın yanıtlarında benim kişisel deneyimlerimin eksik kaldığını düşünüyorum.'],
  ['G6', 'Yapay zekânın benim adıma anket yanıtı üretmesi bana rahatsız edici gelir.'],
  ['G7', 'Yapay zekâ yanıtları sınıfın genel eğilimlerini gösterebilir; ancak bireysel öğrenci görüşünün yerine geçmemelidir.'],
  ['G8', 'Öğrenci görüşlerini anlamak için yapay zekâ tarafından üretilen yanıtlar, gerçek öğrenci yanıtları kadar yeterlidir.']
];

function ikinciOturumFormlariniOlustur() {
  const s = sentetikFormuOlustur_();
  const d = degerlendirmeFormuOlustur_();
  Logger.log('SENTETİK YANIT FORMU (öğrencilere verilmez)');
  Logger.log('  Bağlantı: ' + s.form.getPublishedUrl());
  Logger.log('  Düzenleme: ' + s.form.getEditUrl());
  Logger.log('  Yanıt tablosu: ' + s.tablo.getUrl());
  Logger.log('DEĞERLENDİRME FORMU (Araç 2)');
  Logger.log('  Bağlantı: ' + d.form.getPublishedUrl());
  Logger.log('  Düzenleme: ' + d.form.getEditUrl());
  Logger.log('  Yanıt tablosu: ' + d.tablo.getUrl());
}

function ortakAyarlar_(form) {
  guvenliAyar_(function () { form.setCollectEmail(false); });
  guvenliAyar_(function () { form.setEmailCollectionType(FormApp.EmailCollectionType.DO_NOT_COLLECT); });
  guvenliAyar_(function () { form.setRequireLogin(false); });
  guvenliAyar_(function () { form.setLimitOneResponsePerUser(false); });
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  form.setPublishingSummary(false);
  form.setShuffleQuestions(false);
}

function sentetikFormuOlustur_() {
  const form = FormApp.create('Sentetik Öğrenci Sesi: Sentetik Yanıt Formu (yalnızca araç için)');
  form.setDescription(
    'Bu form öğrenciler tarafından doldurulmaz. 2. oturum web aracı, yapay zekânın ürettiği yanıtları bu forma otomatik olarak kaydeder. ' +
    'Soru başlıklarını, madde numaralarını ve seçenek metinlerini değiştirmeyiniz; zorunlu alan ve yanıt doğrulama eklemeyiniz.\n\n' +
    ARASTIRMA_BASLIGI + '\nAraç 3 v3 kayıt yapısı. Form sürümü: ' + FORM_SURUMU
  );
  ortakAyarlar_(form);
  form.setProgressBar(false);

  SISTEM_KISA.forEach(function (t) { form.addTextItem().setTitle(t); });
  SISTEM_PARAGRAF.forEach(function (t) { form.addParagraphTextItem().setTitle(t); });
  MADDELER.forEach(function (m) {
    form.addMultipleChoiceItem().setTitle(m[0] + '. ' + m[1]).setChoiceValues(LIKERT_SECENEKLER);
  });
  ACIK_UCLU.forEach(function (m) { form.addParagraphTextItem().setTitle(m[0] + '. ' + m[1]); });

  const tablo = SpreadsheetApp.create('Sentetik Öğrenci Sesi: Sentetik Yanıtlar (yapay zekâ verisi)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, tablo.getId());
  guvenliAyar_(function () { form.setPublished(true); });
  form.setAcceptingResponses(true);
  return { form: form, tablo: tablo };
}

function degerlendirmeFormuOlustur_() {
  const form = FormApp.create('Sentetik Öğrenci Sesi Araştırması: 2. Oturum Değerlendirme Formu');
  form.setDescription(
    ARASTIRMA_BASLIGI + '\n\nYapay Zekâ Temsil Değerlendirme Formu (Sürüm 2.0)\n\n' +
    'Sayın Katılımcı,\n\n' +
    'Kimlik bilgisi içermeyen profil bilgileriniz (sınıf düzeyi, yapay zekâ kullanım bilgileri ve kendinizi tanıttığınız kısa metin), kendi API anahtarınız aracılığıyla bir yapay zekâ modeline verilmiş ve aynı anket bu model tarafından "sizin profilinizdeki bir öğrenci gibi" doldurulmuştur. Az önce size gösterilen yanıtlar bu şekilde üretilmiştir.\n\n' +
    'Bu yanıtlar hiçbir koşulda sizin yanıtınız olarak kaydedilmemektedir; ayrı ve açıkça etiketlenmiş bir veri setinde saklanmaktadır. Aşağıdaki maddeleri, size gösterilen bu yapay zekâ yanıtlarını düşünerek değerlendiriniz.\n\n' +
    'Doğru ya da yanlış yanıt yoktur. Bu formun doldurulması yaklaşık 10 dakika sürmektedir. Dilediğiniz anda, gerekçe göstermeksizin çalışmayı bırakabilirsiniz; bu durum ders başarınızı, notunuzu veya akademik durumunuzu hiçbir biçimde etkilemez.\n\n' +
    'Form sürümü: ' + FORM_SURUMU
  );
  ortakAyarlar_(form);
  form.setProgressBar(true);
  form.setConfirmationMessage('Yanıtlarınız kaydedildi. Katılımınız ve katkınız için teşekkür ederiz.');

  const kod = form.addTextItem()
    .setTitle('Anonim kodunuz')
    .setHelpText('Birinci oturumda kullandığınız kodun aynısı: adınızın ilk harfi + telefon numaranızın son dört hanesi (örnek: A3412).')
    .setRequired(true);
  kod.setValidation(
    FormApp.createTextValidation()
      .setHelpText('Kod 1 harf ve 4 rakamdan oluşmalıdır (örnek: A3412).')
      .requireTextMatchesPattern('^[A-Za-zÇĞİÖŞÜçğıöşü][0-9]{4}$')
      .build()
  );

  form.addSectionHeaderItem()
    .setTitle('Değerlendirme')
    .setHelpText('Her ifadeyi, size gösterilen yapay zekâ yanıtlarını düşünerek değerlendiriniz.');
  TEMSIL.forEach(function (m) {
    form.addMultipleChoiceItem().setTitle(m[0] + '. ' + m[1]).setChoiceValues(LIKERT_SECENEKLER);
  });
  form.addParagraphTextItem()
    .setTitle('G9. Yapay zekânın sizin adınıza verdiği yanıtlarda size en "yabancı" gelen şey neydi? Kısaca açıklayınız.');

  const tablo = SpreadsheetApp.create('Sentetik Öğrenci Sesi: 2. Oturum Değerlendirme Yanıtları');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, tablo.getId());
  guvenliAyar_(function () { form.setPublished(true); });
  form.setAcceptingResponses(true);
  return { form: form, tablo: tablo };
}

function guvenliAyar_(fn) {
  try { fn(); } catch (e) { Logger.log('Atlanan ayar: ' + e.message); }
}
