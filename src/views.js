'use strict';
const { html, raw } = require('../lib/html');
const { csrfField, field, select, formError, flashBox, honeypot } = require('../lib/forms');
const { fmt, money } = require('../lib/dates');

const NAV_L = [['/menu', 'Menus'], ['/story', 'Our story']];
const NAV_R = [['/reserve', 'Reservations'], ['/contact', 'Contact']];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const ornament = raw('<span class="ornament" aria-hidden="true"><svg viewBox="0 0 80 12"><path d="M0 6h30M50 6h30" stroke="currentColor"/><path d="M40 1l5 5-5 5-5-5z" fill="none" stroke="currentColor"/></svg></span>');
const navLink = (path) => ([href, label]) => html`<li><a href="${href}" ${path === href ? raw('aria-current="page"') : ''}>${label}</a></li>`;

function layout(ctx, { title, body, bodyClass = '' }) {
  const { user, path, flash, csrf } = ctx;
  return `<!doctype html>${html`<html lang="en-GB">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title ? `${title} \u2014 Maison Aur\u00e8le` : 'Maison Aur\u00e8le \u2014 Tasting menus in the old town'}</title>
  <meta name="description" content="Maison Aurèle serves two seven-course tasting menus, Wednesday to Sunday evenings. Reserve your table online.">
  <link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/css/style.css">
  <script src="/js/site.js" defer></script>
</head>
<body class="${bodyClass}">
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap header-inner">
      <nav class="nav-side nav-left" aria-label="Primary"><ul>${NAV_L.map(navLink(path))}</ul></nav>
      <a class="brand" href="/" aria-label="Maison Aurèle home">Maison <span>Aur\u00e8le</span></a>
      <nav class="nav-side nav-right" aria-label="Reservations and account"><ul>${NAV_R.map(navLink(path))}
        ${user ? html`<li><a href="/account" ${path === '/account' ? raw('aria-current="page"') : ''}>My reservations</a></li>` : html`<li><a href="/login" ${path === '/login' ? raw('aria-current="page"') : ''}>Sign in</a></li>`}</ul></nav>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav"><span class="sr-only">Menu</span><span class="bars" aria-hidden="true"></span></button>
    </div>
    <nav id="mobile-nav" class="site-nav mobile-nav" aria-label="Mobile">
      <ul>${[...NAV_L, ...NAV_R].map(navLink(path))}<li>${user ? html`<a href="/account">My reservations</a>` : html`<a href="/login">Sign in</a>`}</li></ul>
    </nav>
  </header>
  <main id="main">
    ${flash ? html`<div class="wrap flash-wrap">${flashBox(flash)}</div>` : ''}
    ${raw(body)}
  </main>
  <footer class="site-footer">
    <div class="wrap footer-inner">
      <p class="brand brand-foot">Maison <span>Aur\u00e8le</span></p>
      ${ornament}
      <div class="footer-cols">
        <div><h2>Address</h2><p>3 Rue des Tanneurs<br>Old Town, Valmont</p></div>
        <div><h2>Dinner</h2><p>Wednesday to Sunday<br>18:30 to 23:30</p></div>
        <div><h2>Enquiries</h2><p><a href="mailto:table@maisonaurele.example">table@maisonaurele.example</a><br>(555) 017-3368</p></div>
      </div>
      ${user ? html`<form class="footer-logout" method="post" action="/logout">${csrfField(csrf)}<button class="link-btn" type="submit">Sign out of ${user.email}</button></form>` : ''}
      <p class="footer-note">Maison Aur\u00e8le is a fictional restaurant. Concept website built for a design and development portfolio.</p>
    </div>
  </footer>
</body></html>`}`;
}

