/*
  app.js — makes ACCA clickable.

  How it works, in short:
  - The part of the web address after "#" decides which screen to show
    (for example  index.html#/club/dink-drive ). This works without a server.
  - What you do (joining, saving, groups you start, organiser decisions) is saved in
    your browser's own storage (localStorage), so it survives a refresh. Nothing is sent anywhere.
*/

/* ================= Saved state ================= */
const STORE_KEY = "acca-demo-v3";

function freshState() {
  return {
    memberships: {},  // clubId -> { status, name, email, date, ... }
                      // status: "pay" | "waiting" | "trial" | "trialBooked" | "joined" | "declined"
    saved: [],        // hearted club ids
    myGroups: [],     // groups the user started
    promoted: {},     // clubId -> true (promoted from "Run a club")
    org: {}           // clubId -> organiser decisions { decisions, paid, reminded }
  };
}
let state = loadState();
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && s.memberships) return Object.assign(freshState(), s);
  } catch (e) { /* storage blocked: start fresh */ }
  return freshState();
}
function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  updateBadges();
}

// Discover's search and filters (kept while you move between screens)
const filters = { q: "", sport: "", days: [], area: "", price: "", level: "", solo: false };
function resetFilters() { Object.assign(filters, { q: "", sport: "", days: [], area: "", price: "", level: "", solo: false }); }

/* ================= Small helpers ================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const app = $("#app");
const scroller = $("#scroll");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function money(n) { return "S$" + Number(n).toLocaleString("en-SG", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
function round2(n) { return Math.round(n * 100) / 100; }
function feeHTML(fee) { return fee === 0 ? `<span class="fee">Free</span>` : `<span class="fee">${money(fee)}<small>/mo</small></span>`; }
function sportOf(c) { return SPORTS[c.sport] || SPORTS.Other; }
function sportLabel(c) { return c.sport === "Other" && c.customSport ? c.customSport : c.sport; }
function clubDays(c) { return DAYS.filter(d => c.sessions.some(s => s.day === d)); }
function firstName(name) { return String(name).split(" ")[0]; }
function initials(name) { return name.replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase(); }
const AV_COLORS = Object.values(SPORTS).map(s => s.soft);
function avatarColor(name) { const r = seededRandom(name); return AV_COLORS[Math.floor(r() * AV_COLORS.length)]; }
function avatar(name, cls = "") { return `<span class="av ${cls}" style="background:${avatarColor(name)}" aria-hidden="true">${initials(name)}</span>`; }
function plural(n, word) { return `${n} ${word}${n === 1 ? "" : "s"}`; }
function icon(svg, size, color = "currentColor") { return svg.replace("<svg", `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`); }

const ICONS = {
  search: `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>`,
  sliders: `<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>`,
  heart: `<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>`,
  back: `<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>`,
  share: `<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>`,
  shield: `<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>`,
  medal: `<svg viewBox="0 0 24 24"><circle cx="12" cy="15" r="5"/><path d="M8.5 11L6 3h4l2 5 2-5h4l-2.5 8"/></svg>`,
  clock: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>`,
  party: `<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>`
};

/* ================= Time (Singapore) ================= */
// For testing you can set window.ACCA_NOW to a date; normally it's "now".
function now() { return window.ACCA_NOW ? new Date(window.ACCA_NOW) : new Date(); }
function sgParts(date) {
  const parts = {};
  new Intl.DateTimeFormat("en-GB", { timeZone: SETTINGS.timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(date).forEach(p => { if (p.type !== "literal") parts[p.type] = Number(p.value); });
  return parts; // { year, month, day, hour, minute }
}
function to12h(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
function timeRange(s) { return `${to12h(s.start)} – ${to12h(s.end)}`; }
function toMin(hhmm) { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; }
// The next session that hasn't started yet, worked out in Singapore time.
function nextSession(c) {
  const p = sgParts(now());
  const nowMin = p.hour * 60 + p.minute;
  for (let off = 0; off <= 7; off++) {
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day + off));
    const dayName = DAYS[(d.getUTCDay() + 6) % 7];
    const todays = c.sessions.filter(s => s.day === dayName).sort((a, b) => toMin(a.start) - toMin(b.start));
    for (const s of todays) {
      if (off === 0 && toMin(s.start) <= nowMin) continue; // already started or over
      return { session: s, label: `${dayName} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${to12h(s.start)}` };
    }
  }
  return null;
}
function thisMonth() { const p = sgParts(now()); return `${MONTHS[p.month - 1]} ${p.year}`; }
function todayLabel() { const p = sgParts(now()); return `${p.day} ${MONTHS[p.month - 1]}`; }

/* ================= Clubs, members, requests ================= */
function allClubs() {
  const withPromo = c => state.promoted[c.id] ? { ...c, promoted: true } : c;
  return [...state.myGroups.slice().reverse().map(withPromo), ...CLUBS.map(withPromo)];
}
function findClub(id) { return allClubs().find(c => c.id === id); }
function org(id) { return state.org[id] || (state.org[id] = { decisions: {}, paid: {}, reminded: {} }); }

// Sample join requests for a club (always the same for a club).
function sampleRequests(c) {
  if (c.mine) return c.sampleRequests || [];
  if (c.type === "open") return [];
  const r = seededRandom(c.id + "-req");
  const pool = SAMPLE_REQUESTERS.slice();
  const whens = ["2 hours ago", "Yesterday", "2 days ago", "3 days ago"];
  const n = 2 + Math.floor(r() * 2);
  return Array.from({ length: n }, (_, i) => ({
    id: `${c.id}-r${i}`,
    name: pool.splice(Math.floor(r() * pool.length), 1)[0],
    note: SAMPLE_NOTES[Math.floor(r() * SAMPLE_NOTES.length)],
    when: whens[i]
  }));
}

// Everyone in the club right now. Fees only count members marked "paid".
function memberList(c) {
  const o = org(c.id);
  let list;
  if (c.mine) {
    list = [{ key: "you-organiser", name: "You", since: c.createdOn || thisMonth(), role: "organiser", paid: true }];
  } else {
    const r = seededRandom(c.id);
    const pool = SAMPLE_NAMES.slice();
    list = [];
    const howMany = Math.min(c.members, pool.length);
    for (let i = 0; i < howMany; i++) {
      const name = pool.splice(Math.floor(r() * pool.length), 1)[0];
      const since = `${MONTHS[Math.floor(r() * 12)]} ${2026 - Math.floor(r() * Math.min(c.years, 4))}`;
      const paidBase = c.fee === 0 || r() > 0.15;
      list.push({ key: name, name, since, paid: paidBase || !!o.paid[name] });
    }
  }
  sampleRequests(c).forEach(q => {
    if (o.decisions[q.id] === "accepted") list.push({ key: q.name, name: q.name, since: thisMonth(), paid: c.fee === 0 || !!o.paid[q.name], isNew: true });
  });
  const m = state.memberships[c.id];
  if (m && m.status === "joined") list.push({ key: "you", name: m.name || "You", since: m.joinedMonth || thisMonth(), paid: true, isYou: true, isNew: true });
  return list;
}

function feeSummary(c) {
  const payers = memberList(c).filter(m => m.role !== "organiser");
  const paid = payers.filter(m => m.paid).length;
  const unpaid = payers.length - paid;
  const collected = paid * c.fee;
  const platform = round2(collected * SETTINGS.platformFeeRate);
  return { paid, unpaid, collected, unpaidAmount: unpaid * c.fee, platform, receives: round2(collected - platform) };
}

// Open requests the organiser still has to deal with (sample people + you)
function openRequests(c) {
  const o = org(c.id);
  const list = sampleRequests(c)
    .filter(q => !o.decisions[q.id] || o.decisions[q.id] === "trialBooked")
    .map(q => ({ ...q, stage: o.decisions[q.id] === "trialBooked" ? "booked" : "new" }));
  const m = state.memberships[c.id];
  if (m && ["waiting", "trial", "trialBooked"].includes(m.status)) {
    list.unshift({ id: "you", name: m.name, note: m.note || (m.solo ? "Coming solo!" : "Keen to join."), when: m.date, isYou: true, stage: m.status === "trialBooked" ? "booked" : "new" });
  }
  return list;
}

function updateBadges() {
  const waiting = Object.values(state.memberships).filter(m => m.status !== "joined" && m.status !== "declined").length;
  const b = $("#myBadge"); b.textContent = waiting; b.hidden = waiting === 0;
  const pending = state.myGroups.reduce((n, g) => n + openRequests(g).length, 0);
  const rb = $("#runBadge"); rb.textContent = pending; rb.hidden = pending === 0;
}

/* ================= Pictures ================= */
// A stock photo with the sport drawing underneath (shown if the photo can't load).
function artBox(c, cls, w, h, inner = "") {
  const id = c.photo || SPORT_PHOTOS[c.sport] || SPORT_PHOTOS.Other;
  return `<div class="art-box ${cls}">${sportArt(c.sport, c.id)}
    <img class="photo" src="${photoUrl(id, w, h)}" alt="" loading="lazy" onerror="this.remove()">${inner}</div>`;
}

/* ================= Toast, sheets, celebration ================= */
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.toggle("up", !!$("#bottomBar").innerHTML);
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}
function openSheet(html, onReady) {
  const w = $("#sheet");
  w.innerHTML = `<div class="sheet-backdrop" data-close></div>
    <div class="sheet" role="dialog" aria-modal="true"><div class="sheet-handle"></div>${html}</div>`;
  w.hidden = false;
  $$("[data-close]", w).forEach(el => el.addEventListener("click", closeSheet));
  if (onReady) onReady($(".sheet", w));
  const first = $(".sheet button, .sheet input, .sheet select", w);
  if (first) first.focus({ preventScroll: true });
}
function closeSheet() { const w = $("#sheet"); w.hidden = true; w.innerHTML = ""; }
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#sheet").hidden) closeSheet(); });
function confirmSheet(title, text, yesLabel, onYes) {
  openSheet(`<h2>${esc(title)}</h2><p class="lead">${esc(text)}</p>
    <div class="sheet-actions"><button class="btn btn-ghost press" data-close>Never mind</button><button class="btn btn-main press" id="yes">${esc(yesLabel)}</button></div>`,
  s => { $("#yes", s).onclick = () => { closeSheet(); onYes(); }; });
}
function celebrate() {
  const box = $("#confetti");
  const colors = ["var(--main)", "var(--ink)", "#F2C14E", "#6FAE84", "#7FA7C9", "#E9A3B8"];
  box.innerHTML = Array.from({ length: 46 }, () => {
    const left = Math.random() * 100, dx = (Math.random() - .5) * 120, rot = (Math.random() - .5) * 720, delay = Math.random() * .35;
    return `<i style="left:${left}%;background:${colors[Math.floor(Math.random() * colors.length)]};--dx:${dx}px;--rot:${rot}deg;animation-delay:${delay}s"></i>`;
  }).join("");
  setTimeout(() => { box.innerHTML = ""; }, 2300);
}

