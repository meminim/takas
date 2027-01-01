export const categories=['Tümü','Elektronik','Ev & Yaşam','Bitki & Tohum','Spor & Outdoor','Kitap','Giyim','Hobi','Diğer']
export const conditions=['Yeni','Yeni gibi','İyi','Kullanılmış']
export const stock=[
['Kablosuz kulaklık','Kulaklık',1,'Ece','İstanbul','Kadıköy',1,['Kitap seti','Akıllı saat'],'Gürültü engelleme özelliği var. Kulak pedleri temiz, kutusu ve şarj kablosuyla birlikte.'],
['Monstera deve tabanı','Salon bitkisi',3,'Selin','İzmir','Karşıyaka',0,['Domates tohumu','Saksı'],'Aydınlık bir köşede büyüttüm. Yeni yaprak verdi. Seramik saksısıyla birlikte vereceğim.'],
['Analog fotoğraf makinesi','Fotoğraf makinesi',1,'Can','İstanbul','Beşiktaş',2,['Gitar','Pikap'],'35 mm filmle çalışıyor. Son filmde tüm kareleri sorunsuz çektim. 50 mm objektifiyle birlikte.'],
['Şehir bisikleti','Bisiklet',4,'Mert','İstanbul','Moda',2,['Çadır','Kaykay'],'Altı vitesli şehir bisikleti. Bakımı yeni yapıldı. Arka bagajı ve kilidi dahil.'],
['Dünya klasikleri seti','Kitap seti',5,'Duru','Ankara','Çankaya',2,['Kot ceket','Masa lambası'],'Altı romandan oluşan set. Bazı sayfalarda kurşun kalemle aldığım notlar var.'],
['İki kişilik kamp çadırı','Çadır',4,'Ada','Bursa','Nilüfer',1,['Gitar','Kamp sandalyesi'],'İki kez kullandım. Dış tentesi, çantası ve bütün kazıkları tam.'],
['Vintage kot ceket','Kot ceket',6,'Bora','Ankara','Çankaya',1,['Gitar','Spor ayakkabı'],'M beden, rahat kesim. Kalın pamuklu kumaş, cepler ve düğmeler sağlam.'],
['Ata tohumu domates','Domates tohumu',3,'İpek','İzmir','Urla',0,['Salon bitkisi','Biber tohumu'],'Bahçemde yetiştirdiğim pembe domateslerden ayırdığım 30 adet tohum.'],
['Akustik gitar','Gitar',7,'me','İstanbul','Kadıköy',2,['Fotoğraf makinesi','Bisiklet','Kulaklık'],'Tellerini yeni değiştirdim. Kılıfı ve iki penasıyla birlikte takasa açık.'],
['Turuncu masa lambası','Masa lambası',2,'Elif','Antalya','Konyaaltı',1,['Seramik kupa','Saksı'],'Turuncu metal gövdeli, sıcak ışıklı masa lambası. Ampulüyle birlikte veriyorum.'],
['El yapımı seramik kupalar','Seramik kupa',2,'Umut','Eskişehir','Tepebaşı',0,['Masa lambası','Kahve değirmeni'],'Kendi atölyemde ürettiğim iki benekli taş seramik kupa.'],
['Şarjlı matkap','Matkap',8,'Ali','Bursa','Osmangazi',2,['Alet çantası','Kamp sandalyesi'],'Aküsü, şarj cihazı ve üç farklı ucuyla birlikte.']
].map(([title,kind,cat,owner,city,district,condition,wants,description],id)=>({title,kind,cat,owner,city,district,condition,wants,description,id,picture:'img/'+id+'.webp'}))
export const kinds=[...new Set([...stock.flatMap(i=>[i.kind,...i.wants]),'Kahve makinesi','Sandalye','Telefon','Masa','Tablet','Oyun konsolu','Kulaklık','Bilgisayar','Fide','Kamera','Tişört','Ev eşyası'])].sort((a,b)=>a.localeCompare(b,'tr'))