function home(ctx) {
  const { menus } = ctx;
  return layout(ctx, { bodyClass: 'page-home', body: html`
<section class="hero">
  <div class="hero-inner">
    <p class="eyebrow">Tasting menus \u00b7 Old Town, Valmont</p>
    <h1>An evening,<br><em>composed.</em></h1>
    <p class="lede">Seven courses. Forty covers. A kitchen garden ten minutes from the door.</p>
    <a class="btn btn-gold" href="/reserve">Reserve a table</a>
  </div>
</section>

<section class="section intro wrap narrow center">
  ${ornament}
  <p class="big-serif">Maison Aur\u00e8le is a small dining room in a former tannery, where Chef Aur\u00e8le Martin cooks two tasting menus that change with the weeks: one from the market and the coast, one entirely from the garden.</p>
  <a class="text-link" href="/story">Our story</a>
</section>

<section class="section menus-preview">
  <div class="wrap two-col">
    ${menus.map((m) => html`<article class="menu-card">
      <p class="eyebrow">${m.subtitle}</p>
      <h2>${m.name}</h2>
      <ol class="course-mini">${m.courses.map((c) => html`<li>${c.name}</li>`)}</ol>
      <p class="price-line">${money(m.price_cents)} per guest \u00b7 wine pairing ${money(m.pairing_cents)}</p>
    </article>`)}
  </div>
  <p class="center"><a class="btn btn-outline" href="/menu">View the menus</a></p>
</section>

<section class="feature">
  <div class="feature-grid">
    <img src="/img/plate.jpg" alt="Overhead view of a plated course on a dark ceramic dish">
    <div class="feature-copy">
      <p class="eyebrow">The kitchen</p>
      <blockquote><p>\u201cI want every plate to taste of one afternoon in one place.\u201d</p><footer>Aur\u00e8le Martin, chef and owner</footer></blockquote>
      <p>Fish arrives from two day boats, vegetables from our own garden, and cheese from a single affineur in the Jura. What doesn\u2019t make it onto a plate becomes stock, pickles or staff lunch.</p>
    </div>
  </div>
</section>

<section class="section visit wrap">
  <div class="visit-grid">
    <div><h2>Dinner</h2><p>Wednesday to Sunday<br>First sitting 18:30 or 19:00<br>Second sitting 21:00 or 21:30</p></div>
    <div><h2>Find us</h2><p>3 Rue des Tanneurs<br>Old Town, Valmont<br>Five minutes from the cathedral</p></div>
    <div><h2>Private dining</h2><p>The chef\u2019s table seats six, with a view of the pass.<br><a href="/contact">Enquire</a></p></div>
  </div>
</section>` .s });
}

function menu(ctx) {
  const { menus, wines } = ctx;
  const sections = {};
  for (const w of wines) (sections[w.section] ||= []).push(w);
  return layout(ctx, { title: 'Menus', bodyClass: 'paper', body: html`
<section class="page-hero center">
  <div class="wrap narrow"><p class="eyebrow">Menus</p><h1>Winter</h1>${ornament}<p class="lede">Both menus are served to the whole table. Please tell us about allergies when you reserve; most can be accommodated with notice.</p></div>
</section>
<section class="wrap printed">
  ${menus.map((m) => html`<article class="printed-menu" id="${m.slug}">
    <header><h2>${m.name}</h2><p class="sub">${m.subtitle}</p></header>
    <ol class="courses">${m.courses.map((c) => html`<li><span class="roman">${ROMAN[c.position - 1]}</span><h3>${c.name}</h3><p>${c.description}</p><p class="pairing">${c.pairing}</p></li>`)}</ol>
    <footer><p><strong>${money(m.price_cents)}</strong> per guest</p><p>Wine pairing ${money(m.pairing_cents)} \u00b7 Non-alcoholic pairing ${money(m.pairing_cents - 3500)}</p></footer>
  </article>`)}
</section>
<section class="wrap narrow wine-list">
  <h2 class="center">From the cellar</h2>${ornament}
  ${Object.entries(sections).map(([sec, list]) => html`<section class="wine-sec"><h3>${sec}</h3><table class="wines">
    <thead><tr><th scope="col">Wine</th><th scope="col">Glass</th><th scope="col">Bottle</th></tr></thead>
    <tbody>${list.map((w) => html`<tr><th scope="row"><span class="wname">${w.name}</span> <span class="vint">${w.vintage}</span><span class="origin">${w.origin}</span></th><td>${w.glass_cents ? money(w.glass_cents) : '\u2014'}</td><td>${money(w.bottle_cents)}</td></tr>`)}</tbody>
  </table></section>`)}
  <p class="center"><a class="btn btn-dark" href="/reserve">Reserve a table</a></p>
</section>` .s });
}

