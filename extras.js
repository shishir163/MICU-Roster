// MICU Roster extras: (1) live "on duty now" clock, (2) month card picture to share,
// (3) Full sheet: all rows on one screen, and a one-page A4 print.
// Loaded before app.js. app.js hands over what is needed through init(); nothing here writes duties.
window.MICU_X = (() => {
  const HRS = { M5: 12, K2: 12, M11: 24 };
  const WITH = { M5: ["M5", "M11"], K2: ["K2", "M11"], M11: ["M5", "K2", "M11"] }; // who is in the unit at the same time
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const pad = (n) => String(n).padStart(2, "0");
  const parse = (ym) => ({ y: +ym.slice(0, 4), m: +ym.slice(5, 7) - 1 });
  const ymOf = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1);
  const shift = (ym, k) => { const { y, m } = parse(ym); return ymOf(new Date(y, m + k, 1)); };
  const daysIn = (ym) => { const { y, m } = parse(ym); return new Date(y, m + 1, 0).getDate(); };
  const dowOf = (ym, d) => { const { y, m } = parse(ym); return new Date(y, m, d).getDay(); };
  const label = (ym) => MON[parse(ym).m] + " " + parse(ym).y;
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

  let X = null, S = null;
  const duty = (ym, id, d) => { const v = ((S.rosters[ym] || {})[id] || {})[pad(d)]; return HRS[v] ? v : ""; };

  // ---------- on duty now ----------
  // Day 7 am to 7 pm: today's M5 + M11. Night 7 pm to 7 am: K2 + M11 of the date on which the night began.
  const clock = () => new Date();
  function shiftNow(t) {
    const h = t.getHours(), day = h >= 7 && h < 19, y = t.getFullYear(), m = t.getMonth(), d = t.getDate();
    const start = day ? new Date(y, m, d, 7) : h >= 19 ? new Date(y, m, d, 19) : new Date(y, m, d - 1, 19);
    const end = day ? new Date(y, m, d, 19) : h >= 19 ? new Date(y, m, d + 1, 7) : new Date(y, m, d, 7);
    return { day, start, end, left: Math.max(0, end - t), part: Math.max(0, Math.min(1, (end - t) / (end - start))) };
  }
  const RING = 2 * Math.PI * 58;
  const leftTxt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}<small>:${pad(s % 60)}</small>`; };
  const tip = (part) => { const a = -Math.PI / 2 + part * 2 * Math.PI; return [70 + 58 * Math.cos(a), 70 + 58 * Math.sin(a)]; };
  let shown = "";
  function nowHome() {
    if (!S.people.length) return "";
    const n = shiftNow(clock()), ym = ymOf(n.start), dd = n.start.getDate(), [tx, ty] = tip(n.part);
    shown = String(+n.start); X.ensure(ym);
    const names = (k) => S.people.filter((p) => duty(ym, p.id, dd) === k).map((p) => X.esc(p.name) + (p.id === X.me() ? ' <span class="me">(Me)</span>' : ""));
    const main = n.day ? "M5" : "K2", a = names(main), b = names("M11");
    const row = (l, x) => (x.length ? `<div class="xn-row"><span>${l}</span><p>${x.join(", ")}</p></div>` : "");
    const who = !S.loaded[ym] ? '<p class="xn-none">Loading…</p>' : row(n.day ? "Morning" : "Night", a) + row("24 hr", b) || '<p class="xn-none">Nobody is entered for this duty.</p>';
    const art = n.day
      ? `<g class="xn-rays">${Array.from({ length: 12 }, (_, i) => `<path d="M70 ${i % 2 ? 36 : 32}V42" transform="rotate(${i * 30} 70 70)"/>`).join("")}</g><circle cx="70" cy="70" r="21" fill="url(#xnSun)"/><ellipse cx="64" cy="61" rx="10" ry="6" fill="#fff" opacity=".55" transform="rotate(-28 64 61)"/>`
      : `<g class="xn-stars"><circle cx="98" cy="50" r="2.4"/><circle cx="104" cy="74" r="1.6"/><circle cx="88" cy="36" r="1.5"/><circle cx="94" cy="92" r="1.9"/></g><path d="M74 42a29 29 0 1 0 24 42 25 25 0 0 1-24-42z" fill="url(#xnMoon)"/><circle cx="56" cy="72" r="4" fill="#B9B0A3" opacity=".55"/><circle cx="68" cy="86" r="3" fill="#B9B0A3" opacity=".5"/><circle cx="60" cy="58" r="2.2" fill="#B9B0A3" opacity=".5"/>`;
    return `<section class="xnow ${n.day ? "day" : "night"}" id="xnow"><div class="xn-top">
      <svg viewBox="0 0 140 140" aria-hidden="true"><defs><radialGradient id="xnSun" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#FFF3B0"/><stop offset=".5" stop-color="#FFC917"/><stop offset="1" stop-color="#E88A00"/></radialGradient><linearGradient id="xnMoon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#CFC6B9"/></linearGradient></defs>
        <circle class="xn-track" cx="70" cy="70" r="58"/><circle class="xn-arc" cx="70" cy="70" r="58" transform="rotate(-90 70 70)" stroke-dasharray="${RING}" stroke-dashoffset="${RING * (1 - n.part)}"/><circle class="xn-tip" cx="${tx}" cy="${ty}" r="6.5"/>${art}</svg>
      <div><div class="xn-k">On duty now</div><div class="xn-left">${leftTxt(n.left)}</div><div class="xn-end">left, until ${n.day ? "7 pm" : "7 am"}</div></div></div>${who}</section>`;
  }
  setInterval(() => {
    const el = document.getElementById("xnow"); if (!el || document.hidden || !X) return;
    const n = shiftNow(clock());
    if (String(+n.start) !== shown) { shown = String(+n.start); X.render(); return; }
    const [x, y] = tip(n.part), t = el.querySelector(".xn-tip");
    el.querySelector(".xn-left").innerHTML = leftTxt(n.left);
    el.querySelector(".xn-arc").setAttribute("stroke-dashoffset", RING * (1 - n.part));
    t.setAttribute("cx", x); t.setAttribute("cy", y);
  }, 1000);

  // ---------- month card ----------
  function stats(ym, id) {
    const n = daysIn(ym), days = [], c = { M5: 0, K2: 0, M11: 0 };
    let hours = 0, total = 0, fri = 0, run = 0, best = 0;
    const mates = {};
    for (let d = 1; d <= n; d++) {
      const v = duty(ym, id, d); days.push(v);
      if (!v) { run++; best = Math.max(best, run); continue; }
      run = 0; c[v]++; hours += HRS[v]; total++;
      if (dowOf(ym, d) === 5) fri++;
      for (const p of S.people) if (p.id !== id && WITH[v].includes(duty(ym, p.id, d))) mates[p.id] = (mates[p.id] || 0) + 1;
    }
    let mate = null;
    for (const p of S.people) if (mates[p.id] && (!mate || mates[p.id] > mate.n)) mate = { name: p.name, n: mates[p.id] };
    return { days, c, hours, total, fri, best, mate };
  }
  const cardMonth = () => (S.now.getDate() <= 7 ? shift(ymOf(S.now), -1) : ymOf(S.now));
  function cardHome() {
    if (!X.person()) return "";
    const ym = cardMonth(); X.ensure(ym);
    return `<button class="xcard" data-act="xCard"><span class="xc-dial" aria-hidden="true"></span><span class="xg-t"><b>${MON[parse(ym).m]} card</b><small>Your month in one picture</small></span><span class="xg-go" aria-hidden="true">›</span></button>`;
  }

  const C = { black: "#0C0A0A", white: "#FFFDF7", muted: "#BDB2AB", yellow: "#FFC917", brick: "#B03824", off: "#2A2422" };
  const GRAD = { M5: ["#FFE46B", "#FFC917", "#E59A00"], K2: ["#FFFFFF", "#F1ECE4", "#C9C0B4"], M11: ["#D4553F", "#AE3622", "#7A1D0E"], off: ["#383130", "#292322", "#1E1918"] };
  const INK = { M5: "#1A1300", K2: "#17120F", M11: "#FFFFFF" };
  const F = (w, s) => `700 ${s}px ${getComputedStyle(document.body).fontFamily}`; // same font as the app
  async function fonts() {
    if (!document.fonts || !document.fonts.load) return;
    await Promise.race([document.fonts.load(F(700, 40), "Aa0").catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
  }
  function text(g, s, x, y, size, o = {}) {
    let z = size; g.textAlign = o.align || "left"; g.fillStyle = o.color || C.white;
    do { g.font = F(o.w || 700, z); } while (o.max && g.measureText(s).width > o.max && (z -= 2) > 14);
    g.fillText(s, x, y);
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function lin(g, x0, y0, x1, y1, cs) { const l = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => l.addColorStop(i / (cs.length - 1), c)); return l; }
  function glow(g, x, y, r, c) { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, c); l.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function canvas(w, h) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d"); g.textBaseline = "alphabetic";
    return [cv, g];
  }
  function tile(g, k, x, y, w, h, num, lab) {
    g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 26; g.shadowOffsetY = 12;
    rr(g, x, y, w, h, 30); g.fillStyle = lin(g, 0, y, 0, y + h, GRAD[k]); g.fill(); g.restore();
    g.save(); rr(g, x, y, w, h, 30); g.clip();
    g.fillStyle = lin(g, 0, y, 0, y + h * 0.5, ["rgba(255,255,255,.36)", "rgba(255,255,255,.08)"]);
    g.beginPath(); g.ellipse(x + w / 2, y - h * 0.05, w * 0.72, h * 0.5, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.moveTo(x + w * 0.74, y); g.lineTo(x + w * 0.9, y); g.lineTo(x + w * 0.72, y + h); g.lineTo(x + w * 0.56, y + h); g.fill();
    g.restore();
    text(g, String(num), x + w / 2, y + h * 0.56, 72, { w: 900, align: "center", color: INK[k] });
    text(g, lab, x + w / 2, y + h * 0.82, 27, { align: "center", color: INK[k], max: w - 24 });
  }

  // ---------- month scenes: background colours, one accent and a drawing for each month (Bangladesh seasons) ----------
  const TAU = Math.PI * 2;
  function rng(seed) { let a = seed * 9301 + 49297; return () => ((a = (a * 9301 + 49297) % 233280) / 233280); }
  function at(g, x, y, rot, k, fn) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); fn(); g.restore(); }
  function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function line(g, pts, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else g.lineTo(pts[2], pts[3]); g.stroke(); }
  // a leaf or petal growing from the origin along +x
  function blade(g, len, wid, c0, c1, vein) {
    g.fillStyle = lin(g, 0, 0, len, 0, [c0, c1]); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.45, -wid, len, 0); g.quadraticCurveTo(len * 0.45, wid, 0, 0); g.fill();
    if (vein) line(g, [len * 0.08, 0, len * 0.88, 0], 2, vein);
  }
  const leaf = (g, x, y, a, len, c0, c1) => at(g, x, y, a, 1, () => blade(g, len, len * 0.3, c0, c1, "rgba(255,255,255,.22)"));
  function flower(g, x, y, k, n, len, wid, c0, c1, mid, rot = 0) { at(g, x, y, rot, k, () => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i * TAU) / n); blade(g, len, wid, c0, c1); g.restore(); } if (mid) dot(g, 0, 0, len * 0.2, mid); }); }
  function cloud(g, x, y, k, c) { at(g, x, y, 0, k, () => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.arc(56, -24, 58, 0, TAU); g.arc(122, -4, 48, 0, TAU); g.rect(-6, -2, 134, 46); g.fill(); }); }
  function haze(g, x, y, rx, ry, c) { at(g, x, y, 0, 1, () => { g.scale(1, ry / rx); glow(g, 0, 0, rx, c); }); }

  function palash(g, x, y, k, rot) { // flame of the forest: curved claw petals
    at(g, x, y, rot, k, () => {
      [-0.9, -0.45, 0, 0.45, 0.9].forEach((a) => { g.save(); g.rotate(a); g.fillStyle = lin(g, 0, 0, 90, 0, ["#D8310F", "#FF9A3C"]); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(50, -34, 96, -14); g.quadraticCurveTo(54, 2, 0, 12); g.fill(); g.restore(); });
      dot(g, -4, 2, 17, "#3A1512");
    });
  }
  function palm(g, x, y, k, c) { // date palm
    at(g, x, y, 0, k, () => {
      line(g, [0, 0, 14, -130, 4, -260], 20, c);
      for (let i = 0; i < 13; i++) { const a = -Math.PI + (i * Math.PI) / 12, ex = 4 + Math.cos(a) * 128, ey = -262 + Math.sin(a) * 84 + 34; line(g, [4, -262, 4 + Math.cos(a) * 82, -262 + Math.sin(a) * 128, ex, ey], 9, c); }
      g.fillStyle = "#B5673A"; g.beginPath(); g.ellipse(28, -206, 19, 21, 0, 0, TAU); g.fill(); g.fillStyle = "#8A4A26"; g.fillRect(17, -232, 22, 9);
    });
  }
  function alpona(g, x, y, k) {
    at(g, x, y, 0, k, () => {
      g.strokeStyle = "#FFF6EC"; g.lineWidth = 6;
      [70, 168, 286].forEach((r) => { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); });
      for (let i = 0; i < 12; i++) { g.save(); g.rotate((i * TAU) / 12); g.translate(74, 0); blade(g, 88, 26, "#FFF6EC", "#FFF6EC"); g.restore(); }
      for (let i = 0; i < 20; i++) { g.save(); g.rotate((i * TAU) / 20); g.beginPath(); g.moveTo(172, -24); g.quadraticCurveTo(268, -30, 278, 0); g.quadraticCurveTo(268, 30, 172, 24); g.stroke(); dot(g, 224, 0, 10, "#FFC917"); dot(g, 312, 0, 9, "#FFF6EC"); g.restore(); }
      dot(g, 0, 0, 34, "#FFC917");
    });
  }
  function mango(g, x, y, k) {
    line(g, [x, y - 120 * k, x + 8 * k, y - 80 * k, x, y - 44 * k], 5 * k, "#6E8B3A");
    at(g, x, y, 0.22, k, () => { const l = g.createRadialGradient(-16, -18, 6, 0, 8, 74); l.addColorStop(0, "#FFF0A0"); l.addColorStop(0.45, "#FFC02E"); l.addColorStop(1, "#D9600F"); g.fillStyle = l; g.beginPath(); g.moveTo(0, -50); g.bezierCurveTo(52, -50, 60, 24, 14, 64); g.bezierCurveTo(-14, 80, -58, 34, -44, -14); g.bezierCurveTo(-36, -44, -18, -50, 0, -50); g.fill(); g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.ellipse(-20, -16, 7, 18, 0.4, 0, TAU); g.fill(); });
  }
  function kadam(g, x, y, r) {
    for (let i = 0; i < 64; i++) { const a = (i * TAU) / 64; line(g, [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, x + Math.cos(a) * r * 1.24, y + Math.sin(a) * r * 1.24], 2.5, "#FFF3D6"); dot(g, x + Math.cos(a) * r * 1.26, y + Math.sin(a) * r * 1.26, 3.4, "#FFFFFF"); }
    const l = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 4, x, y, r); l.addColorStop(0, "#FFE08A"); l.addColorStop(0.6, "#F7A325"); l.addColorStop(1, "#C76A0C"); g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    const q = rng(r | 0); for (let i = 0; i < 70; i++) { const a = q() * TAU, d = Math.sqrt(q()) * r * 0.92; dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d, 2.4, "rgba(255,246,214,.85)"); }
  }
  function lily(g, x, y, k) { // shapla
    at(g, x, y, 0, k, () => {
      g.fillStyle = "#2F7A5C"; g.beginPath(); g.ellipse(0, 26, 150, 34, 0, 0.25, TAU - 0.1); g.lineTo(0, 26); g.fill();
      [[7, 118, 26, "#C9B8F2", "#FFFFFF"], [5, 88, 24, "#E3D8FB", "#FFFFFF"]].forEach(([n, len, wid, a, b]) => { for (let i = 0; i < n; i++) { g.save(); g.translate(0, 18); g.rotate(-Math.PI + 0.22 + (i * (Math.PI - 0.44)) / (n - 1)); blade(g, len, wid, a, b); g.restore(); } });
      for (let i = 0; i < 9; i++) line(g, [0, 14, -26 + i * 6.5, -26 - (i % 2) * 8], 4, "#FFC917");
    });
  }
  function kash(g, x, y, h, bend, q) {
    const ex = x + bend, ey = y - h; line(g, [x, y, x + bend * 0.2, y - h * 0.6, ex, ey], 4, "#9DB07A");
    for (let i = 0; i < 46; i++) { const t = i / 46, px = ex - bend * 0.55 * t, py = ey + h * 0.42 * t, s = 9 + 27 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.05)); line(g, [px, py, px + s * (q() - 0.2) + bend * 0.12, py - 8 - q() * 16], 3, `rgba(255,255,255,${0.5 + q() * 0.45})`); line(g, [px, py, px - s * q() * 0.9, py - 4 - q() * 14], 3, `rgba(255,252,240,${0.4 + q() * 0.4})`); }
  }
  function paddy(g, x, y, h, bend) {
    const ex = x + bend, ey = y - h; line(g, [x, y, x + bend * 0.05, y - h * 0.8, ex, ey], 5, "#B98A22");
    leaf(g, x, y - h * 0.3, bend > 0 ? -1 : -2.1, h * 0.4, "#6F6A1A", "#C9A42F");
    for (let i = 0; i < 13; i++) { const s = Math.sign(bend), px = ex + s * (i * 7), py = ey + i * i * 0.95 + i * 2; [-1, 1].forEach((d) => at(g, px, py, 0.9 * s + d * 0.55 + (s < 0 ? Math.PI : 0), 1, () => blade(g, 27, 11, "#D98E12", "#FFE07A"))); }
  }
  function bird(g, x, y, k, c) { line(g, [x - 26 * k, y - 8 * k, x - 12 * k, y - 18 * k, x, y], 4 * k, c); line(g, [x, y, x + 12 * k, y - 18 * k, x + 26 * k, y - 8 * k], 4 * k, c); }

  // bg = top and bottom colour, ac = accent. b = height of the ground line for plants that grow up from below.
  const SCENE = [
    { bg: ["#4F7F9F", "#17364D", "#0A1A27"], ac: "#CDEBFF", art(g, w, h, b) { dot(g, 950, 262, 62, "rgba(255,240,214,.9)"); glow(g, 950, 262, 210, "rgba(255,236,200,0.4)"); palm(g, 92, b, 1, "#0C2130"); palm(g, 1000, b + 10, 0.84, "#0F2738"); [[200, b - 60, 420], [880, b - 30, 420], [840, 330, 380], [140, 330, 300]].forEach(([x, y, r]) => haze(g, x, y, r, 66, "rgba(222,240,250,0.42)")); } },
    { bg: ["#7A1F16", "#3D0D0E", "#170607"], ac: "#FFB26B", art(g, w, h, b) { line(g, [1090, 190, 960, 230, 800, 226], 15, "#24100D"); line(g, [980, 224, 990, 320, 950, 400], 10, "#24100D"); [[812, 222, 0.8, 2.6], [886, 226, 0.92, 1.9], [968, 250, 1, 2.3], [1030, 214, 0.9, 1.2], [992, 330, 0.95, 0.9], [950, 392, 0.85, 1.9]].forEach((a) => palash(g, ...a)); line(g, [-10, b - 20, 70, b - 90, 130, b - 190], 13, "#24100D"); [[36, b - 60, 0.95, -0.3], [84, b - 120, 0.9, -2.4], [128, b - 190, 0.9, -1.2]].forEach((a) => palash(g, ...a)); [[988, b - 30, 0.55, 0.5], [900, b + 2, 0.45, 2.2]].forEach((a) => palash(g, ...a)); } },
    { bg: ["#96286C", "#4C1040", "#1C0618"], ac: "#FFB3DD", art(g, w, h, b) { const q = rng(3); line(g, [1090, 180, 960, 260, 790, 218], 9, "#2C1226"); line(g, [1090, 260, 1010, 360, 980, 470], 8, "#2C1226"); line(g, [-10, b, 60, b - 80, 60, b - 230], 9, "#2C1226"); [[800, 216], [858, 236], [916, 244], [974, 232], [1036, 206], [1040, 300], [1006, 362], [990, 430], [46, b - 40], [70, b - 110], [40, b - 170], [74, b - 226], [1010, b - 20], [950, b]].forEach(([x, y]) => { leaf(g, x, y, q() * 6, 74, "#1F5A3C", "#5FB07A"); flower(g, x, y, 1, 3, 56, 34, "#E0218A", "#FF9AD2", "#FFF4C8", q() * 6); }); } },
    { bg: ["#C4202B", "#8A0F1C", "#40060D"], ac: "#FFE08A", art(g, w, h, b) { g.globalAlpha = 0.92; alpona(g, 1062, 358, 0.6); alpona(g, 20, b - 40, 0.62); g.globalAlpha = 0.5; alpona(g, 1070, b, 0.4); g.globalAlpha = 1; } },
    { bg: ["#5C8A22", "#264D14", "#0C1D08"], ac: "#FFD84D", art(g, w, h, b) { line(g, [1090, 176, 950, 190, 790, 176], 14, "#3B2A16"); [[800, 178, 2.5], [850, 180, 1.9], [905, 186, 2.3], [960, 186, 0.7], [1010, 184, 2], [1052, 180, 1.1], [880, 184, 0.8]].forEach(([x, y, a]) => leaf(g, x, y, a, 132, "#1E5A22", "#7DBB3C")); mango(g, 852, 292, 0.8); mango(g, 958, 326, 1.02); mango(g, 1036, 288, 0.86); [[-10, b - 20, -0.9], [-10, b - 60, -0.4], [-10, b, -0.15], [10, b + 10, -1.3], [1090, b, -2.5], [1090, b - 40, -2.9], [1080, b + 14, -2]].forEach(([x, y, a]) => leaf(g, x, y, a, 190, "#1E5A22", "#7DBB3C")); mango(g, 96, b - 34, 0.84); } },
    { bg: ["#1F8A72", "#0C4A41", "#05201D"], ac: "#FFD27A", art(g, w, h, b) { [[1090, 210, 2.7], [1090, 270, 2.95], [1090, 340, 2.4], [1090, 420, 2.9]].forEach(([x, y, a]) => leaf(g, x, y, a, 270, "#0C4F33", "#4DB56F")); kadam(g, 858, 262, 48); kadam(g, 986, 318, 62); [[-10, b, -0.8], [-10, b - 60, -0.3], [-10, b + 10, -0.1], [1090, b, -2.5], [1090, b + 10, -2.95]].forEach(([x, y, a]) => leaf(g, x, y, a, 240, "#0C4F33", "#4DB56F")); kadam(g, 96, b - 74, 54); kadam(g, 1000, b - 28, 40); } },
    { bg: ["#486480", "#1D3A52", "#081621"], ac: "#9FE0FF", art(g, w, h, b) { const q = rng(7); cloud(g, 770, 236, 1.05, "#8FA6B8"); cloud(g, 894, 278, 1.3, "#C3D2DD"); cloud(g, -30, 316, 0.95, "#7E96A9"); for (let i = 0; i < 150; i++) { const x = q() * (w + 100), y = 330 + q() * (h - 330), l = 26 + q() * 46; line(g, [x, y, x - l * 0.3, y + l], 3, `rgba(190,226,246,${0.16 + q() * 0.4})`); } g.lineWidth = 4; [[110, b - 26, 84], [968, b - 20, 100], [110, b - 26, 46], [968, b - 20, 56]].forEach(([x, y, r]) => { g.strokeStyle = "rgba(196,232,250,.7)"; g.beginPath(); g.ellipse(x, y, r, r * 0.27, 0, 0, TAU); g.stroke(); }); } },
    { bg: ["#4B4FB8", "#22266E", "#0B0D30"], ac: "#D9CCFF", art(g, w, h, b) { dot(g, 960, 270, 58, "#FFF4D2"); glow(g, 960, 270, 230, "rgba(255,240,200,0.42)"); g.lineWidth = 4; for (let i = 0; i < 7; i++) { g.strokeStyle = `rgba(190,196,255,${0.32 - i * 0.03})`; g.beginPath(); g.ellipse(i % 2 ? 110 : 970, b - 120 + i * 22, 190 - i * 8, 10, 0, 0, TAU); g.stroke(); } lily(g, 116, b - 52, 0.98); lily(g, 978, b - 36, 0.86); } },
    { bg: ["#8A5A9E", "#472A5E", "#1A0E27"], ac: "#FFC59A", art(g, w, h, b) { const q = rng(11), s = (x, y, k) => flower(g, x, y, k, 6, 54, 21, "#FFF7EE", "#FFFFFF", "#FF7A1F", q() * 6); line(g, [1090, 176, 960, 232, 800, 206], 10, "#24142F"); [[830, 212, 2.2], [900, 222, 0.9], [980, 218, 1.9], [1040, 200, 0.9]].forEach(([x, y, a]) => leaf(g, x, y, a, 104, "#1D5A40", "#63A877")); [[806, 210, 0.86], [876, 238, 1], [950, 216, 0.95], [1024, 236, 1.06], [1000, 336, 0.8], [1046, 430, 0.62], [60, b - 30, 1.1], [142, b - 4, 0.9], [44, b - 130, 0.8], [130, b - 104, 0.62], [1022, b - 24, 1.05], [938, b + 2, 0.76], [1040, b - 132, 0.66]].forEach((a) => s(...a)); } },
    { bg: ["#4AA6DC", "#1D6A9F", "#0B2F4B"], ac: "#FFF0B8", art(g, w, h, b) { const q = rng(5); cloud(g, 800, 256, 1, "rgba(255,255,255,.95)"); cloud(g, 930, 330, 0.8, "rgba(255,255,255,.72)"); cloud(g, 10, 318, 0.72, "rgba(255,255,255,.7)"); bird(g, 720, 226, 0.9, "#0B2F4B"); bird(g, 668, 254, 0.65, "#0B2F4B"); [[20, 330, 60], [74, 270, 70], [130, 200, 60], [-10, 240, 70], [1064, 320, -70], [1010, 260, -60], [950, 180, -56], [1090, 230, -60]].forEach(([x, t, d]) => kash(g, x, b + 16, t, d, q)); } },
    { bg: ["#C98A1C", "#6E4208", "#261503"], ac: "#FFE79A", art(g, w, h, b) { dot(g, 950, 276, 66, "#FFE9A8"); glow(g, 950, 276, 260, "rgba(255,226,140,0.55)"); bird(g, 800, 250, 0.9, "#4A2A06"); bird(g, 748, 282, 0.6, "#4A2A06"); [[24, 330, 46], [70, 260, 56], [120, 190, 50], [-6, 210, 60], [1056, 330, -46], [1008, 260, -56], [960, 190, -50], [1086, 210, -60]].forEach(([x, t, d]) => paddy(g, x, b + 16, t, d)); } },
    { bg: ["#1A0E0C", "#0C0A0A", "#0C0A0A"], ac: "#FFC917", art(g, w, h) { glow(g, w, 0, 820, "rgba(150,42,24,0.75)"); glow(g, 0, h, 760, "rgba(150,108,0,0.42)"); } },
  ];
  function scene(g, ym, w, h, b) {
    const s = SCENE[parse(ym).m]; g.fillStyle = lin(g, 0, 0, 0, h, s.bg); g.fillRect(0, 0, w, h); g.save(); s.art(g, w, h, b); g.restore();
    return s.ac;
  }

  // The dial: one blade per day of the month, clockwise from the top. 24-hour duties reach further out.
  function drawMe(ym, p) {
    const st = stats(ym, p.id), n = st.days.length, [cv, g] = canvas(1080, 1440), cx = 540, cy = 690, r0 = 214, ac = scene(g, ym, 1080, 1440, 1112);
    if (parse(ym).m !== 11) { dot(g, cx, cy, 428, "rgba(8,7,9,.76)"); g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 2; g.stroke(); } // dark plate keeps the dial readable
    text(g, MON[parse(ym).m], 70, 150, 104, { w: 900, max: 700 });
    text(g, String(parse(ym).y), 1010, 150, 60, { w: 900, align: "right", color: ac });
    text(g, p.name, 72, 218, 42, { max: 936, color: C.white });
    const step = (Math.PI * 2) / n, gap = 0.022;
    st.days.forEach((v, i) => {
      const a0 = -Math.PI / 2 + i * step + gap, a1 = a0 + step - gap * 2, r1 = v === "M11" ? 372 : v ? 328 : 262, cs = GRAD[v || "off"];
      const l = g.createRadialGradient(cx, cy, r0, cx, cy, r1); l.addColorStop(0, cs[2]); l.addColorStop(0.55, cs[1]); l.addColorStop(1, cs[0]);
      g.beginPath(); g.arc(cx, cy, r1, a0, a1); g.arc(cx, cy, r0 + 14, a1, a0, true); g.closePath(); g.fillStyle = l; g.fill();
      if (v) { g.beginPath(); g.arc(cx, cy, r1 - 4, a0 + 0.012, a1 - 0.012); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 4; g.stroke(); }
      const am = (a0 + a1) / 2; g.textBaseline = "middle";
      text(g, String(i + 1), cx + Math.cos(am) * 400, cy + Math.sin(am) * 400 + 2, 24, { align: "center", color: v ? C.white : "#A79C95" });
      g.textBaseline = "alphabetic";
    });
    // glossy hub
    g.save(); g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 40; g.beginPath(); g.arc(cx, cy, r0 - 6, 0, 7); g.fillStyle = lin(g, 0, cy - r0, 0, cy + r0, ["#4A4240", "#1A1615", "#080606"]); g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(cx, cy, r0 - 6, 0, 7); g.clip();
    g.fillStyle = lin(g, 0, cy - r0, 0, cy - 20, ["rgba(255,255,255,.34)", "rgba(255,255,255,.03)"]); g.beginPath(); g.ellipse(cx, cy - 158, 190, 110, 0, 0, 7); g.fill(); g.restore();
    text(g, String(st.hours), cx, cy + 46, 156, { w: 900, align: "center", max: 370 });
    text(g, "hours", cx, cy + 96, 40, { align: "center", color: ac });
    text(g, plural(st.total, "duty").replace("dutys", "duties"), cx, cy + 146, 32, { align: "center", color: C.muted });
    [["M5", "M5 Morning"], ["K2", "K2 Night"], ["M11", "M11 24 hour"]].forEach(([k, l], i) => tile(g, k, 70 + i * 320, 1126, 300, 152, st.c[k], l));
    const facts = [["Longest break", plural(st.best, "day")], ["Fridays on duty", String(st.fri)], ["Most often with", st.mate ? st.mate.name : "—"]];
    facts.forEach(([a, b], i) => { const x = 74 + i * 320; text(g, a, x, 1336, 25, { color: "#E4DDD7" }); text(g, b, x, 1380, 36, { max: i === 2 ? 296 : 290 }); });
    return cv;
  }

  let token = 0;
  function build(tries = 0) {
    const sh = S.sheet, my = ++token; if (!sh || sh.type !== "mcard") return;
    sh.blob = null; sh.err = "";
    X.ensure(sh.ym);
    if (!S.loaded[sh.ym]) {
      if (tries > 40) { sh.err = "Could not load this month. Check the connection."; X.paint(); return; }
      setTimeout(() => { if (my === token) build(tries + 1); }, 250); return;
    }
    const has = X.person() && Object.values((S.rosters[sh.ym] || {})[X.me()] || {}).some((v) => HRS[v]);
    if (!has) { sh.err = "No duties in this month."; X.paint(); return; }
    fonts().then(() => {
      if (my !== token || S.sheet !== sh) return;
      const cv = drawMe(sh.ym, X.person());
      cv.toBlob((b) => {
        if (my !== token || S.sheet !== sh) return;
        if (!b) { sh.err = "Could not make the picture."; X.paint(); return; }
        if (sh.url) URL.revokeObjectURL(sh.url);
        sh.blob = b; sh.url = URL.createObjectURL(b); X.paint();
        if (!sh.party && finished(sh.ym)) { sh.party = true; party(); }
      }, "image/png");
    });
  }
  // all of my duties in that month are behind me
  function finished(ym) {
    const cur = ymOf(S.now); if (ym !== cur) return ym < cur;
    const d = S.now.getDate(); for (let i = d; i <= daysIn(ym); i++) if (duty(ym, X.me(), i)) return false; return true;
  }
  function party() {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const w = document.createElement("div"); w.className = "xparty"; w.setAttribute("aria-hidden", "true");
    const cs = [C.yellow, "#FFFFFF", C.brick, "#4A4240"];
    w.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cs[i % 4]};animation-delay:${(Math.random() * 0.7).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.4).toFixed(2)}s"></i>`).join("");
    document.body.appendChild(w); setTimeout(() => w.remove(), 4200);
  }
  // ---------- full sheet: fit every row on the screen ----------
  function fit() {
    const tw = document.querySelector(".tw"); document.body.classList.toggle("xsheet", !!tw); if (!tw) return;
    const nav = document.querySelector(".nav-in"), rows = tw.querySelectorAll("tbody tr").length; if (!nav || !rows) return;
    const top = tw.getBoundingClientRect().top + window.scrollY, head = tw.querySelector("thead").offsetHeight;
    const wide = matchMedia("(min-width:1000px)").matches, foot = wide ? tw.querySelector("tfoot").offsetHeight + 60 : 0; // laptop: the menu is at the side, so the totals and the legend fit too
    const h = Math.floor(((wide ? window.innerHeight - foot : nav.getBoundingClientRect().top - 8) - top - head) / rows);
    const rh = Math.max(24, Math.min(wide ? 46 : 40, h)); tw.style.setProperty("--rh", rh + "px");
    tw.querySelectorAll("tbody .nm").forEach((el) => { el.style.fontSize = ""; for (let z = wide ? 13 : 10.5; el.offsetHeight > rh && z >= 8; z -= 0.5) el.style.fontSize = z + "px"; }); // very long names get smaller, rows stay even
  }
  window.addEventListener("resize", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  // ---------- full sheet: print on one A4 page, landscape ----------
  const PW = 3508, PH = 2480; // A4 at 300 dpi
  // Made for a black and white printer: M5 white, K2 grey, M11 black. A duty changed after upload has a thick frame and a corner mark.
  function drawPrint(ym) {
    const bg = { M5: "#FFFFFF", K2: "#CFCFCF", M11: "#000000" }, on = { M5: "#000000", K2: "#000000", M11: "#FFFFFF" };
    const cv = document.createElement("canvas"); cv.width = PW; cv.height = PH;
    const g = cv.getContext("2d"), n = daysIn(ym), ppl = S.people, base = (S.months[ym] || {}).base, ink = "#000000";
    g.fillStyle = "#fff"; g.fillRect(0, 0, PW, PH);
    const M = 100, y0 = 250, wS = 72, wN = 590, wI = 180, x1 = M + wS + wN + wI, dw = (PW - M - x1) / n;
    const hh = 124, rh = Math.min(138, (PH - y0 - hh - 170) / ppl.length), fs = Math.min(42, rh * 0.42), yb = y0 + hh + ppl.length * rh;
    text(g, "MICU duty roster", M, 186, 78, { color: ink }); text(g, label(ym), PW - M, 186, 78, { align: "right", color: ink });
    const mid = (t, x, w, y, h, z, o = {}) => { g.textBaseline = "middle"; text(g, String(t), o.left ? x + 14 : x + w / 2, y + h / 2 + 2, z, { align: o.left ? "left" : "center", color: o.c || ink, max: w - (o.left ? 24 : 10) }); g.textBaseline = "alphabetic"; };
    mid("No", M, wS, y0, hh, 32); mid("Name", M + wS, wN, y0, hh, 40, { left: true }); mid("ID", M + wS + wN, wI, y0, hh, 40);
    for (let d = 1; d <= n; d++) { const x = x1 + (d - 1) * dw; mid(d, x, dw, y0 + 6, hh * 0.56, 44); mid(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dowOf(ym, d)], x, dw, y0 + hh * 0.52, hh * 0.46, 32); }
    const changed = [];
    ppl.forEach((p, i) => {
      const y = y0 + hh + i * rh;
      mid(i + 1, M, wS, y, rh, fs); mid(p.name, M + wS, wN, y, rh, fs, { left: true }); mid(p.id, M + wS + wN, wI, y, rh, fs);
      for (let d = 1; d <= n; d++) {
        const x = x1 + (d - 1) * dw, k = duty(ym, p.id, d), ch = !!base && (((base[p.id] || {})[pad(d)]) || "") !== k;
        if (k) { g.fillStyle = bg[k]; g.fillRect(x, y, dw, rh); }
        if (ch) changed.push([x, y, k]);
        if (k || ch) mid(k || "OFF", x + (ch ? 6 : 0), dw - (ch ? 12 : 0), y, rh, 40, { c: k ? on[k] : ink });
      }
    });
    const ln = (a, b, c, d, w) => { g.strokeStyle = w > 3 ? ink : "#555555"; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    for (let i = 0; i <= ppl.length; i++) ln(M, y0 + hh + i * rh, PW - M, y0 + hh + i * rh, i && i < ppl.length ? 2.5 : 5);
    ln(M, y0, PW - M, y0, 5); [M, x1, PW - M].forEach((x) => ln(x, y0, x, yb, 5)); [M + wS, M + wS + wN].forEach((x) => ln(x, y0, x, yb, 2.5));
    for (let d = 1; d < n; d++) ln(x1 + d * dw, y0, x1 + d * dw, yb, 2.5);
    const mark = (x, y, w, h, k) => {
      g.strokeStyle = "#fff"; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, w - 16, h - 16);
      g.strokeStyle = "#000"; g.lineWidth = 15; g.strokeRect(x, y, w, h);
      g.fillStyle = k === "M11" ? "#fff" : "#000"; g.beginPath(); g.moveTo(x + w - 44, y + 7); g.lineTo(x + w - 7, y + 7); g.lineTo(x + w - 7, y + 44); g.fill();
    };
    changed.forEach(([x, y, k]) => mark(x, y, dw, rh, k));
    if (changed.length) { mark(M + 4, yb + 34, 74, 74, ""); text(g, "Changed duty", M + 100, yb + 85, 40, { color: ink }); }
    return cv;
  }
  // one JPEG on one A4 landscape page
  async function toPdf(jpg) {
    const img = new Uint8Array(await jpg.arrayBuffer()), enc = new TextEncoder(), parts = [], off = []; let len = 0;
    const put = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (i, body) => { off[i] = len; put(i + " 0 obj\n"); body(); put("\nendobj\n"); };
    const cmd = "q 841.89 0 0 595.28 0 0 cm /I Do Q";
    put("%PDF-1.4\n");
    obj(1, () => put("<</Type/Catalog/Pages 2 0 R>>")); obj(2, () => put("<</Type/Pages/Kids[3 0 R]/Count 1>>"));
    obj(3, () => put("<</Type/Page/Parent 2 0 R/MediaBox[0 0 841.89 595.28]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>"));
    obj(4, () => { put(`<</Type/XObject/Subtype/Image/Width ${PW}/Height ${PH}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>\nstream\n`); put(img); put("\nendstream"); });
    obj(5, () => put(`<</Length ${cmd.length}>>\nstream\n${cmd}\nendstream`));
    const x = len; put("xref\n0 6\n0000000000 65535 f \n" + [1, 2, 3, 4, 5].map((i) => String(off[i]).padStart(10, "0") + " 00000 n \n").join("") + `trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(parts, { type: "application/pdf" });
  }
  async function buildPrint(sh) {
    try {
      await fonts(); const cv = drawPrint(sh.ym), jpg = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.93));
      cv.width = cv.height = 0; const pdf = await toPdf(jpg); if (S.sheet !== sh) return;
      sh.url = URL.createObjectURL(jpg); sh.pdf = new File([pdf], `MICU_Roster_${sh.ym}.pdf`, { type: "application/pdf" });
    } catch (e) { sh.err = "Could not make the page."; }
    if (S.sheet === sh) X.paint();
  }
  const phone = () => matchMedia("(pointer:coarse)").matches;
  function printSheet(sh) {
    const dis = sh.pdf ? "" : "disabled";
    return `<div class="stitle">Print ${label(sh.ym)}</div><p class="sentence" style="margin:6px 0 12px">One A4 page, sideways, made for a black and white printer.${phone() ? " Tap Print, then choose Print in the list that opens." : ""}</p>
      <div class="xpic xpage">${sh.err ? `<div class="empty-msg">${sh.err}</div>` : sh.url ? `<img src="${sh.url}" alt="Print page, ${label(sh.ym)}">` : '<div class="empty-msg">Making the page…</div>'}</div>
      <div class="sheet-actions"><button class="btn" data-act="closeSheet">Close</button><button class="btn" data-act="xPdf" ${dis}>Save PDF</button><button class="btn accent" data-act="xDoPrint" ${dis}>Print</button></div>`;
  }

  function sheet(sh) {
    if (sh.type === "xprint") return printSheet(sh);
    return `<div class="monthbar" style="margin-top:0"><span class="m">${label(sh.ym)}</span><div class="nav"><button data-act="xMon" data-d="-1" aria-label="Previous month">‹</button><button data-act="xMon" data-d="1" aria-label="Next month">›</button></div></div>
      <div class="xpic">${sh.err ? `<div class="empty-msg">${X.esc(sh.err)}</div>` : sh.blob ? `<img src="${sh.url}" alt="My month card, ${label(sh.ym)}">` : '<div class="empty-msg">Making the picture…</div>'}</div>
      <div class="sheet-actions"><button class="btn" data-act="xSave" ${sh.blob ? "" : "disabled"}>Save</button><button class="btn" data-act="xShare" ${sh.blob ? "" : "disabled"}>Share</button><button class="btn done" data-act="closeSheet">Close</button></div>`;
  }
  const file = () => { const sh = S.sheet; return sh && sh.blob ? new File([sh.blob], `MICU_My_${sh.ym}.png`, { type: "image/png" }) : null; };

  const actions = {
    xPrint() { if (!S.people.length || !S.loaded[S.ym]) return; const sh = { type: "xprint", ym: S.ym }; X.open(sh); buildPrint(sh); },
    xPdf() { const f = S.sheet && S.sheet.pdf; if (f) { X.download(f); X.toast("PDF saved"); } },
    async xDoPrint() {
      const sh = S.sheet; if (!sh || !sh.pdf) return;
      if (phone() && navigator.canShare && navigator.canShare({ files: [sh.pdf] })) {
        try { await navigator.share({ files: [sh.pdf] }); } catch (e) { if (e && e.name !== "AbortError") X.toast("Could not open the list. Use Save PDF."); }
        return;
      }
      let im = document.getElementById("xprint"); if (!im) { im = document.createElement("img"); im.id = "xprint"; im.alt = ""; document.body.appendChild(im); }
      im.src = sh.url; try { await im.decode(); } catch (e) { /* print anyway */ }
      document.body.classList.add("xprinting"); window.addEventListener("afterprint", () => document.body.classList.remove("xprinting"), { once: true }); window.print();
    },
    devDrawer() { S.devOpen = !S.devOpen; X.render(); },
    xLogMon(el) { // change log: one roster month at a time
      const n = new Date(), k = +el.dataset.d, d = k ? new Date(+S.logYm.slice(0, 4), +S.logYm.slice(5, 7) - 1 + k, 1) : n;
      const ym = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); if (ym === S.logYm) return;
      S.logYm = ym; S.log = []; S.logWait = true; S.logOpen = null; X.render(); X.logLoad();
    },
    xLogDay(el) { const open = el.getAttribute("aria-expanded") === "true"; S.logOpen = open ? "" : el.dataset.k; X.render(); },
    fontDrawer() { S.fontOpen = !S.fontOpen; X.render(); },
    xCard() { X.open({ type: "mcard", ym: cardMonth() }); build(); },
    xMon(el) { S.sheet.ym = shift(S.sheet.ym, +el.dataset.d); S.sheet.blob = null; S.sheet.err = ""; S.sheet.party = false; X.paint(); build(); },
    xSave() { const f = file(); if (f) { X.download(f); X.toast("Picture saved"); } },
    async xShare() {
      const f = file(); if (!f) return;
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        try { await navigator.share({ files: [f] }); } catch (e) { if (e && e.name !== "AbortError") X.toast("Share failed"); }
      } else { X.download(f); X.toast("Sharing is not available here, the picture was saved"); }
    },
  };
  return {
    init(x) { X = x; S = x.S; return actions; },
    top: () => (X ? nowHome() : ""), home: () => (X ? cardHome() : ""), sheet, fit,
  };
})();
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const o = document.getElementById("overlay"); if (o && o.classList.contains("open")) o.click(); } });
