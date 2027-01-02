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