function story(ctx) {
  return layout(ctx, { title: 'Our story', body: html`
<section class="page-hero center"><div class="wrap narrow"><p class="eyebrow">Our story</p><h1>A tannery, a garden <em>and forty seats</em></h1>${ornament}</div></section>
<section class="wrap story-grid">
  <img src="/img/room.jpg" alt="Candlelit dining room in warm low light">
  <div class="prose">
    <p class="big-serif">Aur\u00e8le Martin cooked in Lyon and Copenhagen before coming home to Valmont in 2021 with a simple idea: one small room, two menus, and ingredients she could visit.</p>
    <p>The dining room was once the drying loft of an eighteenth-century tannery. We kept the oak floor and the arched windows, and added one long banquette, eleven tables and a chef\u2019s table facing the pass.</p>
    <p>Our kitchen garden sits on two acres just outside the old walls. It grows around 120 varieties a year and decides much of what we cook. When the tomatoes are ready, the menu changes that week.</p>
  </div>
</section>
<section class="section wrap three-col center">
  <div><p class="num">120</p><p>varieties grown in our garden each year</p></div>
  <div><p class="num">40</p><p>guests each evening, never more</p></div>
  <div><p class="num">2</p><p>day boats we buy fish from</p></div>
</section>` .s });
}

function reserve(ctx) {
  const { user, csrf, party, date, month, grid, seatings, menus, occasions, prev, next, values: v, errors: e } = ctx;
  const link = (o) => `/reserve?${new URLSearchParams({ party, ...(date ? { date } : {}), month, ...o })}`;
  const label = { available: 'Available', limited: 'Few tables', full: 'Fully booked', closed: 'Closed', unavailable: '' };
  return layout(ctx, { title: 'Reservations', body: html`
<section class="page-hero center compact"><div class="wrap narrow"><p class="eyebrow">Reservations</p><h1>Reserve a table</h1><p class="lede">Bookings open 60 days ahead, for parties of one to six. For the chef\u2019s table or larger groups, <a href="/contact">contact us</a>.</p></div></section>
<section class="wrap reserve-grid">
  <div class="panel">
    <form class="party-form" method="get" action="/reserve" data-autosubmit>
      <input type="hidden" name="month" value="${month}">${date ? html`<input type="hidden" name="date" value="${date}">` : ''}
      ${select({ label: 'Guests', name: 'party', options: [1, 2, 3, 4, 5, 6].map((n) => [n, `${n} ${n === 1 ? 'guest' : 'guests'}`]), value: party })}
      <button class="btn btn-outline btn-sm js-hide" type="submit">Update</button>
    </form>
    <div class="cal-head">
      ${prev ? html`<a class="cal-nav" href="${link({ month: prev })}" aria-label="Previous month">\u2190</a>` : html`<span class="cal-nav off" aria-hidden="true">\u2190</span>`}
      <h2>${fmt(`${month}-15`, { month: 'long', year: 'numeric' })}</h2>
      ${next ? html`<a class="cal-nav" href="${link({ month: next })}" aria-label="Next month">\u2192</a>` : html`<span class="cal-nav off" aria-hidden="true">\u2192</span>`}
    </div>
    <table class="calendar">
      <caption class="sr-only">Availability for ${party} guests</caption>
      <thead><tr>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => html`<th scope="col">${d}</th>`)}</tr></thead>
      <tbody>${Array.from({ length: grid.length / 7 }, (_, r) => html`<tr>${grid.slice(r * 7, r * 7 + 7).map((c) => {
        if (!c) return html`<td></td>`;
        const clickable = c.status === 'available' || c.status === 'limited';
        const cls = `day st-${c.status}${c.date === date ? ' selected' : ''}`;
        return html`<td>${clickable ? html`<a class="${cls}" href="${link({ date: c.date, month })}" aria-label="${fmt(c.date, { weekday: 'long', day: 'numeric', month: 'long' })}: ${label[c.status]}" ${c.date === date ? raw('aria-current="date"') : ''}><span>${c.day}</span><i></i></a>`
          : html`<span class="${cls}" ${label[c.status] ? raw(`title="${label[c.status]}"`) : ''}><span>${c.day}</span><i></i></span>`}</td>`;
      })}</tr>`)}</tbody>
    </table>
    <p class="cal-legend"><span><i class="lg st-available"></i>Available</span><span><i class="lg st-limited"></i>Few tables</span><span><i class="lg st-full"></i>Fully booked</span><span><i class="lg st-closed"></i>Closed</span></p>
  </div>

  <div class="panel">
    ${!date ? html`<div class="pick-prompt">${ornament}<h2>Choose an evening</h2><p>Select a date on the calendar to see the times we can offer ${party === 1 ? 'one guest' : `${party} guests`}.</p></div>` : html`
    <form class="form" method="post" action="/reserve" novalidate>
      ${csrfField(csrf)}<input type="hidden" name="date" value="${date}"><input type="hidden" name="party" value="${party}">
      ${formError(e)}${e.date ? html`<div class="alert-error" role="alert">${e.date}</div>` : ''}
      <h2 class="form-title">${fmt(date, { weekday: 'long', day: 'numeric', month: 'long' })} \u00b7 ${party} ${party === 1 ? 'guest' : 'guests'}</h2>
      <fieldset><legend>Time</legend>
        <div class="seatings">${seatings.map((s) => html`<label class="seat${s.available ? '' : ' off'}${v.seating === s.time ? ' is-checked' : ''}"><input type="radio" name="seating" value="${s.time}" ${s.available ? '' : raw('disabled')} ${v.seating === s.time ? raw('checked') : ''}><span>${s.time}</span><small>${s.available ? (s.time < '20:00' ? 'First sitting' : 'Second sitting') : 'Taken'}</small></label>`)}</div>
        ${e.seating ? html`<p class="error">${e.seating}</p>` : ''}
      </fieldset>
      <fieldset><legend>Menu</legend>
        <div class="menu-choice">${menus.map((m) => html`<label class="choice${String(v.menu) === String(m.id) ? ' is-checked' : ''}"><input type="radio" name="menu" value="${m.id}" ${String(v.menu) === String(m.id) ? raw('checked') : ''}><strong>${m.name}</strong><span>${m.subtitle}</span><em>${money(m.price_cents)} per guest</em></label>`)}</div>
      </fieldset>
      <label class="check"><input type="checkbox" name="pairing" value="1" ${v.pairing ? raw('checked') : ''}> Add the wine pairing for the table</label>
      ${select({ label: 'Occasion', name: 'occasion', options: occasions.map((o) => [o, o || 'None']), value: v.occasion, required: false })}
      ${field({ label: 'Allergies or dietary needs', name: 'dietary', type: 'textarea', value: v.dietary, attrs: 'rows="3" maxlength="300"' })}
      ${user ? html`<button class="btn btn-gold btn-block" type="submit">Confirm reservation</button>`
        : html`<a class="btn btn-gold btn-block" href="/login?next=${encodeURIComponent(`/reserve?date=${date}&party=${party}`)}">Sign in to confirm</a><p class="hint center">New guest? <a href="/signup?next=${encodeURIComponent(`/reserve?date=${date}&party=${party}`)}">Create an account</a></p>`}
      <p class="hint center">No deposit. Please give us 48 hours\u2019 notice to cancel.</p>
    </form>`}
  </div>
</section>` .s });
}

