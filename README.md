# Denkle | Her şeyin bir dengi var.

Türkçe ürün takas platformu. Bir avuç tohumla başlayan fikir, doğrudan ve zincirleme takasları destekleyen bir pazara dönüştü.

[Site](https://denkle-takas.lemony-giant-6346.chatgpt.site) · [Örnek hesap](https://denkle-takas.lemony-giant-6346.chatgpt.site/demo.html)

## Kullanım

Ziyaretçiler ilanları görebilir. Üyeler ChatGPT ile giriş yapar ve görünen adını seçer. İlan başlığından ayrı bir ürün türü ve virgülle ayrılmış alternatifler girilir. Örneğin “Akustik gitar” başlıklı ürün için tür “Gitar”, istenenler “Çadır, Bisiklet” olabilir. Kişisel adres veya iletişim bilgisini herkese açık açıklamaya yazmayın.

Bir ilandan özel sohbet açılabilir. Eşleşmelerim ekranından yapılan teklif ayrı bir sohbet açar. Mesajlarım ekranında özel konuşmalar ve takaslar bulunur. Örnek sayfası yalnızca tarayıcıda çalışır. Gerçek kullanıcılara teklif veya mesaj göndermez.

## Onay ve eşleşme

Bir ilandan sahibinin istediği türe sahip ilanlara yönlü bağlantı kurulur. Bir katılımcı yalnızca bir ürün verir ve bir ürün alır. Türkçe karakterler ve harf büyüklüğü normalize edilir. 2–4 farklı katılımcılı kapalı yollar aranır. İlanın değeri, konumu, durumu veya eş anlamlı ürün adları otomatik karşılaştırılmaz.

Teklif oluşturanın onayı kayıtlıdır. Son onaya kadar biri vazgeçebilir. Tüm katılımcıların onayı, ürünlerin kapanması ve çakışan tekliflerin sonlandırılması tek bir D1 işleminde gerçekleşir. Onay teslimat anlamına gelmez. Teslimatı üyeler kendi aralarında ayarlar.

## Geliştirme

Node.js 24 önerilir. Bağımlılık yüklemek gerekmez.

~~~sh
npm test
npm run build
~~~

- `web/` gerçek uygulama, örnek hesap, görseller ve eşleştirici.
- `worker/server.js` HTTP yönlendirme, yetkiler ve veri işlemleri.
- `drizzle/` SQL şeması. Yeni değişiklikler ayrı, sıralı geçişler olarak eklenir.
- `build.mjs` istemci dosyalarını Worker modülüne dahil eder. Çıktı `dist/server/index.js`.
- Sunucu testleri yerel SQLite ve bellekte nesne deposu kullanır. Arayüz testleri tarayıcı nesnelerini taklit eder.

## Barındırma

Sites üzerinde D1 için DB, R2 için BUCKET bağlanır. Yönetilen oturumun sunucuya doğrulanmış kimlik sağlaması gerekir. Dışarıdan gelen kimlik başlıklarını doğrudan kabul eden bağımsız bir sunucuya kurmayın. Bu depo için otomatik dağıtım yapılandırılmadı. GitHub Pages tek başına sunucu işlemlerini çalıştırmaz.

İlk sürüm en yeni 500 açık ilanı ve 100 sohbeti listeler. Tarayıcıda eşleşme araması 100 bin bağlantı kontrolü ve 120 sonuçla sınırlıdır. Açık sohbet 7 saniyede bir yenilenir. Üye başına 30 açık veya son 24 saatte oluşturulmuş ilan sınırı uygulanır. Ödeme, kargo, uyuşmazlık yönetimi ve kimlik belgesi doğrulaması kapsam dışındadır.

## Alan adı

denkle.online satın alındığında Sites üzerinde alan adı eklenir. Platformun verdiği doğrulama ve DNS kayıtları alan adı sağlayıcısında tanımlanır. HTTPS ve giriş dönüşü kontrol edilene kadar mevcut site adresi kullanılır.

## Değerlendirmeler ve yönetim

Mesajlarım ekranında, onaylanmış takasın sohbeti içinden herkes teslim kaydı oluşturur. Tüm teslimlerden sonra ürünün alıcısı kendisine ürünü veren üyeye bir kez 1–5 yıldız ve isteğe bağlı bir yorum verebilir. Alıcı ve sağlayıcı sunucuda belirlenir. Puan ortalaması görünür değerlendirmelere dayanır. Tamamlanan takas sayısı ve yorum sayısı ayrıdır. Teslim beyanları fiziksel teslimat doğrulaması değildir.

İlan, yorum ve mesajlar Bildir düğmesinden bildirilebilir. Bir üye aynı içeriği bir kez ve 24 saatte en fazla 20 kez bildirebilir. Yönetici bir mesajı yalnızca bildirildiğinde görür. Yönetici kararını gerekçesiyle kaydeder, içeriği gizler, geri açar veya ihlal olmadığına karar verir. İlan gizlenince bekleyen teklifler kapanır. Gizleme geri alınırsa eski teklifler otomatik canlanmaz. Yorum gizlenince puan da ortalamadan çıkar.

Hesabım içindeki Yönetim paneli, platformun kimliğini doğruladığı site sahibine ayrılır. Sunucu sahibi barındırma ortamında DENKLE_OWNER gizli değişkeniyle belirlenir. Sahiplik veya giriş e-postası değişirse bu değişkeni yenileyip yeniden dağıtın. Kimlik başlıklarını yalnızca güvenilir platform sağlamalıdır. Genel depoya hiçbir hesap bilgisi, ortam değişkeni değeri veya oturum anahtarı eklemeyin.

Kurallar sekmesi yeni ilanlara uygulanacak ek yasaklı ifadeleri yönetir. Varsayılan ifadeler worker/community.js içindedir. Filtre başlık, tür, açıklama ve istenen ürünleri tarar. Fotoğraflar otomatik sınıflandırılmaz. Anahtar kelimeler yanlış eşleşebilir veya ihlalleri kaçırabilir. Demo yerel örneklerle çalışır ve canlı yönetim sistemine veri göndermez.

## Harita ve kurulum

[Harita](https://denkle-takas.lemony-giant-6346.chatgpt.site/?harita=1) görünümünde il seçin veya yalnızca isterseniz konum izni verin. Cihaz konumu sunucuya gönderilmez. Mesafeler yaklaşık değerlerdir. İlanların ilçe referansı, ilçe tanınmıyorsa il referansı kullanılır. Harita ve 973 ilçe için [kaynak ve lisans bilgisi](MAPS.md).

Telefona kur menüsü, tarayıcı destekliyorsa kurulum istemi açar. iPhone’da Safari’nin Paylaş menüsünden Ana Ekrana Ekle seçeneğini kullanın. Servis çalışanı yalnızca herkese açık sabit kaynakları ve çevrimdışı örnekleri önbelleğe alır. Üye verileri, canlı ilanlar ve mesajlar için bağlantı gerekir.

## Bildirimler ve giriş

Çan simgesinden son 100 bildirimi görebilir ve isteğe bağlı cihaz bildirimlerini açabilirsiniz. Açık sayfada bildirimler 25 saniyede bir yenilenir. Uygulama içi bildirimler kalıcıdır. Web Push desteği tarayıcıya, cihaz iznine ve barındırma ortamının sağlayıcıya erişimine bağlıdır. Cihazlara gönderilen uyarı içeriksizdir. Mesaj metni bildirim sunucusuna aktarılmaz.

Sunucu tarafındaki DENKLE_PUSH_KEY gizli değişkeni VAPID için P-256 özel JWK içerir. Yalnızca açık anahtar uygulamaya döner. Bu değeri kaynak kodda tutmayın. Cihazlar üye başına beş abonelikle sınırlıdır. Eşleşme bildirimleri yeni ilanlar için üretilir.

Oturum açma Sites tarafından yönetilir. Google, Apple ve Microsoft hesap seçenekleri desteklenen ChatGPT giriş akışı üzerinden kullanılır. Denkle bağımsız OAuth istemcileri veya parola deposu barındırmaz.

## Yakın ilan uyarıları

[Yakın ilan uyarısı](https://denkle-takas.lemony-giant-6346.chatgpt.site/?uyari=1) ekranında ürün, il, isteğe bağlı ilçe ve 25, 50, 100 veya 250 km mesafe seçilir. Üye başına 20 özel arama kaydedilebilir. Yeni ilanın başlığı ve ürün türü, Türkçe harfler ve büyük küçük harf farkları giderilerek taranır. Her arama sözcüğü metinde geçmelidir. Aranan ürünler ve açıklama taranmaz. Mesafe hesabı haritayla aynı referans noktalarını kullanır. GPS koordinatları kaydedilmez.

Kendi ilanınıza uyarı gelmez. Birden çok aramaya uyan veya aynı anda takas eşleşmesi oluşturan bir ilan için tek bildirim oluşur. Bildirim ilanı açar, varsa takas eşleşmeleri ilan içinde görünür. Bildirimler içindeki İlan uyarılarım ekranından uyarı kaldırılabilir. Önceki bildirimler saklanır.

## Güven puanı

Görünür değerlendirmelerin yıldız ortalaması yanında 100 üzerinden güven puanı gösterilir. Her farklı takas ortağının verdiği yıldızların ortalaması bir oy sayılır. Oyların ortalaması 20 ile çarpılıp en yakın tam sayıya yuvarlanır. İlk değerlendirmeden önce puan gösterilmez. En az üç farklı değerlendirici ve 80 puan Güvenilir takasçı, en az on farklı değerlendirici ve 90 puan Usta takasçı rozeti kazandırır. En yüksek uygun rozet gösterilir. Gizlenen yorumlar puandan ve farklı değerlendirici sayısından çıkar. Rozet kimlik veya teslim garantisi vermez.
