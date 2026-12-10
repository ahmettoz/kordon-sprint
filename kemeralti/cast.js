// Ana kadronun görünüşleri (people.js person() ile kurulur). Her biri tek bakışta tanınsın: siluet + renk + tek imza eşya.
export const CAST = {
  hero: { name: 'Sen', skin: 0xf0c9a5, hair: 0x2a2420, hairStyle: 'short', hat: 'cap', hatC: 0xd96c9a, hatC2: 0xf6efe2, top: 'tee', topC: 0xff7a3d, pants: 0x3e5566, shoes: 'sneaker', shoeC: 0x2f3b45, bag: 'cross', bagC: 0xb98a5e, eyes: 'big', brow: 'thick' },
  // 1. gün: Kordon çay ocağının abisi. Kocaman bıyık, kolları sıvalı beyaz gömlek, yeşil önlük, elinde ince belli çay bardağı.
  riza: { name: 'Rıza Abi', skin: 0xe3b48c, hair: 0x2a2420, hairStyle: 'side', brow: 'thick', facial: 'bigstache', top: 'shirt', topC: 0xf6efe2, topC2: 0xf6efe2, sleeves: 'rolled', over: 'apron', overC: 0x9baa6b, pants: 0x4a4a55, build: 'stocky', prop: 'tea' },
  // 2. gün: emekli balıkçı. Lacivert bere, gri sakal, çizgili kazak, sarı çizme, olta.
  husnu: { name: 'Balıkçı Hüsnü', skin: 0xd2a27a, hair: 0x9a9a9a, hairStyle: 'buzz', hat: 'beanie', hatC: 0x2f3b45, hatC2: 0x3e5566, facial: 'beard', brow: 'bushy', top: 'sweater', topC: 0xf6efe2, stripes: true, topC2: 0x3e5a7a, pants: 0x5a4a3e, shoes: 'boot', shoeC: 0xe9c46a, build: 'belly', prop: 'rod', eyes: 'small' },
  // 3. gün: çevre mühendisi. Sarı baret, turuncu fosforlu yelek, gözlük, at kuyruğu, klipsli pano.
  selin: { name: 'Mühendis Selin', skin: 0xf0c9a5, hair: 0x5a3a2a, hairStyle: 'pony', hat: 'hard', hatC: 0xf2c94c, top: 'shirt', topC: 0xf6efe2, over: 'hivis', overC: 0xff8a3d, pants: 0x3e5566, glasses: 'round', build: 'slim', prop: 'clip', shoes: 'boot', shoeC: 0x5a4a3e, eyes: 'big' },
  // 4. gün: Kemeraltı esnafı. Kel + kır yanlar, kare gözlük, kır bıyık, zeytin yeşili yelek, tespih.
  halil: { name: 'Esnaf Halil', skin: 0xe3b48c, hair: 0xbdbdbd, hairStyle: 'bald', glasses: 'square', facial: 'stache', brow: 'thick', browC: 0x8a8a8a, top: 'shirt', topC: 0xa8d5e2, over: 'vest', overC: 0x6f7d4a, pants: 0x5a4a3e, build: 'belly', prop: 'tespih', eyes: 'small', nose: .055 },
  // 5. gün: vapur kaptanı. Beyaz kaptan şapkası, lacivert üniforma, düzgün siyah sakal.
  hasan: { name: 'Vapurcu Hasan', skin: 0xb98462, hair: 0x2a2420, hairStyle: 'short', hat: 'captain', hatC: 0xf6efe2, hatC2: 0x2f3b45, facial: 'beard', top: 'uniform', topC: 0x2f3b45, pants: 0x2f3b45, brow: 'thick' },
  // 6. gün: üniversiteli. Kıvırcık kızıl saç, pembe kapüşonlu, sarı sırt çantası, renkli spor ayakkabı.
  deniz: { name: 'Öğrenci Deniz', skin: 0xf3d5b8, hair: 0xa0522d, hairStyle: 'curly', top: 'hoodie', topC: 0xd96c9a, pants: 0x3e5566, shoes: 'sneaker', shoeC: 0x6f9fb3, bag: 'back', bagC: 0xe9c46a, eyes: 'big', build: 'slim', prop: 'phone' },
  // 7. gün: kayıp balıkçı. Sarı muşamba, kasket, bembeyaz sakal ve gür kaşlar, iri burun.
  necati: { name: 'Necati Amca', skin: 0xd2a27a, hair: 0xe8e2d6, hairStyle: 'bald', hat: 'flat', hatC: 0x5a4a3e, facial: 'beard', facialC: 0xf2efe6, brow: 'bushy', browC: 0xf2efe6, top: 'coat', topC: 0xf2c230, pants: 0x3e5566, shoes: 'boot', shoeC: 0x2a2420, build: 'old', eyes: 'small', nose: .062 },
  // ilk gece: fenerli bekçi ve kapüşonlu sürücü
  guard: { name: 'Bekçi', skin: 0xd2a27a, hair: 0x2a2420, hairStyle: 'short', hat: 'guard', hatC: 0x2f3b45, facial: 'stache', brow: 'thick', top: 'uniform', topC: 0x3b4a5e, pants: 0x2f3b45, build: 'stocky', prop: 'torch', eyes: 'small' },
  hood: { name: 'Kapüşonlu', skin: 0xe3b48c, facial: 'mask', maskC: 0x2a2d33, hair: 0x1b1d21, hat: 'hood', hatC: 0x3b3f46, top: 'hoodie', topC: 0x3b3f46, pants: 0x23272e, shoes: 'sneaker', shoeC: 0x1b1d21, noBlush: true, brow: 'thick', browTilt: -.25 },
};

