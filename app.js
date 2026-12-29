/*
  app.js — makes ClubFinder clickable.

  How it works, in short:
  - The part of the web address after "#" decides which screen to show
    (for example  index.html#/club/dink-drive ). This works without a server.
  - Anything you do (join requests, groups you start, dashboard changes) is saved
    in your browser's own storage (localStorage), so it's still there after a refresh.
    Nothing is sent anywhere.
*/

/* ================= Saved state ================= */
const STORE_KEY = "clubfinder-demo-v1";

function freshState() {
  return {
    memberships: {},   // clubId -> { status: "trial" | "pay" | "joined", date, name, email, ... }
    myGroups: [],      // groups the user started
    dash: {            // the "For clubs" dashboard
      requests: DASHBOARD_SAMPLE.requests.slice(),
      newMembers: [],
      promoted: false,
      reminded: []
    }
  };
}

let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY));
    if (saved && saved.memberships && saved.dash) return saved;
  } catch (e) { /* storage blocked or broken: start fresh */ }
  return freshState();
}
function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  updateBadge();
}

// The search box and filters on the main page (kept while you move between screens)
const filters = { q: "", sport: "", day: "", area: "", solo: false };

/* ================= Small helpers ================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const app = $("#app");

// Makes text safe to put on the page (so typed-in text can't break the layout)
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function money(n) { return n === 0 ? "Free" : "S$" + Number(n).toLocaleString("en-SG"); }
function sportOf(club) { return SPORTS[club.sport] || SPORTS.Other; }
function clubDays(club) { return DAYS.filter(d => club.sessions.some(s => s.day === d)); }
function levelClass(level) { return "lvl-" + String(level).split(" ")[0]; }
function today() { return new Date().toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" }); }
function initials(name) { return name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase(); }
function avatarColor(name) {
  const colors = ["#FF6B35", "#2BB673", "#3A86FF", "#9B5DE5", "#E63946", "#0077B6", "#D9488F"];
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return colors[h % colors.length];
}
function to12h(t) { // "19:30" -> "7:30 pm"
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

// All clubs: groups you started + the sample clubs. The dashboard's "Promote" switch
// changes whether Sled Push Society is promoted.
function allClubs() {
  const base = CLUBS.map(c => c.id === DASHBOARD_SAMPLE.clubId ? { ...c, promoted: c.promoted || state.dash.promoted } : c);
  return [...state.myGroups.slice().reverse(), ...base];
}
function findClub(id) { return allClubs().find(c => c.id === id); }
function membership(id) { return state.memberships[id]; }

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

// A simple pop-up. buttons: [{ label, cls, action }]
function modal(html, buttons) {
  const m = $("#modal");
  m.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true">${html}
    <div class="actions">${buttons.map((b, i) => `<button class="btn ${b.cls || "btn-ghost"}" data-i="${i}">${esc(b.label)}</button>`).join("")}</div></div>`;
  m.hidden = false;
  $$("button[data-i]", m).forEach(btn => btn.onclick = () => {
    closeModal();
    const b = buttons[btn.dataset.i];
    if (b.action) b.action();
  });
  m.onclick = e => { if (e.target === m) closeModal(); };
  $("button[data-i]", m).focus();
}
function closeModal() { $("#modal").hidden = true; $("#modal").innerHTML = ""; }
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modal").hidden) closeModal(); });

function updateBadge() {
  const n = Object.values(state.memberships).filter(m => m.status !== "joined").length;
  const b = $("#myBadge");
  b.textContent = n;
  b.hidden = n === 0;
}

/* ================= Screen switching ================= */
function router() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const [page, id, step] = parts;
  closeModal();

  const nav = { "": "home", club: "home", join: "home", start: "start", my: "my", dashboard: "dashboard" }[page || ""] || "home";
  $$(".nav a").forEach(a => a.classList.toggle("active", a.dataset.nav === nav));

  if (page === "club") renderClub(id);
  else if (page === "join") renderJoin(id, step);
  else if (page === "start") renderStart();
  else if (page === "my") renderMy();
  else if (page === "dashboard") renderDashboard();
  else renderHome();

  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", router);

function go(hash) {
  if (location.hash === hash) router(); else location.hash = hash;
}

function notFound() {
  app.innerHTML = `<div class="empty"><div class="big">🤷</div><h2>Club not found</h2>
    <p class="muted">It may have been removed.</p><a class="btn btn-primary" href="#/">Back to all clubs</a></div>`;
}

const resetLink = `<p class="footer-note">This is a clickable prototype. Nothing you enter leaves your computer.
  <button class="link-btn" data-reset>Reset demo data</button></p>`;
function wireReset() {
  const b = $("[data-reset]", app);
  if (b) b.onclick = () => modal(`<h2>Reset the demo?</h2><p class="muted">This clears your join requests, groups you started and dashboard changes.</p>`,
    [{ label: "Cancel" }, { label: "Reset", cls: "btn-primary", action: () => {
      state = freshState(); saveState();
      Object.assign(filters, { q: "", sport: "", day: "", area: "", solo: false });
      toast("Demo data reset"); go("#/");
    } }]);
}

