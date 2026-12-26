'use strict';
const path = require('node:path');
const crypto = require('node:crypto');
const { openDb } = require('../lib/db');
const { hashPassword } = require('../lib/auth');
const { today, addDays, weekday } = require('../lib/dates');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS menus (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, subtitle TEXT NOT NULL,
  price_cents INTEGER NOT NULL, pairing_cents INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  menu_id INTEGER NOT NULL REFERENCES menus(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL, pairing TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS wines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section TEXT NOT NULL, name TEXT NOT NULL, origin TEXT NOT NULL, vintage TEXT, glass_cents INTEGER, bottle_cents INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS dining_tables (
  id INTEGER PRIMARY KEY AUTOINCREMENT, label TEXT NOT NULL, seats INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  table_id INTEGER NOT NULL REFERENCES dining_tables(id),
  date TEXT NOT NULL, seating TEXT NOT NULL,
  party INTEGER NOT NULL CHECK (party BETWEEN 1 AND 6),
  menu_id INTEGER NOT NULL REFERENCES menus(id),
  pairing INTEGER NOT NULL DEFAULT 0,
  occasion TEXT, dietary TEXT,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS res_slot ON reservations(date, seating, status);
`;

const MENUS = [
  ['saison', 'Saison', 'Seven courses from the market and the coast', 14500, 9500, [
    ['Oyster, cucumber, dill', 'Native oyster under frozen cucumber and dill oil.', 'Champagne, Blanc de Blancs'],
    ['Beetroot baked in salt', 'Smoked crème fraîche, rye crumb, horseradish.', 'Sancerre, Loire'],
    ['Hand-dived scallop', 'Brown butter, cauliflower, golden raisin, caper.', 'Meursault, Burgundy'],
    ['Turbot on the bone', 'Vin jaune sauce, leek, morel.', 'Château-Chalon, Jura'],
    ['Aged duck', 'Fourteen-day dry-aged breast, cherry, endive, jus gras.', 'Pinot Noir, Côte de Nuits'],
    ['Comté and black truffle', 'Thirty-month Comté, warm brioche, honey.', 'Vin de Paille, Jura'],
    ['Burnt honey', 'Honey custard, bee pollen, sheep\u2019s yoghurt sorbet.', 'Sauternes, Bordeaux'],
  ]],
  ['jardin', 'Jardin', 'Seven vegetarian courses from our kitchen garden', 12500, 8500, [
    ['Garden tomato, verbena', 'Cold tomato consommé, verbena, olive.', 'Crémant de Loire'],
    ['Celeriac \u2018risotto\u2019', 'Celeriac cut like rice, aged parmesan, hazelnut.', 'Chablis Premier Cru'],
    ['Charred leek', 'Smoked potato, leek ash, chive flowers.', 'Grüner Veltliner, Wachau'],
    ['Wild mushroom tart', 'Ceps, onion soubise, thyme.', 'Savagnin, Jura'],
    ['Pumpkin, sage, brown butter', 'Roast pumpkin, ricotta gnudi, crisp sage.', 'Grenache Blanc, Roussillon'],
    ['Baron Bigod', 'Warm baron bigod, pear, walnut bread.', 'Tawny Port, 10 years'],
    ['Chocolate, olive oil, salt', 'Dark chocolate crémeux, olive oil, sea salt.', 'Banyuls, Roussillon'],
  ]],
];

const WINES = [
  ['Sparkling', 'Blanc de Blancs Grand Cru', 'Champagne, France', 'NV', 2200, 11500],
  ['Sparkling', 'Crémant de Loire Brut', 'Loire, France', 'NV', 1200, 5800],
  ['White', 'Sancerre \u2018Les Monts Damnés\u2019', 'Loire, France', '2023', 1600, 7800],
  ['White', 'Meursault \u2018Les Tillets\u2019', 'Burgundy, France', '2021', null, 14500],
  ['White', 'Savagnin Ouillé', 'Jura, France', '2022', 1500, 7200],
  ['Red', 'Gevrey-Chambertin', 'Burgundy, France', '2020', null, 16500],
  ['Red', 'Morgon Côte du Py', 'Beaujolais, France', '2022', 1300, 6400],
  ['Red', 'Saint-Joseph', 'Rhône, France', '2021', 1500, 7400],
  ['Sweet', 'Sauternes', 'Bordeaux, France', '2016', 1400, 9800],
];

const TABLES = [['T1', 2], ['T2', 2], ['T3', 2], ['T4', 2], ['T5', 2], ['T6', 2], ['T7', 4], ['T8', 4], ['T9', 4], ['T10', 4], ['Chef\u2019s table', 6]];

const ref = () => `MA-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

function seed(db) {
  const insMenu = db.prepare('INSERT INTO menus (slug, name, subtitle, price_cents, pairing_cents) VALUES (?, ?, ?, ?, ?)');
  const insCourse = db.prepare('INSERT INTO courses (menu_id, position, name, description, pairing) VALUES (?, ?, ?, ?, ?)');
  for (const [slug, name, sub, price, pairing, courses] of MENUS) {
    const { lastInsertRowid: id } = insMenu.run(slug, name, sub, price, pairing);
    courses.forEach((c, i) => insCourse.run(id, i + 1, ...c));
  }
  const insWine = db.prepare('INSERT INTO wines (section, name, origin, vintage, glass_cents, bottle_cents) VALUES (?, ?, ?, ?, ?, ?)');
  WINES.forEach((w) => insWine.run(...w));
  const insTable = db.prepare('INSERT INTO dining_tables (label, seats) VALUES (?, ?)');
  TABLES.forEach((t) => insTable.run(...t));

  const { lastInsertRowid: demo } = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run('Alex Morgan', 'demo@maisonaurele.test', hashPassword('aureledemo'));
  const insRes = db.prepare('INSERT INTO reservations (ref, user_id, table_id, date, seating, party, menu_id, pairing, occasion, dietary, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const openDays = []; for (let d = 1; d < 60; d++) { const x = addDays(today(), d); if (![1, 2].includes(weekday(x))) openDays.push(x); }
  insRes.run(ref(), demo, 7, openDays[3], '19:00', 4, 1, 1, 'Anniversary', null, 'confirmed');
  let past = addDays(today(), -30); while ([1, 2].includes(weekday(past))) past = addDays(past, -1); // closed Monday and Tuesday
  insRes.run(ref(), demo, 1, past, '21:00', 2, 2, 0, null, 'No mushrooms', 'confirmed');
  // Other guests: Fridays and Saturdays fill up, the next Saturday is fully booked.
  let fullSat = false;
  openDays.forEach((date, i) => {
    const wd = weekday(date);
    const busy = wd === 5 || wd === 6;
    for (const [early, late] of [['18:30', '19:00'], ['21:00', '21:30']]) {
      const taken = busy ? (wd === 6 && !fullSat ? 11 : 8) : (i + early.length) % 5;
      for (let t = 1; t <= taken; t++) {
        if (date === openDays[3] && early === '18:30' && t === 7) continue; // the demo guest's table
        insRes.run(ref(), null, t, date, t % 2 ? early : late, t <= 6 ? 2 : 4, 1, 0, null, null, 'confirmed');
      }
    }
    if (wd === 6) fullSat = true;
  });
}

module.exports = () => openDb(process.env.DB_FILE || path.join(__dirname, '..', 'data', 'maison-aurele.db'), SCHEMA, seed);
module.exports.ref = ref;