function confirmation(ctx) {
  const { r, csrf } = ctx;
  const total = r.party * (r.price_cents + (r.pairing ? r.pairing_cents : 0));
  return layout(ctx, { title: 'Reservation confirmed', body: html`
<section class="section wrap narrow">
  <article class="ticket">
    <p class="eyebrow">${r.status === 'cancelled' ? 'Cancelled' : 'Reservation confirmed'}</p>
    <h1>${fmt(r.date, { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
    ${ornament}
    <dl class="ticket-grid">
      <div><dt>Time</dt><dd>${r.seating}</dd></div>
      <div><dt>Guests</dt><dd>${r.party}</dd></div>
      <div><dt>Menu</dt><dd>${r.menu_name}${r.pairing ? ' with pairing' : ''}</dd></div>
      <div><dt>Reference</dt><dd class="ref">${r.ref}</dd></div>
    </dl>
    ${r.occasion ? html`<p>We\u2019ll make a note of the ${r.occasion.toLowerCase()}.</p>` : ''}
    ${r.dietary ? html`<p class="muted">Dietary notes: ${r.dietary}</p>` : ''}
    <p class="muted">Estimated total ${money(total)}, paid on the evening. No deposit taken.</p>
    <div class="ticket-actions"><a class="btn btn-dark" href="/account">My reservations</a><a class="text-link" href="/menu">Read the menus</a></div>
  </article>
</section>` .s });
}

