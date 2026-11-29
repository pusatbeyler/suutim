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
    return g.length ? g : ['assets/logo-dikey.svg'];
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
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    zoom: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20M11 8.5v5M8.5 11h5"/></svg>',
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
    document.querySelectorAll('[data-cnt]').forEach(function (el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
    if (navigator.vibrate) navigator.vibrate(12);
    openSheet(u);
  }

  /* ---------- alt sayfa / yan menü / büyütme ---------- */
  var sheet = document.getElementById('sheet'), drawer = document.getElementById('drawer'), lb = document.getElementById('lightbox');
  function openSheet(u) {
    document.getElementById('sheetPanel').innerHTML = '<div class="grab"></div>' +
      '<div class="sheet-ok"><i>' + I.check + '</i> Sepete eklendi</div>' +
      '<div class="sheet-item"><img src="' + esc(imgs(u)[0]) + '" alt=""><div><h4>' + esc(u.ad) + '</h4><p>' + esc(kat(u.kategori).ad) + ' · Adet: ' + cart[u.slug] + '</p><b>' + tl(u.fiyat) + '</b></div></div>' +
      '<div class="sheet-sum"><span>Sepette ' + cartCount() + ' ürün</span><b>' + tl(cartTotal()) + '</b></div>' +
      '<div class="sheet-btns"><button class="btn ghost" data-close>Alışverişe Devam</button><a class="btn" href="#/sepet" data-close>' + I.bag + ' Sepete Git</a></div>';
    sheet.classList.add('on'); sheet.setAttribute('aria-hidden', 'false');
  }
  function closeAll() {
    [sheet, drawer].forEach(function (el) { el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); });
  }
  sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target.closest('[data-close]')) closeAll(); });
  drawer.addEventListener('click', function (e) { if (e.target === drawer || e.target.closest('[data-close]') || e.target.closest('#drawerNav a')) closeAll(); });
  document.getElementById('menuBtn').onclick = function () { drawer.classList.add('on'); drawer.setAttribute('aria-hidden', 'false'); };

  /* ---- foto görüntüleyici: iki parmak, çift dokunma, sürükleme, tekerlek ---- */
  var LB = { i: 0, n: 0, s: 1, x: 0, y: 0, img: null };
  function lbApply(anim) {
    var im = LB.img; if (!im) return;
    im.style.transition = anim ? 'transform .25s ease' : 'none';
    im.style.transform = 'translate(' + LB.x + 'px,' + LB.y + 'px) scale(' + LB.s + ')';
    im.parentNode.classList.toggle('z', LB.s > 1.01);
  }
  function lbClamp() {
    var w = lb.clientWidth, h = lb.clientHeight;
    var minX = w - w * LB.s, minY = h - h * LB.s;
    LB.x = Math.min(0, Math.max(minX, LB.x)); LB.y = Math.min(0, Math.max(minY, LB.y));
    if (LB.s <= 1) { LB.s = 1; LB.x = 0; LB.y = 0; }
  }
  function lbZoomAt(ns, cx, cy, anim) {
    ns = Math.max(1, Math.min(5, ns));
    LB.x = cx - (cx - LB.x) * ns / LB.s; LB.y = cy - (cy - LB.y) * ns / LB.s; LB.s = ns;
    lbClamp(); lbApply(anim);
  }
  function lbShow(i, anim) {
    LB.i = Math.max(0, Math.min(LB.n - 1, i));
    var tr = document.getElementById('lbTrack');
    tr.style.transition = anim === false ? 'none' : '';
    tr.style.transform = 'translateX(' + (-LB.i * 100) + '%)';
    if (LB.img) { LB.s = 1; LB.x = 0; LB.y = 0; lbApply(false); }
    LB.img = tr.children[LB.i].querySelector('img');
    LB.s = 1; LB.x = 0; LB.y = 0;
    document.getElementById('lbCount').textContent = (LB.i + 1) + ' / ' + LB.n;
    lb.querySelectorAll('.lb-arrow').forEach(function (a) { a.hidden = LB.n < 2; });
  }
  function openLB(list, start) {
    var tr = document.getElementById('lbTrack');
    tr.innerHTML = list.map(function (src) { return '<div class="lb-slide"><img src="' + esc(src) + '" alt="" draggable="false"></div>'; }).join('');
    LB.n = list.length; LB.img = null;
    lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    lbShow(start, false);
    var tip = document.getElementById('lbTip'); tip.classList.remove('hide');
    clearTimeout(LB.tipT); LB.tipT = setTimeout(function () { tip.classList.add('hide'); }, 2600);
  }
  function closeLB() { lb.classList.remove('on'); lb.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }

  (function () {
    var pts = {}, start = null, lastTap = 0, moved = false;
    function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
    function rel(e) { var r = lb.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    lb.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      lb.setPointerCapture(e.pointerId);
      pts[e.pointerId] = rel(e); moved = false;
      var p = list();
      if (p.length === 1) start = { x: p[0].x, y: p[0].y, ox: LB.x, oy: LB.y, t: Date.now() };
      if (p.length === 2) {
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        start = { d: d, s: LB.s, cx: (p[0].x + p[1].x) / 2, cy: (p[0].y + p[1].y) / 2, ox: LB.x, oy: LB.y };
      }
    });
    lb.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !start) return;
      pts[e.pointerId] = rel(e);
      var p = list();
      if (p.length === 2 && start.d) {
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), ns = Math.max(1, Math.min(5, start.s * d / start.d));
        var cx = (p[0].x + p[1].x) / 2, cy = (p[0].y + p[1].y) / 2;
        LB.x = cx - (start.cx - start.ox) * ns / start.s; LB.y = cy - (start.cy - start.oy) * ns / start.s; LB.s = ns;
        lbClamp(); lbApply(false); moved = true;
      } else if (p.length === 1 && start.ox !== undefined && !start.d) {
        var dx = p[0].x - start.x, dy = p[0].y - start.y;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
        if (LB.s > 1) { LB.x = start.ox + dx; LB.y = start.oy + dy; lbClamp(); lbApply(false); }
        else { var tr = document.getElementById('lbTrack'); tr.style.transition = 'none'; tr.style.transform = 'translateX(calc(' + (-LB.i * 100) + '% + ' + dx + 'px))'; }
      }
    });
    function end(e) {
      if (!pts[e.pointerId]) return;
      var p = pts[e.pointerId]; delete pts[e.pointerId];
      var left = list();
      if (left.length === 1) { start = { x: left[0].x, y: left[0].y, ox: LB.x, oy: LB.y, t: Date.now() }; return; }
      if (left.length) return;
      if (start && !start.d && LB.s <= 1) {
        var dx = p.x - start.x;
        if (dx < -60) lbShow(LB.i + 1); else if (dx > 60) lbShow(LB.i - 1); else lbShow(LB.i);
      }
      if (!moved) {
        var now = Date.now();
        if (now - lastTap < 300) { if (LB.s > 1) { LB.s = 1; LB.x = 0; LB.y = 0; lbApply(true); } else lbZoomAt(2.5, p.x, p.y, true); lastTap = 0; }
        else lastTap = now;
      }
      start = null;
    }
    lb.addEventListener('pointerup', end); lb.addEventListener('pointercancel', end);
    lb.addEventListener('dblclick', function (e) { e.preventDefault(); });
    lb.addEventListener('wheel', function (e) { e.preventDefault(); var r = rel(e); lbZoomAt(LB.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), r.x, r.y, false); }, { passive: false });
  })();

  function lbGo(d) { lbShow(LB.i + d); }
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('on')) { if (e.key === 'Escape') closeAll(); return; }
    if (e.key === 'Escape') closeLB();
    if (e.key === 'ArrowRight') lbGo(1); if (e.key === 'ArrowLeft') lbGo(-1);
    if (e.key === '+' || e.key === '=') lbZoomAt(LB.s * 1.5, lb.clientWidth / 2, lb.clientHeight / 2, true);
    if (e.key === '-') lbZoomAt(LB.s / 1.5, lb.clientWidth / 2, lb.clientHeight / 2, true);
  });
  lb.addEventListener('click', function (e) {
    var z = e.target.closest('[data-lbz]'); if (z) { lbZoomAt(+z.getAttribute('data-lbz') > 0 ? LB.s * 1.6 : LB.s / 1.6, lb.clientWidth / 2, lb.clientHeight / 2, true); return; }
    var g = e.target.closest('[data-lbgo]'); if (g) { lbGo(+g.getAttribute('data-lbgo')); return; }
    if (e.target.closest('[data-lbclose]')) closeLB();
  });

  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).catch(fallback);
    fallback(); return Promise.resolve();
    function fallback() { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }
  }
  function igDM(msg) {
    var h = String(site.instagram || '').replace(/^@/, '').trim();
    copyText(msg).then(function () { toast('Mesaj kopyalandı · DM\'e yapıştırıp gönder'); });
    setTimeout(function () { window.open('https://ig.me/m/' + encodeURIComponent(h), '_blank'); }, 450);
  }
  function orderMsg() {
    var lines = Object.keys(cart).filter(function (k) { return bySlug[k] && cart[k] > 0; }).map(function (k) {
      var u = bySlug[k]; return '• ' + u.ad + ' x' + cart[k] + ' — ' + tl(u.fiyat * cart[k]);
    });
    return 'Merhaba Suutim! Sipariş vermek istiyorum:\n\n' + lines.join('\n') + '\n\nToplam: ' + tl(cartTotal()) + '\n\nAd Soyad:\nAdres:\nTelefon:';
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
    return u ? imgs(u)[0] : 'assets/logo-dikey.svg';
  }

  /* ---------- sayfalar ---------- */
  function vHome() {
    var defSlides = [
      { img: site.hero_mobil || 'images/hero-mobil.jpg', imgD: site.hero_masaustu || 'images/hero.jpg', ust: site.hero_ust || 'Yeni Koleksiyon', baslik: site.hero_baslik || 'Her gün takılacak kadar sade.', href: '#/urunler', btn: 'Koleksiyonu Keşfet' },
      { img: katImg('kolye'), ust: 'Kolyeler', baslik: 'İnce zincirler, küçük detaylar.', href: '#/kategori/kolye', btn: 'Kolyeleri Gör' },
      { img: katImg('kupe'), ust: 'Küpeler', baslik: 'Her güne bir parıltı.', href: '#/kategori/kupe', btn: 'Küpeleri Gör' }
    ];
    var slidesData = Array.isArray(site.slaytlar) && site.slaytlar.length ? site.slaytlar.filter(function (x) { return x && x.gorsel; }).map(function (x) {
      return { img: x.gorsel, imgD: x.gorsel_masaustu || x.gorsel, ust: x.ust || '', baslik: x.baslik || '', href: x.link || '#/urunler', btn: x.buton || 'Keşfet' };
    }) : defSlides;
    if (!slidesData.length) slidesData = defSlides;
    var desk = window.innerWidth >= 900;
    var hero = '<div class="hero full"><div class="slides" id="slides">' + slidesData.map(function (x) {
      return '<a class="slide" href="' + x.href + '"><img src="' + esc(desk && x.imgD ? x.imgD : x.img) + '" alt=""><div class="cap"><small>' + esc(x.ust) + '</small><h3>' + esc(x.baslik) + '</h3><span class="pill">' + esc(x.btn) + ' →</span></div></a>';
    }).join('') + '</div><div class="dots" id="slideDots">' + slidesData.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' +
      '<button class="hero-nav prev" data-slide="-1" aria-label="Önceki"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button class="hero-nav next" data-slide="1" aria-label="Sonraki"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>';

    var cats = '<div class="cats">' + KAT.map(function (k) {
      return '<a class="cat" href="#/kategori/' + k.id + '"><div class="c"><img src="' + esc(katImg(k.id)) + '" alt=""></div><span>' + k.cogul + '</span></a>';
    }).join('') + '</div>';

    var yeni = urunler.filter(function (u) { return u.yeni; });
    var need = desk ? 8 : 4;
    urunler.forEach(function (u) { if (yeni.length < need && yeni.indexOf(u) < 0) yeni.push(u); });
    var indirim = urunler.filter(function (u) { return u.eski_fiyat && Number(u.eski_fiyat) > Number(u.fiyat); });
    var diger = urunler.filter(function (u) { return yeni.slice(0, need).indexOf(u) < 0; });
    if (desk && diger.length < 4) diger = [];
    var bannerU = urunler.filter(function (u) { return u.kategori === 'bileklik'; })[0] || urunler[0];
    var h = String(site.instagram || '').replace(/^@/, '');
    var B = site.banner || {};
    var bn = {
      img: B.gorsel || (bannerU ? imgs(bannerU)[0] : ''),
      ust: B.gorsel || B.ust ? B.ust || '' : (bannerU ? kat(bannerU.kategori).cogul : ''),
      baslik: B.baslik || 'Bileğine küçük bir dokunuş',
      btn: B.buton || 'İncele',
      href: B.link || (bannerU ? '#/kategori/' + bannerU.kategori : '#/urunler')
    };

    return hero + cats +
      '<div class="sec"><div class="sec-h"><h2>Yeni Gelenler</h2><a href="#/urunler">Tümü</a></div><div class="grid">' + yeni.slice(0, desk ? 8 : 4).map(card).join('') + '</div></div>' +
      (bn.img ? '<a class="banner" href="' + esc(bn.href) + '"><img src="' + esc(bn.img) + '" alt=""><div><small>' + esc(bn.ust) + '</small><h3>' + esc(bn.baslik) + '</h3><span class="pill">' + esc(bn.btn) + ' →</span></div></a>' : '') +
      (indirim.length > 1 ? '<div class="sec"><div class="sec-h"><h2>Fırsatlar</h2><a href="#/urunler">Tümü</a></div><div class="hscroll">' + indirim.map(card).join('') + '</div></div>' : '') +
      (diger.length ? '<div class="sec"><div class="sec-h"><h2>Sizin İçin Seçtiklerimiz</h2><a href="#/urunler">Tümü</a></div><div class="hscroll">' + diger.map(card).join('') + '</div></div>' : '') +
      '<div class="perks"><div class="perk">' + I.truck + '<b>Hızlı Kargo</b><span>1-3 iş günü</span></div><div class="perk">' + I.gift + '<b>Hediye Paketi</b><span>Ücretsiz</span></div><div class="perk">' + I.chat + '<b>Kolay Sipariş</b><span>WhatsApp · Instagram</span></div></div>' +
      (h ? '<div class="insta">' + I.ig + '<h3>@' + esc(h) + '</h3><p>Yeni parçaları ilk sen gör, bizi takip et.</p><a href="' + igLink() + '" target="_blank" rel="noopener">Instagram\'da Takip Et</a></div>' : '') +
      '<div class="more"><a href="#/urunler">Tüm Ürünleri Gör</a></div>' +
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
    return '<div class="pd-wrap' + (g.length > 1 ? '' : ' one') + '"><div><div class="pd-top"><div class="pd-gal" id="gal">' + g.map(function (s, i) { return '<img src="' + esc(s) + '" data-lb="' + i + '" alt="' + esc(u.ad) + '">'; }).join('') + '</div>' +
        (g.length > 1 ? '<div class="dots" id="galDots">' + g.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '') +
        '<span class="zoom-hint">' + I.zoom + ' Büyütmek için dokun</span></div>' +
        (g.length > 1 ? '<div class="thumbs" id="thumbs">' + g.map(function (s, i) { return '<button data-thumb="' + i + '"' + (i ? '' : ' class="on"') + '><img src="' + esc(s) + '" alt=""></button>'; }).join('') + '</div>' : '') + '</div>' +
      '<div class="pd-body"><div class="pd-cat">' + esc(kat(u.kategori).ad) + '</div>' +
        '<div class="pd-row"><h1>' + esc(u.ad) + '</h1><button class="fav' + (isFav(u.slug) ? ' on' : '') + '" data-fav="' + esc(u.slug) + '" aria-label="Favori">' + I.heart + '</button></div>' +
        '<div class="pd-price">' + tl(u.fiyat) + (u.eski_fiyat ? '<s>' + tl(u.eski_fiyat) + '</s>' : '') + (oran ? '<em>%' + oran + ' indirim</em>' : '') + '</div>' +
        (u.aciklama ? '<p class="pd-desc">' + esc(u.aciklama) + '</p>' : '') +
        '<div class="acc">' +
          (u.malzeme ? '<details open><summary>Malzeme ' + I.down + '</summary><p>' + esc(u.malzeme) + '</p></details>' : '') +
          '<details><summary>Kargo ve Teslimat ' + I.down + '</summary><p>' + esc(site.kargo_bilgi || 'Siparişler 1-3 iş günü içinde kargoya verilir. Tüm ürünler ücretsiz hediye paketinde gönderilir.') + '</p></details>' +
          '<details><summary>Bakım ' + I.down + '</summary><p>Parfüm, su ve kremle temasından kaçının. Kullanmadığınızda kutusunda saklayın.</p></details>' +
        '</div>' +
        '<div class="buybar"><button class="ig2" data-igp="' + esc(u.slug) + '" aria-label="Instagram\'dan sor">' + I.ig + '</button><a class="wa" href="' + waLink(msg) + '" target="_blank" rel="noopener" aria-label="WhatsApp ile sor">' + I.wa + '</a>' +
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
      return '<div class="cart-item"><a href="#/urun/' + esc(k) + '"><img src="' + esc(imgs(u)[0]) + '" alt=""></a><div class="ci-body"><h3>' + esc(u.ad) + '</h3><div class="ci-cat">' + esc(kat(u.kategori).ad) + '</div>' +
        '<div class="ci-foot"><b>' + tl(u.fiyat * cart[k]) + '</b><div class="qty"><button data-dec="' + esc(k) + '" aria-label="Azalt">' + I.minus + '</button><span>' + cart[k] + '</span><button data-inc="' + esc(k) + '" aria-label="Arttır">' + I.plus + '</button></div></div></div></div>';
    }).join('');
    return '<div class="cart-wrap"><div>' + items + '</div><div><div class="summary"><div class="row"><span>Ürünler (' + cartCount() + ')</span><span>' + tl(cartTotal()) + '</span></div>' +
      '<div class="row"><span>Hediye paketi</span><span>Ücretsiz</span></div><div class="row total"><span>Toplam</span><span>' + tl(cartTotal()) + '</span></div></div>' +
      '<div class="pay"><button class="btn" id="checkout">' + I.wa + ' WhatsApp ile Sipariş Ver</button><button class="btn ig" id="checkoutIg">' + I.ig + ' Instagram ile Sipariş Ver</button></div>' +
      '<p class="note">WhatsApp\'ta siparişin hazır mesaj olarak açılır. Instagram\'da mesaj otomatik kopyalanır, DM ekranına yapıştırıp göndermen yeterli. Ödeme ve kargo bilgisini sana yazacağız.</p></div></div>';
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
    return '<div class="about"><img src="assets/logo-dikey.svg" alt="Suutim Takı"><p>' + esc(site.hakkimizda || 'Suutim, sade ve zamansız takıları sevenler için kuruldu.') + '</p></div>' +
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

    if (title && r !== 'urun' && r !== 'hakkimizda') html = '<div class="dtitle"><h1>' + esc(title) + '</h1></div>' + html;
    document.getElementById('toast').classList.remove('on');
    document.body.classList.toggle('pd', r === 'urun');
    app.innerHTML = '<div class="view">' + html + '</div>';

    // app bar
    var isHome = r === '';
    document.getElementById('brand').hidden = !isHome && r !== 'urun';
    document.getElementById('appTitle').hidden = isHome || r === 'urun';
    document.getElementById('appTitle').textContent = title;
    document.getElementById('backBtn').hidden = root;
    document.getElementById('menuBtn').hidden = !root;
    closeAll();
    if (window.innerWidth >= 900) { document.getElementById('menuBtn').hidden = true; document.getElementById('brand').hidden = false; document.getElementById('appTitle').hidden = true; document.getElementById('backBtn').hidden = true; }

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
        var i = Math.round(s.scrollLeft / s.firstElementChild.offsetWidth);
        if (pair[0] === 'gal') i = Math.round(s.scrollLeft / s.clientWidth);
        d.querySelectorAll('i').forEach(function (x, j) { x.classList.toggle('on', i === j); });
      }, { passive: true });
    });
    // otomatik slayt
    clearInterval(window.__auto);
    var sl = document.getElementById('slides');
    if (sl) {
      var touched = false;
      sl.addEventListener('touchstart', function () { touched = true; }, { passive: true });
      sl.parentNode.querySelectorAll('[data-slide]').forEach(function (b) {
        b.onclick = function (e) { e.preventDefault(); touched = true; var w = sl.firstElementChild.offsetWidth, n = sl.children.length, i = Math.round(sl.scrollLeft / w) + (+b.getAttribute('data-slide')); sl.scrollTo({ left: ((i + n) % n) * w, behavior: 'smooth' }); };
      });
      window.__auto = setInterval(function () {
        if (touched || !document.body.contains(sl)) return clearInterval(window.__auto);
        var w = sl.firstElementChild.offsetWidth, n = sl.children.length;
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
    if (co) co.onclick = function () { window.open(waLink(orderMsg()), '_blank'); };
    var ci = document.getElementById('checkoutIg');
    if (ci) ci.onclick = function () { igDM(orderMsg()); };
    var gal = document.getElementById('gal');
    if (gal) {
      var list = [].map.call(gal.querySelectorAll('img'), function (im) { return im.getAttribute('src'); });
      gal.onclick = function (e) { var im = e.target.closest('[data-lb]'); if (im) openLB(list, +im.getAttribute('data-lb')); };
      var th = document.getElementById('thumbs');
      if (th) {
        th.onclick = function (e) { var b = e.target.closest('[data-thumb]'); if (b) gal.scrollTo({ left: +b.getAttribute('data-thumb') * gal.clientWidth, behavior: 'smooth' }); };
        gal.addEventListener('scroll', function () { var i = Math.round(gal.scrollLeft / gal.clientWidth); th.querySelectorAll('button').forEach(function (b, j) { b.classList.toggle('on', i === j); }); }, { passive: true });
      }
    }
  }

  /* ---------- olaylar ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fav],[data-add],[data-inc],[data-dec],[data-igp]');
    if (!b) return;
    if (b.hasAttribute('data-igp')) { e.preventDefault(); var pu = bySlug[b.getAttribute('data-igp')]; igDM('Merhaba, "' + pu.ad + '" (' + tl(pu.fiyat) + ') ürününü sipariş etmek istiyorum.\n' + location.href); return; }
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
  function footer() {
    var h = String(site.instagram || '').replace(/^@/, '');
    document.getElementById('dfIn').innerHTML =
      '<div><img src="assets/logo.svg" alt="Suutim"><p>' + esc(site.hakkimizda || '') + '</p></div>' +
      '<div><h4>Alışveriş</h4><a href="#/urunler">Tüm Ürünler</a>' + KAT.map(function (k) { return '<a href="#/kategori/' + k.id + '">' + k.cogul + '</a>'; }).join('') + '</div>' +
      '<div><h4>Hesabım</h4><a href="#/favoriler">Favorilerim</a><a href="#/sepet">Sepetim</a><a href="#/ara">Ürün Ara</a></div>' +
      '<div><h4>İletişim</h4>' + (h ? '<a href="' + igLink() + '" target="_blank" rel="noopener">Instagram · @' + esc(h) + '</a>' : '') + (waNo() ? '<a href="' + waLink('Merhaba!') + '" target="_blank" rel="noopener">WhatsApp</a>' : '') + '<a href="#/hakkimizda">Hakkımızda</a></div>';
    document.getElementById('yil').textContent = new Date().getFullYear();
  }
  function drawerNav() {
    document.getElementById('drawerNav').innerHTML =
      '<div class="grp">Alışveriş</div><a href="#/">' + '<svg viewBox="0 0 24 24"><path d="M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/></svg>' + ' Ana Sayfa' + I.right + '</a><a href="#/urunler">' + I.grid + ' Tüm Ürünler' + I.right + '</a>' +
      '<div class="grp">Kategoriler</div>' + KAT.map(function (k) { return '<a href="#/kategori/' + k.id + '"><img src="' + esc(katImg(k.id)) + '" alt="">' + k.cogul + I.right + '</a>'; }).join('') +
      '<div class="grp">Hesabım</div><a href="#/favoriler">' + I.heart + ' Favorilerim' + I.right + '</a><a href="#/sepet">' + I.bag + ' Sepetim' + I.right + '</a>' +
      '<div class="grp">İletişim</div><a href="' + igLink() + '" target="_blank" rel="noopener">' + I.ig + ' Instagram' + I.right + '</a>' +
      (waNo() ? '<a href="' + waLink('Merhaba, Suutim Takı hakkında bilgi almak istiyorum.') + '" target="_blank" rel="noopener">' + I.wa + ' WhatsApp' + I.right + '</a>' : '') +
      '<a href="#/hakkimizda">' + '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg>' + ' Hakkımızda' + I.right + '</a>';
  }
  app.innerHTML = '<div style="padding:16px"><div class="sk" style="height:72px;width:100%;border-radius:36px"></div><div class="sk" style="margin-top:16px;aspect-ratio:4/5"></div></div>';

  function rel(p) { return typeof p === 'string' ? p.replace(/^\/(?!\/)/, '') : p; }
  function load(u) { return fetch(u + '?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); }
  Promise.all([load('data/site.json'), load('data/urunler.json')]).then(function (res) {
    site = res[0] || {};
    urunler = ((res[1] && res[1].urunler) || []).filter(function (u) { return u && u.ad && u.yayinda !== false; });
    urunler.forEach(function (u) { if (!u.slug) u.slug = slugify(u.ad); bySlug[u.slug] = u; u.gorsel = rel(u.gorsel); u.ek_gorseller = (u.ek_gorseller || []).map(function (x) { return typeof x === 'string' ? rel(x) : x; }); });
    ['hero_mobil', 'hero_masaustu'].forEach(function (k) { if (site[k]) site[k] = rel(site[k]); });
    (site.slaytlar || []).forEach(function (x) { if (x) { x.gorsel = rel(x.gorsel); if (x.gorsel_masaustu) x.gorsel_masaustu = rel(x.gorsel_masaustu); } });
    if (site.banner && site.banner.gorsel) site.banner.gorsel = rel(site.banner.gorsel);
    drawerNav();
    footer();
    route();
  });
})();
