import { json, makeSession } from '../../lib/panel-auth.js';

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD) return json({ error: 'Panel şifresi henüz ayarlanmadı.' }, 500);
  let body = {};
  try { body = await request.json(); } catch (e) {}
  const pw = String(body.password || '');
  const a = new TextEncoder().encode(pw), b = new TextEncoder().encode(env.ADMIN_PASSWORD);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] || 0) ^ (b[i] || 0);
  if (diff !== 0) {
    await new Promise(r => setTimeout(r, 800));
    return json({ error: 'Şifre yanlış.' }, 401);
  }
  return json({ token: await makeSession(env) });
}