// mahallenin yerlileri (locals.js) ve ikna edilen esnaf (ikna.js): isim → görünüş
export const LOCALS = {
  'Gevrekçi Recep': { skin: 0xd2a27a, hair: 0x2a2420, hairStyle: 'short', hat: 'cap', hatC: 0xf6efe2, top: 'shirt', topC: 0xc95b4a, over: 'apron', overC: 0xf6efe2, facial: 'stache', brow: 'thick', pants: 0x4a4a55, build: 'stocky' },
  'Çaycı Murat': { skin: 0xe3b48c, hair: 0x2a2420, hairStyle: 'side', top: 'shirt', topC: 0xf6efe2, sleeves: 'rolled', over: 'vest', overC: 0x2a2420, facial: 'stache', pants: 0x2a2420, prop: 'tray' },
  'Balıkçı Necati': { skin: 0xd2a27a, hair: 0x8a8a8a, hairStyle: 'buzz', hat: 'bucket', hatC: 0x9baa6b, top: 'sweater', topC: 0x7b8fa0, facial: 'stubble', facialC: 0x8a8a8a, pants: 0x5a4a3e, shoes: 'boot', shoeC: 0x2a2420, build: 'belly', prop: 'rod', eyes: 'sleepy' },
  'Kapıcı Saniye': { skin: 0xe3b48c, hat: 'scarf', hatC: 0xe9c46a, top: 'dress', topC: 0xd96c9a, topC2: 0xf6efe2, legs: 'pants', pants: 0x5a4a3e, build: 'belly', eyes: 'small', glasses: 'round' },
  'Martı Kaptan': { skin: 0xd2a27a, hair: 0xe8e2d6, hairStyle: 'short', hat: 'captain', hatC: 0xf6f6f2, hatC2: 0x2f5d8a, facial: 'beard', facialC: 0xe8e2d6, brow: 'bushy', browC: 0xe8e2d6, top: 'coat', topC: 0x2f5d8a, pants: 0x2f3b45, build: 'belly', eyes: 'small' },
  'Öğrenci Ece': { skin: 0xf0c9a5, hair: 0x3a2c25, hairStyle: 'long', hat: 'beanie', hatC: 0xff8a5b, hatC2: 0xff8a5b, top: 'tee', topC: 0xa8d5e2, pants: 0x3e5566, shoes: 'sneaker', shoeC: 0xf6efe2, bag: 'back', bagC: 0x9baa6b, build: 'slim', eyes: 'big', glasses: 'round' },
  'Kedici Halil': { skin: 0xe3b48c, hair: 0xbdbdbd, hairStyle: 'bald', hat: 'flat', hatC: 0x6e5a4a, top: 'sweater', topC: 0x9baa6b, facial: 'stache', facialC: 0xbdbdbd, pants: 0x5a4a3e, build: 'old', eyes: 'sleepy', glasses: 'round', bag: 'shop', bagC: 0xe9c46a },
  // ikna.js esnafı
  'Balıkçı Hüsnü': Object.assign({}, CAST.husnu, { prop: null, over: 'apron', overC: 0xe8eef2 }),
  'Kafeci Selin': { skin: 0xf0c9a5, hair: 0x2a2420, hairStyle: 'bun', top: 'tee', topC: 0xd96c9a, over: 'apron', overC: 0x5a4a3e, pants: 0x3e5566, shoes: 'sneaker', shoeC: 0xe9c46a, build: 'slim', eyes: 'big' },
  'Lokantacı Kemal': { skin: 0xd2a27a, hair: 0x2a2420, hairStyle: 'buzz', top: 'shirt', topC: 0xf6efe2, over: 'apron', overC: 0xf6efe2, facial: 'bigstache', brow: 'thick', pants: 0x4a4a55, build: 'belly', hat: 'flat', hatC: 0xc95b4a },
  'Atölyeci Rıfat': { skin: 0xc99a74, hair: 0x5a4a3e, hairStyle: 'short', hat: 'beanie', hatC: 0x9baa6b, hatC2: 0x6f7d4a, top: 'shirt', topC: 0x5a5552, sleeves: 'rolled', over: 'apron', overC: 0x6e5a4a, facial: 'stubble', pants: 0x2f3b45, glasses: 'square', glassC: 0x8a8f96, shoes: 'boot', shoeC: 0x3b3632 },
  'Nermin Teyze': { skin: 0xf0c9a5, hat: 'scarf', hatC: 0xf6efe2, top: 'dress', topC: 0xa8d5e2, topC2: 0xf6efe2, legs: 'pants', pants: 0x7a6a58, build: 'belly', eyes: 'sleepy', glasses: 'round', bag: 'shop', bagC: 0xd96c9a },
};
// isim → görünüş (ana kadro, yerliler); yoksa yedek
export function lookFor(name, fallback = {}) { for (const k in CAST) if (CAST[k].name === name) return CAST[k]; return LOCALS[name] || fallback; }
