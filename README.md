# Suutim Takı

Statik site, GitHub Pages ile yayınlanır: https://pusatbeyler.github.io/suutim/
Yönetim paneli: https://pusatbeyler.github.io/suutim/panel/

- Ürünler: `data/urunler.json` · Ayarlar ve vitrin: `data/site.json` · Fotoğraflar: `images/`
- Panel GitHub API ile doğrudan bu repoya tek commit olarak yazar. GitHub anahtarı (yalnızca bu repoya *Contents: Read and write* yetkili fine-grained token) panel şifresiyle AES-GCM (PBKDF2-SHA256, 310.000 tur) ile şifrelenip `panel/key.json` içinde saklanır; şifre olmadan kullanılamaz.
- Anahtarın süresi dolarsa panelde "Kurulum / anahtarı yenile" ile yenisi girilir.
