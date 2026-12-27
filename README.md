# Kampüs Kütüphanesi Ödünç ve Rezervasyon Sistemi

IST4017 Web Programlama dönem projesi (Proje 1). Ziyaretçi kataloğu arar; üye rezervasyon yapar ve
ödünçlerini izler; kütüphaneci kitap yönetir, ödünç verir ve iade alır.

## Gereksinimler
Python 3.12+, Node.js 22+ (24 LTS önerilir), npm

## Kurulum ve çalıştırma

Sunucu (`sunucu/`):

    python -m venv .venv
    source .venv/bin/activate          # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    cp .env.example .env               # Windows: copy .env.example .env
    python -c "import secrets; print(secrets.token_urlsafe(32))"   # çıktıyı SECRET_KEY'e yazın
    python -m app.tohum                # örnek veri
    uvicorn app.main:app --reload      # http://localhost:8000/docs

İstemci (`istemci/`, ayrı bir terminalde):

    npm install
    npm run dev                        # http://localhost:5173

Testler ve derleme:

    cd sunucu && python -m pytest
    cd istemci && npx tsc --noEmit && npm run build

## Deneme hesapları

| Rol | Kullanıcı adı | Şifre |
|---|---|---|
| Kütüphaneci | kutuphaneci | Kutuphane123 |
| Üye (gecikmiş ödüncü var, 3 kitap limiti dolu) | ayse | Uye12345 |
| Üye (bir ödüncü ve bir rezervasyonu var) | buse | Uye12345 |
| Üye | zeynep | Uye12345 |

Girişte e-posta değil, kullanıcı adı yazılır. Örnek veride 9 türde 49 kitap vardır; ISBN ve barkodlar
üretilmiş örnek değerlerdir.

## Rezervasyon nasıl yapılır?
1. Üye olarak giriş yapın ve katalogda "Rafta yok" yazan bir kitap bulun (ör. Akış, Tutunamayanlar).
2. Kitabın altındaki **Rezerve et** düğmesine basın.
3. İptal için aynı yerdeki ya da *Rezervasyon ve Ödünçlerim* sayfasındaki **Rezervasyonu iptal et**
   düğmesini kullanın.

## Uç noktalar

| Metot | Yol | Erişim |
|---|---|---|
| POST | /auth/kayit, /auth/token | Herkes |
| GET | /auth/ben | Giriş yapan |
| GET | /kitaplar (kategori, q, sayfa, boyut), /kitaplar/sayi (kategori, q), /kitaplar/kategoriler, /kitaplar/{id} | Herkes |
| POST, PUT, DELETE | /kitaplar, /kitaplar/{id} | Kütüphaneci |
| POST | /kitaplar/{id}/nushalar | Kütüphaneci |
| GET | /nushalar/barkod/{barkod}, /nushalar/siradaki-barkod (kitap_id) | Kütüphaneci |
| PUT, DELETE | /nushalar/{id} | Kütüphaneci |
| GET, POST | /oduncler (gecikmis) | Kütüphaneci |
| POST | /oduncler/{id}/iade | Kütüphaneci |
| GET | /uyeler (q) | Kütüphaneci |
| GET | /oduncler/benim | Üye |
| POST | /oduncler/{id}/uzat | Üye (sahibi) |
| GET | /rezervasyonlar/benim | Üye |
| GET | /rezervasyonlar | Kütüphaneci |
| POST | /rezervasyonlar | Üye |
| DELETE | /rezervasyonlar/{id} | Üye (sahibi) |

## Ek puan maddeleri ve nasıl denenir
- **E4 Metin araması:** katalogdaki arama kutusu ya da `GET /kitaplar?q=ozm`.
- **E5 Süre uzatma:** üye ile *Rezervasyon ve Ödünçlerim* sayfasında "7 gün uzat" (bir kez; rezervasyon varsa 409).
- **E3 Güvenlik:** bir dakikada 6. giriş denemesi 429 döner; altı güvenlik başlığı; 1 MB üstü gövde 413;
  arama metni en fazla 100 karakter.

## Tasarım kararları
- Nüshanın tek aktif ödüncü olması hem kodda hem kısmi UNIQUE indeksle sağlanır.
- Transaction'lar `BEGIN IMMEDIATE` ile başlar; eşzamanlı istekler limiti aşamaz.
- Ödünç geçmişi olan kitap ve nüsha silinemez, böylece kayıtlar kaybolmaz.
- İade gelince en eski bekleyen rezervasyon `hazir` olur.
- Üye, o anda elinde olan kitabı rezerve edemez (409).
- Kayıt olan herkes üyedir; kütüphaneci hesabı yalnız tohum verisiyle açılır.

## Bilinen eksikler
- `hazir` rezervasyon nüshayı ayırmaz; kütüphaneci kitabı başka üyeye verebilir.
- Canlı bildirim (E1) ve docker (E2) yoktur.
- Giriş hız sınırı bellekte tutulur; sunucu yeniden başlayınca sıfırlanır.

## Kaynaklar ve YZ kullanımı

**Kaynaklar:** IST4017 ders notları ve slaytları (Doç. Dr. Tolga Berber), IST4017 dönem projeleri dokümanı.
Kitap kapakları [Open Library](https://openlibrary.org/dev/docs/api/covers) sitesinden indirildi
(`istemci/public/kapaklar`, dosya adı oradaki kapak numarası); hakları yayınevlerine aittir, yalnız ders
projesi için kullanılır. Kapağı olmayan kitapta türün renginde yazılı kapak görünür.

**YZ kullanımı:** Kod, testler ve bu README Claude (Anthropic) ile yazıldı.

| Araç | Ne için? | Etkilenen dosyalar | Nasıl doğrulandı? |
|---|---|---|---|
| Claude | Veri modeli, kısmi UNIQUE indeks, ödünç ve rezervasyon kuralları | `orm_modeller.py`, `depo.py`, `rotalar/` | `test_odunc.py`, `test_katalog.py` |
| Claude | JWT ile giriş, rol denetimi, hız sınırı | `guvenlik.py`, `bagimliliklar.py`, `hiz_siniri.py` | `test_yetki.py` |
| Claude | Sayfalar, bileşenler ve arayüz tasarımı | `istemci/src/` | `tsc`, `build`, tarayıcı denemesi |
| Claude | Testler, örnek veri ve README | `tests/`, `tohum.py`, `README.md` | `pytest`, sıfırdan kurulum denemesi |

**Öğrencinin kararları:** Proje seçimi; uygulamanın denenmesi ve ilk arayüzün yetersiz bulunup yeniden
tasarlatılması; rezerve etme ve iptalin katalogda görünür olması; kitap ve tür sayısının artırılması;
ödünç formunda barkod yerine adla arama; kütüphaneciye rezervasyon listesi eklenmesi.