/* ================= 1. Main page ================= */
function renderHome() {
  const clubs = allClubs();
  const sports = Object.keys(SPORTS).filter(s => clubs.some(c => c.sport === s));
  const areas = Array.from(new Set([...AREAS, ...clubs.map(c => c.area)])).sort();

  app.innerHTML = `
    <section class="hero">
      <h1>Find your <span>people</span>. Play your sport.</h1>
      <p>Sports clubs across Singapore that welcome adults who are new, busy, or coming solo.</p>
      <div class="search" role="search">
        <span aria-hidden="true">🔎</span>
        <input id="q" type="search" placeholder="Search a sport, club or area…" aria-label="Search clubs" value="${esc(filters.q)}">
        <button class="btn btn-primary btn-sm" id="qGo">Search</button>
      </div>
    </section>

    <div class="chip-row" role="group" aria-label="Filter by sport">
      <button class="chip ${filters.sport ? "" : "on"}" data-sport="">All sports</button>
      ${sports.map(s => `<button class="chip ${filters.sport === s ? "on" : ""}" data-sport="${esc(s)}">${SPORTS[s].emoji} ${esc(s)}</button>`).join("")}
    </div>

    <div class="filters">
      <select class="select" id="fSport" aria-label="Sport">
        <option value="">Any sport</option>
        ${sports.map(s => `<option ${filters.sport === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
      </select>
      <select class="select" id="fDay" aria-label="Day">
        <option value="">Any day</option>
        ${DAYS.map(d => `<option ${filters.day === d ? "selected" : ""}>${d}</option>`).join("")}
      </select>
      <select class="select" id="fArea" aria-label="Area">
        <option value="">Any area</option>
        ${areas.map(a => `<option ${filters.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}
      </select>
      <label class="toggle"><input type="checkbox" id="fSolo" ${filters.solo ? "checked" : ""}> 🙋 Fine to come alone</label>
    </div>

    <div class="results-bar">
      <div id="count" class="muted"></div>
      <button class="link-btn" id="clear">Clear filters</button>
    </div>
    <div id="results"></div>
    ${resetLink}`;

  const q = $("#q");
  q.addEventListener("input", () => { filters.q = q.value; drawResults(); });
  q.addEventListener("keydown", e => { if (e.key === "Enter") drawResults(); });
  $("#qGo").onclick = () => { filters.q = q.value; drawResults(); $("#results").scrollIntoView({ behavior: "smooth", block: "start" }); };

  const setSport = s => {
    filters.sport = s;
    $("#fSport").value = s;
    $$(".chip[data-sport]").forEach(c => c.classList.toggle("on", c.dataset.sport === s));
    drawResults();
  };
  $$(".chip[data-sport]").forEach(c => c.onclick = () => setSport(c.dataset.sport));
  $("#fSport").onchange = e => setSport(e.target.value);
  $("#fDay").onchange = e => { filters.day = e.target.value; drawResults(); };
  $("#fArea").onchange = e => { filters.area = e.target.value; drawResults(); };
  $("#fSolo").onchange = e => { filters.solo = e.target.checked; drawResults(); };
  $("#clear").onclick = () => {
    Object.assign(filters, { q: "", sport: "", day: "", area: "", solo: false });
    renderHome();
  };
  wireReset();
  drawResults();
}

function matches(c) {
  const q = filters.q.trim().toLowerCase();
  if (q) {
    const text = [c.name, c.sport, c.area, c.tagline, c.about, c.level].join(" ").toLowerCase();
    if (!q.split(/\s+/).every(word => text.includes(word))) return false;
  }
  if (filters.sport && c.sport !== filters.sport) return false;
  if (filters.day && !clubDays(c).includes(filters.day)) return false;
  if (filters.area && c.area !== filters.area) return false;
  if (filters.solo && !c.solo) return false;
  return true;
}

function drawResults() {
  // Promoted clubs first, then brand-new groups, then everything else.
  const rank = c => c.promoted ? 0 : c.mine ? 1 : 2;
  const list = allClubs().filter(matches).sort((a, b) => rank(a) - rank(b));
  const anyFilter = filters.q || filters.sport || filters.day || filters.area || filters.solo;

  $("#count").textContent = `${list.length} club${list.length === 1 ? "" : "s"}${anyFilter ? " match your filters" : " in Singapore"}`;
  $("#clear").hidden = !anyFilter;

  $("#results").innerHTML = list.length
    ? `<div class="grid">${list.map(cardHTML).join("")}</div>`
    : `<div class="empty"><div class="big">🧐</div><h2>No clubs match yet</h2>
       <p class="muted">Try fewer filters — or be the first and start your own group.</p>
       <a class="btn btn-primary" href="#/start">➕ Start a group</a></div>`;
}

function cardHTML(c) {
  const sp = sportOf(c);
  const m = membership(c.id);
  const status = c.mine ? `<span class="badge badge-new">Your group</span>`
    : m ? (m.status === "joined" ? `<span class="badge badge-good">✓ Joined</span>` : `<span class="badge badge-wait">Requested</span>`) : "";
  return `
    <a class="card ${c.promoted ? "is-promo" : ""}" href="#/club/${encodeURIComponent(c.id)}">
      <div class="card-top" style="background: linear-gradient(135deg, ${sp.color}, ${sp.color}cc)">
        <div class="badges">
          ${c.promoted ? `<span class="badge badge-promo">⚡ Promoted</span>` : ""}
          ${c.mine ? `<span class="badge badge-new">New</span>` : ""}
          ${status && !c.mine ? status : ""}
        </div>
        <span class="sport-emoji" aria-hidden="true">${sp.emoji}</span>
        <span class="sport-name">${esc(c.sport)}</span>
      </div>
      <div class="card-body">
        <h3>${esc(c.name)}</h3>
        <div class="muted small">${esc(c.tagline)}</div>
        <div class="card-meta">
          <div>📍 ${esc(c.area)}</div>
          <div>🗓️ ${clubDays(c).map(d => `<span class="day-pill">${d}</span>`).join(" ")}</div>
          ${c.solo ? `<div>🙋 Fine to come alone</div>` : ""}
        </div>
        <div class="card-foot">
          <span class="fee">${money(c.fee)}${c.fee ? ` <small>/ month</small>` : ""}</span>
          <span class="level ${levelClass(c.level)}">${esc(c.level)}</span>
        </div>
      </div>
    </a>`;
}

/* ================= 2. Club profile ================= */
function renderClub(id) {
  const c = findClub(decodeURIComponent(id || ""));
  if (!c) return notFound();
  const sp = sportOf(c);
  const m = membership(c.id);

  let cta;
  if (c.mine) cta = `<button class="btn btn-dark btn-block" disabled>You organise this group</button>`;
  else if (m && m.status === "joined") cta = `<a class="btn btn-dark btn-block" href="#/my">✓ You're a member</a>`;
  else if (m && m.status === "trial") cta = `<a class="btn btn-dark btn-block" href="#/my">⏳ Trial requested</a>`;
  else if (m && m.status === "pay") cta = `<a class="btn btn-primary btn-block" href="#/join/${c.id}/pay">Finish payment</a>`;
  else cta = `<a class="btn btn-primary btn-block" href="#/join/${encodeURIComponent(c.id)}">Request to join</a>`;

  app.innerHTML = `
    <a class="back" href="#/">← All clubs</a>
    <section class="profile-hero" style="background: linear-gradient(120deg, ${sp.color}, ${sp.color}b3)">
      <div class="emoji-tile" aria-hidden="true">${sp.emoji}</div>
      <div>
        <div class="badges">
          ${c.promoted ? `<span class="badge badge-promo">⚡ Promoted</span>` : ""}
          ${c.mine ? `<span class="badge badge-new">New group</span>` : ""}
          <span class="badge" style="background:rgba(0,0,0,.22);color:#fff">${esc(c.sport)}</span>
        </div>
        <h1>${esc(c.name)}</h1>
        <p>${esc(c.tagline)} · 📍 ${esc(c.area)} · 👥 ${c.members} members</p>
      </div>
    </section>

    <div class="profile-layout">
      <div>
        <div class="panel">
          <h2>About</h2>
          <p>${esc(c.about)}</p>
          <div class="facts">
            <div class="fact"><div class="label">Level</div><div class="value">${esc(c.level)}</div></div>
            <div class="fact"><div class="label">Membership</div><div class="value">${money(c.fee)}${c.fee ? " / month" : ""}</div></div>
            <div class="fact"><div class="label">Running for</div><div class="value">${c.years === 0 ? "Brand new" : c.years + (c.years === 1 ? " year" : " years")}</div></div>
            <div class="fact"><div class="label">Members</div><div class="value">${c.members}</div></div>
          </div>
        </div>

        <div class="panel">
          <h2>🗓️ Weekly sessions</h2>
          <table class="sessions">
            ${c.sessions.map(s => `<tr><td><span class="day-pill">${s.day}</span></td><td><b>${esc(s.time)}</b></td><td class="muted">${esc(s.place)}</td></tr>`).join("")}
          </table>
        </div>

        <div class="panel">
          <h2>🏅 Coach qualifications</h2>
          <p style="margin:0">${esc(c.coach)}</p>
        </div>

        <div class="panel">
          <h2>✅ How joining works</h2>
          ${c.trial
            ? `<p class="muted">This club asks new members to do a trial first. You won't pay anything until you've been accepted.</p>
               <ol class="steps">${c.trial.map(s => `<li>${esc(s)}</li>`).join("")}</ol>`
            : `<div class="callout good"><span class="ico">👍</span><div><b>No trial needed.</b> Send a request and you can come to the next session${c.fee ? " once you've paid the first month" : ""}.</div></div>`}
        </div>

        <div class="panel">
          <h2>🙋 Coming alone?</h2>
          <div class="callout ${c.solo ? "good" : "warn"}"><span class="ico">${c.solo ? "💚" : "ℹ️"}</span>
            <div><b>${c.solo ? "Totally fine to come alone." : "Possible, but read this first."}</b> ${esc(c.soloNote)}</div></div>
        </div>
      </div>

      <aside class="panel join-box">
        <div class="muted small">Monthly fee</div>
        <div class="price">${money(c.fee)}</div>
        <p class="muted small">${c.fee ? "Billed monthly. Cancel anytime." : "No membership fee."}</p>
        <div class="card-meta" style="margin-bottom:16px">
          <div>📶 ${esc(c.level)}</div>
          <div>🗓️ ${clubDays(c).join(", ")}</div>
          <div>${c.trial ? "🧪 Trial required first" : "⚡ Join straight away"}</div>
        </div>
        ${cta}
      </aside>
    </div>

    <div class="mobile-join">
      <div><b>${money(c.fee)}</b>${c.fee ? `<span class="muted small"> / month</span>` : ""}</div>
      <div style="flex:1;max-width:220px">${cta}</div>
    </div>`;
}

/* ================= 3. Join flow ================= */
function renderJoin(id, step) {
  const c = findClub(decodeURIComponent(id || ""));
  if (!c) return notFound();
  if (c.mine) return go(`#/club/${c.id}`);
  const m = membership(c.id);

  if (step === "pay") return renderPay(c, m);
  if (step === "done") return renderDone(c, m);
  if (m) return go(m.status === "pay" ? `#/join/${c.id}/pay` : `#/join/${c.id}/done`);

  const steps = c.trial || !c.fee ? 2 : 3;
  const sp = sportOf(c);
  app.innerHTML = `
    <div class="narrow">
      <a class="back" href="#/club/${c.id}">← Back to club</a>
      ${stepper(1, steps)}
      <div class="panel">
        <h1>Request to join</h1>
        <div class="mini-club"><div class="tile" style="background:${sp.color}22">${sp.emoji}</div>
          <div><b>${esc(c.name)}</b><div class="muted small">${esc(c.area)} · ${money(c.fee)}${c.fee ? "/month" : ""} · ${esc(c.level)}</div></div></div>
        <form id="joinForm" novalidate>
          <div class="field"><label for="jName">Your name</label>
            <input class="input" id="jName" autocomplete="name" placeholder="e.g. Alex Tan"><span class="err">Please enter your name.</span></div>
          <div class="row2">
            <div class="field"><label for="jEmail">Email</label>
              <input class="input" id="jEmail" type="email" autocomplete="email" placeholder="you@example.com"><span class="err">Please enter a valid email.</span></div>
            <div class="field"><label for="jPhone">Mobile <span class="muted">(optional)</span></label>
              <input class="input" id="jPhone" type="tel" placeholder="8123 4567"></div>
          </div>
          <div class="field"><label for="jExp">Your experience with ${esc(c.sport.toLowerCase())}</label>
            <select id="jExp"><option>Totally new</option><option>Played a little</option><option>Played regularly before</option><option>Experienced / competitive</option></select></div>
          <div class="field"><label class="check"><input type="checkbox" id="jSolo" checked> I'm coming on my own — please introduce me to people</label></div>
          <div class="field"><label for="jMsg">Message to the organiser <span class="muted">(optional)</span></label>
            <textarea id="jMsg" placeholder="Anything they should know? Injuries, questions, goals…"></textarea></div>
          <button class="btn btn-primary btn-block" type="submit">${c.trial ? "Request a trial" : c.fee ? "Continue to payment" : "Send request"}</button>
          <p class="muted small" style="text-align:center;margin-top:10px">${c.trial ? "No payment now — the club will confirm your trial first." : c.fee ? "Next: confirm your first month's fee." : "This club is free."}</p>
        </form>
      </div>
    </div>`;

  $("#joinForm").onsubmit = e => {
    e.preventDefault();
    const name = $("#jName").value.trim();
    const email = $("#jEmail").value.trim();
    const okName = name.length > 1;
    const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    $("#jName").closest(".field").classList.toggle("invalid", !okName);
    $("#jEmail").closest(".field").classList.toggle("invalid", !okEmail);
    if (!okName || !okEmail) { (okName ? $("#jEmail") : $("#jName")).focus(); return; }

    const status = c.trial ? "trial" : c.fee ? "pay" : "joined";
    state.memberships[c.id] = { status, date: today(), name, email, exp: $("#jExp").value, solo: $("#jSolo").checked };
    saveState();
    go(status === "pay" ? `#/join/${c.id}/pay` : `#/join/${c.id}/done`);
  };
}

function stepper(at, total) {
  return `<div class="stepper" aria-label="Step ${at} of ${total}">${Array.from({ length: total }, (_, i) => `<div class="${i < at ? "done" : ""}"></div>`).join("")}</div>`;
}

function renderPay(c, m) {
  if (!m) return go(`#/join/${c.id}`);
  if (m.status !== "pay") return go(`#/join/${c.id}/done`); // joined, or still waiting on a trial
  const sp = sportOf(c);
  app.innerHTML = `
    <div class="narrow">
      <a class="back" href="#/club/${c.id}">← Back to club</a>
      ${stepper(2, 3)}
      <div class="panel">
        <div class="demo-label">⚠️ Demo only — no real payment</div>
        <h1>Confirm your membership</h1>
        <div class="mini-club"><div class="tile" style="background:${sp.color}22">${sp.emoji}</div>
          <div><b>${esc(c.name)}</b><div class="muted small">For ${esc(m.name)}</div></div></div>
        <table class="summary">
          <tr><td>First month's membership</td><td>${money(c.fee)}</td></tr>
          <tr><td>ClubFinder booking fee</td><td>S$0</td></tr>
          <tr class="total"><td>Total today</td><td>${money(c.fee)}</td></tr>
        </table>
        <div class="label" style="font-weight:700">Pay with</div>
        <div class="pay-methods" role="radiogroup">
          <label><input type="radio" name="pm" value="PayNow" checked><span><b>📱</b>PayNow</span></label>
          <label><input type="radio" name="pm" value="Card"><span><b>💳</b>Card</span></label>
          <label><input type="radio" name="pm" value="Wallet"><span><b>👛</b>Wallet</span></label>
        </div>
        <div class="callout info" style="margin-bottom:16px"><span class="ico">🔒</span>
          <div class="small">This is a prototype. No card details are asked for and no money is taken. Pressing the button just pretends the payment worked.</div></div>
        <button class="btn btn-primary btn-block" id="payBtn">Pay ${money(c.fee)} (demo)</button>
        <button class="btn btn-ghost btn-block" id="payLater" style="margin-top:10px">Pay later</button>
      </div>
    </div>`;
  $("#payBtn").onclick = () => {
    const b = $("#payBtn");
    b.disabled = true; b.textContent = "Processing (pretend)…";
    setTimeout(() => {
      state.memberships[c.id] = { ...m, status: "joined", method: $("input[name=pm]:checked").value, paidOn: today() };
      saveState();
      go(`#/join/${c.id}/done`);
    }, 900);
  };
  $("#payLater").onclick = () => { toast("Saved — finish payment from My clubs"); go("#/my"); };
}

function renderDone(c, m) {
  if (!m) return go(`#/join/${c.id}`);
  if (m.status === "pay") return go(`#/join/${c.id}/pay`);
  const trial = m.status === "trial";
  const first = c.sessions[0];
  app.innerHTML = `
    <div class="narrow">
      ${stepper(c.trial || !c.fee ? 2 : 3, c.trial || !c.fee ? 2 : 3)}
      <div class="panel success">
        <div class="burst ${trial ? "trial" : ""}">${trial ? "⏳" : "🎉"}</div>
        <h1>${trial ? "Trial requested" : "You're in!"}</h1>
        <p class="muted">${trial
          ? `${esc(c.name)} will get in touch at <b>${esc(m.email)}</b> to book your trial. You won't pay anything until they accept you.`
          : `Welcome to ${esc(c.name)}, ${esc(m.name.split(" ")[0])}. ${c.fee ? `Your first month (${money(c.fee)}) is paid — pretend, of course.` : "This club is free."}`}</p>
        ${trial
          ? `<div class="panel" style="text-align:left;background:var(--bg);box-shadow:none"><b>What happens next</b><ol class="steps" style="margin-top:8px">${c.trial.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>`
          : `<div class="callout good" style="text-align:left"><span class="ico">📅</span><div><b>Your next session:</b> ${first.day}, ${esc(first.time)}<br><span class="small">${esc(first.place)}</span>${m.solo ? `<br><span class="small">We've told the organiser you're coming alone, so someone will say hi. 👋</span>` : ""}</div></div>`}
        <div class="actions">
          <a class="btn btn-dark" href="#/my">See my clubs</a>
          <a class="btn btn-ghost" href="#/">Find more clubs</a>
        </div>
      </div>
    </div>`;
}

/* ================= 4. Start a group ================= */
function renderStart() {
  app.innerHTML = `
    <div class="narrow">
      <div class="panel">
        <h1>Start a group ➕</h1>
        <p class="muted">Can't find your sport, area or time? Start your own. It'll show up on the main page straight away.</p>
        <form id="startForm" novalidate>
          <div class="field"><label for="gName">Group name</label>
            <input class="input" id="gName" maxlength="50" placeholder="e.g. Punggol Sunset Runners"><span class="err">Please give your group a name.</span></div>
          <div class="row2">
            <div class="field"><label for="gSport">Sport</label>
              <select id="gSport">${Object.keys(SPORTS).map(s => `<option>${s}</option>`).join("")}</select></div>
            <div class="field"><label for="gArea">Area</label>
              <select id="gArea">${AREAS.map(a => `<option>${a}</option>`).join("")}</select></div>
          </div>
          <div class="field" id="daysField"><span class="label">Meeting days</span>
            <div class="day-picks">${DAYS.map(d => `<label><input type="checkbox" value="${d}"><span>${d}</span></label>`).join("")}</div>
            <span class="err">Pick at least one day.</span></div>
          <div class="row2">
            <div class="field"><label for="gStart">Starts</label><input class="input" id="gStart" type="time" value="19:00"></div>
            <div class="field"><label for="gEnd">Ends</label><input class="input" id="gEnd" type="time" value="20:30"><span class="err">End time must be after the start.</span></div>
          </div>
          <div class="field"><label for="gPlace">Where you meet</label>
            <input class="input" id="gPlace" maxlength="60" placeholder="e.g. Punggol Waterway Park, main entrance"><span class="err">Please say where you meet.</span></div>
          <div class="row2">
            <div class="field"><label for="gFee">Monthly fee (S$)</label>
              <input class="input" id="gFee" type="number" min="0" max="500" step="1" value="0"><span class="hint">Use 0 for a free group.</span><span class="err">Enter a number from 0 to 500.</span></div>
            <div class="field"><label for="gLevel">Level</label>
              <select id="gLevel">${LEVELS.map(l => `<option ${l === "All levels" ? "selected" : ""}>${l}</option>`).join("")}</select></div>
          </div>
          <div class="field"><label for="gAbout">About your group</label>
            <textarea id="gAbout" maxlength="400" placeholder="What will you do? Who is it for?"></textarea><span class="err">Add a sentence or two about your group.</span></div>
          <div class="field"><label class="check"><input type="checkbox" id="gSolo" checked> People are welcome to come alone</label></div>
          <div class="field"><label class="check"><input type="checkbox" id="gTrial"> New members must do a trial session first</label></div>
          <button class="btn btn-primary btn-block" type="submit">Create group</button>
        </form>
      </div>
    </div>`;

  $("#startForm").onsubmit = e => {
    e.preventDefault();
    const val = id => $(id).value.trim();
    const days = $$("#daysField input:checked").map(i => i.value);
    const fee = Number(val("#gFee"));
    const checks = [
      ["#gName", val("#gName").length > 1],
      ["#daysField", days.length > 0],
      ["#gEnd", !!val("#gStart") && !!val("#gEnd") && val("#gEnd") > val("#gStart")],
      ["#gPlace", val("#gPlace").length > 1],
      ["#gFee", val("#gFee") !== "" && Number.isFinite(fee) && fee >= 0 && fee <= 500],
      ["#gAbout", val("#gAbout").length > 4]
    ];
    let firstBad = null;
    checks.forEach(([sel, ok]) => {
      const f = sel === "#daysField" ? $(sel) : $(sel).closest(".field");
      f.classList.toggle("invalid", !ok);
      if (!ok && !firstBad) firstBad = f;
    });
    if (firstBad) { firstBad.scrollIntoView({ behavior: "smooth", block: "center" }); return; }

    const sport = val("#gSport");
    const time = `${to12h(val("#gStart"))} – ${to12h(val("#gEnd"))}`;
    const about = val("#gAbout");
    const group = {
      id: "my-" + Date.now(), mine: true, promoted: false,
      name: val("#gName"), sport, area: val("#gArea"),
      fee: Math.round(fee), level: val("#gLevel"), members: 1, years: 0,
      tagline: about.length > 60 ? about.slice(0, 57) + "…" : about,
      about,
      sessions: days.map(d => ({ day: d, time, place: val("#gPlace") })),
      coach: "Organiser-led. No coaching qualifications listed yet.",
      trial: $("#gTrial").checked ? ["Come along to one trial session", "Organiser confirms your spot"] : null,
      solo: $("#gSolo").checked,
      soloNote: $("#gSolo").checked ? "The organiser welcomes people coming on their own." : "The organiser hasn't said whether solo newcomers are a good fit."
    };
    state.myGroups.push(group);
    saveState();
    Object.assign(filters, { q: "", sport: "", day: "", area: "", solo: false });
    toast(`🎉 "${group.name}" is live on the main page`);
    go("#/");
  };
}

/* ================= 5. My clubs ================= */
function renderMy() {
  const entries = Object.entries(state.memberships).map(([id, m]) => ({ c: findClub(id), m })).filter(x => x.c);
  const pending = entries.filter(x => x.m.status !== "joined");
  const joined = entries.filter(x => x.m.status === "joined");
  const groups = state.myGroups.slice().reverse();

  const tile = c => `<div class="tile" style="background:${sportOf(c).color}22">${sportOf(c).emoji}</div>`;
  const reqItem = ({ c, m }) => `
    <div class="list-item">
      ${tile(c)}
      <div class="grow"><a href="#/club/${c.id}"><b>${esc(c.name)}</b></a>
        <div class="muted small">${esc(c.sport)} · ${esc(c.area)} · requested ${esc(m.date)}</div>
        ${m.status === "trial" ? `<span class="badge badge-trial">⏳ Trial requested</span>` : `<span class="badge badge-wait">💳 Awaiting payment</span>`}</div>
      <div class="acts">
        ${m.status === "trial"
          ? `<button class="btn btn-lime btn-sm" data-pass="${c.id}" title="Pretend the club accepted you">Demo: trial passed</button>`
          : `<a class="btn btn-primary btn-sm" href="#/join/${c.id}/pay">Finish payment</a>`}
        <button class="btn btn-ghost btn-sm" data-cancel="${c.id}">Cancel</button>
      </div>
    </div>`;
  const joinedItem = ({ c, m }) => `
    <div class="list-item">
      ${tile(c)}
      <div class="grow"><a href="#/club/${c.id}"><b>${esc(c.name)}</b></a>
        <div class="muted small">${esc(c.sport)} · ${clubDays(c).join(", ")} · ${money(c.fee)}${c.fee ? "/month" : ""}</div>
        <span class="badge badge-good">✓ Member since ${esc(m.paidOn || m.date)}</span></div>
      <div class="acts"><a class="btn btn-ghost btn-sm" href="#/club/${c.id}">View</a>
        <button class="btn btn-ghost btn-sm" data-leave="${c.id}">Leave</button></div>
    </div>`;
  const groupItem = c => `
    <div class="list-item">
      ${tile(c)}
      <div class="grow"><a href="#/club/${c.id}"><b>${esc(c.name)}</b></a>
        <div class="muted small">${esc(c.sport)} · ${esc(c.area)} · ${clubDays(c).join(", ")}</div>
        <span class="badge badge-muted">Organiser</span></div>
      <div class="acts"><a class="btn btn-ghost btn-sm" href="#/club/${c.id}">View</a>
        <button class="btn btn-ghost btn-sm" data-delete="${c.id}">Delete</button></div>
    </div>`;
  const none = (emoji, text, link) => `<div class="empty" style="padding:28px"><div class="big" style="font-size:2rem">${emoji}</div><p class="muted">${text}</p>${link}</div>`;

  app.innerHTML = `
    <h1>My clubs</h1>
    <p class="muted">Your join requests, the clubs you're in, and groups you've started.</p>

    <div class="section-head"><h2>Requests <span class="count">${pending.length}</span></h2></div>
    <div class="list">${pending.length ? pending.map(reqItem).join("") : none("📨", "No open requests.", "")}</div>

    <div class="section-head"><h2>Clubs I've joined <span class="count">${joined.length}</span></h2></div>
    <div class="list">${joined.length ? joined.map(joinedItem).join("") : none("🏟️", "You haven't joined a club yet.", `<a class="btn btn-primary" href="#/">Find a club</a>`)}</div>

    <div class="section-head"><h2>Groups I started <span class="count">${groups.length}</span></h2></div>
    <div class="list">${groups.length ? groups.map(groupItem).join("") : none("🌱", "Nothing in your area? Start a group.", `<a class="btn btn-ghost" href="#/start">➕ Start a group</a>`)}</div>
    ${resetLink}`;

  $$("[data-pass]").forEach(b => b.onclick = () => {
    const c = findClub(b.dataset.pass);
    const m = state.memberships[c.id];
    if (c.fee) {
      state.memberships[c.id] = { ...m, status: "pay" };
      saveState();
      toast("🎉 Trial passed! Now confirm your membership");
      go(`#/join/${c.id}/pay`);
    } else {
      state.memberships[c.id] = { ...m, status: "joined", paidOn: today() };
      saveState();
      toast(`🎉 You're now a member of ${c.name}`);
      renderMy();
    }
  });
  $$("[data-cancel]").forEach(b => b.onclick = () => {
    const c = findClub(b.dataset.cancel);
    modal(`<h2>Cancel request?</h2><p class="muted">Your request to join ${esc(c.name)} will be withdrawn.</p>`,
      [{ label: "Keep it" }, { label: "Cancel request", cls: "btn-primary", action: () => { delete state.memberships[c.id]; saveState(); toast("Request cancelled"); renderMy(); } }]);
  });
  $$("[data-leave]").forEach(b => b.onclick = () => {
    const c = findClub(b.dataset.leave);
    modal(`<h2>Leave ${esc(c.name)}?</h2><p class="muted">${c.fee ? "Your monthly fee would stop at the end of this month (pretend)." : "You can always rejoin later."}</p>`,
      [{ label: "Stay" }, { label: "Leave club", cls: "btn-primary", action: () => { delete state.memberships[c.id]; saveState(); toast(`You left ${c.name}`); renderMy(); } }]);
  });
  $$("[data-delete]").forEach(b => b.onclick = () => {
    const c = findClub(b.dataset.delete);
    modal(`<h2>Delete "${esc(c.name)}"?</h2><p class="muted">It will disappear from the main page.</p>`,
      [{ label: "Keep it" }, { label: "Delete group", cls: "btn-primary", action: () => {
        state.myGroups = state.myGroups.filter(g => g.id !== c.id); saveState(); toast("Group deleted"); renderMy();
      } }]);
  });
  wireReset();
}