/* ================= Screen switching ================= */
let navCount = 0; // how many screens you've moved through (for the back button)
function router() {
  const [page, id, step] = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  closeSheet();
  $("#bottomBar").innerHTML = "";
  app.className = "";
  app.dataset.page = ["club", "join", "my", "start", "run"].includes(page) ? page : "discover"; // lets the laptop layout size each page
  const tab = { club: "discover", join: "discover", my: "my", start: "start", run: "run" }[page] || "discover";
  $$(".tabbar a").forEach(a => a.classList.toggle("active", a.dataset.tab === tab));

  if (page === "club") renderClub(id);
  else if (page === "join") renderJoin(id, step);
  else if (page === "my") renderMy();
  else if (page === "start") renderStart(id);
  else if (page === "run") renderRun(id);
  else renderDiscover();
  scroller.scrollTop = 0;
}
window.addEventListener("hashchange", () => { navCount++; router(); });
function go(hash) { if (location.hash === hash) router(); else location.hash = hash; }

function notFound() {
  app.innerHTML = `<div class="empty" style="margin-top:40px"><h2>Can't find that club</h2><p>It may have been removed.</p>
    <a class="btn btn-main press" href="#/">Back to Discover</a></div>`;
}
const resetNote = `<p class="reset-note">Demo only. Nothing leaves your device. <button class="link" data-reset>Reset demo</button></p>`;
function wireReset() {
  const b = $("[data-reset]", app);
  if (b) b.onclick = () => confirmSheet("Reset the demo?", "This clears your requests, saved clubs, groups and organiser changes.", "Reset", () => {
    state = freshState(); saveState(); resetFilters(); toast("Demo reset"); go("#/");
  });
}

/* ================= 1. Discover ================= */
const STOP_WORDS = ["club", "clubs", "group", "groups", "in", "at", "near", "on", "the", "a", "and", "sg", "singapore", "for"];
const DAY_WORDS = {
  weekend: ["Sat", "Sun"], weekends: ["Sat", "Sun"], weekday: ["Mon", "Tue", "Wed", "Thu", "Fri"], weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  mon: ["Mon"], monday: ["Mon"], tue: ["Tue"], tues: ["Tue"], tuesday: ["Tue"], wed: ["Wed"], wednesday: ["Wed"],
  thu: ["Thu"], thur: ["Thu"], thurs: ["Thu"], thursday: ["Thu"], fri: ["Fri"], friday: ["Fri"],
  sat: ["Sat"], saturday: ["Sat"], sun: ["Sun"], sunday: ["Sun"]
};
// Search looks at the club name, sport and area only (not the description).
// Each word must match the start of a word, so "run" finds Running clubs but not "brunch".
// "weekend", "weekday" and day names match the days a club meets.
function searchMatch(c, q) {
  const words = q.toLowerCase().split(/[^a-z0-9&]+/).filter(w => w && !STOP_WORDS.includes(w));
  const haystack = `${c.name} ${sportLabel(c)} ${c.sport} ${c.area}`.toLowerCase().split(/[^a-z0-9&]+/).filter(Boolean);
  return words.every(w => {
    if (DAY_WORDS[w]) return clubDays(c).some(d => DAY_WORDS[w].includes(d));
    return haystack.some(h => h.startsWith(w));
  });
}
function matches(c, f = filters) {
  if (f.q.trim() && !searchMatch(c, f.q)) return false;
  if (f.sport && c.sport !== f.sport) return false;
  if (f.days.length && !clubDays(c).some(d => f.days.includes(d))) return false;
  if (f.area && c.area !== f.area) return false;
  if (f.price && !PRICES.find(p => p.id === f.price).test(c.fee)) return false;
  if (f.level && c.level !== f.level) return false;
  if (f.solo && !c.solo) return false;
  return true;
}
function sheetFilterCount() { return [filters.area, filters.price, filters.level, filters.solo].filter(Boolean).length; }
function anyFilter() { return !!(filters.q.trim() || filters.sport || filters.days.length || sheetFilterCount()); }
function sortClubs(list) { const rank = c => c.promoted ? 0 : c.mine ? 1 : 2; return list.slice().sort((a, b) => rank(a) - rank(b)); }

function renderDiscover() {
  const clubs = allClubs();
  const sports = Object.keys(SPORTS).filter(s => clubs.some(c => c.sport === s));
  app.innerHTML = `
    <div class="topline"><span class="wordmark">ACCA</span><span class="hello">Singapore</span></div>
    <h1 class="page-title">Find your people</h1>
    <div class="search-row">
      <label class="search">${ICONS.search}
        <input id="q" type="search" enterkeyhint="search" placeholder="Sport, club or area" aria-label="Search clubs" value="${esc(filters.q)}" autocomplete="off">
        <button class="search-clear" id="qClear" aria-label="Clear search" ${filters.q ? "" : "hidden"}>✕</button>
      </label>
      <button class="icon-btn" id="filterBtn" aria-label="More filters">${ICONS.sliders}<span class="count" id="filterCount" hidden></span></button>
    </div>
    <div class="sport-row" role="group" aria-label="Sport">
      <button class="sport-pill all ${filters.sport ? "" : "on"}" data-sport="">All</button>
      ${sports.map(s => `<button class="sport-pill ${filters.sport === s ? "on" : ""}" data-sport="${esc(s)}" style="background:${SPORTS[s].soft}"><span class="dot" style="background:${SPORTS[s].color}"></span>${esc(s)}</button>`).join("")}
    </div>
    <div class="day-row" role="group" aria-label="Days">
      ${DAYS.map(d => `<button class="day-btn ${filters.days.includes(d) ? "on" : ""}" data-day="${d}" aria-pressed="${filters.days.includes(d)}">${d}</button>`).join("")}
    </div>
    <div class="results-line"><b id="count"></b><button class="link" id="clearAll">Clear all</button></div>
    <div id="results"></div>`;

  const q = $("#q");
  q.addEventListener("input", () => { filters.q = q.value; $("#qClear").hidden = !q.value; drawResults(); });
  q.addEventListener("keydown", e => { if (e.key === "Enter") q.blur(); });
  $("#qClear").onclick = e => { e.preventDefault(); filters.q = ""; q.value = ""; $("#qClear").hidden = true; drawResults(); q.focus(); };
  $$(".sport-pill").forEach(b => b.onclick = () => {
    filters.sport = b.dataset.sport;
    $$(".sport-pill").forEach(x => x.classList.toggle("on", x === b));
    drawResults();
  });
  $$(".day-btn").forEach(b => b.onclick = () => {
    const d = b.dataset.day;
    filters.days = filters.days.includes(d) ? filters.days.filter(x => x !== d) : [...filters.days, d];
    b.classList.toggle("on"); b.setAttribute("aria-pressed", filters.days.includes(d));
    drawResults();
  });
  $("#filterBtn").onclick = openFilters;
  $("#clearAll").onclick = () => { resetFilters(); renderDiscover(); };
  drawResults();
}

