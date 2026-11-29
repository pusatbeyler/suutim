import { json, checkSession, gh } from '../../lib/panel-auth.js';

// Panelin her zaman en güncel veriyi görmesi için doğrudan depodan okur
export async function onRequestGet({ request, env }) {
  if (!(await checkSession(request, env))) return json({ error: 'Oturum süresi doldu.' }, 401);
  try {
    const [u, s] = await Promise.all([
      gh(env, '/contents/data/urunler.json?ref=main', { accept: 'application/vnd.github.raw', raw: true }),
      gh(env, '/contents/data/site.json?ref=main', { accept: 'application/vnd.github.raw', raw: true })
    ]);
    return json({ urunler: JSON.parse(u).urunler || [], site: JSON.parse(s) });
  } catch (e) {
    return json({ error: 'Veriler okunamadı. ' + e.message }, 500);
  }
}
