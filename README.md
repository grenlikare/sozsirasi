# Söz Sırası · Konuşma Stüdyosu

Yetişkinler için görev temelli, aralıklı tekrarlı ve kanıta dayalı İngilizce konuşma pratiği stüdyosu.

## Özellikler
- **6 Düzey / 24 Konuşma Hedefi / 40 Senaryo:** A1'den C2'ye görev temelli konuşma akışı.
- **Aralıklı Kontrol Motoru:** İlk bağımsız başarı → 24 saat → 7 gün → 21 gün kontrol takibi ve gerçek dinleyici kanıtı.
- **4 Çalışma Biçimi:** Sesli yapay zekâ yönerge üretici + JSON değerlendirme aktarımı, gerçek kişi partner kartı, yazılı prova ve kendi kendine prova.
- **Gizlilik Odaklı:** Tüm veriler yalnızca kullanıcının tarayıcısında (`localStorage`) saklanır; V2–V5 yedekleri JSON olarak dışa/içe aktarılabilir.
- **GitHub Pages ve PWA Hazır:** Build adımı gerektirmeyen saf ES modülleri, tarayıcı Geri/İleri destekli hash yönlendirme (`#/plan`, `#/prova`, `#/yol`, `#/gunluk`, `#/rehber`) ve çevrimdışı kullanım için Service Worker.

## GitHub Pages'de Yayınlama
1. Bu klasördeki tüm dosyaları GitHub deponun ana dalına (`main`) yükle.
2. GitHub deposunda **Settings → Pages** bölümüne gir.
3. **Source** olarak **Deploy from a branch**, dal olarak `main` ve klasör olarak `/ (root)` seçip kaydet.
4. Birkaç dakika içinde site `https://<kullanici-adin>.github.io/<depo-adin>/` adresinde yayına alınır.

> Not: Tüm dosya yolları göreceli (`./`) tanımlandığı için hem kullanıcı kök alanında hem de alt depo yolunda sorunsuz çalışır.