function drawResults() {
  const list = sortClubs(allClubs().filter(c => matches(c)));
  $("#count").textContent = plural(list.length, "club");
  $("#clearAll").hidden = !anyFilter();
  const n = sheetFilterCount();
  $("#filterCount").textContent = n; $("#filterCount").hidden = !n;
  $("#filterBtn").classList.toggle("on", n > 0);
  $("#results").innerHTML = list.length
    ? `<div class="cards">${list.map(cardHTML).join("")}</div>`
    : `<div class="empty"><h2>Nothing here yet</h2><p>Try fewer filters, or start the group you're looking for.</p>
       <a class="btn btn-main press" href="#/start">Start a group</a></div>`;
  wireHearts($("#results"));
}

const STATUS = {
  joined:      { label: "You're in",                cls: "good" },
  pay:         { label: "Accepted · pay to finish", cls: "main" },
  waiting:     { label: "Waiting for approval",     cls: "wait" },
  trial:       { label: "Trial requested",          cls: "wait" },
  trialBooked: { label: "Trial booked",             cls: "wait" },
  declined:    { label: "Not this time",            cls: "muted" }
};

function cardHTML(c) {
  const m = state.memberships[c.id];
  // At most two labels on the picture: Promoted, then your status (or Verified).
  const labels = [];
  if (c.promoted) labels.push(`<span class="label label-promo">Promoted</span>`);
  if (c.mine) labels.push(`<span class="label">Your group</span>`);
  else if (m && m.status !== "declined") labels.push(m.status === "joined" ? `<span class="label label-good">${ICONS.check} You're in</span>` : `<span class="label label-wait">${STATUS[m.status].label}</span>`);
  else if (c.verified) labels.push(`<span class="label">${ICONS.check} Verified</span>`);
  const members = memberList(c);
  const faces = members.slice(0, 3).map(x => avatar(x.name)).join("");
  const peopleLine = c.mine && members.length < 3 ? `<b>Brand new group</b> · be one of the first`
    : c.solo ? `<b>${c.soloThisMonth} people</b> came solo this month` : `<b>${members.length} members</b> · best with a friend`;
  const art = artBox(c, "card-art", 720, 320, `
    <div class="card-labels">${labels.slice(0, 2).join("")}</div>
    <button class="heart ${state.saved.includes(c.id) ? "on" : ""}" data-heart="${esc(c.id)}" aria-label="Save ${esc(c.name)}" aria-pressed="${state.saved.includes(c.id)}">${ICONS.heart}</button>`);
  return `
    <a class="club-card" href="#/club/${encodeURIComponent(c.id)}">
      ${art}
      <div class="card-body">
        <div class="card-title"><h3>${esc(c.name)}</h3>${feeHTML(c.fee)}</div>
        <div class="card-meta">${esc(sportLabel(c))} · ${esc(c.area)} · ${esc(c.level)}</div>
        ${dayCircles(c)}
        <div class="people"><span class="avatars">${faces}</span><span>${peopleLine}</span></div>
      </div>
    </a>`;
}
function dayCircles(c) {
  const on = clubDays(c);
  return `<div class="days" aria-label="Meets ${on.join(", ")}">${DAYS.map(d => `<span class="${on.includes(d) ? "on" : ""}">${d[0]}</span>`).join("")}</div>`;
}

function toggleSave(id) {
  const on = !state.saved.includes(id);
  state.saved = on ? [...state.saved, id] : state.saved.filter(x => x !== id);
  saveState();
  toast(on ? "Saved to My clubs" : "Removed from saved");
  return on;
}
function wireHearts(root) {
  $$("[data-heart]", root).forEach(b => b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    const on = toggleSave(b.dataset.heart);
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
    b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
  });
}

