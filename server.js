'use strict';
const openDb = require('./src/db');
const views = require('./src/views');
const { createApp, mountAuth, mountContact, clean } = require('./lib/app');
const { requireUser } = require('./lib/auth');
const { today, addDays, isISODate, weekday } = require('./lib/dates');

const db = openDb();
const app = createApp({ root: __dirname, db });

const SITTINGS = { first: ['18:30', '19:00'], second: ['21:00', '21:30'] };
const SEATINGS = [...SITTINGS.first, ...SITTINGS.second];
const sittingOf = (t) => (SITTINGS.first.includes(t) ? SITTINGS.first : SITTINGS.second);
const WINDOW = 60; // days ahead
const isOpen = (date) => ![1, 2].includes(weekday(date)); // closed Monday and Tuesday
const OCCASIONS = ['', 'Birthday', 'Anniversary', 'Engagement', 'Business dinner', 'Other celebration'];

const q = {
  menus: db.prepare('SELECT * FROM menus ORDER BY price_cents DESC'),
  menuById: db.prepare('SELECT * FROM menus WHERE id = ?'),
  courses: db.prepare('SELECT * FROM courses WHERE menu_id = ? ORDER BY position'),
  wines: db.prepare('SELECT * FROM wines ORDER BY id'),
  tables: db.prepare('SELECT * FROM dining_tables ORDER BY seats, id'),
  taken: db.prepare(`SELECT table_id FROM reservations WHERE date = ? AND seating IN (?, ?) AND status = 'confirmed'`),
  insert: db.prepare('INSERT INTO reservations (ref, user_id, table_id, date, seating, party, menu_id, pairing, occasion, dietary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
  mine: db.prepare(`SELECT r.*, m.name AS menu_name, m.price_cents, m.pairing_cents, t.label AS table_label FROM reservations r
      JOIN menus m ON m.id = r.menu_id JOIN dining_tables t ON t.id = r.table_id WHERE r.user_id = ? ORDER BY r.date, r.seating`),
  byRef: db.prepare(`SELECT r.*, m.name AS menu_name, m.price_cents, m.pairing_cents FROM reservations r JOIN menus m ON m.id = r.menu_id WHERE r.ref = ? AND r.user_id = ?`),
  cancel: db.prepare(`UPDATE reservations SET status = 'cancelled' WHERE id = ? AND user_id = ?`),
};
const TABLES = q.tables.all();

// Smallest free table that seats the party (never more than 2 empty chairs).
function findTable(date, seating, party) {
  const [a, b] = sittingOf(seating);
  const taken = new Set(q.taken.all(date, a, b).map((r) => r.table_id));
  return TABLES.find((t) => !taken.has(t.id) && t.seats >= party && t.seats - party <= 2) || null;
}

function dayStatus(date, party) {
  if (date <= today() || date > addDays(today(), WINDOW)) return 'unavailable';
  if (!isOpen(date)) return 'closed';
  const free = SEATINGS.filter((s) => findTable(date, s, party)).length;
  return free === 0 ? 'full' : free <= 2 ? 'limited' : 'available';
}

function monthGrid(ym, party) {
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7; // weeks start Monday
  const days = new Date(y, m, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= days; d++) {
    const date = `${ym}-${String(d).padStart(2, '0')}`;
    cells.push({ date, day: d, status: dayStatus(date, party) });
  }
  while (cells.length % 7) cells.push(null);
  return cells;
}

const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

function reserveCtx(req, input = {}) {
  const party = Math.min(6, Math.max(1, Number(input.party ?? req.query.party) || 2));
  const thisMonth = today().slice(0, 7);
  const lastMonth = addDays(today(), WINDOW).slice(0, 7);
  let date = input.date ?? req.query.date;
  if (!isISODate(date || '') || dayStatus(date, party) === 'unavailable' || dayStatus(date, party) === 'closed') date = null;
  let month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : (date ? date.slice(0, 7) : addDays(today(), 7).slice(0, 7));
  if (month < thisMonth) month = thisMonth;
  if (month > lastMonth) month = lastMonth;
  const seatings = date ? SEATINGS.map((s) => ({ time: s, available: !!findTable(date, s, party) })) : [];
  return {
    party, date, month, grid: monthGrid(month, party), seatings, menus: q.menus.all(), occasions: OCCASIONS,
    prev: month > thisMonth ? shiftMonth(month, -1) : null, next: month < lastMonth ? shiftMonth(month, 1) : null,
  };
}

app.get('/', (req, res) => {
  const menus = q.menus.all().map((m) => ({ ...m, courses: q.courses.all(m.id) }));
  res.send(views.home(req.ctx({ menus })));
});
app.get('/menu', (req, res) => {
  const menus = q.menus.all().map((m) => ({ ...m, courses: q.courses.all(m.id) }));
  res.send(views.menu(req.ctx({ menus, wines: q.wines.all() })));
});
app.get('/story', (req, res) => res.send(views.story(req.ctx())));
app.get('/reserve', (req, res) => res.send(views.reserve(req.ctx({ ...reserveCtx(req), values: { menu: 1, seating: SEATINGS.includes(req.query.seating) ? req.query.seating : undefined } }))));

app.post('/reserve', requireUser, (req, res) => {
  const date = clean(req.body.date, 10);
  const seating = clean(req.body.seating, 5);
  const party = Number(req.body.party);
  const menu = q.menuById.get(Number(req.body.menu));
  const pairing = req.body.pairing === '1' ? 1 : 0;
  const occasion = OCCASIONS.includes(req.body.occasion) ? req.body.occasion : '';
  const dietary = clean(req.body.dietary, 300);
  const errors = {};
  if (!Number.isInteger(party) || party < 1 || party > 6) errors.party = 'We seat parties of 1 to 6. For larger groups, ask about private dining.';
  if (!isISODate(date) || date <= today() || date > addDays(today(), WINDOW)) errors.date = 'Please choose a date within the next 60 days.';
  else if (!isOpen(date)) errors.date = 'We\u2019re closed on Mondays and Tuesdays.';
  if (!SEATINGS.includes(seating)) errors.seating = 'Please choose a time.';
  if (!menu) errors.menu = 'Please choose a menu.';
  let reference = null;
  if (!Object.keys(errors).length) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const table = findTable(date, seating, party);
      if (!table) { errors.seating = 'That time has just been taken. Please choose another.'; db.exec('ROLLBACK'); }
      else {
        reference = openDb.ref();
        q.insert.run(reference, req.user.id, table.id, date, seating, party, menu.id, pairing, occasion || null, dietary || null);
        db.exec('COMMIT');
      }
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  if (reference) { res.flash('success', 'Your table is confirmed. We look forward to welcoming you.'); return res.redirect(`/reservations/${reference}`); }
  const ctx = reserveCtx(req, { date: isISODate(date) ? date : null, party: Number.isInteger(party) ? party : 2 });
  res.status(422).send(views.reserve(req.ctx({ ...ctx, values: { seating, menu: menu?.id ?? 1, pairing, occasion, dietary }, errors })));
});

app.get('/reservations/:ref', requireUser, (req, res, next) => {
  const r = q.byRef.get(String(req.params.ref), req.user.id);
  if (!r) return next();
  res.send(views.confirmation(req.ctx({ r })));
});

app.post('/reservations/:ref/cancel', requireUser, (req, res) => {
  const r = q.byRef.get(String(req.params.ref), req.user.id);
  if (!r || r.status !== 'confirmed' || r.date <= today()) res.flash('error', 'That reservation can\u2019t be cancelled online. Please call us.');
  else { q.cancel.run(r.id, req.user.id); res.flash('info', `Reservation ${r.ref} has been cancelled.`); }
  res.redirect('/account');
});

app.get('/account', requireUser, (req, res) => {
  const all = q.mine.all(req.user.id);
  res.send(views.account(req.ctx({
    upcoming: all.filter((r) => r.date >= today() && r.status === 'confirmed'),
    past: all.filter((r) => r.date < today() || r.status === 'cancelled').reverse(),
  })));
});

mountAuth(app, db, views);
mountContact(app, db, views, { topics: ['A reservation', 'Private dining', 'Gift experiences', 'Press', 'Careers'] });

app.use((req, res) => res.status(404).send(views.notFound(req.ctx())));
app.use((err, req, res, next) => { console.error(err); res.status(500).send('Something went wrong on our side. Please try again.'); });

const PORT = Number(process.env.PORT) || 3003;
if (require.main === module) app.listen(PORT, () => console.log(`Maison Aur\u00e8le running at http://localhost:${PORT}`));
module.exports = app;
