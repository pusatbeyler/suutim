# Suutim Takı

Statik site (Cloudflare Pages) + kendi yönetim paneli (`/panel`).

- Ürünler: `data/urunler.json` · Ayarlar: `data/site.json` · Fotoğraflar: `images/urunler/`
- Panel, Cloudflare Pages Functions (`functions/api/*`) üzerinden şifreyle giriş yapar ve değişiklikleri bu repoya tek commit olarak yazar; Cloudflare siteyi otomatik yeniden yayınlar.

## Cloudflare ortam değişkenleri (Settings → Variables and Secrets)
- `GITHUB_TOKEN` (Secret): yalnızca bu repoya *Contents: Read and write* yetkili fine-grained token
- `ADMIN_PASSWORD` (Secret): panel şifresi
- `SESSION_SECRET` (Secret, isteğe bağlı): rastgele uzun bir metin
