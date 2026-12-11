// Sign-in Worker of the new OS.
//   POST /pin    { name, pin }                              → a Supabase session for the staff
//   POST /invite/open   { token }  → what the invitation page shows
//   POST /invite/accept { token, details }  → keeps the HR details the person filled in and spends the invitation: the PIN (seen once) and, with email, a session
// The PIN is checked inside the database (pin_sign_in), which also counts the attempts. The
// Supabase secret key lives only in this Worker. Answers carry codes; the texts are the app's.
import { SITE_ORIGIN, isSiteOrigin } from '../../config/product.mjs';

const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (!isSiteOrigin(origin) && !LOCAL.test(origin)) return new Response('Forbidden', { status: 403 });
    const headers = {
      'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Cache-Control': 'no-store',
      'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    };
    const reply = (status, body) => Response.json(body, { status, headers });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return reply(405, { error: 'method' });
    try {
      const text = await request.text();
      if (text.length > 4000) return reply(413, { error: 'too_big' });
      let body;
      try { body = JSON.parse(text); } catch { return reply(400, { error: 'invalid' }); }
      if (!body || typeof body !== 'object') return reply(400, { error: 'invalid' });
      const path = new URL(request.url).pathname;
      if (path === '/pin') return reply(...await pinSignIn(body, request, env));
      if (path === '/invite/open') return reply(...await openInvite(body, env));
      if (path === '/invite/accept') return reply(...await acceptInvite(body, request, env));
      return reply(404, { error: 'not_found' });
    } catch (e) {
      console.error(e.message); // never the PIN nor the key
      return reply(502, { error: 'unavailable' });
    }
  },
};

async function supabase(env, path, body, { method = 'POST', bearer } = {}) {
  const r = await fetch(env.SUPABASE_URL.replace(/\/+$/, '') + path, {
    method,
    headers: {
      apikey: env.SUPABASE_SECRET_KEY, 'Content-Type': 'application/json',
      ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, data, code: data?.error_code || data?.code };
}
async function must(promise, what) {
  const r = await promise;
  if (!r.ok) throw new Error(`${what}: ${r.status} ${r.code || ''}`);
  return r.data;
}

async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function pinSignIn({ name, pin }, request, env) {
  if (typeof name !== 'string' || typeof pin !== 'string' || name.length > 80) return [400, { error: 'invalid' }];
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const r = await must(supabase(env, '/rest/v1/rpc/pin_sign_in', { p_name: name, p_pin: pin, p_ip_hash: await sha256('ip:' + ip) }), 'pin_sign_in');
  if (r.status !== 'ok') return [r.status === 'locked' ? 429 : 401, { error: r.status }];

  // The account behind a PIN: a mailbox that does not exist and no password.
  const email = `pin-${r.person_id}@staff.invalid`;
  if (!r.user_id) {
    const made = await supabase(env, '/auth/v1/admin/users', { email, email_confirm: true, app_metadata: { pin: true } });
    if (!made.ok && made.code !== 'email_exists') throw new Error(`create user: ${made.status} ${made.code || ''}`);
    await must(supabase(env, '/rest/v1/rpc/pin_link_user', { p_person: r.person_id, p_email: email }), 'pin_link_user');
  }
  return [200, await sessionOf(env, email)];
}

// generate_link sends no email: it only gives the one-time code, used right here.
async function sessionOf(env, email) {
  const link = await must(supabase(env, '/auth/v1/admin/generate_link', { type: 'magiclink', email }), 'generate_link');
  const s = await must(supabase(env, '/auth/v1/verify', { type: 'magiclink', token_hash: link.hashed_token }), 'verify');
  return { access_token: s.access_token, refresh_token: s.refresh_token };
}

// The database only keeps the hash of the code in the link.
const inviteHash = async (token) => (typeof token === 'string' && /^[0-9a-f]{64}$/.test(token) ? sha256(token) : null);

async function openInvite({ token }, env) {
  const hash = await inviteHash(token);
  const i = hash && await must(supabase(env, '/rest/v1/rpc/invite_open', { p_hash: hash }), 'invite_open');
  return i ? [200, i] : [410, { error: 'invalid' }];
}

async function acceptInvite({ token, details = null }, request, env) {
  if (details !== null && (typeof details !== 'object' || Array.isArray(details) || Object.values(details).some((v) => typeof v !== 'string')))
    return [400, { error: 'invalid' }];
  const hash = await inviteHash(token);
  const i = hash && await must(supabase(env, '/rest/v1/rpc/invite_open', { p_hash: hash }), 'invite_open');
  if (!i) return [410, { error: 'invalid' }];
  let user = null;
  const bearer = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (i.has_account) {
    // An email already in use: only whoever signs in with it accepts.
    const me = bearer && await supabase(env, '/auth/v1/user', undefined, { method: 'GET', bearer });
    if (!me || !me.ok || me.data?.email !== i.email) return [401, { error: 'sign_in' }];
    user = me.data.id;
  } else if (i.email) {
    const made = await supabase(env, '/auth/v1/admin/users', { email: i.email, email_confirm: true });
    if (!made.ok && made.code !== 'email_exists') throw new Error(`create user: ${made.status} ${made.code || ''}`);
  }
  const r = await must(supabase(env, '/rest/v1/rpc/invite_accept', { p_hash: hash, p_user: user, p_details: details }), 'invite_accept');
  if (r.status.startsWith('invalid_')) return [422, { error: r.status }]; // what they wrote; nothing was spent
  if (r.status !== 'ok') return [r.status === 'sign_in' ? 401 : 410, { error: r.status }];
  // Already accepted: without a session the person still signs in, with a new password.
  const session = i.email && !user ? await sessionOf(env, i.email).catch((e) => console.error(e.message)) : null;
  return [200, { pin: r.pin, ...session }];
}