function openFilters() {
  const draft = { ...filters };
  const areas = Array.from(new Set([...AREAS, ...allClubs().map(c => c.area)])).sort();
  const chipSet = (key, options) => options.map(o => `<button class="chip" data-key="${key}" data-val="${esc(o.id)}">${esc(o.label)}</button>`).join("");
  openSheet(`
    <h2>Filters</h2>
    <div class="sheet-section"><div class="sheet-label">Area</div>
      <select class="input" id="fArea"><option value="">Anywhere in Singapore</option>${areas.map(a => `<option ${draft.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></div>
    <div class="sheet-section"><div class="sheet-label">Price per month</div>
      <div class="chips">${chipSet("price", [{ id: "", label: "Any" }, ...PRICES])}</div></div>
    <div class="sheet-section"><div class="sheet-label">Level</div>
      <div class="chips">${chipSet("level", [{ id: "", label: "Any" }, ...LEVELS.map(l => ({ id: l, label: l }))])}</div></div>
    <div class="sheet-section">
      <label class="switch-row"><span><b>Fine to come alone</b><small>Come solo, it's fine. These clubs look after newcomers.</small></span>
        <span class="switch"><input type="checkbox" id="fSolo" ${draft.solo ? "checked" : ""}><span></span></span></label></div>
    <div class="sheet-actions">
      <button class="btn btn-ghost press" id="fReset">Reset</button>
      <button class="btn btn-main press" id="fApply"></button>
    </div>`, sheet => {
    const refresh = () => {
      const n = allClubs().filter(c => matches(c, draft)).length;
      $("#fApply", sheet).textContent = n ? `Show ${plural(n, "club")}` : "No clubs match";
      $$(".chip", sheet).forEach(ch => ch.classList.toggle("on", draft[ch.dataset.key] === ch.dataset.val));
    };
    $$(".chip", sheet).forEach(ch => ch.onclick = () => { draft[ch.dataset.key] = ch.dataset.val; refresh(); });
    $("#fArea", sheet).onchange = e => { draft.area = e.target.value; refresh(); };
    $("#fSolo", sheet).onchange = e => { draft.solo = e.target.checked; refresh(); };
    $("#fReset", sheet).onclick = () => {
      Object.assign(draft, { area: "", price: "", level: "", solo: false });
      $("#fArea", sheet).value = ""; $("#fSolo", sheet).checked = false; refresh();
    };
    $("#fApply", sheet).onclick = () => {
      Object.assign(filters, { area: draft.area, price: draft.price, level: draft.level, solo: draft.solo });
      closeSheet(); drawResults();
    };
    refresh();
  });
}

/* ================= 2. Club page ================= */
const VIBES = [{ max: 34, name: "Casual", note: "Relaxed and social. Nobody's keeping score." },
  { max: 67, name: "Structured", note: "Proper sessions with drills, but still friendly." },
  { max: 101, name: "Competitive", note: "Serious training. Expect to be pushed." }];
function vibeOf(c) { return VIBES.find(v => c.vibe < v.max); }

// The joining steps for a club, marked done / now depending on where you are.
function joinSteps(c, m) {
  const st = m ? m.status : null;
  const accepted = ["pay", "joined"].includes(st);
  let steps;
  if (c.type === "open") {
    steps = [["Tap \"Join now\"", !!st]];
    if (c.fee) steps.push([`Pay the first month (${money(c.fee)})`, st === "joined"]);
    steps.push(["You're in. Come to the next session", st === "joined"]);
  } else if (c.type === "approval") {
    steps = [["Send a short request", !!st], [`${firstName(c.organiser.name)} reviews it, usually within 2 days`, accepted]];
    if (c.fee) steps.push([`Once accepted, pay the first month (${money(c.fee)})`, st === "joined"]);
    steps.push(["You're in", st === "joined"]);
  } else {
    const t = c.trialSteps || ["Come to one trial session", "Organiser confirms your spot"];
    steps = [["Request a trial", !!st], ...t.map(s => [s, accepted])];
    if (c.fee) steps.push([`Once accepted, pay the first month (${money(c.fee)})`, st === "joined"]);
    steps.push(["You're in", st === "joined"]);
  }
  if (st === "declined") return steps.map(s => `<li>${esc(s[0])}</li>`).join("");
  const nowIdx = steps.findIndex(s => !s[1]);
  return steps.map((s, i) => `<li class="${s[1] ? "done" : st && i === nowIdx ? "now" : ""}">${esc(s[0])}</li>`).join("");
}

function joinButton(c) {
  const m = state.memberships[c.id];
  const id = encodeURIComponent(c.id);
  if (c.mine) return `<a class="btn btn-ink press" href="#/run/${id}">Manage your group</a>`;
  if (!m || m.status === "declined") return `<a class="btn btn-main press" href="#/join/${id}">${JOIN_TYPES[c.type].button}</a>`;
  if (m.status === "pay") return `<a class="btn btn-main press" href="#/join/${id}/pay">Finish payment</a>`;
  if (m.status === "joined") return `<a class="btn btn-good press" href="#/my">${ICONS.check} You're in</a>`;
  if (m.status === "trialBooked") return `<span class="btn btn-wait">Trial booked · ${esc(m.trialDate || "")}</span>`;
  return `<span class="btn btn-wait">${STATUS[m.status].label}</span>`;
}

function renderClub(id) {
  const c = findClub(id);
  if (!c) return notFound();
  const m = state.memberships[c.id];
  const next = nextSession(c);
  const members = memberList(c);
  const vibe = vibeOf(c);
  const saved = state.saved.includes(c.id);
  app.className = "flush has-bar";

  const badges = [];
  if (c.promoted) badges.push(`<span class="badge-btn" style="background:var(--ink);color:#fff;box-shadow:none">Promoted</span>`);
  if (c.verified) badges.push(`<button class="badge-btn verified" data-info="verified">${ICONS.shield} Verified club <span class="i">i</span></button>`);
  if (c.certifiedCoach) badges.push(`<button class="badge-btn coach" data-info="coach">${ICONS.medal} Certified coach <span class="i">i</span></button>`);
  badges.push(`<button class="badge-btn" data-info="type">${JOIN_TYPES[c.type].label} <span class="i">i</span></button>`);

  const soloBox = c.solo
    ? `<div class="solo-box"><span class="avatars">${members.slice(3, 6).map(x => avatar(x.name)).join("")}</span>
        <div><b>Come solo, it's fine</b><span>${c.mine ? "The organiser welcomes people coming on their own." : `${c.soloThisMonth} people came solo this month. Someone will say hi.`}</span></div></div>`
    : `<div class="solo-box meh"><div><b>Best with a friend</b><span>Most people come with a mate or already know the sport.</span></div></div>`;

  // If the organiser is also a coach, show them once.
  const orgCoach = (c.coaches || []).find(k => k.name === c.organiser.name);
  const people = [`<div class="person-row">${avatar(c.organiser.name, "av-lg")}<div><div class="name">${esc(c.organiser.name)}</div><div class="role">Organiser${orgCoach ? ` · ${esc(orgCoach.role)}` : ""}${c.mine ? "" : ` · ${c.years} year${c.years === 1 ? "" : "s"} running`}</div>${orgCoach && orgCoach.cert ? `<div class="cert">${icon(ICONS.medal, 14)} ${esc(orgCoach.cert)}</div>` : ""}<p>"${esc(c.organiser.intro)}"</p></div></div>`]
    .concat((c.coaches || []).filter(k => k.name !== c.organiser.name).map(k =>
      `<div class="person-row">${avatar(k.name, "av-lg")}<div><div class="name">${esc(k.name)}</div><div class="role">${esc(k.role)}</div>${k.cert ? `<div class="cert">${icon(ICONS.medal, 14)} ${esc(k.cert)}</div>` : `<p class="muted">No coaching certificate listed.</p>`}</div></div>`));

  const firstPay = { open: "When you join", approval: "After you're accepted", trial: "After your trial, once accepted" }[c.type];

  app.innerHTML = `
    ${artBox(c, "hero-art", 900, 640, `
      <div class="hero-btns">
        <button class="round-btn" id="backBtn" aria-label="Back">${ICONS.back}</button>
        <div class="hero-right">
          <button class="round-btn" id="shareTop" aria-label="Share with a friend">${ICONS.share}</button>
          <button class="round-btn heart-btn ${saved ? "on" : ""}" id="saveBtn" aria-label="Save" aria-pressed="${saved}">${ICONS.heart}</button>
        </div>
      </div>`)}
    <div class="club-layout"><div class="club-main">
    <div class="club-head">
      <h1>${esc(c.name)}</h1>
      <div class="sub">${esc(sportLabel(c))} · ${esc(c.area)} · ${c.fee ? money(c.fee) + "/month" : "Free"}</div>
      <div class="badges">${badges.join("")}</div>
    </div>

    <div class="facts">
      <div class="fact"><div class="k">Level</div><div class="v">${esc(c.level)}</div></div>
      <div class="fact"><div class="k">Next session</div><div class="v">${next ? esc(next.label) : "No sessions"}</div></div>
      <div class="fact"><div class="k">Members</div><div class="v">${members.length}${c.mine ? " so far" : ""}</div></div>
    </div>

    <div class="section"><h2>Weekly sessions</h2>
      <div class="panel">${c.sessions.slice().sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day)).map(s => `
        <div class="session-row"><div class="session-day">${s.day}</div>
          <div><div class="t">${timeRange(s)}</div><div class="p">${esc(s.place)}</div></div>
          ${next && next.session === s ? `<span class="next-tag">Next</span>` : ""}</div>`).join("")}</div>
    </div>

    <div class="section"><h2>The vibe</h2>
      <div class="panel">
        <div class="vibe-track"><span class="vibe-dot" style="left:${Math.min(96, Math.max(4, c.vibe))}%"></span></div>
        <div class="vibe-labels">${VIBES.map(v => v === vibe ? `<b>${v.name}</b>` : `<span>${v.name}</span>`).join("")}</div>
        <div class="vibe-note">${esc(vibe.note)}</div>
      </div>
    </div>

    <div class="section"><h2>How joining works</h2>
      <div class="panel">
        <div class="join-type">${JOIN_TYPES[c.type].label}</div>
        <ol class="steps">${joinSteps(c, m)}</ol>
        ${m && m.status === "declined" ? `<div class="note" style="margin-top:10px"><span>The club said <b>not this time</b>. You can ask again later.</span></div>` : ""}
        ${soloBox}
      </div>
    </div>

    <div class="section"><h2>About</h2><div class="panel"><p>${esc(c.about)}</p></div></div>

    <div class="section"><h2>Coaches and organiser</h2><div class="panel">${people.join("")}</div></div>

    <div class="section"><h2>Reviews <span class="sample-tag">Samples</span></h2>
      ${c.reviews && c.reviews.length
        ? `<div class="reviews">${c.reviews.map(rv => `<div class="review"><div class="review-top">${avatar(rv.name)}<b>${esc(rv.name)}</b><span class="stars" aria-label="${rv.stars} out of 5">${"★".repeat(rv.stars)}${"☆".repeat(5 - rv.stars)}</span></div><p>"${esc(rv.text)}"</p></div>`).join("")}</div>`
        : `<div class="panel muted">No reviews yet. It's a brand-new group.</div>`}
    </div>

    <div class="section"><h2>Fees</h2>
      <div class="panel">
        <table class="fee-table">
          <tr><td>Monthly fee</td><td>${c.fee ? money(c.fee) : "Free"}</td></tr>
          ${c.fee ? `<tr><td>First payment</td><td>${firstPay}</td></tr><tr><td>Cancel</td><td>Anytime, from next month</td></tr>` : `<tr><td>Payment</td><td>Nothing to pay</td></tr>`}
          <tr><td>Trial</td><td>${c.type === "trial" ? "Required, free" : "Not needed"}</td></tr>
        </table>
      </div>
    </div>

    <button class="btn btn-ghost btn-block press" id="shareBtn">${icon(ICONS.share, 18)} Share with a friend</button>
    </div>
    <aside class="book-card" aria-label="Join this club">
      <div class="book-price">${feeHTML(c.fee)}${c.fee ? "" : "<small> · no fee</small>"}</div>
      <div class="book-type">${JOIN_TYPES[c.type].label}</div>
      ${next ? `<div class="book-next">${icon(ICONS.clock, 16)} Next: <b>${esc(next.label)}</b></div>` : ""}
      <div class="book-btn">${joinButton(c)}</div>
      <p class="book-note">${c.type === "open" ? (c.fee ? "Pay the first month and you're in." : "Free to join, straight away.") : "No payment until you're accepted."}</p>
      <button class="btn btn-ghost btn-block press" id="shareSide">${icon(ICONS.share, 18)} Share with a friend</button>
    </aside>
    </div>`;

  $("#bottomBar").innerHTML = `<div class="bottom-bar"><div class="price">${feeHTML(c.fee)}<small>${c.fee ? "per month" : "no fee"}</small></div>${joinButton(c)}</div>`;

  $("#backBtn").onclick = () => { if (navCount > 0) history.back(); else go("#/"); };
  $("#saveBtn").onclick = e => { const on = toggleSave(c.id); e.currentTarget.classList.toggle("on", on); e.currentTarget.setAttribute("aria-pressed", on); };
  $("#shareBtn").onclick = () => openShare(c);
  $("#shareTop").onclick = () => openShare(c);
  $("#shareSide").onclick = () => openShare(c);
  $$("[data-info]").forEach(b => b.onclick = () => openInfo(b.dataset.info, c));
}

function openInfo(kind, c) {
  const text = {
    verified: [`${icon(ICONS.shield, 22, "var(--good)")} Verified club`,
      `<ul class="info-list"><li>ACCA met the organiser in person.</li><li>We checked the venue, and that sessions happen when listed.</li><li>The club has run for at least 6 months.</li></ul><p class="muted small" style="margin-bottom:16px">In this demo, badges are pretend.</p>`],
    coach: [`${icon(ICONS.medal, 22, "#2E5C8A")} Certified coach`,
      `<ul class="info-list"><li>At least one coach holds a recognised coaching or fitness certificate.</li><li>ACCA has seen a copy.</li>${(c.coaches || []).filter(k => k.cert).map(k => `<li><b>${esc(k.name)}:</b> ${esc(k.cert)}</li>`).join("")}</ul><p class="muted small" style="margin-bottom:16px">In this demo, badges are pretend.</p>`],
    type: [JOIN_TYPES[c.type].label, `<p style="margin-bottom:12px">${esc(JOIN_TYPES[c.type].blurb)}</p>
      <ul class="info-list"><li><b>Open club:</b> join straight away.</li><li><b>Approval club:</b> the organiser says yes first.</li><li><b>Trial club:</b> try a session first, then they decide.</li></ul>`]
  }[kind];
  openSheet(`<h2 style="display:flex;gap:8px;align-items:center">${text[0]}</h2>${text[1]}<button class="btn btn-main btn-block press" data-close>Got it</button>`);
}

function openShare(c) {
  const next = nextSession(c);
  const link = location.href.split("#")[0] + "#/club/" + encodeURIComponent(c.id);
  openSheet(`
    <h2>Share with a friend</h2>
    <div class="share-card">
      ${artBox(c, "", 720, 300)}
      <div class="body">
        <div class="row"><h3>${esc(c.name)}</h3>${feeHTML(c.fee)}</div>
        <div class="meta">${esc(sportLabel(c))} · ${esc(c.area)} · ${esc(c.level)}</div>
        ${dayCircles(c)}
        <div class="foot"><span>${next ? "Next: " + esc(next.label) : ""}</span><span class="wordmark">ACCA</span></div>
      </div>
    </div>
    <input class="input" id="shareLink" readonly value="${esc(link)}" aria-label="Link to this club" style="margin-bottom:10px">
    <div class="sheet-actions">
      <button class="btn btn-ghost press" id="copyBtn">Copy link</button>
      ${navigator.share ? `<button class="btn btn-main press" id="nativeShare">Share…</button>` : `<button class="btn btn-main press" data-close>Done</button>`}
    </div>`, s => {
    $("#copyBtn", s).onclick = async () => {
      try { await navigator.clipboard.writeText(link); toast("Link copied"); }
      catch (e) { const i = $("#shareLink", s); i.select(); try { document.execCommand("copy"); toast("Link copied"); } catch (e2) { toast("Select the link to copy it"); } }
    };
    const ns = $("#nativeShare", s);
    if (ns) ns.onclick = () => navigator.share({ title: c.name, text: `Come with me to ${c.name}?`, url: link }).catch(() => {});
  });
}

/* ================= 3. Joining ================= */
function miniClub(c) {
  return `<div class="mini-club">${artBox(c, "thumb", 200, 160)}<div><b>${esc(c.name)}</b><span>${esc(sportLabel(c))} · ${esc(c.area)} · ${c.fee ? money(c.fee) + "/mo" : "Free"}</span></div></div>`;
}

function renderJoin(id, step) {
  const c = findClub(id);
  if (!c) return notFound();
  const cid = encodeURIComponent(c.id);
  if (c.mine) return go(`#/club/${cid}`);
  const m = state.memberships[c.id];
  if (step === "pay") return renderPay(c, m);
  if (step === "done") return renderDone(c, m);
  if (m && m.status !== "declined") return go(`#/join/${cid}/${m.status === "pay" ? "pay" : "done"}`);

  const btnText = c.type === "trial" ? "Request a trial" : c.type === "approval" ? "Send request" : c.fee ? "Continue to payment" : "Join now";
  const after = c.type === "trial" ? "No payment now. You'll pay only after your trial, if they accept you."
    : c.type === "approval" ? `No payment now. You'll pay only once ${firstName(c.organiser.name)} says yes.`
    : c.fee ? `Next: pay the first month (${money(c.fee)}).` : "It's free. You're in straight away.";

  app.innerHTML = `
    <a class="back-link" href="#/club/${cid}">${ICONS.back} Back</a>
    <h1 class="page-title">${c.type === "trial" ? "Request a trial" : c.type === "approval" ? "Request to join" : "Join now"}</h1>
    ${miniClub(c)}
    <form id="joinForm" novalidate>
      <div class="field"><label for="jName">Your name</label>
        <input class="input" id="jName" autocomplete="name" placeholder="e.g. Alex Tan"><span class="err">Add your name so they know who's coming.</span></div>
      <div class="field"><label for="jEmail">Email</label>
        <input class="input" id="jEmail" type="email" autocomplete="email" placeholder="you@example.com"><span class="err">That email doesn't look right.</span></div>
      <div class="field"><label for="jPhone">Mobile <span class="opt">(optional)</span></label>
        <input class="input" id="jPhone" type="tel" inputmode="tel" placeholder="8123 4567"></div>
      <div class="field"><label for="jExp">Played ${esc(sportLabel(c).toLowerCase())} before?</label>
        <select class="input" id="jExp"><option>Never, totally new</option><option>A little</option><option>Yes, regularly</option><option>Yes, competitively</option></select></div>
      <div class="field"><label class="switch-row"><span><b>I'm coming solo</b><small>We'll ask someone to say hi.</small></span>
        <span class="switch"><input type="checkbox" id="jSolo" checked><span></span></span></label></div>
      <div class="field"><label for="jNote">Note to ${esc(firstName(c.organiser.name))} <span class="opt">(optional)</span></label>
        <textarea class="input" id="jNote" maxlength="200" placeholder="Anything they should know?"></textarea></div>
      <div class="form-actions">
        <button class="btn btn-main btn-block press" type="submit">${btnText}</button>
        <p class="muted small" style="text-align:center">${after}</p>
      </div>
    </form>`;

  $("#joinForm").onsubmit = e => {
    e.preventDefault();
    const name = $("#jName").value.trim(), email = $("#jEmail").value.trim();
    const okName = name.length > 1, okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    $("#jName").closest(".field").classList.toggle("invalid", !okName);
    $("#jEmail").closest(".field").classList.toggle("invalid", !okEmail);
    if (!okName || !okEmail) { (okName ? $("#jEmail") : $("#jName")).focus(); return; }
    const status = c.type === "trial" ? "trial" : c.type === "approval" ? "waiting" : c.fee ? "pay" : "joined";
    state.memberships[c.id] = { status, name, email, exp: $("#jExp").value, solo: $("#jSolo").checked, note: $("#jNote").value.trim(), date: todayLabel() };
    if (status === "joined") Object.assign(state.memberships[c.id], { joinedMonth: thisMonth(), paidOn: todayLabel(), justJoined: true });
    saveState();
    go(`#/join/${cid}/${status === "pay" ? "pay" : "done"}`);
  };
}

function renderPay(c, m) {
  const cid = encodeURIComponent(c.id);
  if (!m || m.status === "declined") return go(`#/join/${cid}`);
  if (m.status !== "pay") return go(`#/join/${cid}/done`); // still waiting, or already in
  app.innerHTML = `
    <a class="back-link" href="#/club/${cid}">${ICONS.back} Back</a>
    <div class="demo-label">Demo only · no real payment</div>
    <h1 class="page-title">${c.type === "open" ? "Last step" : "You're accepted!"}</h1>
    <p class="page-sub">${c.type === "open" ? "Pay the first month and you're in." : `${esc(firstName(c.organiser.name))} said yes. Pay the first month to finish joining.`}</p>
    ${miniClub(c)}
    <div class="panel" style="margin-bottom:16px">
      <table class="fee-table">
        <tr><td>First month</td><td>${money(c.fee)}</td></tr>
        <tr><td>Booking fee</td><td>S$0</td></tr>
        <tr class="total"><td>Total today</td><td>${money(c.fee)}</td></tr>
      </table>
    </div>
    <div class="field"><span class="label">Pay with</span>
      <div class="pay-methods" role="radiogroup" aria-label="Payment method">
        <label><input type="radio" name="pm" value="PayNow" checked><span>PayNow</span></label>
        <label><input type="radio" name="pm" value="Card"><span>Card</span></label>
        <label><input type="radio" name="pm" value="Wallet"><span>Wallet</span></label>
      </div>
    </div>
    <div class="note" style="margin-bottom:16px"><span><b>This is pretend.</b> No card details are asked for and no money moves. The button just acts as if payment worked.</span></div>
    <div class="form-actions">
      <button class="btn btn-main btn-block press" id="payBtn">Pay ${money(c.fee)} (demo)</button>
      <button class="btn btn-ghost btn-block press" id="payLater">Pay later</button>
    </div>`;
  $("#payBtn").onclick = () => {
    const b = $("#payBtn"); b.disabled = true; b.textContent = "Paying (pretend)…";
    setTimeout(() => {
      state.memberships[c.id] = { ...state.memberships[c.id], status: "joined", method: $("input[name=pm]:checked").value, paidOn: todayLabel(), joinedMonth: thisMonth(), justJoined: true };
      saveState();
      go(`#/join/${cid}/done`);
    }, 800);
  };
  $("#payLater").onclick = () => { toast("Saved. Finish payment from My clubs"); go("#/my"); };
}

function renderDone(c, m) {
  const cid = encodeURIComponent(c.id);
  if (!m || m.status === "declined") return go(`#/join/${cid}`);
  if (m.status === "pay") return go(`#/join/${cid}/pay`);
  const next = nextSession(c);
  if (m.status === "joined") {
    app.innerHTML = `<div class="result">
      <div class="burst">${ICONS.party}</div>
      <h1>You're in!</h1>
      <p>Welcome to ${esc(c.name)}, ${esc(firstName(m.name))}.${c.fee ? " First month paid (pretend)." : ""}</p>
      ${next ? `<div class="panel"><div class="muted small">Your first session</div><div style="font-weight:700;font-size:var(--t-l);margin:2px 0">${esc(next.label)}</div><div class="muted small">${esc(next.session.place)}</div>
        ${m.solo ? `<div class="solo-box" style="margin-top:12px"><div><b>Coming solo?</b><span>We've told ${esc(firstName(c.organiser.name))}, so someone will say hi.</span></div></div>` : ""}</div>` : ""}
      <div class="form-actions"><a class="btn btn-main press" href="#/my">See my clubs</a><a class="btn btn-ghost press" href="#/">Find more clubs</a></div>
    </div>`;
    if (m.justJoined) { celebrate(); delete state.memberships[c.id].justJoined; saveState(); }
    return;
  }
  const trial = m.status !== "waiting";
  app.innerHTML = `<div class="result">
    <div class="burst wait">${icon(ICONS.clock, 46)}</div>
    <h1>${m.status === "trialBooked" ? "Trial booked" : trial ? "Trial requested" : "Request sent"}</h1>
    <p>${m.status === "trialBooked" ? `See you on ${esc(m.trialDate)}. No payment until they accept you.`
      : trial ? `${esc(firstName(c.organiser.name))} will email ${esc(m.email)} to book your trial. No payment until you're accepted.`
      : `Waiting for approval. ${esc(firstName(c.organiser.name))} usually replies within 2 days. You'll only pay once you're accepted.`}</p>
    <div class="panel"><div class="muted small" style="margin-bottom:6px">Where you're at</div><ol class="steps">${joinSteps(c, m)}</ol></div>
    <div class="note" style="text-align:left;margin-bottom:18px"><span><b>Demo tip:</b> pretend you're the organiser to accept this request and see what happens next.</span></div>
    <div class="form-actions"><a class="btn btn-ink press" href="#/run/${cid}">Open "Run a club"</a><a class="btn btn-ghost press" href="#/my">See my clubs</a></div>
  </div>`;
}

/* ================= 5. My clubs ================= */
function renderMy() {
  const entries = Object.entries(state.memberships).map(([id, m]) => ({ c: findClub(id), m })).filter(x => x.c);
  const toPay = entries.filter(x => x.m.status === "pay");
  const waiting = entries.filter(x => ["waiting", "trial", "trialBooked"].includes(x.m.status));
  const joined = entries.filter(x => x.m.status === "joined");
  const declined = entries.filter(x => x.m.status === "declined");
  const saved = state.saved.map(findClub).filter(c => c && !state.memberships[c.id] && !c.mine);
  const groups = state.myGroups.slice().reverse();

  const top = (c, statusHTML, extra = "") => `<div class="mine-top">${artBox(c, "thumb", 200, 170)}
    <div class="info"><b>${esc(c.name)}</b><div class="meta">${esc(sportLabel(c))} · ${esc(c.area)}${extra}</div>${statusHTML}</div></div>`;
  const pill = st => `<span class="status status-${STATUS[st].cls}">${STATUS[st].label}</span>`;
  const link = c => `#/club/${encodeURIComponent(c.id)}`;
  const block = (title, items, html) => items.length ? `<div class="group-title"><h2>${title}</h2><span class="n">${items.length}</span></div><div class="mine">${items.map(html).join("")}</div>` : "";

  const all = toPay.length + waiting.length + joined.length + declined.length + saved.length + groups.length;
  app.innerHTML = `
    <h1 class="page-title">My clubs</h1>
    ${all ? "" : `<div class="empty"><h2>Nothing here yet</h2><p>Join a club, save a few with the heart, or start your own group.</p><a class="btn btn-main press" href="#/">Find your people</a></div>`}
    ${block("To do", toPay, ({ c }) => `<div class="mine-item">${top(c, pill("pay"))}
      <div class="mine-acts"><a class="btn btn-main btn-sm press" href="#/join/${encodeURIComponent(c.id)}/pay">Finish payment · ${money(c.fee)}</a></div></div>`)}
    ${block("Waiting on the club", waiting, ({ c, m }) => `<div class="mine-item">${top(c, pill(m.status), m.status === "trialBooked" ? ` · ${esc(m.trialDate)}` : ` · asked ${esc(m.date)}`)}
      <div class="mine-acts"><a class="btn btn-ink btn-sm press" href="#/run/${encodeURIComponent(c.id)}">Pretend you're the organiser</a>
      <button class="btn btn-ghost btn-sm press" data-cancel="${esc(c.id)}">Cancel</button></div></div>`)}
    ${block("You're in", joined, ({ c }) => { const n = nextSession(c); return `<div class="mine-item">${top(c, `<span class="status status-good">${n ? "Next: " + esc(n.label) : "Member"}</span>`)}
      <div class="mine-acts"><a class="btn btn-ghost btn-sm press" href="${link(c)}">View club</a><button class="btn btn-ghost btn-sm press" data-leave="${esc(c.id)}">Leave</button></div></div>`; })}
    ${block("Saved", saved, c => `<div class="mine-item">${top(c, "", ` · ${c.fee ? money(c.fee) + "/mo" : "Free"}`)}
      <div class="mine-acts"><a class="btn btn-main btn-sm press" href="${link(c)}">View club</a><button class="btn btn-ghost btn-sm press" data-unsave="${esc(c.id)}">Unsave</button></div></div>`)}
    ${block("Groups you started", groups, c => { const n = openRequests(c).length; return `<div class="mine-item">${top(c, `<span class="status status-main">${n ? plural(n, "request") + " waiting" : "You organise this"}</span>`)}
      <div class="mine-acts"><a class="btn btn-ink btn-sm press" href="#/run/${encodeURIComponent(c.id)}">Manage</a><a class="btn btn-ghost btn-sm press" href="#/start/${encodeURIComponent(c.id)}">Edit</a></div></div>`; })}
    ${block("Not this time", declined, ({ c }) => `<div class="mine-item">${top(c, pill("declined"))}
      <div class="mine-acts"><a class="btn btn-ghost btn-sm press" href="${link(c)}">View club</a><button class="btn btn-ghost btn-sm press" data-remove="${esc(c.id)}">Remove</button></div></div>`)}
    ${resetNote}`;

  const drop = id => { delete state.memberships[id]; saveState(); renderMy(); };
  $$("[data-cancel]").forEach(b => b.onclick = () => { const c = findClub(b.dataset.cancel); confirmSheet("Cancel your request?", `Your request to ${c.name} will be withdrawn.`, "Cancel request", () => { drop(c.id); toast("Request cancelled"); }); });
  $$("[data-leave]").forEach(b => b.onclick = () => { const c = findClub(b.dataset.leave); confirmSheet(`Leave ${c.name}?`, c.fee ? "Your monthly fee would stop from next month (pretend)." : "You can rejoin anytime.", "Leave club", () => { drop(c.id); toast(`You left ${c.name}`); }); });
  $$("[data-remove]").forEach(b => b.onclick = () => drop(b.dataset.remove));
  $$("[data-unsave]").forEach(b => b.onclick = () => { toggleSave(b.dataset.unsave); renderMy(); });
  wireReset();
}

/* ================= 4. Start or edit a group ================= */
function renderStart(editId) {
  const g = editId ? state.myGroups.find(x => x.id === editId) : null;
  if (editId && !g) return notFound();
  const v = g || { name: "", sport: "Running", area: "Tampines", sessions: [], fee: 0, level: "All levels", vibe: 20, type: "approval", solo: true, about: "", organiser: { intro: "" } };
  const s0 = v.sessions[0] || { start: "19:00", end: "20:30", place: "" };
  const days = v.sessions.map(s => s.day);
  const vibeName = vibeOf(v).name;
  const sportOptions = Object.keys(SPORTS).map(s => `<option ${v.sport === s ? "selected" : ""}>${s}</option>`).join("");

  app.innerHTML = `
    ${g ? `<a class="back-link" href="#/run/${encodeURIComponent(g.id)}">${ICONS.back} Back</a>` : ""}
    <h1 class="page-title">${g ? "Edit your group" : "Start a group"}</h1>
    <p class="page-sub">${g ? "Changes show up straight away." : "Can't find your sport, area or time? Start it. It shows up on Discover straight away."}</p>
    <form id="groupForm" novalidate>
      <div class="field"><label for="gName">Group name</label>
        <input class="input" id="gName" maxlength="40" placeholder="e.g. Punggol Sunset Runners" value="${esc(v.name)}"><span class="err">Give your group a name.</span></div>
      <div class="row2">
        <div class="field"><label for="gSport">Sport</label><select class="input" id="gSport">${sportOptions}</select></div>
        <div class="field"><label for="gArea">Area</label><select class="input" id="gArea">${AREAS.map(a => `<option ${v.area === a ? "selected" : ""}>${a}</option>`).join("")}</select></div>
      </div>
      <div class="field" id="customField" ${v.sport === "Other" ? "" : "hidden"}><label for="gCustom">What sport?</label>
        <input class="input" id="gCustom" maxlength="24" placeholder="e.g. Kin-ball, Bouldering" value="${esc(v.customSport || "")}"><span class="err">Tell people what you'll play.</span></div>
      <div class="field" id="daysField"><span class="label">Meeting days</span>
        <div class="day-picks">${DAYS.map(d => `<label><input type="checkbox" value="${d}" ${days.includes(d) ? "checked" : ""}><span>${d}</span></label>`).join("")}</div>
        <span class="err">Pick at least one day.</span></div>
      <div class="row2">
        <div class="field"><label for="gStart">Starts</label><input class="input" id="gStart" type="time" value="${s0.start}"></div>
        <div class="field"><label for="gEnd">Ends</label><input class="input" id="gEnd" type="time" value="${s0.end}"><span class="err">Must end after it starts.</span></div>
      </div>
      <div class="field"><label for="gPlace">Where you meet</label>
        <input class="input" id="gPlace" maxlength="60" placeholder="e.g. Punggol Waterway Park, main entrance" value="${esc(s0.place)}"><span class="err">Say where people should go.</span></div>
      <div class="row2">
        <div class="field"><label for="gFee">Monthly fee (S$)</label>
          <input class="input" id="gFee" type="number" inputmode="numeric" min="0" max="500" step="1" value="${v.fee}"><span class="hint">0 = free</span><span class="err">0 to 500, please.</span></div>
        <div class="field"><label for="gLevel">Level</label><select class="input" id="gLevel">${LEVELS.map(l => `<option ${v.level === l ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      </div>
      <div class="field"><span class="label">The vibe</span>
        <div class="chips" id="vibeChips">${VIBES.map(x => `<button type="button" class="chip ${x.name === vibeName ? "on" : ""}" data-vibe="${x.name}">${x.name}</button>`).join("")}</div></div>
      <div class="field"><span class="label">How people join</span>
        <div class="choice-list">${Object.entries(JOIN_TYPES).map(([k, t]) => `<label class="choice"><input type="radio" name="gType" value="${k}" ${v.type === k ? "checked" : ""}><span><b>${t.label}</b><small>${t.blurb}</small></span></label>`).join("")}</div></div>
      <div class="field"><label class="switch-row"><span><b>Fine to come alone</b><small>You'll look after people who come solo.</small></span>
        <span class="switch"><input type="checkbox" id="gSolo" ${v.solo ? "checked" : ""}><span></span></span></label></div>
      <div class="field"><label for="gAbout">About the group</label>
        <textarea class="input" id="gAbout" maxlength="300" placeholder="What will you do? Who's it for?">${esc(v.about)}</textarea><span class="err">A sentence or two, please.</span></div>
      <div class="field"><label for="gIntro">About you, the organiser <span class="opt">(optional)</span></label>
        <textarea class="input" id="gIntro" maxlength="160" placeholder="e.g. Started running last year, looking for a crew.">${esc(v.organiser.intro || "")}</textarea></div>
      <div class="form-actions">
        <button class="btn btn-main btn-block press" type="submit">${g ? "Save changes" : "Create group"}</button>
        ${g ? `<button class="btn btn-ghost btn-block press" type="button" id="deleteGroup">Delete group</button>` : ""}
      </div>
    </form>`;

  let vibe = v.vibe;
  $("#gSport").onchange = e => { $("#customField").hidden = e.target.value !== "Other"; };
  $$("#vibeChips .chip").forEach(b => b.onclick = () => {
    vibe = { Casual: 20, Structured: 50, Competitive: 85 }[b.dataset.vibe];
    $$("#vibeChips .chip").forEach(x => x.classList.toggle("on", x === b));
  });
  if (g) $("#deleteGroup").onclick = () => confirmSheet(`Delete "${g.name}"?`, "It disappears from Discover, along with its requests.", "Delete group", () => {
    state.myGroups = state.myGroups.filter(x => x.id !== g.id);
    delete state.org[g.id]; delete state.promoted[g.id]; delete state.memberships[g.id];
    state.saved = state.saved.filter(x => x !== g.id);
    saveState(); toast("Group deleted"); go("#/my");
  });

  $("#groupForm").onsubmit = e => {
    e.preventDefault();
    const val = sel => $(sel).value.trim();
    const pickedDays = $$("#daysField input:checked").map(i => i.value);
    const sport = val("#gSport"), fee = Number(val("#gFee"));
    const checks = [
      ["#gName", val("#gName").length > 1],
      ["#gCustom", sport !== "Other" || val("#gCustom").length > 1],
      ["#daysField", pickedDays.length > 0],
      ["#gEnd", !!val("#gStart") && !!val("#gEnd") && val("#gEnd") > val("#gStart")],
      ["#gPlace", val("#gPlace").length > 1],
      ["#gFee", val("#gFee") !== "" && Number.isFinite(fee) && fee >= 0 && fee <= 500],
      ["#gAbout", val("#gAbout").length > 4]
    ];
    let bad = null;
    checks.forEach(([sel, ok]) => { const f = sel === "#daysField" ? $(sel) : $(sel).closest(".field"); f.classList.toggle("invalid", !ok); if (!ok && !bad) bad = f; });
    if (bad) { bad.scrollIntoView({ behavior: "smooth", block: "center" }); return; }

    const type = $("input[name=gType]:checked").value;
    const fields = {
      name: val("#gName"), sport, customSport: sport === "Other" ? val("#gCustom") : "", area: val("#gArea"),
      fee: Math.round(fee), level: val("#gLevel"), type, vibe, solo: $("#gSolo").checked, about: val("#gAbout"),
      photo: SPORT_PHOTOS[sport] || SPORT_PHOTOS.Other,
      sessions: pickedDays.map(d => ({ day: d, start: val("#gStart"), end: val("#gEnd"), place: val("#gPlace") })),
      organiser: { name: "You", intro: val("#gIntro") || "Just started this group. Come say hi!" },
      trialSteps: type === "trial" ? ["Come along to one trial session", "Organiser confirms your spot"] : null
    };
    if (g) {
      Object.assign(g, fields);
      saveState(); toast("Saved"); go(`#/run/${encodeURIComponent(g.id)}`);
    } else {
      const id = "my-" + Date.now();
      const r = seededRandom(id);
      const pool = SAMPLE_REQUESTERS.slice();
      const group = {
        id, mine: true, promoted: false, members: 1, years: 0, verified: false, certifiedCoach: false, soloThisMonth: 0,
        createdOn: thisMonth(), reviews: [], coaches: [],
        sampleRequests: ["Just now", "1 hour ago", "Yesterday"].map((when, i) => ({ id: `${id}-r${i}`, name: pool.splice(Math.floor(r() * pool.length), 1)[0], note: SAMPLE_NOTES[Math.floor(r() * SAMPLE_NOTES.length)], when })),
        ...fields
      };
      state.myGroups.push(group);
      saveState(); resetFilters();
      toast("Your group is live on Discover");
      go("#/");
    }
  };
}

