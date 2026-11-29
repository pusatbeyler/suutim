(function () {
  'use strict';

  var KAT = [
    { id: 'kolye', ad: 'Kolye', cogul: 'Kolyeler' },
    { id: 'kupe', ad: 'Küpe', cogul: 'Küpeler' },
    { id: 'bileklik', ad: 'Bileklik', cogul: 'Bileklikler' },
    { id: 'yuzuk', ad: 'Yüzük', cogul: 'Yüzükler' }
  ];
  var site = {}, urunler = [], bySlug = {};
  var app = document.getElementById('app');
  var bar = document.getElementById('appbar');

  /* ---------- yardımcılar ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tl(n) { var v = Number(n); return isFinite(v) && v > 0 ? v.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL' : ''; }
  function low(s) { return String(s || '').toLocaleLowerCase('tr-TR'); }
  function slugify(s) {
    var m = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'i̇': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };
    return low(s).replace(/i̇|[çğıöşü]/g, function (c) { return m[c] || c; }).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function kat(id) { for (var i = 0; i < KAT.length; i++) if (KAT[i].id === id) return KAT[i]; return { id: id, ad: id || '', cogul: id || '' }; }
  function imgs(u) {
    var g = [];
    if (u.gorsel) g.push(u.gorsel);
    (u.ek_gorseller || []).forEach(function (x) { var s = typeof x === 'string' ? x : (x && x.gorsel); if (s) g.push(s); });
    return g.length ? g : ['/assets/logo-dikey.svg'];
  }
  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null');
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }
  function waNo() { var n = String(site.whatsapp || '').replace(/\D/g, ''); if (n.charAt(0) === '0') n = '9' + n; if (n.length === 10) n = '90' + n; return n; }
  function waLink(t) { return 'https://wa.me/' + waNo() + (t ? '?text=' + encodeURIComponent(t) : ''); }
  function igLink() { var h = String(site.instagram || '').replace(/^@/, '').trim(); return 'https://instagram.com/' + encodeURIComponent(h); }

  /* ---------- ikonlar ---------- */
  var I = {
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    wa: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20z"/><path d="M9.2 9.3c.3 1.7 2.1 3.6 4.3 4.3l1.1-1 1.7.7c-.2 1.1-1 1.7-2 1.6-2.6-.2-5-2.6-5.2-5.2 0-1 .6-1.8 1.6-2l.7 1.7-.9 1"/></svg>',
    ig: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
    right: '<svg class="arr" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    truck: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><path d="M4 10h16v4H4zM5.5 14h13v6h-13zM12 10v10M12 10C10 6 6 6.5 7 9c.6 1 3 1 5 1zm0 0c2-4 6-3.5 5-1-.6 1-3 1-5 1z"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11h-8l-5 4v-4H4z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>'
  };

  /* ---------- sepet & favori ---------- */
  var cart = store('suutim_sepet') || {};
  var favs = store('suutim_fav') || [];
  function cartCount() { var n = 0; for (var k in cart) if (bySlug[k]) n += cart[k]; return n; }
  function cartTotal() { var t = 0; for (var k in cart) if (bySlug[k]) t += cart[k] * Number(bySlug[k].fiyat || 0); return t; }
  function saveCart() { store('suutim_sepet', cart); badges(); }
  function badges() {
    var n = cartCount();
    document.querySelectorAll('[data-cnt]').forEach(function (el) { el.textContent = n; el.classList.toggle('on', n > 0); });
  }
  function isFav(s) { return favs.indexOf(s) > -1; }
  function toggleFav(s) {
    var i = favs.indexOf(s);
    if (i > -1) favs.splice(i, 1); else favs.push(s);
    store('suutim_fav', favs);
    document.querySelectorAll('[data-fav="' + s + '"]').forEach(function (b) { b.classList.toggle('on', isFav(s)); });
    toast(isFav(s) ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
  }
  function addCart(s) {
    var u = bySlug[s];
    if (!u || u.stokta === false) return;
    cart[s] = (cart[s] || 0) + 1;
    saveCart();
    toast('Sepete eklendi', '#/sepet', 'Sepete git');
    if (navigator.vibrate) navigator.vibrate(12);
  }

  var tt;
  function toast(msg, href, label) {
    var t = document.getElementById('toast');
    t.innerHTML = esc(msg) + (href ? ' <a href="' + href + '">' + esc(label) + '</a>' : '');
    t.classList.add('on');
    clearTimeout(tt);
    tt = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  /* ---------- bileşenler ---------- */
  function card(u) {
    var g = imgs(u), tag = '';
    if (u.stokta === false) tag = '<span class="tag dark">Tükendi</span>';
    else if (u.eski_fiyat && Number(u.eski_fiyat) > Number(u.fiyat)) tag = '<span class="tag dark">%' + Math.round(100 - u.fiyat / u.eski_fiyat * 100) + '</span>';
    else if (u.yeni) tag = '<span class="tag">Yeni</span>';
    return '<div class="pcard"><a href="#/urun/' + esc(u.slug) + '">' +
      '<div class="img"><img loading="lazy" src="' + esc(g[0]) + '" alt="' + esc(u.ad) + '">' + tag +
      '<button class="fav' + (isFav(u.slug) ? ' on' : '') + '" data-fav="' + esc(u.slug) + '" aria-label="Favori">' + I.heart + '</button>' +
      (u.stokta === false ? '' : '<button class="add" data-add="' + esc(u.slug) + '" aria-label="Sepete ekle">' + I.plus + '</button>') + '</div>' +
      '<div class="info"><h3>' + esc(u.ad) + '</h3><div class="price">' + tl(u.fiyat) + (u.eski_fiyat ? '<s>' + tl(u.eski_fiyat) + '</s>' : '') + '</div></div></a></div>';
  }
  function emptyState(icon, title, text, href, btn) {
    return '<div class="empty"><div class="circle">' + icon + '</div><h2>' + title + '</h2><p>' + text + '</p><a class="btn" href="' + href + '">' + btn + '</a></div>';
  }
  function katImg(id) {
    var u = urunler.filter(function (x) { return x.kategori === id; })[0];
    return u ? imgs(u)[0] : '/assets/logo-dikey.svg';
  }

  /* ---------- sayfalar ---------- */
  function vHome() {
    var stories = '<div class="hscroll stories">' +
      '<a class="story" href="#/urunler"><div class="ring"><img src="' + esc(urunler[0] ? imgs(urunler[0])[0] : '/assets/logo-dikey.svg') + '" alt=""></div><span>Tümü</span></a>' +
      KAT.map(function (k) { return '<a class="story" href="#/kategori/' + k.id + '"><div class="ring"><img src="' + esc(katImg(k.id)) + '" alt=""></div><span>' + k.ad + '</span></a>'; }).join('') + '</div>';
    var slidesData = [
      { img: site.hero_mobil || '/images/hero-mobil.jpg', ust: site.hero_ust || 'Yeni Koleksiyon', baslik: site.hero_baslik || 'Her gün takılacak kadar sade.', href: '#/urunler', btn: 'Keşfet' },
      { img: katImg('kolye'), ust: 'Kolyeler', baslik: 'İnce zincirler, küçük detaylar.', href: '#/kategori/kolye', btn: 'İncele' },
      { img: katImg('kupe'), ust: 'Küpeler', baslik: 'Her güne bir parıltı.', href: '#/kategori/kupe', btn: 'İncele' }
    ];
    var slides = '<div class="hero"><div class="slides" id="slides">' + slidesData.map(function (s) {
      return '<a class="slide" href="' + s.href + '"><img src="' + esc(s.img) + '" alt=""><div class="cap"><small>' + esc(s.ust) + '</small><h3>' + esc(s.baslik) + '</h3><span class="pill">' + s.btn + ' →</span></div></a>';
    }).join('') + '</div><div class="dots" id="slideDots">' + slidesData.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div></div>';

    var yeni = urunler.filter(function (u) { return u.yeni; });
    if (!yeni.length) yeni = urunler.slice(0, 8);
    var indirim = urunler.filter(function (u) { return u.eski_fiyat && Number(u.eski_fiyat) > Number(u.fiyat); });

    return stories + slides +
      '<div class="sec"><div class="sec-h"><h2>Yeni Gelenler</h2><a href="#/urunler">Tümü</a></div><div class="hscroll">' + yeni.map(card).join('') + '</div></div>' +
      '<div class="sec"><div class="sec-h"><h2>Kategoriler</h2><a href="#/kategoriler">Tümü</a></div><div class="tiles">' +
        KAT.map(function (k) { return '<a class="tile" href="#/kategori/' + k.id + '"><img loading="lazy" src="' + esc(katImg(k.id)) + '" alt=""><span>' + k.cogul + '</span></a>'; }).join('') + '</div></div>' +
      (indirim.length ? '<div class="sec"><div class="sec-h"><h2>Fırsatlar</h2><a href="#/urunler">Tümü</a></div><div class="hscroll">' + indirim.map(card).join('') + '</div></div>' : '') +
      '<div class="perks"><div class="perk">' + I.truck + '<b>Hızlı Kargo</b><span>1-3 iş günü</span></div><div class="perk">' + I.gift + '<b>Hediye Paketi</b><span>Ücretsiz</span></div><div class="perk">' + I.chat + '<b>Kolay Sipariş</b><span>WhatsApp</span></div></div>' +
      '<div class="sec"><div class="sec-h"><h2>Tüm Ürünler</h2></div><div class="grid">' + urunler.map(card).join('') + '</div></div>' +
      '<p class="foot">© ' + new Date().getFullYear() + ' Suutim Takı</p>';
  }

  function vKategoriler() {
    return '<div class="tiles big" style="padding-top:8px">' + KAT.map(function (k) {
      var n = urunler.filter(function (u) { return u.kategori === k.id; }).length;
      return '<a class="tile" href="#/kategori/' + k.id + '"><img loading="lazy" src="' + esc(katImg(k.id)) + '" alt=""><span>' + k.cogul + ' · ' + n + '</span></a>';
    }).join('') + '</div>';
  }

  function vListe(id) {
    var list = id ? urunler.filter(function (u) { return u.kategori === id; }) : urunler;
    var chips = '<div class="chips"><a class="chip' + (id ? '' : ' on') + '" href="#/urunler">Tümü</a>' +
      KAT.map(function (k) { return '<a class="chip' + (id === k.id ? ' on' : '') + '" href="#/kategori/' + k.id + '">' + k.cogul + '</a>'; }).join('') + '</div>';
    return chips + '<p class="count">' + list.length + ' ürün</p>' +
      (list.length ? '<div class="grid">' + list.map(card).join('') + '</div>' : emptyState(I.grid, 'Henüz ürün yok', 'Bu kategoriye yakında yeni parçalar eklenecek.', '#/urunler', 'Tüm ürünler'));
  }

  function vUrun(slug) {
    var u = bySlug[slug];
    if (!u) return emptyState(I.search, 'Ürün bulunamadı', 'Bu ürün kaldırılmış olabilir.', '#/urunler', 'Ürünlere dön');
    var g = imgs(u);
    var oran = u.eski_fiyat && Number(u.eski_fiyat) > Number(u.fiyat) ? Math.round(100 - u.fiyat / u.eski_fiyat * 100) : 0;
    var benzer = urunler.filter(function (x) { return x.kategori === u.kategori && x.slug !== u.slug; });
    var msg = 'Merhaba, "' + u.ad + '" (' + tl(u.fiyat) + ') ürünü hakkında bilgi almak istiyorum.';
    var stokYok = u.stokta === false;
    return '<div class="pd-wrap"><div class="pd-top"><div class="pd-gal" id="gal">' + g.map(function (s) { return '<img src="' + esc(s) + '" alt="' + esc(u.ad) + '">'; }).join('') + '</div>' +
        (g.length > 1 ? '<div class="dots" id="galDots">' + g.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '') + '</div>' +
      '<div class="pd-body"><div class="pd-cat">' + esc(kat(u.kategori).ad) + '</div>' +
        '<div class="pd-row"><h1>' + esc(u.ad) + '</h1><button class="fav' + (isFav(u.slug) ? ' on' : '') + '" data-fav="' + esc(u.slug) + '" aria-label="Favori">' + I.heart + '</button></div>' +
        '<div class="pd-price">' + tl(u.fiyat) + (u.eski_fiyat ? '<s>' + tl(u.eski_fiyat) + '</s>' : '') + (oran ? '<em>%' + oran + ' indirim</em>' : '') + '</div>' +
        (u.aciklama ? '<p class="pd-desc">' + esc(u.aciklama) + '</p>' : '') +
        '<div class="acc">' +
          (u.malzeme ? '<details open><summary>Malzeme ' + I.down + '</summary><p>' + esc(u.malzeme) + '</p></details>' : '') +
          '<details><summary>Kargo ve Teslimat ' + I.down + '</summary><p>' + esc(site.kargo_bilgi || 'Siparişler 1-3 iş günü içinde kargoya verilir. Tüm ürünler ücretsiz hediye paketinde gönderilir.') + '</p></details>' +
          '<details><summary>Bakım ' + I.down + '</summary><p>Parfüm, su ve kremle temasından kaçının. Kullanmadığınızda kutusunda saklayın.</p></details>' +
        '</div>' +
        '<div class="buybar"><a class="wa" href="' + waLink(msg) + '" target="_blank" rel="noopener" aria-label="WhatsApp ile sor">' + I.wa + '</a>' +
          '<button class="btn" data-add="' + esc(u.slug) + '"' + (stokYok ? ' disabled' : '') + '>' + (stokYok ? 'Tükendi' : I.bag + ' Sepete Ekle') + '</button></div>' +
      '</div></div>' +
      (benzer.length ? '<div class="sec"><div class="sec-h"><h2>Bunları da Sevebilirsin</h2></div><div class="hscroll">' + benzer.map(card).join('') + '</div></div>' : '');
  }

  function vFavoriler() {
    var list = favs.map(function (s) { return bySlug[s]; }).filter(Boolean);
    if (!list.length) return emptyState(I.heart, 'Favorin yok', 'Beğendiğin ürünlerdeki kalbe dokun, burada saklayalım.', '#/urunler', 'Ürünleri keşfet');
    return '<p class="count" style="padding-top:12px">' + list.length + ' ürün</p><div class="grid">' + list.map(card).join('') + '</div>';
  }

  function vSepet() {
    var keys = Object.keys(cart).filter(function (k) { return bySlug[k] && cart[k] > 0; });
    if (!keys.length) return emptyState(I.bag, 'Sepetin boş', 'Beğendiğin takıları sepete ekle, siparişini WhatsApp\'tan tek seferde gönder.', '#/urunler', 'Alışverişe başla');
    var items = keys.map(function (k) {
      var u = bySlug[k];
      return '<div class="cart-item"><a href="#/urun/' + esc(k) + '"><img src="' + esc(imgs(u)[0]) + '" alt=""></a><div class="ci-body"><h3>' + esc(u.ad) + '</h3><div class="cat">' + esc(kat(u.kategori).ad) + '</div>' +
        '<div class="ci-foot"><b>' + tl(u.fiyat * cart[k]) + '</b><div class="qty"><button data-dec="' + esc(k) + '" aria-label="Azalt">' + I.minus + '</button><span>' + cart[k] + '</span><button data-inc="' + esc(k) + '" aria-label="Arttır">' + I.plus + '</button></div></div></div></div>';
    }).join('');
    return '<div class="cart-wrap"><div>' + items + '</div><div><div class="summary"><div class="row"><span>Ürünler (' + cartCount() + ')</span><span>' + tl(cartTotal()) + '</span></div>' +
      '<div class="row"><span>Hediye paketi</span><span>Ücretsiz</span></div><div class="row total"><span>Toplam</span><span>' + tl(cartTotal()) + '</span></div></div>' +
      '<div class="checkout"><button class="btn" id="checkout">' + I.wa + ' WhatsApp ile Siparişi Gönder</button></div>' +
      '<p class="note">Siparişin hazır bir mesaj olarak WhatsApp\'ta açılır. Adını ve adresini ekleyip gönder, ödeme ve kargo bilgisini sana yazalım.</p></div></div>';
  }

  function vAra(q) {
    return '<div class="searchbox"><label>' + I.search + '<input id="q" type="search" placeholder="Kolye, küpe, inci..." value="' + esc(q || '') + '" autocomplete="off"></label></div><div id="results"></div>';
  }
  function searchResults(q) {
    var t = low(q).trim();
    var el = document.getElementById('results');
    if (!el) return;
    if (!t) { el.innerHTML = '<p class="hint">Popüler: ' + ['inci', 'kalp', 'halka', 'yüzük'].map(function (w) { return '<a href="#/ara/' + encodeURIComponent(w) + '" style="text-decoration:underline;margin-right:8px">' + w + '</a>'; }).join('') + '</p>'; return; }
    var list = urunler.filter(function (u) { return low(u.ad + ' ' + kat(u.kategori).ad + ' ' + (u.aciklama || '') + ' ' + (u.malzeme || '')).indexOf(t) > -1; });
    el.innerHTML = list.length ? '<p class="count">' + list.length + ' sonuç</p><div class="grid">' + list.map(card).join('') + '</div>'
      : emptyState(I.search, 'Sonuç yok', '"' + esc(q) + '" için ürün bulamadık.', '#/urunler', 'Tüm ürünler');
  }

  function vBiz() {
    return '<div class="about"><img src="/assets/logo-dikey.svg" alt="Suutim Takı"><p>' + esc(site.hakkimizda || 'Suutim, sade ve zamansız takıları sevenler için kuruldu.') + '</p></div>' +
      '<div class="links">' +
        '<a href="' + igLink() + '" target="_blank" rel="noopener">' + I.ig + ' Instagram' + I.right + '</a>' +
        (waNo() ? '<a href="' + waLink('Merhaba, Suutim Takı hakkında bilgi almak istiyorum.') + '" target="_blank" rel="noopener">' + I.wa + ' WhatsApp' + I.right + '</a>' : '') +
        '<a href="#/favoriler">' + I.heart + ' Favorilerim' + I.right + '</a>' +
        '<a href="#/sepet">' + I.bag + ' Sepetim' + I.right + '</a>' +
      '</div>' +
      '<div class="perks">' + '<div class="perk">' + I.truck + '<b>Hızlı Kargo</b><span>1-3 iş günü</span></div><div class="perk">' + I.gift + '<b>Hediye Paketi</b><span>Ücretsiz</span></div><div class="perk">' + I.chat + '<b>Destek</b><span>WhatsApp</span></div></div>' +
      '<p class="foot">© ' + new Date().getFullYear() + ' Suutim Takı</p>';
  }

  /* ---------- yönlendirme ---------- */
  var TABS = { '': 'home', kategoriler: 'kategoriler', favoriler: 'favoriler', sepet: 'sepet', hakkimizda: 'hakkimizda' };
  var scrollMem = {};
  var lastKey = null;

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var p = h.split('/'), r = p[0], arg = p[1] ? decodeURIComponent(p[1]) : '';
    if (lastKey !== null) scrollMem[lastKey] = window.scrollY;
    var html, title = '', root = r in TABS;

    if (r === 'urun') { html = vUrun(arg); title = ''; }
    else if (r === 'kategori') { html = vListe(arg); title = kat(arg).cogul; }
    else if (r === 'urunler') { html = vListe(null); title = 'Tüm Ürünler'; }
    else if (r === 'kategoriler') { html = vKategoriler(); title = 'Kategoriler'; }
    else if (r === 'favoriler') { html = vFavoriler(); title = 'Favorilerim'; }
    else if (r === 'sepet') { html = vSepet(); title = 'Sepetim'; }
    else if (r === 'ara') { html = vAra(arg); title = 'Ara'; }
    else if (r === 'hakkimizda') { html = vBiz(); title = 'Suutim Takı'; }
    else { html = vHome(); r = ''; root = true; }

    document.getElementById('toast').classList.remove('on');
    document.body.classList.toggle('pd', r === 'urun');
    app.innerHTML = '<div class="view">' + html + '</div>';

    // app bar
    var isHome = r === '';
    document.getElementById('brand').hidden = !isHome && r !== 'urun';
    document.getElementById('appTitle').hidden = isHome || r === 'urun';
    document.getElementById('appTitle').textContent = title;
    document.getElementById('backBtn').hidden = root;
    if (window.innerWidth >= 900) { document.getElementById('brand').hidden = false; document.getElementById('appTitle').hidden = true; document.getElementById('backBtn').hidden = true; }

    document.querySelectorAll('.tabbar a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-tab') === (TABS[r] || (r === 'kategori' || r === 'urunler' ? 'kategoriler' : ''))); });
    document.querySelectorAll('.topnav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#/' + h); });

    var u = r === 'urun' ? bySlug[arg] : null;
    document.title = (u ? u.ad : (title || 'Sade, Zarif Takılar')) + ' | Suutim Takı';

    lastKey = h;
    window.scrollTo(0, scrollMem[h] || 0);
    onScroll();
    badges();
    wire(r, arg);
  }

  function wire(r, arg) {
    // kaydırıcı noktaları
    [['slides', 'slideDots'], ['gal', 'galDots']].forEach(function (pair) {
      var s = document.getElementById(pair[0]), d = document.getElementById(pair[1]);
      if (!s || !d) return;
      s.addEventListener('scroll', function () {
        var i = Math.round(s.scrollLeft / (s.firstElementChild.offsetWidth + 10));
        if (pair[0] === 'gal') i = Math.round(s.scrollLeft / s.clientWidth);
        d.querySelectorAll('i').forEach(function (x, j) { x.classList.toggle('on', i === j); });
      }, { passive: true });
    });
    // otomatik slayt
    clearInterval(window.__auto);
    var sl = document.getElementById('slides');
    if (sl && window.innerWidth < 900) {
      var touched = false;
      sl.addEventListener('touchstart', function () { touched = true; }, { passive: true });
      window.__auto = setInterval(function () {
        if (touched || !document.body.contains(sl)) return clearInterval(window.__auto);
        var w = sl.firstElementChild.offsetWidth + 10, n = sl.children.length;
        var i = Math.round(sl.scrollLeft / w) + 1;
        sl.scrollTo({ left: (i >= n ? 0 : i) * w, behavior: 'smooth' });
      }, 4500);
    }
    // arama
    var q = document.getElementById('q');
    if (q) {
      searchResults(arg);
      q.addEventListener('input', function () { searchResults(q.value); history.replaceState(null, '', '#/ara/' + encodeURIComponent(q.value)); lastKey = 'ara/' + encodeURIComponent(q.value); });
      if (!arg && window.innerWidth >= 0) setTimeout(function () { q.focus(); }, 250);
    }
    // sipariş
    var co = document.getElementById('checkout');
    if (co) co.onclick = function () {
      var lines = Object.keys(cart).filter(function (k) { return bySlug[k] && cart[k] > 0; }).map(function (k) {
        var u = bySlug[k]; return '• ' + u.ad + ' x' + cart[k] + ' — ' + tl(u.fiyat * cart[k]);
      });
      var msg = 'Merhaba Suutim! Sipariş vermek istiyorum:\n\n' + lines.join('\n') + '\n\nToplam: ' + tl(cartTotal()) + '\n\nAd Soyad:\nAdres:\nTelefon:';
      if (!waNo()) { toast('WhatsApp numarası henüz eklenmedi'); return; }
      window.open(waLink(msg), '_blank');
    };
  }

  /* ---------- olaylar ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fav],[data-add],[data-inc],[data-dec]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.hasAttribute('data-fav')) toggleFav(b.getAttribute('data-fav'));
    else if (b.hasAttribute('data-add')) addCart(b.getAttribute('data-add'));
    else {
      var k = b.getAttribute('data-inc') || b.getAttribute('data-dec');
      cart[k] = (cart[k] || 0) + (b.hasAttribute('data-inc') ? 1 : -1);
      if (cart[k] <= 0) delete cart[k];
      saveCart();
      var y = window.scrollY; app.innerHTML = '<div>' + vSepet() + '</div>'; window.scrollTo(0, y); wire('sepet');
    }
  });
  document.getElementById('backBtn').onclick = function () {
    var ok = false; try { ok = !!sessionStorage.getItem('nav'); } catch (e) {}
    if (ok && history.length > 1) history.back(); else location.hash = '#/';
  };
  window.addEventListener('hashchange', function () { try { sessionStorage.setItem('nav', '1'); } catch (e) {} route(); });
  function onScroll() { bar.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- başlat ---------- */
  document.getElementById('topnav').innerHTML = '<a href="#/">Ana Sayfa</a><a href="#/urunler">Tüm Ürünler</a>' +
    KAT.map(function (k) { return '<a href="#/kategori/' + k.id + '">' + k.cogul + '</a>'; }).join('') + '<a href="#/hakkimizda">Hakkımızda</a>';
  app.innerHTML = '<div style="padding:16px"><div class="sk" style="height:72px;width:100%;border-radius:36px"></div><div class="sk" style="margin-top:16px;aspect-ratio:4/5"></div></div>';

  function load(u) { return fetch(u + '?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); }
  Promise.all([load('/data/site.json'), load('/data/urunler.json')]).then(function (res) {
    site = res[0] || {};
    urunler = ((res[1] && res[1].urunler) || []).filter(function (u) { return u && u.ad && u.yayinda !== false; });
    urunler.forEach(function (u) { if (!u.slug) u.slug = slugify(u.ad); bySlug[u.slug] = u; });
    route();
  });
})();
