'use strict';
// End-to-end tests: node --test (uses a throwaway database).
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-test-'));
process.env.DB_FILE = path.join(dir, 'test.db');
const app = require('../server');
let server; let base;
before(() => new Promise((r) => { server = app.listen(0, () => { base = `http://localhost:${server.address().port}`; r(); }); }));
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

function client() {
  let cookie = '';
  async function req(p, opts = {}) {
    const res = await fetch(base + p, { redirect: 'manual', ...opts, headers: { cookie, ...(opts.headers || {}) } });
    const set = res.headers.getSetCookie();
    if (set.length) cookie = set.map((c) => c.split(';')[0]).join('; ');
    return res;
  }
  async function csrf(p) { const html = await (await req(p)).text(); return html.match(/name="_csrf" value="([^"]+)"/)[1]; }
  async function post(p, data, from = p) {
    const body = new URLSearchParams({ _csrf: await csrf(from), ...data });
    return req(p, { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  }
  return { req, post };
}
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function nextWeekday(target, minAhead = 1) {
  const d = new Date(); d.setDate(d.getDate() + minAhead);
  while (d.getDay() !== target) d.setDate(d.getDate() + 1);
  return iso(d);
}

test('public pages render', async () => {
  const c = client();
  for (const p of ['/', '/menu', '/story', '/reserve', '/contact', '/login', '/signup']) assert.strictEqual((await c.req(p)).status, 200, p);
  assert.strictEqual((await c.req('/missing')).status, 404);
});

test('account pages require sign-in, POST needs CSRF', async () => {
  const c = client();
  assert.strictEqual((await c.req('/account')).status, 302);
  const res = await c.req('/contact', { method: 'POST', body: 'name=x', headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  assert.strictEqual(res.status, 403);
});

test('sign-up and sign-in', async () => {
  const c = client();
  assert.strictEqual((await c.post('/signup', { name: 'Test Guest', email: 'guest@example.test', password: 'longpassword' })).status, 302);
  await c.post('/logout', {}, '/account');
  assert.strictEqual((await c.post('/login', { email: 'guest@example.test', password: 'nope-nope' })).status, 401);
  assert.strictEqual((await c.post('/login', { email: 'guest@example.test', password: 'longpassword' })).status, 302);
});

test('reservation allocates a table and gives a reference', async () => {
  const c = client();
  await c.post('/signup', { name: 'Diner', email: 'diner@example.test', password: 'longpassword' });
  const date = nextWeekday(4, 2); // a Thursday
  const res = await c.post('/reserve', { date, party: '2', seating: '21:30', menu: '2', pairing: '1' }, '/reserve');
  assert.strictEqual(res.status, 302);
  assert.match(res.headers.get('location'), /^\/reservations\/MA-[0-9A-F]{6}$/);
  const page = await (await c.req(res.headers.get('location'))).text();
  assert.match(page, /Reservation confirmed/);
});

test('closed days and full sittings are refused', async () => {
  const c = client();
  await c.post('/signup', { name: 'Late', email: 'late@example.test', password: 'longpassword' });
  const monday = nextWeekday(1, 2);
  assert.strictEqual((await c.post('/reserve', { date: monday, party: '2', seating: '19:00', menu: '1' }, '/reserve')).status, 422);
  // Fill every 2-seat table in the first sitting of a Wednesday, then one more is refused.
  const wed = nextWeekday(3, 9);
  let last;
  for (let i = 0; i < 12; i++) last = await c.post('/reserve', { date: wed, party: '2', seating: '18:30', menu: '1' }, '/reserve');
  assert.strictEqual(last.status, 422);
});