/* ================= 6. For clubs (dashboard) ================= */
function renderDashboard() {
  const club = findClub(DASHBOARD_SAMPLE.clubId);
  const d = state.dash;
  const sp = sportOf(club);
  const members = [...DASHBOARD_SAMPLE.members, ...d.newMembers];
  const memberCount = club.members + d.newMembers.length;
  const months = DASHBOARD_SAMPLE.monthlyFees.map((m, i, arr) =>
    i === arr.length - 1 ? { ...m, amount: m.amount + d.newMembers.length * club.fee } : m);
  const thisMonth = months[months.length - 1].amount;
  const lastMonth = months[months.length - 2].amount;
  const max = Math.max(...months.map(m => m.amount));
  const unpaid = members.filter(m => !m.paid).length;

  app.innerHTML = `
    <div class="dash-head">
      <div>
        <div class="muted small">Club dashboard · sample data</div>
        <h1 style="margin:0">${sp.emoji} ${esc(club.name)}</h1>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${d.promoted ? `<span class="badge badge-promo" style="font-size:.8rem;padding:6px 12px">⚡ Promoted</span>` : ""}
        <a class="btn btn-ghost btn-sm" href="#/club/${club.id}">View public profile</a>
      </div>
    </div>

    <div class="stats">
      <div class="stat"><div class="label">Members</div><div class="value">${memberCount}</div><div class="delta">▲ ${3 + d.newMembers.length} this month</div></div>
      <div class="stat"><div class="label">Join requests</div><div class="value">${d.requests.length}</div><div class="delta" style="color:var(--muted)">waiting for you</div></div>
      <div class="stat"><div class="label">Fees collected (Dec)</div><div class="value">S$${thisMonth.toLocaleString("en-SG")}</div><div class="delta">▲ ${Math.round((thisMonth / lastMonth - 1) * 100)}% vs Nov</div></div>
      <div class="stat"><div class="label">Profile views (30 days)</div><div class="value">${d.promoted ? "3,480" : "1,240"}</div><div class="delta">${d.promoted ? "▲ boosted by promotion" : "▲ 12% vs last month"}</div></div>
    </div>

    <div class="dash-grid">
      <div>
        <div class="panel">
          <h2>Join requests</h2>
          ${d.requests.length ? d.requests.map(r => `
            <div class="req">
              <div class="avatar" style="background:${avatarColor(r.name)}">${initials(r.name)}</div>
              <div style="flex:1">
                <b>${esc(r.name)}</b> <span class="muted small">· ${esc(r.when)}</span>
                <div class="small">"${esc(r.note)}"</div>
                <div class="acts">
                  <button class="btn btn-primary btn-sm" data-accept="${r.id}">Accept</button>
                  <button class="btn btn-ghost btn-sm" data-decline="${r.id}">Decline</button>
                </div>
              </div>
            </div>`).join("") : `<div class="callout good"><span class="ico">🎉</span><div>All caught up — no requests waiting.</div></div>`}
        </div>

        <div class="panel">
          <h2>Fees collected</h2>
          <p class="muted small" style="margin-top:-4px">Monthly membership fees, last 6 months (S$). Hover a bar for the exact amount.</p>
          <div class="chart" role="img" aria-label="Fees collected: ${months.map(m => `${m.month} S$${m.amount}`).join(", ")}">
            ${months.map(m => `<div class="bar-wrap" tabindex="0"><div class="bar" style="height:${(m.amount / max * 100).toFixed(1)}%"></div><span class="bar-tip">${m.month}: S$${m.amount.toLocaleString("en-SG")}</span></div>`).join("")}
          </div>
          <div class="chart-labels">${months.map(m => `<span>${m.month}</span>`).join("")}</div>
        </div>
      </div>

      <div>
        <div class="promo-card">
          ${d.promoted ? `
            <div class="badge badge-promo">⚡ Promotion active</div>
            <h2 style="margin-top:10px">Your club is promoted</h2>
            <p style="color:rgba(255,255,255,.85)">It now shows first on the main page with a "Promoted" label. Billed S$30/month (pretend).</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <a class="btn btn-lime btn-sm" href="#/">See it on the main page</a>
              <button class="btn btn-ghost btn-sm" style="color:#fff;border-color:rgba(255,255,255,.4)" id="stopPromo">Stop promotion</button>
            </div>` : `
            <h2>Get found faster</h2>
            <div class="price">S$30<span style="font-size:1rem;color:#fff;font-weight:600"> / month</span></div>
            <ul>
              <li>Show at the top of the main page</li>
              <li>A bright "Promoted" label on your card</li>
              <li>Cancel anytime</li>
            </ul>
            <button class="btn btn-lime btn-block" id="promoBtn">⚡ Promote my club</button>`}
        </div>

        <div class="panel">
          <h2>Members <span class="muted small" style="font-weight:500">· showing ${members.length} of ${memberCount}</span></h2>
          ${unpaid ? `<p class="small muted">${unpaid} member${unpaid === 1 ? " hasn't" : "s haven't"} paid this month.</p>` : ""}
          <table class="table">
            <thead><tr><th>Name</th><th>Since</th><th>Dec fee</th></tr></thead>
            <tbody>
              ${members.slice().reverse().map(m => `<tr>
                <td>${esc(m.name)}</td><td class="muted">${esc(m.since)}</td>
                <td>${m.paid ? `<span class="badge badge-good">Paid</span>`
                  : d.reminded.includes(m.name) ? `<span class="badge badge-muted">Reminded</span>`
                  : `<button class="btn btn-ghost btn-sm" data-remind="${esc(m.name)}">Remind</button>`}</td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    ${resetLink}`;

  $$("[data-accept]").forEach(b => b.onclick = () => {
    const r = d.requests.find(x => x.id === b.dataset.accept);
    d.requests = d.requests.filter(x => x !== r);
    d.newMembers.push({ name: r.name, since: "Dec 2026", paid: true });
    saveState(); toast(`✓ ${r.name} accepted`); renderDashboard();
  });
  $$("[data-decline]").forEach(b => b.onclick = () => {
    const r = d.requests.find(x => x.id === b.dataset.decline);
    modal(`<h2>Decline ${esc(r.name)}?</h2><p class="muted">They'll get a polite message saying the club is full right now.</p>`,
      [{ label: "Back" }, { label: "Decline", cls: "btn-primary", action: () => {
        d.requests = d.requests.filter(x => x !== r); saveState(); toast("Request declined"); renderDashboard();
      } }]);
  });
  $$("[data-remind]").forEach(b => b.onclick = () => {
    d.reminded.push(b.dataset.remind); saveState(); toast(`Payment reminder sent to ${b.dataset.remind} (pretend)`); renderDashboard();
  });
  const promoBtn = $("#promoBtn");
  if (promoBtn) promoBtn.onclick = () => modal(`
      <div class="demo-label">⚠️ Demo only</div>
      <h2>Promote ${esc(club.name)}?</h2>
      <p class="muted">S$30 a month, cancel anytime. In this prototype no payment is taken and no card details are needed.</p>`,
    [{ label: "Not now" }, { label: "Promote for S$30/month", cls: "btn-primary", action: () => {
      d.promoted = true; saveState(); toast("⚡ Your club is now promoted"); renderDashboard();
    } }]);
  const stop = $("#stopPromo");
  if (stop) stop.onclick = () => { d.promoted = false; saveState(); toast("Promotion stopped"); renderDashboard(); };
  wireReset();
}

/* ================= Start ================= */
updateBadge();
router();
