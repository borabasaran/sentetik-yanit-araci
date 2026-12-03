/**
 * Sentetik Yanıt Formuna "Üretim kimliği" alanını ekler (bir kez çalıştırılır).
 * Araç, aynı tıklamada üretilen altı satıra ortak bir kimlik yazar; öğrenci yeniden denerse
 * hangi altı satırın birlikte üretildiği analizde kesin olarak ayrılır.
 * Alan zaten varsa hiçbir şey yapmaz.
 */
function uretimKimligiAlaniniEkle() {
  var form = FormApp.openById('1ftdBlMYr0SXF9K619XPEKJba3D6ZwRqKftUPHFPD5Xk');
  var items = form.getItems();
  for (var i = 0; i < items.length; i++) {
    if (items[i].getTitle() === 'Üretim kimliği') { Logger.log('Alan zaten var; değişiklik yapılmadı.'); return; }
  }
  var yeni = form.addTextItem()
    .setTitle('Üretim kimliği')
    .setHelpText('Araç doldurur: aynı tıklamada üretilen altı satırın ortak kimliği.');
  items = form.getItems();
  for (var j = 0; j < items.length; j++) {
    if (items[j].getTitle() === 'Üretim zamanı') { form.moveItem(yeni.getIndex(), j + 1); break; }
  }
  Logger.log('"Üretim kimliği" alanı eklendi. Form: ' + form.getPublishedUrl());
}
