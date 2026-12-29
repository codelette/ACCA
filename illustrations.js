/*
  illustrations.js — draws each sport's court, track or water from above,
  with little people playing. Everything is simple shapes (SVG), so there are
  no image files. The colours come from data.js (SPORTS) and the colour palette.
*/

// A tiny "random" number maker that always gives the same numbers for the same club,
// so each club's picture stays the same but two running clubs look a bit different.
function seededRandom(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return function () {
    h += 0x6D2B79F5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HAIR = ["#2B211C", "#3D2A20", "#1E1A18", "#6B4730", "#B98E5E"];
const SHIRTS = ["var(--main)", "var(--ink)", "#FFFFFF", "var(--shirt-warm)", "var(--shirt-cool)"];

// One person seen from above: shoulders (shirt colour) and a head (hair).
function person(x, y, rot, rnd, extra = "") {
  const shirt = SHIRTS[Math.floor(rnd() * SHIRTS.length)];
  const hair = HAIR[Math.floor(rnd() * HAIR.length)];
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(rot)})">
    <ellipse cx="1.5" cy="2" rx="8.5" ry="5.5" fill="rgba(30,25,20,.13)"/>
    <ellipse rx="8" ry="5" fill="${shirt}" ${shirt === "#FFFFFF" ? 'stroke="rgba(0,0,0,.08)"' : ""}/>
    ${extra}
    <circle cx="1" r="4" fill="${hair}"/>
  </g>`;
}

function sportArt(sportName, seed) {
  const sp = SPORTS[sportName] || SPORTS.Other;
  const r = seededRandom(seed || sportName);
  const j = (n) => (r() - 0.5) * n; // small wobble
  const W = 360, H = 170;
  const line = "rgba(255,255,255,.85)";
  let g = "";

  switch (sportName) {
    case "Running": {
      g += `<rect width="${W}" height="${H}" fill="#CFE2C2"/>
        <rect x="34" y="24" width="292" height="122" rx="61" fill="none" stroke="${sp.ground}" stroke-width="34"/>
        <rect x="34" y="24" width="292" height="122" rx="61" fill="none" stroke="${line}" stroke-width="1" stroke-dasharray="1 0"/>
        <rect x="26" y="16" width="308" height="138" rx="69" fill="none" stroke="${line}" stroke-width=".8" opacity=".6"/>
        <rect x="42" y="32" width="276" height="106" rx="53" fill="none" stroke="${line}" stroke-width=".8" opacity=".6"/>
        <rect x="51" y="41" width="258" height="88" rx="44" fill="#BCD8AC"/>
        <line x1="180" y1="2" x2="180" y2="42" stroke="#fff" stroke-width="2"/>`;
      const top = 4 + Math.floor(r() * 3);
      for (let i = 0; i < top; i++) g += person(95 + i * 30 + j(12), 18 + (i % 3) * 7 + j(3), 90, r);
      for (let i = 0; i < 3; i++) g += person(230 - i * 42 + j(14), 146 + (i % 2) * 8, -90, r);
      g += person(318 + j(4), 85, 180, r);
      break;
    }
    case "Pickleball": {
      g += `<rect width="${W}" height="${H}" fill="${sp.soft}"/>
        <rect x="52" y="18" width="256" height="134" rx="6" fill="${sp.ground}"/>
        <g stroke="${line}" stroke-width="2" fill="none">
          <rect x="62" y="28" width="236" height="114"/>
          <line x1="150" y1="28" x2="150" y2="142"/><line x1="210" y1="28" x2="210" y2="142"/>
          <line x1="62" y1="85" x2="150" y2="85"/><line x1="210" y1="85" x2="298" y2="85"/>
        </g>
        <line x1="180" y1="20" x2="180" y2="150" stroke="var(--ink)" stroke-width="3" opacity=".7"/>`;
      const paddle = `<circle cx="9" cy="6" r="3.6" fill="var(--shirt-warm)" stroke="rgba(0,0,0,.2)" stroke-width=".6"/>`;
      g += person(115 + j(16), 55 + j(10), 0, r, paddle) + person(118 + j(16), 115 + j(10), 0, r, paddle);
      g += person(242 + j(16), 58 + j(10), 180, r, paddle) + person(245 + j(16), 112 + j(10), 180, r, paddle);
      g += `<circle cx="${200 + j(30)}" cy="${80 + j(30)}" r="3" fill="#F4D35E" stroke="rgba(0,0,0,.15)" stroke-width=".6"/>`;
      g += person(28, 40, 90, r) + person(332, 128, -90, r);
      break;
    }
    case "Ultimate Frisbee": {
      g += `<rect width="${W}" height="${H}" fill="${sp.ground}"/>`;
      for (let i = 0; i < 9; i++) g += `<rect x="${i * 40}" y="0" width="20" height="${H}" fill="rgba(255,255,255,.08)"/>`;
      g += `<g stroke="${line}" stroke-width="2" fill="none"><rect x="14" y="14" width="332" height="142"/>
        <line x1="70" y1="14" x2="70" y2="156"/><line x1="290" y1="14" x2="290" y2="156"/></g>`;
      const pts = [[110, 50], [140, 110], [175, 70], [205, 125], [235, 45], [260, 95], [95, 135], [310, 70]];
      pts.forEach(([x, y], i) => { g += person(x + j(18), y + j(14), i % 2 ? 160 + j(60) : -20 + j(60), r); });
      g += `<circle cx="${190 + j(40)}" cy="${95 + j(30)}" r="4.5" fill="#fff" stroke="rgba(0,0,0,.18)" stroke-width=".8"/>`;
      break;
    }
    case "HYROX": {
      g += `<rect width="${W}" height="${H}" fill="${sp.ground}"/>`;
      for (let k = 0; k < 3; k++) {
        const y = 22 + k * 44;
        g += `<rect x="20" y="${y}" width="220" height="30" rx="5" fill="rgba(60,45,40,.18)"/>
          <line x1="28" y1="${y + 15}" x2="232" y2="${y + 15}" stroke="${line}" stroke-width="1" stroke-dasharray="6 6" opacity=".7"/>`;
        const sx = 70 + r() * 120;
        g += `<rect x="${sx}" y="${y + 7}" width="22" height="16" rx="3" fill="${sp.color}"/>`;
        g += person(sx - 12, y + 15, 90, r);
      }
      // rowers
      for (let k = 0; k < 2; k++) {
        const y = 40 + k * 60;
        g += `<rect x="262" y="${y - 5}" width="70" height="10" rx="5" fill="var(--ink)" opacity=".75"/>
              <circle cx="330" cy="${y}" r="9" fill="var(--ink)" opacity=".75"/>`;
        g += person(285 + k * 6, y, 90, r);
      }
      g += `<circle cx="300" cy="148" r="11" fill="none" stroke="var(--ink)" stroke-width="3" opacity=".6"/>`;
      g += person(276, 150, 0, r);
      break;
    }
    case "Dragon Boat": {
      g += `<rect width="${W}" height="${H}" fill="${sp.ground}"/>`;
      for (let i = 0; i < 9; i++) {
        const y = 10 + i * 19 + j(4);
        const x = r() * 300;
        g += `<path d="M${x} ${y} q10 -5 20 0 t20 0" stroke="rgba(255,255,255,.45)" stroke-width="1.5" fill="none"/>`;
      }
      g += `<path d="M30 85 Q60 58 180 58 Q300 58 330 85 Q300 112 180 112 Q60 112 30 85 Z" fill="#F4E7D3" stroke="#B8875A" stroke-width="2"/>
            <path d="M330 85 l16 -9 l-4 9 l4 9 Z" fill="${sp.color}" stroke="#B8875A" stroke-width="1.5"/>
            <line x1="12" y1="85" x2="34" y2="85" stroke="#B8875A" stroke-width="3" stroke-linecap="round"/>`;
      for (let i = 0; i < 8; i++) {
        const x = 90 + i * 24;
        g += person(x, 72, 90, r) + person(x + 4, 98, 90, r);
        g += `<line x1="${x - 2}" y1="64" x2="${x - 6}" y2="50" stroke="#8C6A4A" stroke-width="2" stroke-linecap="round"/>
              <line x1="${x + 2}" y1="106" x2="${x - 2}" y2="120" stroke="#8C6A4A" stroke-width="2" stroke-linecap="round"/>`;
      }
      g += person(305, 85, -90, r) + `<circle cx="292" cy="85" r="5" fill="${sp.color}"/>`;
      g += person(52, 85, 90, r);
      break;
    }
    case "Netball": {
      g += `<rect width="${W}" height="${H}" fill="${sp.soft}"/>
        <rect x="24" y="16" width="312" height="138" rx="6" fill="${sp.ground}"/>
        <g stroke="${line}" stroke-width="2" fill="none">
          <rect x="32" y="24" width="296" height="122"/>
          <line x1="130" y1="24" x2="130" y2="146"/><line x1="230" y1="24" x2="230" y2="146"/>
          <circle cx="180" cy="85" r="9"/>
          <path d="M32 50 A35 35 0 0 1 32 120"/><path d="M328 50 A35 35 0 0 0 328 120"/>
        </g>`;
      const pts = [[70, 60], [95, 110], [150, 50], [165, 115], [205, 70], [255, 45], [270, 120], [300, 85]];
      pts.forEach(([x, y], i) => { g += person(x + j(14), y + j(12), i % 2 ? 180 + j(50) : j(50), r); });
      g += `<circle cx="${190 + j(20)}" cy="${95 + j(20)}" r="4.5" fill="#F7F2E8" stroke="rgba(0,0,0,.2)" stroke-width=".8"/>`;
      break;
    }
    case "Underwater Hockey": {
      g += `<rect width="${W}" height="${H}" fill="${sp.ground}"/>`;
      for (let x = 0; x < W; x += 24) g += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="rgba(255,255,255,.18)"/>`;
      for (let y = 0; y < H; y += 24) g += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="rgba(255,255,255,.18)"/>`;
      g += `<rect x="6" y="62" width="14" height="46" rx="3" fill="rgba(30,40,50,.35)"/><rect x="340" y="62" width="14" height="46" rx="3" fill="rgba(30,40,50,.35)"/>
            <line x1="0" y1="14" x2="${W}" y2="14" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/>
            <line x1="0" y1="156" x2="${W}" y2="156" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/>`;
      const pts = [[90, 60], [120, 110], [150, 80], [200, 55], [215, 100], [255, 75], [280, 120], [70, 115]];
      pts.forEach(([x, y], i) => {
        const fins = `<path d="M-9 -3 l-8 -3 l0 12 l8 -3 Z" fill="var(--ink)" opacity=".6"/>`;
        g += person(x + j(16), y + j(14), i < 4 ? j(40) : 180 + j(40), r, fins);
      });
      g += `<circle cx="${180 + j(20)}" cy="${88 + j(16)}" r="4" fill="var(--ink)"/>`;
      // bubbles
      for (let i = 0; i < 10; i++) g += `<circle cx="${r() * W}" cy="${r() * H}" r="${1.5 + r() * 2.5}" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1"/>`;
      break;
    }
    case "Roundnet": {
      g += `<rect width="${W}" height="${H}" fill="${sp.ground}"/>`;
      for (let i = 0; i < 14; i++) g += `<circle cx="${r() * W}" cy="${r() * H}" r="${2 + r() * 3}" fill="rgba(255,255,255,.14)"/>`;
      [[110, 85], [255, 85]].forEach(([cx, cy]) => {
        g += `<circle cx="${cx}" cy="${cy}" r="18" fill="#2A2A2A"/><circle cx="${cx}" cy="${cy}" r="14" fill="#444" stroke="${sp.color}" stroke-width="3"/>`;
        [[-40, -30, 40], [40, -28, 140], [42, 30, 220], [-38, 32, -40]].forEach(([dx, dy, rot]) => {
          g += person(cx + dx + j(8), cy + dy + j(8), rot + 180, r);
        });
      });
      g += `<circle cx="${110 + j(20)}" cy="${60 + j(10)}" r="4" fill="${sp.color}"/>`;
      break;
    }
    case "Sepak Takraw": {
      g += `<rect width="${W}" height="${H}" fill="${sp.soft}"/>
        <rect x="56" y="22" width="248" height="126" rx="6" fill="${sp.ground}"/>
        <g stroke="${line}" stroke-width="2" fill="none">
          <rect x="64" y="30" width="232" height="110"/>
          <circle cx="110" cy="85" r="14"/><circle cx="250" cy="85" r="14"/>
        </g>
        <line x1="180" y1="24" x2="180" y2="146" stroke="var(--ink)" stroke-width="3" opacity=".7"/>`;
      g += person(110 + j(6), 85, 0, r) + person(150 + j(8), 52 + j(8), 0, r) + person(150 + j(8), 118 + j(8), 0, r);
      g += person(250 + j(6), 85, 180, r) + person(212 + j(8), 52 + j(8), 180, r) + person(212 + j(8), 118 + j(8), 180, r);
      g += `<circle cx="${172 + j(10)}" cy="${70 + j(30)}" r="5" fill="#E9C46A" stroke="#B08A3A" stroke-width="1"/>`;
      g += person(30, 60, 90, r) + person(330, 110, -90, r);
      break;
    }
    case "Floorball": {
      g += `<rect width="${W}" height="${H}" fill="${sp.soft}"/>
        <rect x="20" y="16" width="320" height="138" rx="34" fill="${sp.ground}" stroke="#fff" stroke-width="4"/>
        <g stroke="${line}" stroke-width="2" fill="none">
          <line x1="180" y1="16" x2="180" y2="154"/><circle cx="180" cy="85" r="14"/>
          <rect x="34" y="60" width="26" height="50" rx="3"/><rect x="300" y="60" width="26" height="50" rx="3"/>
        </g>
        <rect x="26" y="75" width="8" height="20" fill="var(--ink)" opacity=".6"/><rect x="326" y="75" width="8" height="20" fill="var(--ink)" opacity=".6"/>`;
      const stick = `<line x1="4" y1="5" x2="14" y2="14" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round"/>`;
      const pts = [[48, 85], [100, 55], [120, 115], [160, 80], [210, 60], [225, 112], [265, 80], [312, 85]];
      pts.forEach(([x, y], i) => { g += person(x + j(10), y + j(10), i < 4 ? j(40) : 180 + j(40), r, stick); });
      g += `<circle cx="${190 + j(20)}" cy="${95 + j(16)}" r="3.5" fill="#fff" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>`;
      break;
    }
    default: { // "Other": a park with a group in a circle
      g += `<rect width="${W}" height="${H}" fill="${sp.soft}"/>
        <ellipse cx="180" cy="85" rx="120" ry="60" fill="${sp.ground}"/>
        <path d="M0 150 Q90 120 180 150 T360 140 L360 170 L0 170 Z" fill="rgba(140,170,120,.35)"/>`;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        g += person(180 + Math.cos(a) * 75, 85 + Math.sin(a) * 38, (a * 180 / Math.PI) + 90 + 90, r);
      }
      g += `<circle cx="180" cy="85" r="6" fill="var(--main)"/>`;
      [[30, 30], [330, 40], [40, 140], [320, 135]].forEach(([x, y]) => {
        g += `<circle cx="${x}" cy="${y}" r="20" fill="rgba(120,160,110,.55)"/><circle cx="${x - 6}" cy="${y - 6}" r="9" fill="rgba(255,255,255,.18)"/>`;
      });
    }
  }
  return `<svg class="art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}</svg>`;
}
