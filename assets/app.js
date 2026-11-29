(function () {
  'use strict';

  var KATEGORILER = [
    { id: 'kolye', ad: 'Kolye' },
    { id: 'kupe', ad: 'Küpe' },
    { id: 'bileklik', ad: 'Bileklik' },
    { id: 'yuzuk', ad: 'Yüzük' }
  ];

  var site = {};
  var urunler = [];
  var app = document.getElementById('app');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tl(n) {
    var v = Number(n);
    if (!isFinite(v) || v <= 0) return '';
    return v.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' TL';
  }
  function slugify(s) {
    var map = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'Ç': 'c', 'Ğ': 'g', 'Ö': 'o', 'Ş': 's', 'Ü': 'u' };
    return String(s || '').replace(/[çğıİöşüÇĞÖŞÜ]/g, function (c) { return map[c]; })
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function katAd(id) {
    for (var i = 0; i < KATEGORILER.length; i++) if (KATEGORILER[i].id === id) return KATEGORILER[i].ad;
    return id || '';
  }
  function gorseller(u) {
    var g = [];
    if (u.gorsel) g.push(u.gorsel);
    (u.ek_gorseller || []).forEach(function (x) { var src = typeof x === 'string' ? x : (x && x.gorsel); if (src) g.push(src); });
    return g.length ? g : ['/assets/logo-dikey.svg'];
  }
  function waLink(text) {
    var no = String(site.whatsapp || '').replace(/\D/g, '');
    if (no.indexOf('0') === 0) no = '9' + no;
    var base = no ? 'https://wa.me/' + no : 'https://wa.me/';
    return base + (text ? '?text=' + encodeURIComponent(text) : '');
  }
  function igLink() {
    var h = String(site.instagram || '').replace(/^@/, '').trim();
    return h ? 'https://instagram.com/' + encodeURIComponent(h) : 'https://instagram.com/';
  }

  function card(u) {
    var g = gorseller(u);
    var badge = u.stokta === false ? '<span class="badge tukendi">Tükendi</span>' : (u.yeni ? '<span class="badge">Yeni</span>' : '');
    return '<a class="card" href="#/urun/' + esc(u.slug) + '">' +
      '<div class="card-img">' + badge + '<img loading="lazy" src="' + esc(g[0]) + '" alt="' + esc(u.ad) + '"></div>' +
      '<div class="card-body"><h3>' + esc(u.ad) + '</h3>' +
      '<div class="price">' + tl(u.fiyat) + (u.eski_fiyat ? '<s>' + tl(u.eski_fiyat) + '</s>' : '') + '</div></div></a>';
  }

  var ICON = {
    el: '<svg viewBox="0 0 32 32"><path d="M10 17V8a2 2 0 0 1 4 0v7M14 14V6a2 2 0 0 1 4 0v8M18 14V8a2 2 0 0 1 4 0v9c0 6-3 9-8 9s-7-3-9-7l-1-3a2 2 0 0 1 3.5-1.5L10 17"/></svg>',
    kargo: '<svg viewBox="0 0 32 32"><path d="M4 9h15v13H4zM19 13h5l4 4v5h-9"/><circle cx="9" cy="24" r="2.5"/><circle cx="23" cy="24" r="2.5"/></svg>',
    hediye: '<svg viewBox="0 0 32 32"><path d="M5 13h22v5H5zM7 18h18v10H7zM16 13v15M16 13c-3-6-9-5-7-1 1 1 4 1 7 1zm0 0c3-6 9-5 7-1-1 1-4 1-7 1z"/></svg>',
    mesaj: '<svg viewBox="0 0 32 32"><path d="M5 7h22v15H14l-6 5v-5H5z"/></svg>',
    wa: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20z"/></svg>',
    ig: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></svg>'
  };

  function home() {
    var yeni = urunler.filter(function (u) { return u.yeni; });
    if (yeni.length < 4) yeni = urunler.slice(0, 8);
    var cats = KATEGORILER.map(function (k) {
      var ilk = urunler.filter(function (u) { return u.kategori === k.id; })[0];
      var img = ilk ? gorseller(ilk)[0] : '/assets/logo-dikey.svg';
      return '<a class="cat" href="#/kategori/' + k.id + '"><div class="cat-img"><img loading="lazy" src="' + esc(img) + '" alt="' + k.ad + '"></div><span>' + k.ad + '</span></a>';
    }).join('');
    return '<section class="hero">' +
        '<picture><source media="(max-width:899px)" srcset="' + esc(site.hero_mobil || '/images/hero-mobil.jpg') + '">' +
        '<img src="' + esc(site.hero_masaustu || '/images/hero.jpg') + '" alt="Suutim Takı"></picture>' +
        '<div class="hero-text"><small>' + esc(site.hero_ust || 'Yeni Koleksiyon') + '</small>' +
        '<h1>' + esc(site.hero_baslik || 'Her gün takılacak kadar sade.') + '</h1>' +
        '<div><a class="btn btn-acik" href="#/urunler">Koleksiyonu Keşfet</a></div></div></section>' +
      '<section class="section"><div class="section-head"><h2>Kategoriye Göre</h2></div><div class="cats">' + cats + '</div></section>' +
      '<section class="section" style="padding-top:0"><div class="section-head"><h2>Yeni Gelenler</h2><p>Bu hafta eklenen parçalar</p></div>' +
        '<div class="grid">' + yeni.slice(0, Math.max(2, Math.min(8, yeni.length - yeni.length % 2))).map(card).join('') + '</div>' +
        '<div style="text-align:center;margin-top:30px"><a class="btn btn-cizgi" href="#/urunler">Tümünü Gör</a></div></section>' +
      '<section class="trust"><div class="trust-grid">' +
        '<div class="trust-item">' + ICON.el + '<b>El Yapımı</b><span>Her parça özenle</span></div>' +
        '<div class="trust-item">' + ICON.kargo + '<b>Hızlı Gönderim</b><span>1-3 iş günü</span></div>' +
        '<div class="trust-item">' + ICON.hediye + '<b>Hediye Paketi</b><span>Ücretsiz</span></div>' +
        '<div class="trust-item">' + ICON.mesaj + '<b>Kolay Sipariş</b><span>WhatsApp & Instagram</span></div>' +
      '</div></section>' +
      '<section class="story"><img src="/assets/logo-beyaz.svg" alt="Suutim"><p>' +
        esc(site.hakkimizda || 'Suutim, sade ve zamansız takıları sevenler için kuruldu. Her parçayı küçük bir hikâye gibi tasarlıyor, özenle hazırlayıp paketliyoruz.') +
        '</p><a class="btn btn-acik" href="' + igLink() + '" target="_blank" rel="noopener">' + ICON.ig + ' Instagram\'da Takip Et</a></section>';
  }

  function list(kat) {
    var liste = kat ? urunler.filter(function (u) { return u.kategori === kat; }) : urunler;
    var chips = '<a class="chip' + (!kat ? ' on' : '') + '" href="#/urunler">Tümü</a>' + KATEGORILER.map(function (k) {
      return '<a class="chip' + (kat === k.id ? ' on' : '') + '" href="#/kategori/' + k.id + '">' + k.ad + '</a>';
    }).join('');
    return '<div class="page-title"><h1>' + (kat ? katAd(kat) : 'Tüm Ürünler') + '</h1><p>' + liste.length + ' ürün</p></div>' +
      '<section class="section" style="padding-top:16px"><div class="chips">' + chips + '</div>' +
      (liste.length ? '<div class="grid">' + liste.map(card).join('') + '</div>' : '<p class="empty">Bu kategoride henüz ürün yok.</p>') +
      '</section>';
  }

  function detail(slug) {
    var u = urunler.filter(function (x) { return x.slug === slug; })[0];
    if (!u) return '<p class="empty">Ürün bulunamadı.</p>';
    var g = gorseller(u);
    var mesaj = 'Merhaba, "' + u.ad + '" (' + tl(u.fiyat) + ') ürününü sipariş etmek istiyorum.';
    var dots = g.length > 1 ? '<div class="dots">' + g.map(function (_, i) { return '<i' + (i === 0 ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' : '';
    var benzer = urunler.filter(function (x) { return x.kategori === u.kategori && x.slug !== u.slug; }).slice(0, 4);
    return '<a class="back" href="#/kategori/' + esc(u.kategori) + '">‹ ' + esc(katAd(u.kategori)) + '</a>' +
      '<div class="pd"><div><div class="pd-gallery" id="gal">' + g.map(function (s) { return '<img src="' + esc(s) + '" alt="' + esc(u.ad) + '">'; }).join('') + '</div>' + dots + '</div>' +
      '<div class="pd-info"><div class="crumb">' + esc(katAd(u.kategori)) + '</div><h1>' + esc(u.ad) + '</h1>' +
      '<div class="pd-price">' + tl(u.fiyat) + (u.eski_fiyat ? '<s>' + tl(u.eski_fiyat) + '</s>' : '') + '</div>' +
      (u.aciklama ? '<p class="pd-desc">' + esc(u.aciklama) + '</p>' : '<div style="height:18px"></div>') +
      '<div class="pd-actions">' +
        (u.stokta === false ? '<span class="btn btn-koyu" style="opacity:.5">Tükendi</span>' :
        '<a class="btn btn-koyu" href="' + waLink(mesaj) + '" target="_blank" rel="noopener">' + ICON.wa + ' WhatsApp ile Sipariş Ver</a>') +
        '<a class="btn btn-cizgi" href="' + igLink() + '" target="_blank" rel="noopener">' + ICON.ig + ' Instagram\'dan Yaz</a>' +
      '</div>' +
      '<div class="pd-meta">' +
        (u.malzeme ? '<details open><summary>Malzeme</summary><p>' + esc(u.malzeme) + '</p></details>' : '') +
        '<details><summary>Kargo & Teslimat</summary><p>' + esc(site.kargo_bilgi || 'Siparişler 1-3 iş günü içinde kargoya verilir. Tüm ürünler hediye paketinde gönderilir.') + '</p></details>' +
        '<details><summary>Bakım</summary><p>Parfüm, su ve kremle temasından kaçının. Kullanmadığınızda kutusunda saklayın.</p></details>' +
      '</div></div></div>' +
      (benzer.length ? '<section class="section"><div class="section-head"><h2>Bunları da Sevebilirsin</h2></div><div class="grid">' + benzer.map(card).join('') + '</div></section>' : '');
  }

  function nav() {
    var links = [{ h: '#/', t: 'Ana Sayfa' }, { h: '#/urunler', t: 'Tüm Ürünler' }].concat(
      KATEGORILER.map(function (k) { return { h: '#/kategori/' + k.id, t: k.ad }; }));
    document.getElementById('navMobile').innerHTML = links.map(function (l) { return '<a href="' + l.h + '">' + l.t + '</a>'; }).join('');
    document.getElementById('navDesktop').innerHTML = links.slice(1).map(function (l) { return '<a href="' + l.h + '">' + l.t + '</a>'; }).join('');
    document.getElementById('footerLinks').innerHTML =
      '<a href="' + igLink() + '" target="_blank" rel="noopener">Instagram</a><a href="' + waLink('') + '" target="_blank" rel="noopener">WhatsApp</a><a href="#/urunler">Ürünler</a>';
    ['waTop', 'waFloat'].forEach(function (id) { document.getElementById(id).href = waLink('Merhaba, Suutim Takı hakkında bilgi almak istiyorum.'); });
    document.getElementById('igTop').href = igLink();
    if (site.duyuru) document.getElementById('duyuru').textContent = site.duyuru;
    document.getElementById('yil').textContent = new Date().getFullYear();
  }

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    var html;
    if (parts[0] === 'urun' && parts[1]) html = detail(decodeURIComponent(parts[1]));
    else if (parts[0] === 'kategori' && parts[1]) html = list(parts[1]);
    else if (parts[0] === 'urunler') html = list(null);
    else html = home();
    app.innerHTML = '<div class="fade">' + html + '</div>';
    window.scrollTo(0, 0);
    document.querySelectorAll('.nav-desktop a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#/' + h); });
    closeDrawer();
    document.body.classList.toggle('pd-page', parts[0] === 'urun');
    var gal = document.getElementById('gal');
    if (gal) gal.addEventListener('scroll', function () {
      var i = Math.round(gal.scrollLeft / gal.clientWidth);
      document.querySelectorAll('.dots i').forEach(function (d, j) { d.classList.toggle('on', i === j); });
    }, { passive: true });
    var u = parts[0] === 'urun' ? urunler.filter(function (x) { return x.slug === parts[1]; })[0] : null;
    document.title = u ? u.ad + ' | Suutim Takı' : (parts[0] === 'kategori' ? katAd(parts[1]) + ' | Suutim Takı' : 'Suutim Takı | El Yapımı Minimal Takılar');
  }

  var drawer = document.getElementById('drawer');
  function closeDrawer() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); }
  document.getElementById('menuBtn').onclick = function () { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); };
  document.getElementById('closeBtn').onclick = closeDrawer;
  drawer.addEventListener('click', function (e) { if (e.target === drawer) closeDrawer(); });

  function load(url) {
    return fetch(url + '?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  }
  Promise.all([load('/data/site.json'), load('/data/urunler.json')]).then(function (res) {
    site = res[0] || {};
    urunler = ((res[1] && res[1].urunler) || []).filter(function (u) { return u && u.ad && u.yayinda !== false; });
    urunler.forEach(function (u) { if (!u.slug) u.slug = slugify(u.ad); });
    nav();
    route();
    window.addEventListener('hashchange', route);
  });
})();
