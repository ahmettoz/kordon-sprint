# 🏁 Kordon Sprint

**İzmir Kordon'da geçen, ücretsiz, low-poly bir tarayıcı yarış oyunu.**
*A free low-poly browser racing game set on İzmir's Kordon seafront.*

![Kordon Sprint](docs/ekran.png)

## Oyna / Play
Kurulum yok, indirme yok. Telefonda ve bilgisayarda tarayıcıda çalışır.
No install, no download. Runs in the browser on phones and computers.

## Özellikler / Features
- 🎰 **Yarış çarkı:** Pisti, saati ve rakipleri oyuncu seçmez, çark rastgele verir
  (Kordon Turu, Saat Kulesi Sprinti, Konak Dönüşü × Gün batımı / Öğle / Gece × Kolay / Normal / Zor)
- 🔁 Alsancak ⇄ Konak Saat Kulesi arası 3 turluk tur yarışı ve sprintler
- 🌅 Gün batımı, öğle ve gece (yanan pencereler, yıldızlar, sokak lambaları)
- 🌴 Palmiyeler, zincirli babalar, kırmızı tramvay, vapurlar, yelkenliler, Kordon apartmanları
- 💨 Drift, NOS, yaylı kamera, hız bulanıklığı, bloom ışıltısı
- 📱 Dokunmatik kontroller, Düşük / Orta / Yüksek grafik, TR / EN

## Kontroller / Controls
W/↑ gaz · S/↓ fren · A D / ← → direksiyon · Boşluk (ya da fren + direksiyon) drift · Shift nitro · C kamera · R piste dön · P duraklat

Nitro; drift, yakın geçiş (trafiğin yanından sıyırarak geçmek), rampadan uçuş ve takedown (rakibi duvara itmek) ile dolar.
Telefonda: ◀ ▶, FREN ve NOS tuşları (gaz otomatik). Fren + direksiyon = drift.
Drift ve rüzgar arkası NOS doldurur.

## Teknik / Tech
- [three.js](https://threejs.org) r170 (MIT), `js/` klasöründe paketli, CDN yok
- Yazı tipi: [Geist](https://vercel.com/font) (SIL OFL, `fonts/`)
- Fotoğraf dokular (`tex/`): [ambientCG](https://ambientcg.com) ve [Poly Haven](https://polyhaven.com), CC0
- Tüm modeller, dokular ve sesler kod ile üretilir (prosedürel). Harici asset yok
- Statik site: `index.html` + `style.css` + `js/`. GitHub Pages veya Vercel'de derleme gerekmeden çalışır

## Lisans / License
Oyun kodu © ahmet. three.js MIT lisanslıdır (`js/THREE-LICENSE.txt`).

## Kayıp Balıkçı: varlık lisansları
- İnsan modelleri (`kemeralti/psx/`): elbolilloduro, CC0, [Mesh2Motion](https://github.com/scottpetrovic/mesh2motion-app) ortak iskeletiyle.
- Foto dokular (`tex/`): ambientCG / Poly Haven, CC0.
