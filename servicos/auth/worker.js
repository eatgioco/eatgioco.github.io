// Sign-in Worker of the new OS.
//   POST /pin    { name, pin }                              → a Supabase session for the staff
//   POST /invite { company_id, email, name, person_id? }    → invites a manager (admin only)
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
      if (path === '/invite') return reply(...await invite(body, request, env));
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
  // generate_link sends no email: it only gives the one-time code, used right here.
  const link = await must(supabase(env, '/auth/v1/admin/generate_link', { type: 'magiclink', email }), 'generate_link');
  const s = await must(supabase(env, '/auth/v1/verify', { type: 'magiclink', token_hash: link.hashed_token }), 'verify');
  return [200, { access_token: s.access_token, refresh_token: s.refresh_token }];
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function invite({ company_id, email, name, person_id }, request, env) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!token) return [401, { error: 'signed_out' }];
  if (!UUID.test(company_id) || (person_id && !UUID.test(person_id)) || typeof name !== 'string' || !name.trim() || name.length > 80
      || typeof email !== 'string' || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return [400, { error: 'invalid' }];
  const me = await supabase(env, '/auth/v1/user', undefined, { method: 'GET', bearer: token });
  if (!me.ok || !me.data?.id) return [401, { error: 'signed_out' }];
  const admin = await must(supabase(env, `/rest/v1/members?select=id&company_id=eq.${company_id}&user_id=eq.${me.data.id}&role=eq.admin&active=is.true&voided_at=is.null`, undefined, { method: 'GET' }), 'members');
  if (!admin.length) return [403, { error: 'forbidden' }];

  const sent = await supabase(env, '/auth/v1/invite?redirect_to=' + encodeURIComponent(SITE_ORIGIN + '/app/palavra-passe'), { email });
  if (!sent.ok && sent.code !== 'email_exists') return [502, { error: sent.status === 429 ? 'email_limit' : 'invite_failed' }];
  await must(supabase(env, '/rest/v1/rpc/add_member_by_email', { p_company: company_id, p_email: email, p_name: name.trim(), p_role: 'manager', p_person: person_id || null, p_by: me.data.id }), 'add_member_by_email');
  return [200, { ok: true, existing: !sent.ok }];
}