function resRow(r, csrf, upcoming) {
  return html`<li class="res${r.status === 'cancelled' ? ' cancelled' : ''}">
    <div class="res-date"><span>${fmt(r.date, { month: 'short' })}</span><strong>${fmt(r.date, { day: 'numeric' })}</strong></div>
    <div class="res-main"><h3><a href="/reservations/${r.ref}">${fmt(r.date, { weekday: 'long' })} at ${r.seating}</a></h3><p>${r.party} ${r.party === 1 ? 'guest' : 'guests'} \u00b7 ${r.menu_name}${r.pairing ? ' with pairing' : ''} \u00b7 ${r.ref}</p></div>
    <div class="res-act">${r.status === 'cancelled' ? html`<span class="tag">Cancelled</span>` : upcoming ? html`<form method="post" action="/reservations/${r.ref}/cancel">${csrfField(csrf)}<button class="link-btn" type="submit">Cancel</button></form>` : html`<span class="tag">Dined</span>`}</div>
  </li>`;
}

function account(ctx) {
  const { user, upcoming, past, csrf } = ctx;
  return layout(ctx, { title: 'My reservations', body: html`
<section class="page-hero center compact"><div class="wrap narrow"><p class="eyebrow">Welcome back</p><h1>${user.name}</h1><p class="lede">${user.email}</p></div></section>
<section class="wrap narrow account">
  <h2>Upcoming</h2>
  ${upcoming.length ? html`<ul class="res-list">${upcoming.map((r) => resRow(r, csrf, true))}</ul>` : html`<p class="muted">No upcoming reservations. <a href="/reserve">Reserve a table</a>.</p>`}
  <h2>Past and cancelled</h2>
  ${past.length ? html`<ul class="res-list">${past.map((r) => resRow(r, csrf, false))}</ul>` : html`<p class="muted">Nothing yet.</p>`}
  <p class="center"><a class="btn btn-gold" href="/reserve">Reserve another evening</a></p>
</section>` .s });
}

