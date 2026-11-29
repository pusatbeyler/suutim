import { json, checkSession, gh } from '../../lib/panel-auth.js';

const IMG_DIRS = ['images/urunler/', 'images/ana/'];

// Ürünleri, ayarları ve yeni fotoğrafları tek bir commit olarak depoya yazar.
export async function onRequestPost({ request, env }) {
  if (!(await checkSession(request, env))) return json({ error: 'Oturum süresi doldu, tekrar giriş yap.' }, 401);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'Geçersiz istek.' }, 400); }

  const files = [];
  if (Array.isArray(body.urunler)) files.push({ path: 'data/urunler.json', content: JSON.stringify({ urunler: body.urunler }, null, 2) + '\n' });
  if (body.site && typeof body.site === 'object') files.push({ path: 'data/site.json', content: JSON.stringify(body.site, null, 2) + '\n' });
  const images = Array.isArray(body.images) ? body.images : [];
  for (const im of images) {
    if (typeof im.path !== 'string' || !IMG_DIRS.some(function (d) { return im.path.startsWith(d); }) || im.path.includes('..') || !/\.(jpe?g|png|webp)$/i.test(im.path)) return json({ error: 'Geçersiz fotoğraf adı.' }, 400);
    if (typeof im.data !== 'string' || im.data.length > 8_000_000) return json({ error: 'Fotoğraf çok büyük.' }, 400);
  }
  if (!files.length && !images.length) return json({ error: 'Kaydedilecek bir şey yok.' }, 400);

  try {
    const ref = await gh(env, '/git/ref/heads/main');
    const baseCommit = await gh(env, '/git/commits/' + ref.object.sha);
    const tree = [];
    for (const f of files) {
      const blob = await gh(env, '/git/blobs', { method: 'POST', body: JSON.stringify({ content: f.content, encoding: 'utf-8' }) });
      tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    for (const im of images) {
      const blob = await gh(env, '/git/blobs', { method: 'POST', body: JSON.stringify({ content: im.data, encoding: 'base64' }) });
      tree.push({ path: im.path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    const newTree = await gh(env, '/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: baseCommit.tree.sha, tree }) });
    const msg = 'Panel: ' + (body.message || 'güncelleme');
    const commit = await gh(env, '/git/commits', { method: 'POST', body: JSON.stringify({ message: msg, tree: newTree.sha, parents: [ref.object.sha] }) });
    await gh(env, '/git/refs/heads/main', { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
    return json({ ok: true });
  } catch (e) {
    return json({ error: 'Kaydedilemedi. ' + e.message }, 500);
  }
}
