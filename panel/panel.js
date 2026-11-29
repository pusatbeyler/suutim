(function () {
  'use strict';

  var KAT = [{ id: 'kolye', ad: 'Kolye' }, { id: 'kupe', ad: 'Küpe' }, { id: 'bileklik', ad: 'Bileklik' }, { id: 'yuzuk', ad: 'Yüzük' }];
  var TOKEN_KEY = 'suutim_panel_oturum';
  var token = load(TOKEN_KEY) || '';
  var data = { urunler: [], site: {} };
  var tab = 'urunler', filter = '', query = '';
  var view = document.getElementById('view');
  var previews = {}; // yeni yüklenen fotoğraflar site güncellenene kadar buradan gösterilir

  /* ---------- yardımcılar ---------- */
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tl(n) { var v = Number(n); return isFinite(v) && v > 0 ? v.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL' : '—'; }
  function low(s) { return String(s || '').toLocaleLowerCase('tr-TR'); }
  function slugify(s) {
    var m = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };
    return low(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[çğıöşü]/g, function (c) { return m[c]; }).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'urun';
  }
  function katAd(id) { for (var i = 0; i < KAT.length; i++) if (KAT[i].id === id) return KAT[i].ad; return id || '—'; }
  function imgsOf(u) {
    var g = [];
    if (u.gorsel) g.push(u.gorsel);
    (u.ek_gorseller || []).forEach(function (x) { var s = typeof x === 'string' ? x : x && x.gorsel; if (s) g.push(s); });
    return g;
  }
  var tt;
  function toast(msg, bad) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.toggle('bad', !!bad); t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, bad ? 4200 : 2800);
  }
  function busy(on, text) {
    document.getElementById('busyText').textContent = text || 'Kaydediliyor…';
    document.getElementById('busy').classList.toggle('on', !!on);
  }
  var ICON = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };

  /* ---------- GitHub bağlantısı ---------- */
  var REPO = 'suutim/suutim.github.io', BRANCH = 'main', GH = 'https://api.github.com/repos/' + REPO;
  var ITER = 310000;
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(str) { var s = atob(str), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function utf8b64(text) { return b64(new TextEncoder().encode(text)); }
  function deriveKey(pw, salt) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function gh(path, opt) {
    opt = opt || {};
    return fetch(GH + path, {
      method: opt.method || 'GET',
      headers: Object.assign({ authorization: 'Bearer ' + (opt.tok || token), accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' }, opt.body ? { 'content-type': 'application/json' } : {}),
      body: opt.body ? JSON.stringify(opt.body) : undefined,
      cache: 'no-store'
    }).then(function (r) {
      if (r.status === 401) { if (!opt.tok) logout('GitHub anahtarının süresi dolmuş. Kurulumu yeniden yap.'); throw new Error('GitHub anahtarı geçersiz veya süresi dolmuş.'); }
      if (r.status === 403 || r.status === 404) throw new Error(opt.tok ? 'Bu anahtarın suutim reposuna yazma izni yok.' : 'GitHub izin vermedi (' + r.status + ').');
      if (!r.ok) throw new Error('GitHub hatası (' + r.status + ').');
      return opt.raw ? r.text() : r.json();
    }, function () { throw new Error('İnternet bağlantısı yok gibi görünüyor.'); });
  }
  function getKeyFile() {
    return fetch('key.json?v=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  /* ---------- giriş / kurulum ---------- */
  function showLogin(msg, setup) {
    document.getElementById('login').hidden = false; document.getElementById('shell').hidden = true;
    document.getElementById('loginForm').hidden = !!setup; document.getElementById('setupForm').hidden = !setup;
    document.getElementById('loginTxt').textContent = setup ? 'İlk kurulum: GitHub anahtarını ve panel şifresini bir kez gir.' : 'Ürünlerini eklemek ve düzenlemek için şifreni gir.';
    document.getElementById(setup ? 'setupErr' : 'loginErr').textContent = msg || '';
    setTimeout(function () { var f = document.getElementById(setup ? 'ghTok' : 'pw'); if (f) f.focus(); }, 100);
  }
  function logout(msg) { token = ''; save(TOKEN_KEY, null); showLogin(msg); }
  document.getElementById('toSetup').onclick = function (e) { e.preventDefault(); showLogin('', true); };
  document.getElementById('toLogin').onclick = function (e) { e.preventDefault(); showLogin(''); };

  document.getElementById('loginForm').onsubmit = function (e) {
    e.preventDefault();
    var btn = document.getElementById('loginBtn'), err = document.getElementById('loginErr');
    btn.disabled = true; btn.textContent = 'Kontrol ediliyor…'; err.textContent = '';
    getKeyFile().then(function (k) {
      if (!k) { showLogin('Panel henüz kurulmamış.', true); return; }
      return deriveKey(document.getElementById('pw').value, unb64(k.salt)).then(function (key) {
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(k.iv) }, key, unb64(k.ct));
      }).then(function (plain) {
        token = new TextDecoder().decode(plain); save(TOKEN_KEY, token); document.getElementById('pw').value = ''; start();
      }, function () { err.textContent = 'Şifre yanlış.'; });
    }).catch(function (x) { err.textContent = x.message; }).then(function () { btn.disabled = false; btn.textContent = 'Giriş Yap'; });
  };

  document.getElementById('setupForm').onsubmit = function (e) {
    e.preventDefault();
    var tok = document.getElementById('ghTok').value.trim(), p1 = document.getElementById('pw1').value, p2 = document.getElementById('pw2').value;
    var err = document.getElementById('setupErr'), btn = document.getElementById('setupBtn');
    err.textContent = '';
    if (!/^(github_pat_|ghp_)/.test(tok)) { err.textContent = 'GitHub anahtarı "github_pat_" ile başlamalı.'; return; }
    if (p1.length < 8) { err.textContent = 'Şifre en az 8 karakter olmalı.'; return; }
    if (p1 !== p2) { err.textContent = 'Şifreler aynı değil.'; return; }
    btn.disabled = true; btn.textContent = 'Kuruluyor…';
    var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    gh('', { tok: tok }).then(function (repo) {
      if (!repo.permissions || !repo.permissions.push) throw new Error('Bu anahtarın suutim reposuna yazma izni yok.');
      return deriveKey(p1, salt);
    }).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(tok));
    }).then(function (ct) {
      var content = JSON.stringify({ v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) }, null, 2) + '\n';
      return gh('/contents/panel/key.json?ref=' + BRANCH, { tok: tok }).then(function (f) { return f.sha; }, function () { return undefined; }).then(function (sha) {
        return gh('/contents/panel/key.json', { tok: tok, method: 'PUT', body: { message: 'panel kurulumu', content: utf8b64(content), sha: sha, branch: BRANCH } });
      });
    }).then(function () {
      token = tok; save(TOKEN_KEY, token);
      document.getElementById('ghTok').value = ''; document.getElementById('pw1').value = ''; document.getElementById('pw2').value = '';
      start(); toast('Kurulum tamam ✓ Artık sadece şifreyle girebilirsin');
    }).catch(function (x) { err.textContent = x.message; }).then(function () { btn.disabled = false; btn.textContent = 'Kurulumu Tamamla'; });
  };

  function start() {
    busy(true, 'Mağaza yükleniyor…');
    Promise.all([gh('/contents/data/urunler.json?ref=' + BRANCH, { raw: true }), gh('/contents/data/site.json?ref=' + BRANCH, { raw: true })]).then(function (r) {
      data.urunler = (JSON.parse(r[0]).urunler) || []; data.site = JSON.parse(r[1]) || {};
      document.getElementById('login').hidden = true; document.getElementById('shell').hidden = false;
      render();
    }).catch(function (x) { if (token) toast(x.message, true); }).then(function () { busy(false); });
  }

  /* ---------- kaydetme (tek commit) ---------- */
  function persist(message, images) {
    busy(true, 'Kaydediliyor…');
    images = images || [];
    var files = [
      { path: 'data/urunler.json', text: JSON.stringify({ urunler: data.urunler }, null, 2) + '\n' },
      { path: 'data/site.json', text: JSON.stringify(data.site, null, 2) + '\n' }
    ];
    var baseSha;
    return gh('/git/ref/heads/' + BRANCH).then(function (ref) {
      baseSha = ref.object.sha;
      return gh('/git/commits/' + baseSha);
    }).then(function (commit) {
      var blobs = images.map(function (im) { return gh('/git/blobs', { method: 'POST', body: { content: im.data, encoding: 'base64' } }).then(function (b) { return { path: im.path, mode: '100644', type: 'blob', sha: b.sha }; }); });
      files.forEach(function (f) { blobs.push(Promise.resolve({ path: f.path, mode: '100644', type: 'blob', content: f.text })); });
      return Promise.all(blobs).then(function (tree) { return gh('/git/trees', { method: 'POST', body: { base_tree: commit.tree.sha, tree: tree } }); });
    }).then(function (tree) {
      return gh('/git/commits', { method: 'POST', body: { message: 'Panel: ' + message, tree: tree.sha, parents: [baseSha] } });
    }).then(function (c) {
      return gh('/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: c.sha } });
    }).then(function () {
      busy(false); toast('Kaydedildi ✓  Site 1-2 dakika içinde güncellenir'); return true;
    }).catch(function (x) { busy(false); toast(x.message, true); return false; });
  }

  /* fotoğraf yolu → panelden görünen adres */
  function src(p) { if (!p) return ''; if (/^(data:|https?:|\.\.\/)/.test(p)) return p; return previews[p] || '../' + String(p).replace(/^\//, ''); }

  /* ---------- sekmeler ---------- */
  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.onclick = function () {
      var t = b.getAttribute('data-tab');
      if (t === 'ekle') { openForm(null); return; }
      if (t === 'vitrin' && tab !== 'vitrin') V = null;
      tab = t; render(); window.scrollTo(0, 0);
    };
  });

  function render() {
    document.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
    if (tab === 'vitrin') { if (!V) initV(); view.innerHTML = vVitrin(); wireVitrin(); return; }
    view.innerHTML = tab === 'ayarlar' ? vAyarlar() : vUrunler();
    wire();
  }

  function vUrunler() {
    var all = data.urunler;
    var stok = all.filter(function (u) { return u.stokta !== false; }).length;
    var list = all.filter(function (u) {
      if (filter && u.kategori !== filter) return false;
      if (query && low(u.ad).indexOf(low(query)) < 0) return false;
      return true;
    });
    var h = new Date().getHours();
    var selam = h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
    return '<h1 class="hello">' + selam + ' 👋</h1><p class="sub">Mağazandaki ürünler burada. Düzenlemek için ürüne dokun.</p>' +
      '<div class="stats"><div class="stat"><b>' + all.length + '</b><span>Ürün</span></div><div class="stat"><b>' + stok + '</b><span>Stokta</span></div><div class="stat"><b>' + (all.length - stok) + '</b><span>Tükendi</span></div></div>' +
      '<label class="search">' + ICON.search + '<input id="q" type="search" placeholder="Ürün ara" value="' + esc(query) + '"></label>' +
      '<div class="chips"><button class="chip' + (filter ? '' : ' on') + '" data-f="">Tümü</button>' + KAT.map(function (k) { return '<button class="chip' + (filter === k.id ? ' on' : '') + '" data-f="' + k.id + '">' + k.ad + '</button>'; }).join('') + '</div>' +
      (list.length ? '<div class="list">' + list.map(function (u) {
        var i = data.urunler.indexOf(u), g = imgsOf(u);
        var bd = (u.yeni ? '<span class="bd dark">Yeni</span>' : '') + (u.yayinda === false ? '<span class="bd">Gizli</span>' : '') + (u.eski_fiyat ? '<span class="bd">İndirimde</span>' : '');
        return '<div class="item" data-edit="' + i + '"><img src="' + esc(g[0] ? src(g[0]) : '../assets/logo-dikey.svg') + '" alt=""><div class="meta"><h3>' + esc(u.ad) + '</h3><p>' + katAd(u.kategori) + '</p><b>' + tl(u.fiyat) + '</b>' + (bd ? '<div class="badges">' + bd + '</div>' : '') + '</div>' +
          '<label class="sw-col" data-stop><span class="sw"><input type="checkbox" data-stock="' + i + '"' + (u.stokta !== false ? ' checked' : '') + '><i></i></span>' + (u.stokta !== false ? 'Stokta' : 'Tükendi') + '</label></div>';
      }).join('') + '</div>' : '<div class="empty"><b>Ürün bulunamadı</b>Yeni ürün eklemek için alttaki + butonuna dokun.</div>');
  }

  function vAyarlar() {
    var s = data.site;
    function f(k, label, hint, type) {
      return '<label class="field"><span>' + label + '</span>' + (type === 'area' ? '<textarea data-set="' + k + '">' + esc(s[k]) + '</textarea>' : '<input data-set="' + k + '" value="' + esc(s[k]) + '"' + (type ? ' inputmode="' + type + '"' : '') + '>') + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
    }
    return '<h1 class="hello">Ayarlar</h1><p class="sub">Sitede görünen iletişim bilgileri ve yazılar.</p>' +
      '<div class="sec-t">İletişim</div>' + f('whatsapp', 'WhatsApp numarası', 'Örnek: 905331234567 (başında 90, boşluksuz)', 'tel') + f('instagram', 'Instagram kullanıcı adı', 'Sadece kullanıcı adı, @ olmadan') +
      '<div class="sec-t">Hakkımızda</div>' + f('hakkimizda', 'Hakkımızda yazısı', '', 'area') + f('kargo_bilgi', 'Kargo bilgisi', '', 'area') +
      '<button class="btn" id="saveSet" style="margin-top:8px">' + ICON.check + ' Ayarları Kaydet</button>' +
      '<button class="btn ghost" id="logout" style="margin-top:10px">Çıkış Yap</button>';
  }

  function wire() {
    var q = document.getElementById('q');
    if (q) q.oninput = function () { query = q.value; var pos = q.selectionStart; render(); var n = document.getElementById('q'); n.focus(); n.setSelectionRange(pos, pos); };
    view.querySelectorAll('[data-f]').forEach(function (c) { c.onclick = function () { filter = c.getAttribute('data-f'); render(); }; });
    view.querySelectorAll('[data-edit]').forEach(function (it) {
      it.onclick = function (e) { if (e.target.closest('[data-stop]')) return; openForm(+it.getAttribute('data-edit')); };
    });
    view.querySelectorAll('[data-stock]').forEach(function (cb) {
      cb.onchange = function () {
        var u = data.urunler[+cb.getAttribute('data-stock')];
        u.stokta = cb.checked;
        persist((cb.checked ? 'stokta: ' : 'tükendi: ') + u.ad).then(render);
      };
    });
    var ss = document.getElementById('saveSet');
    if (ss) ss.onclick = function () {
      view.querySelectorAll('[data-set]').forEach(function (el) { data.site[el.getAttribute('data-set')] = el.value.trim(); });
      data.site.whatsapp = String(data.site.whatsapp || '').replace(/\D/g, '');
      data.site.instagram = String(data.site.instagram || '').replace(/^@/, '').replace(/.*instagram\.com\//, '').replace(/\/.*$/, '');
      persist('ayarlar').then(render);
    };
    var lo = document.getElementById('logout');
    if (lo) lo.onclick = function () { if (confirm('Panelden çıkış yapılsın mı?')) logout(); };
  }

  /* ---------- ürün formu ---------- */
  var sheet = document.getElementById('sheet'), sheetIn = document.getElementById('sheetIn');
  var F = null; // düzenlenen ürün durumu

  function openForm(index) {
    var u = index == null ? null : data.urunler[index];
    F = {
      index: index,
      ad: u ? u.ad : '', kategori: u ? u.kategori : '', fiyat: u ? u.fiyat : '', eski_fiyat: u && u.eski_fiyat ? u.eski_fiyat : '',
      aciklama: u ? u.aciklama || '' : '', malzeme: u ? u.malzeme || '' : '',
      yeni: u ? !!u.yeni : true, stokta: u ? u.stokta !== false : true, yayinda: u ? u.yayinda !== false : true,
      photos: u ? imgsOf(u).map(function (s) { return { src: s }; }) : []
    };
    drawForm();
    sheet.classList.add('on'); sheetIn.scrollTop = 0;
    document.body.style.overflow = 'hidden';
  }
  function closeForm() { sheet.classList.remove('on'); document.body.style.overflow = ''; F = null; }
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeForm(); });

  function drawForm() {
    var yeni = F.index == null;
    sheetIn.innerHTML = '<div class="sh-head"><h2>' + (yeni ? 'Yeni Ürün' : 'Ürünü Düzenle') + '</h2><button class="x" id="fx" aria-label="Kapat">' + ICON.x + '</button></div>' +
      '<div class="sh-body">' +
        '<div class="sec-t" style="margin-top:4px">Fotoğraflar</div>' +
        '<div class="photos">' + F.photos.map(function (p, i) {
          return '<div class="ph" data-ph="' + i + '"><img src="' + esc(p.preview || src(p.src)) + '" alt=""><button class="del" data-delph="' + i + '" aria-label="Fotoğrafı sil">' + ICON.x + '</button>' + (i === 0 ? '<span class="main">Kapak</span>' : '<span class="mk">Kapak yap</span>') + '</div>';
        }).join('') + '<button class="ph addph" id="addPh">' + ICON.cam + 'Fotoğraf ekle</button></div>' +
        '<p class="hint">İlk fotoğraf kapak olur. Başka bir fotoğrafı kapak yapmak için üzerine dokun.</p>' +
        '<label class="field"><span>Ürün adı</span><input id="fAd" value="' + esc(F.ad) + '" placeholder="Örn. İnci Damla Küpe"></label>' +
        '<div class="field"><span>Kategori</span><div class="cats">' + KAT.map(function (k) { return '<button type="button" data-kat="' + k.id + '"' + (F.kategori === k.id ? ' class="on"' : '') + '>' + k.ad + '</button>'; }).join('') + '</div></div>' +
        '<div class="row2"><label class="field"><span>Fiyat</span><div class="price-in"><input id="fFiyat" inputmode="decimal" value="' + esc(F.fiyat) + '" placeholder="0"><em>TL</em></div></label>' +
        '<label class="field"><span>İndirimsiz fiyat</span><div class="price-in"><input id="fEski" inputmode="decimal" value="' + esc(F.eski_fiyat) + '" placeholder="Boş bırak"><em>TL</em></div></label></div>' +
        '<label class="field"><span>Açıklama</span><textarea id="fAcik" placeholder="Ürünü birkaç cümleyle anlat">' + esc(F.aciklama) + '</textarea></label>' +
        '<label class="field"><span>Malzeme</span><input id="fMal" value="' + esc(F.malzeme) + '" placeholder="Örn. Altın kaplama, ayarlanabilir zincir"></label>' +
        '<div class="sec-t">Durum</div>' +
        tg('yeni', 'Yeni etiketi', 'Üründe "Yeni" yazısı görünür') + tg('stokta', 'Stokta var', 'Kapalıysa "Tükendi" görünür, sepete eklenmez') + tg('yayinda', 'Sitede göster', 'Kapalıysa ürün sitede gizlenir') +
      '</div>' +
      '<div class="sh-foot">' + (yeni ? '' : '<button class="btn danger" id="fDel" aria-label="Ürünü sil">' + ICON.trash + '</button>') + '<button class="btn" id="fSave">' + ICON.check + (yeni ? ' Ürünü Ekle' : ' Kaydet') + '</button></div>';
    function tg(k, b, s) { return '<label class="toggle"><div><b>' + b + '</b><span>' + s + '</span></div><span class="sw"><input type="checkbox" data-tg="' + k + '"' + (F[k] ? ' checked' : '') + '><i></i></span></label>'; }

    document.getElementById('fx').onclick = closeForm;
    document.getElementById('addPh').onclick = function () { syncFields(); document.getElementById('filePick').click(); };
    sheetIn.querySelectorAll('[data-delph]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); syncFields(); F.photos.splice(+b.getAttribute('data-delph'), 1); drawForm(); }; });
    sheetIn.querySelectorAll('[data-ph]').forEach(function (p) { p.onclick = function () { var i = +p.getAttribute('data-ph'); if (!i) return; syncFields(); F.photos.unshift(F.photos.splice(i, 1)[0]); drawForm(); }; });
    sheetIn.querySelectorAll('[data-kat]').forEach(function (b) { b.onclick = function () { F.kategori = b.getAttribute('data-kat'); sheetIn.querySelectorAll('[data-kat]').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    document.getElementById('fSave').onclick = submitForm;
    var del = document.getElementById('fDel');
    if (del) del.onclick = function () {
      if (!confirm('"' + F.ad + '" silinsin mi? Bu işlem geri alınamaz.')) return;
      var ad = data.urunler[F.index].ad;
      data.urunler.splice(F.index, 1); closeForm();
      persist('silindi: ' + ad).then(render);
    };
  }
  function syncFields() {
    if (!F) return;
    F.ad = document.getElementById('fAd').value; F.fiyat = document.getElementById('fFiyat').value; F.eski_fiyat = document.getElementById('fEski').value;
    F.aciklama = document.getElementById('fAcik').value; F.malzeme = document.getElementById('fMal').value;
    sheetIn.querySelectorAll('[data-tg]').forEach(function (c) { F[c.getAttribute('data-tg')] = c.checked; });
  }

  // fotoğrafları küçültüp JPEG yap (hızlı yükleme için)
  function resize(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var max = 1400, w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.85));
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Bu fotoğraf açılamadı.')); };
      im.src = url;
    });
  }
  document.getElementById('filePick').onchange = function (e) {
    var files = [].slice.call(e.target.files || []);
    e.target.value = '';
    if (files.length && pickCb) { var cb = pickCb; pickCb = null; busy(true, 'Fotoğraf hazırlanıyor…'); resize(files[0]).then(cb).catch(function (x) { toast(x.message, true); }).then(function () { busy(false); }); return; }
    if (!files.length || !F) return;
    busy(true, 'Fotoğraflar hazırlanıyor…');
    Promise.all(files.map(resize)).then(function (urls) {
      urls.forEach(function (u) { F.photos.push({ preview: u }); });
      drawForm();
    }).catch(function (x) { toast(x.message, true); }).then(function () { busy(false); });
  };

  function num(v) { var n = parseFloat(String(v).replace(/\./g, '').replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; }

  function submitForm() {
    syncFields();
    var ad = F.ad.trim(), fiyat = num(F.fiyat), eski = num(F.eski_fiyat);
    if (!F.photos.length) return toast('En az bir fotoğraf ekle', true);
    if (!ad) return toast('Ürün adını yaz', true);
    if (!F.kategori) return toast('Kategori seç', true);
    if (!fiyat) return toast('Fiyatı yaz', true);
    if (eski && eski <= fiyat) return toast('İndirimsiz fiyat, satış fiyatından yüksek olmalı', true);

    var old = F.index == null ? null : data.urunler[F.index];
    var slug = old && old.slug ? old.slug : slugify(ad);
    if (!old) { var base = slug, n = 2; while (data.urunler.some(function (x) { return x.slug === slug; })) slug = base + '-' + n++; }

    var stamp = Date.now().toString(36), uploads = [];
    var paths = F.photos.map(function (p, i) {
      if (p.src) return p.src;
      var path = 'images/urunler/' + slug + '-' + stamp + '-' + i + '.jpg';
      uploads.push({ path: path, data: p.preview.split(',')[1] });
      previews[path] = p.preview;
      return path;
    });
    var u = {
      ad: ad, slug: slug, kategori: F.kategori, fiyat: fiyat,
      gorsel: paths[0], ek_gorseller: paths.slice(1),
      aciklama: F.aciklama.trim(), malzeme: F.malzeme.trim(),
      yeni: F.yeni, stokta: F.stokta, yayinda: F.yayinda
    };
    if (eski) u.eski_fiyat = eski;

    var snapshot = data.urunler.slice();
    if (old) data.urunler[F.index] = u; else data.urunler.unshift(u);
    persist((old ? 'güncellendi: ' : 'eklendi: ') + ad, uploads).then(function (ok) {
      if (ok) { closeForm(); tab = 'urunler'; render(); }
      else data.urunler = snapshot;
    });
  }


  /* ---------- vitrin (ana sayfa) ---------- */
  var V = null, pickCb = null;
  var LINKS = [{ v: '#/urunler', ad: 'Tümü' }].concat(KAT.map(function (k) { return { v: '#/kategori/' + k.id, ad: k.ad }; }));
  function clone(o) { return JSON.parse(JSON.stringify(o || null)); }
  function initV() {
    var s = data.site;
    V = {
      duyuru: s.duyuru || '',
      slaytlar: clone(s.slaytlar) || [{ gorsel: s.hero_mobil || 'images/hero-mobil.jpg', gorsel_masaustu: s.hero_masaustu, ust: s.hero_ust || '', baslik: s.hero_baslik || '', buton: 'Koleksiyonu Keşfet', link: '#/urunler' }],
      banner: clone(s.banner) || { gorsel: '', ust: '', baslik: '', buton: 'İncele', link: '#/urunler' }
    };
  }
  function pickPhoto(cb) { pickCb = cb; var fp = document.getElementById('filePick'); fp.multiple = false; fp.click(); setTimeout(function () { fp.multiple = true; }, 500); }
  function linkChips(cur, attr) {
    return '<div class="cats links">' + LINKS.map(function (l) { return '<button type="button" ' + attr + ' data-v="' + l.v + '"' + (cur === l.v ? ' class="on"' : '') + '>' + l.ad + '</button>'; }).join('') + '</div>';
  }
  function slideCard(x, i, n) {
    var im = x.preview || src(x.gorsel);
    return '<div class="vcard" data-si="' + i + '">' +
      '<div class="vimg">' + (im ? '<img src="' + esc(im) + '" alt="">' : '') + '<div class="vcap"><small>' + esc(x.ust) + '</small><b>' + esc(x.baslik) + '</b></div>' +
        '<span class="vno">' + (i + 1) + '. slayt</span><button class="vph" data-sph="' + i + '">' + ICON.cam + ' Fotoğrafı değiştir</button></div>' +
      '<div class="vbody">' +
        '<label class="field"><span>Küçük yazı</span><input data-sf="ust" value="' + esc(x.ust) + '" placeholder="Örn. Yeni Koleksiyon"></label>' +
        '<label class="field"><span>Büyük yazı</span><input data-sf="baslik" value="' + esc(x.baslik) + '" placeholder="Örn. Her gün takılacak kadar sade."></label>' +
        '<label class="field"><span>Buton yazısı</span><input data-sf="buton" value="' + esc(x.buton) + '" placeholder="Örn. Koleksiyonu Keşfet"></label>' +
        '<div class="field"><span>Dokununca nereye gitsin?</span>' + linkChips(x.link, 'data-sl') + '</div>' +
        '<div class="vtools"><button class="btn ghost sm" data-up="' + i + '"' + (i ? '' : ' disabled') + '>↑ Yukarı</button><button class="btn ghost sm" data-down="' + i + '"' + (i < n - 1 ? '' : ' disabled') + '>↓ Aşağı</button><button class="btn ghost sm red" data-sdel="' + i + '"' + (n > 1 ? '' : ' disabled') + '>' + ICON.trash + ' Sil</button></div>' +
      '</div></div>';
  }
  function vVitrin() {
    var b = V.banner, bsrc = b.preview || src(b.gorsel);
    return '<h1 class="hello">Vitrin</h1><p class="sub">Sitenin ana sayfasında en üstte dönen slaytlar ve ortadaki büyük kutu.</p>' +
      '<div class="sec-t">Duyuru şeridi</div><label class="field"><input id="vDuyuru" value="' + esc(V.duyuru) + '" placeholder="Örn. Kargo bedava!"><small>Sitenin en üstündeki ince yazı. Boş bırakırsan görünmez.</small></label>' +
      '<div class="sec-t">Slaytlar</div>' + V.slaytlar.map(function (x, i) { return slideCard(x, i, V.slaytlar.length); }).join('') +
      (V.slaytlar.length < 6 ? '<button class="btn ghost" id="addSlide">+ Yeni slayt ekle</button>' : '') +
      '<p class="hint">İpucu: Yatay (geniş) fotoğraflar bilgisayarda, dik fotoğraflar telefonda daha güzel görünür.</p>' +
      '<div class="sec-t">Orta kutu</div>' +
      '<div class="vcard" id="bCard"><div class="vimg dark">' + (bsrc ? '<img src="' + esc(bsrc) + '" alt="">' : '') + '<div class="vcap"><small>' + esc(b.ust) + '</small><b>' + esc(b.baslik) + '</b></div><button class="vph" id="bPh">' + ICON.cam + ' Fotoğrafı değiştir</button></div>' +
        '<div class="vbody">' +
        '<label class="field"><span>Küçük yazı</span><input data-bf="ust" value="' + esc(b.ust) + '"></label>' +
        '<label class="field"><span>Büyük yazı</span><input data-bf="baslik" value="' + esc(b.baslik) + '"></label>' +
        '<label class="field"><span>Buton yazısı</span><input data-bf="buton" value="' + esc(b.buton) + '"></label>' +
        '<div class="field"><span>Dokununca nereye gitsin?</span>' + linkChips(b.link, 'data-bl') + '</div></div></div>' +
      '<button class="btn" id="saveV" style="margin-top:14px">' + ICON.check + ' Vitrini Kaydet</button>' +
      '<a class="btn ghost" href="../" target="_blank" style="margin-top:10px">Ana sayfayı gör</a>';
  }
  function rerenderV() { var y = window.scrollY; view.innerHTML = vVitrin(); wireVitrin(); window.scrollTo(0, y); }
  function wireVitrin() {
    document.getElementById('vDuyuru').oninput = function () { V.duyuru = this.value; };
    view.querySelectorAll('[data-si]').forEach(function (card) {
      var i = +card.getAttribute('data-si'), x = V.slaytlar[i];
      card.querySelectorAll('[data-sf]').forEach(function (inp) {
        inp.oninput = function () {
          x[inp.getAttribute('data-sf')] = inp.value;
          card.querySelector('.vcap small').textContent = x.ust; card.querySelector('.vcap b').textContent = x.baslik;
        };
      });
      card.querySelectorAll('[data-sl]').forEach(function (bt) { bt.onclick = function () { x.link = bt.getAttribute('data-v'); card.querySelectorAll('[data-sl]').forEach(function (o) { o.classList.toggle('on', o === bt); }); }; });
    });
    view.querySelectorAll('[data-sph]').forEach(function (bt) { bt.onclick = function () { var x = V.slaytlar[+bt.getAttribute('data-sph')]; pickPhoto(function (u) { x.preview = u; rerenderV(); }); }; });
    view.querySelectorAll('[data-up]').forEach(function (bt) { bt.onclick = function () { var i = +bt.getAttribute('data-up'); V.slaytlar.splice(i - 1, 0, V.slaytlar.splice(i, 1)[0]); rerenderV(); }; });
    view.querySelectorAll('[data-down]').forEach(function (bt) { bt.onclick = function () { var i = +bt.getAttribute('data-down'); V.slaytlar.splice(i + 1, 0, V.slaytlar.splice(i, 1)[0]); rerenderV(); }; });
    view.querySelectorAll('[data-sdel]').forEach(function (bt) { bt.onclick = function () { if (confirm('Bu slayt silinsin mi?')) { V.slaytlar.splice(+bt.getAttribute('data-sdel'), 1); rerenderV(); } }; });
    var add = document.getElementById('addSlide');
    if (add) add.onclick = function () { pickPhoto(function (u) { V.slaytlar.push({ preview: u, ust: '', baslik: '', buton: 'Keşfet', link: '#/urunler' }); rerenderV(); setTimeout(function () { var c = view.querySelectorAll('[data-si]'); c[c.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50); }); };
    var bc = document.getElementById('bCard'), b = V.banner;
    bc.querySelectorAll('[data-bf]').forEach(function (inp) { inp.oninput = function () { b[inp.getAttribute('data-bf')] = inp.value; bc.querySelector('.vcap small').textContent = b.ust; bc.querySelector('.vcap b').textContent = b.baslik; }; });
    bc.querySelectorAll('[data-bl]').forEach(function (bt) { bt.onclick = function () { b.link = bt.getAttribute('data-v'); bc.querySelectorAll('[data-bl]').forEach(function (o) { o.classList.toggle('on', o === bt); }); }; });
    document.getElementById('bPh').onclick = function () { pickPhoto(function (u) { b.preview = u; rerenderV(); }); };
    document.getElementById('saveV').onclick = saveVitrin;
  }
  function saveVitrin() {
    var stamp = Date.now().toString(36), uploads = [];
    function take(o, name) {
      if (!o.preview) return;
      var path = 'images/ana/' + name + '-' + stamp + '.jpg';
      uploads.push({ path: path, data: o.preview.split(',')[1] });
      previews[path] = o.preview;
      o.gorsel = path; delete o.gorsel_masaustu; delete o.preview;
    }
    if (!V.slaytlar.length) return toast('En az bir slayt olmalı', true);
    for (var i = 0; i < V.slaytlar.length; i++) if (!V.slaytlar[i].gorsel && !V.slaytlar[i].preview) return toast((i + 1) + '. slayta fotoğraf ekle', true);
    var backup = clone(V);
    V.slaytlar.forEach(function (x, i) { take(x, 'slayt-' + (i + 1)); });
    take(V.banner, 'kutu');
    var old = clone(data.site);
    data.site.duyuru = V.duyuru.trim();
    data.site.slaytlar = clone(V.slaytlar);
    data.site.banner = clone(V.banner);
    persist('vitrin güncellendi', uploads).then(function (ok) {
      if (ok) { rerenderV(); } else { data.site = old; V = backup; rerenderV(); }
    });
  }

  /* ---------- başlat ---------- */
  if (token) start(); else getKeyFile().then(function (k) { showLogin('', !k); });
})();
