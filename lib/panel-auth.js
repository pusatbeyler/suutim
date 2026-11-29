// Ortak yardımcılar: oturum imzası ve GitHub API
const enc = new TextEncoder();

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' }[c]));
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

export function secret(env) {
  return (env.SESSION_SECRET || '') + '|' + (env.ADMIN_PASSWORD || '');
}

export async function makeSession(env, days = 30) {
  const exp = Date.now() + days * 864e5;
  return exp + '.' + await hmac(secret(env), String(exp));
}

export async function checkSession(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const h = request.headers.get('authorization') || '';
  const tok = h.replace(/^Bearer\s+/i, '');
  const [exp, sig] = tok.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = await hmac(secret(env), exp);
  if (good.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < good.length; i++) diff |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

export function repo(env) {
  return env.GITHUB_REPO || 'pusatbeyler/suutim';
}

export async function gh(env, path, init = {}) {
  const r = await fetch('https://api.github.com/repos/' + repo(env) + path, {
    ...init,
    headers: {
      authorization: 'Bearer ' + env.GITHUB_TOKEN,
      accept: init.accept || 'application/vnd.github+json',
      'user-agent': 'suutim-panel',
      'x-github-api-version': '2022-11-28',
      ...(init.body ? { 'content-type': 'application/json' } : {})
    }
  });
  if (!r.ok) throw new Error('GitHub ' + r.status + ': ' + (await r.text()).slice(0, 200));
  return init.raw ? r.text() : r.json();
}