/* ================= 6. Run a club ================= */
let showAllFor = null;
function renderRun(id) {
  const fallback = state.myGroups.length ? state.myGroups[state.myGroups.length - 1].id : "sled-push-society";
  const c = findClub(id || fallback);
  if (!c) return notFound();
  const o = org(c.id);
  const reqs = openRequests(c);
  const members = memberList(c);
  const fees = feeSummary(c);
  const pct = Math.round(SETTINGS.platformFeeRate * 1000) / 10;
  const showAll = showAllFor === c.id;
  const newest = members.slice().reverse();
  const visible = showAll ? newest : newest.slice(0, 8);
  const newCount = members.filter(x => x.isNew).length;

  const reqActions = q => {
    if (c.type === "trial") return q.stage === "booked"
      ? `<button class="btn btn-good btn-sm press" data-act="accept" data-req="${q.id}">Passed · accept</button><button class="btn btn-ghost btn-sm press" data-act="decline" data-req="${q.id}">Not a fit</button>`
      : `<button class="btn btn-main btn-sm press" data-act="book" data-req="${q.id}">Book trial</button><button class="btn btn-ghost btn-sm press" data-act="decline" data-req="${q.id}">Decline</button>`;
    return `<button class="btn btn-main btn-sm press" data-act="accept" data-req="${q.id}">Accept</button><button class="btn btn-ghost btn-sm press" data-act="decline" data-req="${q.id}">Decline</button>`;
  };

  app.innerHTML = `
    <h1 class="page-title">Run a club</h1>
    <div class="manage-pick"><label for="pick">Demo: pretend you organise any club</label>
      <select class="input" id="pick">
        ${state.myGroups.length ? `<optgroup label="Your groups">${state.myGroups.slice().reverse().map(g => `<option value="${esc(g.id)}" ${g.id === c.id ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</optgroup>` : ""}
        <optgroup label="Sample clubs">${CLUBS.map(x => `<option value="${x.id}" ${x.id === c.id ? "selected" : ""}>${esc(x.name)}${state.memberships[x.id] && ["waiting", "trial", "trialBooked"].includes(state.memberships[x.id].status) ? " · your request" : ""}</option>`).join("")}</optgroup>
      </select></div>
    ${miniClub(c)}
    <div class="mine-acts" style="margin:-8px 0 20px">
      <a class="btn btn-ghost btn-sm press" href="#/club/${encodeURIComponent(c.id)}">View page</a>
      ${c.mine ? `<a class="btn btn-ghost btn-sm press" href="#/start/${encodeURIComponent(c.id)}">Edit group</a>` : ""}
    </div>

    <div class="stat-grid">
      <div class="stat"><div class="k">Members</div><div class="v">${members.length}</div><div class="s">${newCount ? `+${newCount} new this month` : "&nbsp;"}</div></div>
      <div class="stat"><div class="k">Join requests</div><div class="v">${reqs.length}</div><div class="s">${c.type === "open" ? "Open club, no approval" : reqs.length ? "waiting for you" : "all caught up"}</div></div>
      <div class="stat"><div class="k">Collected (${MONTHS[sgParts(now()).month - 1]})</div><div class="v">${money(fees.collected)}</div><div class="s">from ${plural(fees.paid, "paid member")}</div></div>
      <div class="stat"><div class="k">Unpaid</div><div class="v">${money(fees.unpaidAmount)}</div><div class="s">${fees.unpaid ? plural(fees.unpaid, "member") + " yet to pay" : "everyone's paid"}</div></div>
    </div>

    <div class="section"><h2>Join requests</h2>
      <div class="panel">${c.type === "open" && !reqs.length ? `<p class="muted">This is an open club, so people join straight away. Switch to an approval or trial club to review people first.</p>`
        : reqs.length ? reqs.map(q => `<div class="req">${avatar(q.name)}<div class="who">
            <b>${esc(q.name)}</b>${q.isYou ? `<span class="you-tag">You</span>` : ""} <span class="when">· ${esc(q.when)}</span>
            <div class="msg">${c.type === "trial" ? `<span class="status status-wait" style="margin:0 0 4px">${q.stage === "booked" ? "Trial booked" : "Wants a trial"}</span><br>` : ""}"${esc(q.note)}"</div>
            <div class="acts">${reqActions(q)}</div></div></div>`).join("")
        : `<p class="muted">All caught up. No one's waiting.</p>`}</div>
    </div>

    <div class="section"><h2>Fees this month</h2>
      <div class="panel">${c.fee === 0 ? `<p class="muted">This club is free, so there's nothing to collect.</p>` : `
        <table class="fee-table">
          <tr><td>Collected <span class="muted small">(${fees.paid} × ${money(c.fee)})</span></td><td>${money(fees.collected)}</td></tr>
          <tr class="minus"><td>ACCA fee (${pct}%)</td><td>−${money(fees.platform)}</td></tr>
          <tr class="total"><td>Club receives</td><td>${money(fees.receives)}</td></tr>
        </table>
        <div class="note" style="margin-top:12px"><span><b>Not counted:</b> ${money(fees.unpaidAmount)} unpaid from ${plural(fees.unpaid, "member")}. ACCA only takes its ${pct}% from fees that are actually paid.</span></div>`}
      </div>
    </div>

    <div class="section"><h2>Members <span class="muted small" style="font-family:var(--font-body);font-weight:600">${members.length}</span></h2>
      <div class="panel">
        ${visible.map(x => `<div class="member-row">${avatar(x.name)}<div class="who"><b>${esc(x.name)}${x.isYou ? ` <span class="you-tag">You</span>` : ""}</b><span>${x.role === "organiser" ? "Organiser" : (x.isNew ? "Joined " : "Since ") + esc(x.since)}</span></div>
          <div class="acts">${x.role === "organiser" || c.fee === 0 ? "" : x.paid ? `<span class="status status-good" style="margin:0">Paid</span>`
            : `${o.reminded[x.key] ? `<span class="status status-muted" style="margin:0">Reminded</span>` : `<button class="tiny-btn" data-remind="${esc(x.key)}">Remind</button>`}<button class="tiny-btn" data-paid="${esc(x.key)}">Mark paid</button>`}</div></div>`).join("")}
        ${members.length > 8 ? `<button class="link" id="toggleAll" style="margin-top:8px">${showAll ? "Show fewer" : `Show all ${members.length}`}</button>` : ""}
      </div>
    </div>

    <div class="section">
      <div class="promo-card">
        ${c.promoted ? `<h2>You're promoted</h2><p>Your club shows first on Discover with a "Promoted" label. ${money(SETTINGS.promoteFee)}/month (pretend).</p>
          <div class="mine-acts"><a class="btn btn-main btn-sm press" href="#/">See it on Discover</a><button class="btn btn-ghost btn-sm press" id="stopPromo">Stop</button></div>`
        : `<h2>Get found faster</h2><p>Show at the top of Discover with a "Promoted" label. Cancel anytime.</p>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><span class="price">${money(SETTINGS.promoteFee)}<small style="font-size:var(--t-s);color:rgba(255,255,255,.7)"> /month</small></span><button class="btn btn-main press" id="promoBtn">Promote my club</button></div>`}
      </div>
    </div>
    ${resetNote}`;

  $("#pick").onchange = e => go(`#/run/${encodeURIComponent(e.target.value)}`);
  const t = $("#toggleAll"); if (t) t.onclick = () => { showAllFor = showAll ? null : c.id; renderRun(c.id); };
  $$("[data-act]").forEach(b => b.onclick = () => handleRequest(c, b.dataset.req, b.dataset.act));
  $$("[data-remind]").forEach(b => b.onclick = () => { o.reminded[b.dataset.remind] = true; saveState(); toast(`Reminder sent to ${firstName(b.dataset.remind)} (pretend)`); renderRun(c.id); });
  $$("[data-paid]").forEach(b => b.onclick = () => { o.paid[b.dataset.paid] = true; saveState(); toast(`${firstName(b.dataset.paid)} marked as paid`); renderRun(c.id); });
  const pb = $("#promoBtn");
  if (pb) pb.onclick = () => openSheet(`<div class="demo-label">Demo only</div><h2>Promote ${esc(c.name)}?</h2>
    <p class="lead">${money(SETTINGS.promoteFee)} a month, cancel anytime. No payment is taken in this demo.</p>
    <div class="sheet-actions"><button class="btn btn-ghost press" data-close>Not now</button><button class="btn btn-main press" id="yesPromo">Promote</button></div>`,
    s => { $("#yesPromo", s).onclick = () => { state.promoted[c.id] = true; saveState(); closeSheet(); toast("Your club is now promoted"); renderRun(c.id); }; });
  const sp = $("#stopPromo"); if (sp) sp.onclick = () => { delete state.promoted[c.id]; saveState(); toast("Promotion stopped"); renderRun(c.id); };
  wireReset();
}

// Organiser decisions. Your own request updates what you see in My clubs.
function handleRequest(c, reqId, act) {
  const o = org(c.id);
  const isYou = reqId === "you";
  const m = state.memberships[c.id];
  const who = isYou ? "You" : (sampleRequests(c).find(q => q.id === reqId) || {}).name;
  const apply = () => {
    if (act === "book") {
      const n = nextSession(c);
      if (isYou) Object.assign(m, { status: "trialBooked", trialDate: n ? n.label : "the next session" });
      else o.decisions[reqId] = "trialBooked";
      toast(isYou ? "Trial booked. Check My clubs" : `Trial booked for ${firstName(who)}`);
    } else if (act === "accept") {
      if (isYou) {
        if (c.fee) m.status = "pay";
        else Object.assign(m, { status: "joined", joinedMonth: thisMonth(), paidOn: todayLabel() });
      } else o.decisions[reqId] = "accepted";
      toast(isYou ? (c.fee ? "Accepted! Go to My clubs to pay" : "Accepted! You're in") : `${firstName(who)} is in`);
    } else {
      if (isYou) m.status = "declined"; else o.decisions[reqId] = "declined";
      toast(isYou ? "Declined. My clubs now says \"Not this time\"" : `${firstName(who)} declined`);
    }
    saveState(); renderRun(c.id);
  };
  if (act === "decline") confirmSheet(`Decline ${isYou ? "your own request" : firstName(who)}?`, "They'll get a kind message saying it's not the right fit right now.", "Decline", apply);
  else apply();
}

/* ================= Start ================= */
updateBadges();
router();