function contact(ctx) {
  const { values: v, errors: e, csrf, topics } = ctx;
  return layout(ctx, { title: 'Contact', body: html`
<section class="page-hero center compact"><div class="wrap narrow"><p class="eyebrow">Contact</p><h1>Write to us</h1><p class="lede">For private dining, gift experiences or anything about your evening. We reply within a day.</p></div></section>
<section class="wrap contact-grid">
  <form class="panel form" method="post" action="/contact" novalidate>${csrfField(csrf)}${honeypot()}${formError(e)}
    <div class="form-row">${field({ label: 'Name', name: 'name', value: v.name, error: e.name, required: true, autocomplete: 'name' })}${field({ label: 'Email', name: 'email', type: 'email', value: v.email, error: e.email, required: true, autocomplete: 'email' })}</div>
    ${select({ label: 'Regarding', name: 'topic', options: [['', 'Choose one'], ...topics], value: v.topic, error: e.topic })}
    ${field({ label: 'Message', name: 'body', type: 'textarea', value: v.body, error: e.body, required: true })}
    <button class="btn btn-gold" type="submit">Send</button>
  </form>
  <aside class="contact-side">
    <img src="/img/room.jpg" alt="">
    <h2>Maison Aur\u00e8le</h2><p>3 Rue des Tanneurs, Old Town, Valmont</p><p>(555) 017-3368<br><a href="mailto:table@maisonaurele.example">table@maisonaurele.example</a></p>
  </aside>
</section>` .s });
}

function authShell(ctx, { title, heading, intro, form, alt }) {
  return layout(ctx, { title, body: html`<section class="auth"><div class="panel auth-card">${ornament}<h1>${heading}</h1><p class="muted center">${intro}</p>${raw(form)}<p class="auth-alt">${raw(alt)}</p></div></section>`.s });
}
function login(ctx) {
  const { values: v, errors: e, csrf, next } = ctx;
  return authShell(ctx, { title: 'Sign in', heading: 'Sign in', intro: 'To reserve and manage your evenings with us.',
    form: html`<form class="form" method="post" action="/login" novalidate>${csrfField(csrf)}${next ? html`<input type="hidden" name="next" value="${next}">` : ''}${formError(e)}
      ${field({ label: 'Email', name: 'email', type: 'email', value: v.email, required: true, autocomplete: 'email' })}
      ${field({ label: 'Password', name: 'password', type: 'password', required: true, autocomplete: 'current-password' })}
      <button class="btn btn-gold btn-block" type="submit">Sign in</button><p class="hint center">Demo guest: demo@maisonaurele.test / aureledemo</p></form>`.s,
    alt: html`First visit? <a href="/signup${next ? `?next=${encodeURIComponent(next)}` : ''}">Create an account</a>`.s });
}
function signup(ctx) {
  const { values: v, errors: e, csrf, next } = ctx;
  return authShell(ctx, { title: 'Create an account', heading: 'Create an account', intro: 'Keep your reservations, preferences and notes in one place.',
    form: html`<form class="form" method="post" action="/signup" novalidate>${csrfField(csrf)}${next ? html`<input type="hidden" name="next" value="${next}">` : ''}${formError(e)}
      ${field({ label: 'Full name', name: 'name', value: v.name, error: e.name, required: true, autocomplete: 'name' })}
      ${field({ label: 'Email', name: 'email', type: 'email', value: v.email, error: e.email, required: true, autocomplete: 'email' })}
      ${field({ label: 'Password', name: 'password', type: 'password', error: e.password, required: true, autocomplete: 'new-password', hint: 'At least 8 characters.' })}
      <button class="btn btn-gold btn-block" type="submit">Create account</button></form>`.s,
    alt: html`Already have an account? <a href="/login">Sign in</a>`.s });
}
function notFound(ctx) {
  return layout(ctx, { title: 'Not found', body: html`<section class="page-hero center"><div class="wrap narrow"><p class="eyebrow">404</p><h1>This course isn\u2019t <em>on the menu</em></h1>${ornament}<p class="lede">The page you were looking for has moved or never existed.</p><a class="btn btn-gold" href="/">Return home</a></div></section>`.s });
}

module.exports = { home, menu, story, reserve, confirmation, account, contact, login, signup, notFound };
