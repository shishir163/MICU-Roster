// MICU Roster: Tri Calendar (Bangla, English, Hijri), holidays and the greeting on Home. Loaded after requests.js and before app.js.
// Data saved: settings/app.moon = { "1448-09": -1 | 0 | 1 }, the admin's moon sighting for one Hijri month. Nothing here changes a duty.
(() => {
  const M = window.MICU_X, DAY = 864e5, pad = (n) => String(n).padStart(2, "0");
  const ms = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)), iso = (t) => new Date(t).toISOString().slice(0, 10), add = (s, n) => iso(ms(s) + n * DAY);
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  const bn = (n) => String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯"[c]), ar = (n) => String(n).replace(/\d/g, (c) => "٠١٢٣٤٥٦٧٨٩"[c]);
  const GM = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const BM = ["বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", "ভাদ্র", "আশ্বিন", "কার্তিক", "অগ্রহায়ণ", "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"], SE = ["গ্রীষ্ম", "বর্ষা", "শরৎ", "হেমন্ত", "শীত", "বসন্ত"];
  const HB = ["মহররম", "সফর", "রবিউল আউয়াল", "রবিউস সানি", "জমাদিউল আউয়াল", "জমাদিউস সানি", "রজব", "শাবান", "রমজান", "শাওয়াল", "জিলকদ", "জিলহজ"];
  const HA = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
  const HE = ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Akhira", "Rajab", "Shaban", "Ramadan", "Shawwal", "Zilqad", "Zilhaj"];
  let X = null, S = null, cur = "", moonOpen = false;

  // ---------- Bangla: Bangla Academy rule since 2019 (first six months 31 days, Falgun 29 or 30, the rest 30) ----------
  function bangla(s) {
    const y = +s.slice(0, 4), before = ms(s) < Date.UTC(y, 3, 14), gy = before ? y - 1 : y, leap = new Date(Date.UTC(gy + 1, 1, 29)).getUTCMonth() === 1;
    let n = Math.round((ms(s) - Date.UTC(gy, 3, 14)) / DAY), m = 0;
    for (const l of [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, leap ? 30 : 29, 30]) { if (n < l) break; n -= l; m++; }
    return { y: gy - 593, m, d: n + 1 };
  }

  // ---------- Hijri: Umm al-Qura month lengths, begun one day later as in Bangladesh, then the admin's moon sighting ----------
  const T0 = "2024-07-07", Y0 = 1446, LEN = "01110110010010111010101001011011010100101011011010100101011011100100110110110010010110110101001010110110101001011010110100101010111010010010111101001001011101100100101101101010010101101010110010101101011";
  const key = (i) => Y0 + Math.floor(i / 12) + "-" + pad((i % 12) + 1), moon = () => (S && S.settings && S.settings.moon) || {};
  const base = []; { let t = ms(T0) + DAY; for (const c of LEN) { base.push(t); t += (29 + +c) * DAY; } }
  let memo = "", ST = [];
  function starts() {
    const m = moon(), k = JSON.stringify(m); if (k === memo && ST.length) return ST;
    memo = k; ST = [];
    base.forEach((b, i) => { let t = b + Math.max(-1, Math.min(1, +m[key(i)] || 0)) * DAY; if (i) t = Math.max(ST[i - 1] + 29 * DAY, Math.min(ST[i - 1] + 30 * DAY, t)); ST.push(t); }); // a lunar month is always 29 or 30 days
    HC = {}; return ST;
  }
  function hijri(s) { const a = starts(), t = ms(s); if (t < a[0] || t >= a[a.length - 1]) return null; let i = Math.floor((t - a[0]) / DAY / 29.6); while (i + 1 < a.length && a[i + 1] <= t) i++; while (a[i] > t) i--; return { y: Y0 + Math.floor(i / 12), m: i % 12, d: Math.round((t - a[i]) / DAY) + 1, i }; }

  // ---------- holidays. k: g = general, x = executive order, o = special day (not a government holiday) ----------
  const FIX = [["01-01", "o", "English New Year", "ইংরেজি নববর্ষ"], ["02-14", "o", "Pohela Falgun", "পহেলা ফাল্গুন"], ["02-21", "g", "Shaheed Day, Mother Language Day", "শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবস"], ["03-26", "g", "Independence Day", "স্বাধীনতা ও জাতীয় দিবস"], ["04-14", "x", "Pohela Boishakh", "বাংলা নববর্ষ"], ["05-01", "g", "May Day", "মে দিবস"], ["08-05", "g", "July Mass Uprising Day", "জুলাই গণ-অভ্যুত্থান দিবস"], ["12-14", "o", "Martyred Intellectuals Day", "শহীদ বুদ্ধিজীবী দিবস"], ["12-16", "g", "Victory Day", "বিজয় দিবস"], ["12-25", "g", "Christmas Day", "বড়দিন"]];
  // Hijri month, day, days to add
  const LUN = [[7, 27, 0, "o", "Shab-e-Meraj", "শবে মেরাজ"], [8, 15, 0, "x", "Shab-e-Barat", "শবে বরাত"], [9, 1, 0, "o", "Ramadan begins", "রমজান শুরু"], [9, 27, 0, "x", "Shab-e-Qadr", "শবে কদর"],
    [10, 1, -2, "x", "Eid-ul-Fitr holiday", "ঈদুল ফিতরের ছুটি"], [10, 1, -1, "x", "Eid-ul-Fitr holiday", "ঈদুল ফিতরের ছুটি"], [10, 1, 0, "g", "Eid-ul-Fitr", "ঈদুল ফিতর"], [10, 1, 1, "x", "Eid-ul-Fitr holiday", "ঈদুল ফিতরের ছুটি"], [10, 1, 2, "x", "Eid-ul-Fitr holiday", "ঈদুল ফিতরের ছুটি"],
    [12, 10, -2, "x", "Eid-ul-Azha holiday", "ঈদুল আজহার ছুটি"], [12, 10, -1, "x", "Eid-ul-Azha holiday", "ঈদুল আজহার ছুটি"], [12, 10, 0, "g", "Eid-ul-Azha", "ঈদুল আজহা"], [12, 10, 1, "x", "Eid-ul-Azha holiday", "ঈদুল আজহার ছুটি"], [12, 10, 2, "x", "Eid-ul-Azha holiday", "ঈদুল আজহার ছুটি"], [12, 10, 3, "x", "Eid-ul-Azha holiday", "ঈদুল আজহার ছুটি"],
    [1, 10, 0, "x", "Ashura", "আশুরা"], [3, 12, 0, "g", "Eid-e-Miladunnabi", "ঈদে মিলাদুন্নবী"]];
  // Dates that only the yearly government list settles. Add a year here when its list is published (each November).
  const LIST = { 2027: [["04-13", "g", "Chaitra Sankranti", "চৈত্র সংক্রান্তি"], ["05-20", "g", "Buddha Purnima", "বুদ্ধ পূর্ণিমা"], ["08-25", "g", "Janmashtami", "জন্মাষ্টমী"], ["10-09", "x", "Durga Puja (Navami)", "দুর্গাপূজা (নবমী)"], ["10-10", "g", "Durga Puja (Bijoya Dashami)", "দুর্গাপূজা (বিজয়া দশমী)"], ["11-07", "g", "Revolution and Solidarity Day", "জাতীয় বিপ্লব ও সংহতি দিবস"],
    ["02-11", "o", "Saraswati Puja", "সরস্বতী পূজা"], ["03-28", "o", "Easter Sunday", "ইস্টার সানডে"], ["09-30", "o", "Mahalaya", "মহালয়া"], ["10-14", "o", "Lakshmi Puja, Prabarana Purnima", "লক্ষ্মীপূজা, প্রবারণা পূর্ণিমা"], ["10-28", "o", "Shyama Puja", "শ্যামাপূজা"]] };
  let HC = {};
  function year(y) {
    starts(); if (HC[y]) return HC[y];
    const a = FIX.concat(LIST[y] || [["04-13", "o", "Chaitra Sankranti", "চৈত্র সংক্রান্তি"]]).map(([d, k, n, b]) => ({ d: y + "-" + d, k, n, b }));
    ST.forEach((t, i) => LUN.forEach(([m, d, p, k, n, b]) => { if (i % 12 !== m - 1) return; const s = iso(t + (d - 1 + p) * DAY); if (+s.slice(0, 4) === y) a.push({ d: s, k, n, b, moon: true }); }));
    ST.forEach((t, i) => { if (i % 12 !== 9) return; let s = t - DAY; while (new Date(s).getUTCDay() !== 5) s -= DAY; const d = iso(s); if (+d.slice(0, 4) === y) a.push({ d, k: "g", n: "Jumatul Bida", b: "জুমাতুল বিদা", moon: true }); }); // last Friday of Ramadan
    const w = { g: 0, x: 1, o: 2 }; a.sort((p, q) => p.d.localeCompare(q.d) || w[p.k] - w[q.k]);
    return (HC[y] = a);
  }
  const on = (s) => year(+s.slice(0, 4)).filter((h) => h.d === s), off = (h) => h.k !== "o", inYm = (ym) => year(+ym.slice(0, 4)).filter((h) => h.d.slice(0, 7) === ym);
  const gap = (a, b) => Math.round((ms(b) - ms(a)) / DAY), inDays = (n) => (n === 0 ? "today" : n === 1 ? "tomorrow" : "in " + n + " days");
  const esc = (x) => X.esc(x), dShort = (s) => WD[new Date(ms(s)).getUTCDay()].slice(0, 3) + ", " + +s.slice(8) + " " + GM[+s.slice(5, 7) - 1].slice(0, 3);

  // ---------- greeting on Home: [from, to] around a day ----------
  const near = (d, a, b, t) => { const n = gap(d, t); return n >= a && n <= b; };
  function greeting(t) {
    const y = +t.slice(0, 4), md = t.slice(5), h = hijri(t), by = bangla(t).y, list = [];
    const eid = year(y).concat(year(y + 1).slice(0, 3)).find((q) => /^Eid-ul-(Fitr|Azha)$/.test(q.n) && near(q.d, -1, 3, t));
    const E = eid && { art: "eid", a: "ঈদ মোবারক", b: eid.n === "Eid-ul-Fitr" ? "ঈদুল ফিতরের শুভেচ্ছা" : "ঈদুল আজহার শুভেচ্ছা" };
    if (E && gap(eid.d, t) <= 1) return E; // the eve, the day and the day after are always Eid
    const at = (d, n, g) => { if (near(y + "-" + d, 0, n - 1, t)) list.push(g); };
    at("01-01", 2, { art: "year", a: "Happy New Year", b: "Welcome " + y }); at("02-14", 2, { art: "flower", a: "শুভ পহেলা ফাল্গুন", b: "বসন্তের রঙিন শুভেচ্ছা" });
    at("02-21", 2, { art: "minar", a: "অমর একুশে", b: "ভাষা শহীদদের প্রতি বিনম্র শ্রদ্ধা" }); at("03-26", 2, { art: "flag", a: "মহান স্বাধীনতা দিবস", b: "স্বাধীনতার শুভেচ্ছা" });
    at("04-13", 1, { art: "alpona", a: "শুভ চৈত্র সংক্রান্তি", b: "বিদায় " + bn(by) + ", নতুনের অপেক্ষা" }); at("04-14", 2, { art: "alpona", a: "শুভ নববর্ষ " + bn(by), b: "পহেলা বৈশাখের শুভেচ্ছা" });
    at("05-01", 1, { art: "flag", a: "মহান মে দিবস", b: "সব শ্রমজীবী মানুষকে শ্রদ্ধা" }); at("12-16", 2, { art: "flag", a: "মহান বিজয় দিবস", b: "বিজয়ের শুভেচ্ছা" }); at("12-25", 2, { art: "xmas", a: "Merry Christmas", b: "শুভ বড়দিন" });
    for (const q of year(y)) {
      if (q.n === "Buddha Purnima" && q.d === t) list.push({ art: "flower", a: "শুভ বুদ্ধ পূর্ণিমা", b: "শান্তি ও মৈত্রীর শুভেচ্ছা" });
      if (q.n === "Janmashtami" && q.d === t) list.push({ art: "flower", a: "শুভ জন্মাষ্টমী", b: "আন্তরিক শুভেচ্ছা" });
      if (/^Durga Puja/.test(q.n) && q.d === t) list.push({ art: "flower", a: "শারদীয় শুভেচ্ছা", b: "শুভ দুর্গাপূজা" });
      if (q.n === "Eid-e-Miladunnabi" && q.d === t) list.push({ art: "eid", a: "ঈদে মিলাদুন্নবী", b: "পবিত্র দিনের শুভেচ্ছা" });
    }
    if (h && h.m === 8 && h.d <= 3) list.push({ art: "eid", a: "রমজান মোবারক", b: "মাহে রমজানের শুভেচ্ছা" });
    return list[0] || E || null;
  }
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const lantern = (x, y, s) => `<g class="xg-sw" style="transform-origin:${x}px 0"><path d="M${x} 0V${y}" stroke="#FFD76A" stroke-width="1.2"/><g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 0h12l-2-5h-8z" fill="#FFC93C"/><path d="M-8 0h16l4 13-6 12h-12l-6-12z" fill="#FF8A3D"/><path d="M-4 3h8l2 10-3 9h-6l-3-9z" fill="#FFF1A8"/><path d="M-5 25h10l-2 5h-6z" fill="#FFC93C"/></g></g>`;
  const blossom = (x, y, r, c, k) => `<g transform="translate(${x} ${y})">${rep(k || 8, (i) => `<ellipse cx="0" cy="${-r * 0.62}" rx="${r * 0.3}" ry="${r * 0.52}" fill="${c[i % c.length]}" transform="rotate(${(360 / (k || 8)) * i})"/>`)}<circle r="${r * 0.28}" fill="#FFF3B0"/></g>`;
  const burst = (x, y, r, c) => `<g class="xg-tw" transform="translate(${x} ${y})">${rep(14, (i) => `<g transform="rotate(${i * 25.7})"><path d="M0 ${-r * 0.3}V${-r * 0.82}" stroke="${c[i % c.length]}" stroke-width="2.4" stroke-linecap="round"/><circle cy="${-r}" r="2.4" fill="${c[(i + 1) % c.length]}"/></g>`)}</g>`;
  const ART = {
    year: burst(178, 46, 38, ["#FFD84D", "#FF6FB5", "#7DE3FF"]) + burst(110, 34, 22, ["#8CFFB5", "#FFD84D"]) + burst(128, 96, 24, ["#FF9C5B", "#C9A2FF"]) + burst(212, 104, 18, ["#7DE3FF", "#fff"]),
    eid: `<path d="M196 24a34 34 0 1 0 26 50 28 28 0 1 1-26-50z" fill="#FFD85E"/><path class="xg-tw" d="M214 34l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#FFF1A8"/>${lantern(96, 26, 0.95)}${lantern(140, 48, 1.15)}<g fill="#0A3F3A" opacity=".75"><path d="M60 130v-18h12v-8q12-20 24 0v8h16v-10h5v-26l3-8 3 8v26h5v10h14v-6q18-28 36 0v6h62v18z"/></g>`,
    flower: blossom(196, 52, 42, ["#FF7A1A", "#FFB52E"], 12) + blossom(132, 92, 28, ["#FF4F7B", "#FF86A5"], 9) + blossom(226, 108, 26, ["#FFD43A", "#FFE98A"], 10) + blossom(112, 34, 17, ["#FFD43A", "#FF9C3A"], 8) + `<g fill="#5DBB46"><ellipse cx="160" cy="118" rx="20" ry="6" transform="rotate(-28 160 118)"/><ellipse cx="96" cy="70" rx="15" ry="5" transform="rotate(24 96 70)"/></g>`,
    minar: `<circle cx="166" cy="62" r="42" fill="#D7192E"/><g fill="none" stroke="#F4F4F4" stroke-width="5" stroke-linejoin="round"><path d="M144 122V48q0-8 8-14l14-10 14 10q8 6 8 14v74M158 122V50M174 122V50"/><path d="M112 122V66h20v56M122 122V66M200 122V66h20v56M210 122V66" stroke-width="4"/></g><path d="M84 124h160" stroke="#F4F4F4" stroke-width="5"/>`,
    flag: `<g class="xg-wave"><rect x="96" y="20" width="136" height="84" rx="4" fill="#006A4E"/><circle cx="157" cy="62" r="27" fill="#F42A41"/><path d="M96 20h136v84H96z" fill="url(#xgF)"/></g><path d="M92 12v118" stroke="#F1E3B8" stroke-width="5" stroke-linecap="round"/>`,
    alpona: `<g transform="translate(178 64)"><circle r="50" fill="#FFF6E3"/>${rep(12, (i) => `<path d="M0-26q9-12 0-22q-9 10 0 22" fill="${i % 2 ? "#F5A400" : "#D7263D"}" transform="rotate(${i * 30})"/>`)}<circle r="21" fill="#D7263D"/>${rep(8, (i) => `<circle cy="-13" r="3.4" fill="#FFD84D" transform="rotate(${i * 45})"/>`)}<circle r="6" fill="#FFF6E3"/></g><g transform="translate(104 100)">${rep(8, (i) => `<path d="M0-8q6-8 0-15q-6 7 0 15" fill="#FFF6E3" transform="rotate(${i * 45})"/>`)}<circle r="6" fill="#FFD84D"/></g><g transform="translate(112 26)">${rep(6, (i) => `<path d="M0-5q4-6 0-11q-4 5 0 11" fill="#FFD84D" transform="rotate(${i * 60})"/>`)}</g>`,
    xmas: `<path d="M178 14l26 36h-13l22 30h-15l25 32h-90l25-32h-15l22-30h-13z" fill="#1FA15A"/><path d="M178 14l26 36h-13l22 30h-15l25 32h-45z" fill="#157A43"/><rect x="170" y="112" width="16" height="16" fill="#7A4A21"/><path class="xg-tw" d="M178 0l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#FFD84D"/><g>${[[164, 56, "#FF4F5E"], [186, 62, "#FFD84D"], [156, 90, "#7DE3FF"], [180, 96, "#FF4F5E"], [204, 98, "#FFD84D"], [173, 76, "#fff"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${c}"/>`).join("")}</g><g fill="#fff" class="xg-tw">${[[104, 30], [122, 72], [98, 106], [228, 26], [232, 72], [134, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join("")}</g>`,
  };
  function greet() {
    if (!X) return ""; useFonts(); if (S.settings.greetOff) return ""; const g = greeting(today()); if (!g) return "";
    return `<section class="xgreet xg-${g.art}"><svg viewBox="0 0 250 130" preserveAspectRatio="xMaxYMid meet" aria-hidden="true"><defs><linearGradient id="xgF" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".3" stop-color="#000" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity=".2"/><stop offset=".8" stop-color="#000" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient></defs>${ART[g.art]}</svg><div><b>${g.a}</b><span>${g.b}</span></div></section>`;
  }

  // ---------- Bangla fonts, chosen by the admin: settings/app.bnFont for the calendar, .greetFont for the greeting ----------
  const BF = [["Hind Siliguri", "Clean"], ["Noto Sans Bengali", "Google"], ["Anek Bangla", "Modern"], ["Noto Serif Bengali", "Book"], ["Tiro Bangla", "Newspaper"], ["Galada", "Festive"]];
  const font = (k, d) => (BF.some((f) => f[0] === S.settings[k]) ? S.settings[k] : d), bnFont = () => font("bnFont", "Hind Siliguri"), greetFont = () => font("greetFont", "Galada");
  function useFonts() { const r = document.documentElement.style; r.setProperty("--bnf", '"' + bnFont() + '"'); r.setProperty("--gf", '"' + greetFont() + '"'); }
  let openF = "";
  function fonts() { // two drawers in Admin, Look
    useFonts();
    const box = (k, title, now, sample) => `<div class="card"><button class="drawer" data-act="triFontBox" data-k="${k}" aria-expanded="${openF === k}"><span><small>${title}</small><b>${now}</b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${openF === k ? `<div class="fonts">${BF.map(([n, d]) => `<button class="fontopt bnopt" data-act="triFont" data-k="${k}" data-v="${n}" aria-pressed="${now === n}" style="font-family:'${n}'"><span>${sample}</span><small>${n}<br>${d}</small></button>`).join("")}${k === "greetFont" ? `<button class="fontopt" data-act="triFont" data-k="greetFont" data-v="" aria-pressed="${now === "Off"}"><span>No greeting</span><small>Hide it from Home</small></button>` : ""}</div>` : ""}</div>`;
    return box("bnFont", "Bangla font, Tri Calendar (for everyone)", bnFont(), "১৭ পৌষ ১৪৩৩") + box("greetFont", "Greeting font, top of Home (for everyone)", S.settings.greetOff ? "Off" : greetFont(), "ঈদ মোবারক<br>Happy New Year");
  }

  // ---------- Tri Calendar page ----------
  const names = (a) => a.map((h) => esc(h.n)).join(", ");
  const three = (s) => { const b = bangla(s), h = hijri(s); return `<div class="tri3"><div><small>বাংলা</small><b class="bn">${bn(b.d)} ${BM[b.m]}</b><span class="bn">${bn(b.y)} · ${SE[b.m >> 1]}কাল</span></div><div><small>English</small><b>${+s.slice(8)} ${GM[+s.slice(5, 7) - 1]}</b><span>${s.slice(0, 4)} · ${WD[new Date(ms(s)).getUTCDay()]}</span></div>${h ? `<div><small>عربي</small><b class="bn">${bn(h.d)} ${HB[h.m]}</b><span>${ar(h.d)} ${HA[h.m]} ${ar(h.y)}</span></div>` : ""}</div>`; };
  const hrow = (h) => `<button class="tri-row${off(h) ? " off" : ""}${h.d < today() ? " past" : ""}" data-act="triDay" data-d="${h.d}"><i></i><span><b>${esc(h.n)}</b><small class="bn">${h.b}</small></span><em>${dShort(h.d)}</em></button>`;
  function page() {
    useFonts(); const t = today(); if (!cur) cur = t.slice(0, 7);
    const y = +cur.slice(0, 4), m = +cur.slice(5, 7) - 1, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), A = cur + "-01", Z = cur + "-" + pad(n);
    const nx = year(+t.slice(0, 4)).concat(year(+t.slice(0, 4) + 1)).filter((h) => h.d >= t && off(h) && !/ holiday$/.test(h.n))[0], eid = year(+t.slice(0, 4)).concat(year(+t.slice(0, 4) + 1)).find((h) => h.d >= t && /^Eid-ul-(Fitr|Azha)$/.test(h.n));
    const chip = (h) => `<button data-act="triDay" data-d="${h.d}"><b>${esc(h.n)}</b><em>${inDays(gap(t, h.d))}</em></button>`;
    let c = '<div class="cell blank"></div>'.repeat(new Date(ms(A)).getUTCDay());
    for (let d = 1; d <= n; d++) {
      const s = cur + "-" + pad(d), h = on(s), o = h.find(off), k = o ? " has M11" : h.length ? " has M5" : "", w = new Date(ms(s)).getUTCDay(), q = hijri(s);
      c += `<button class="cell tric${k}${s === t ? " today" : ""}${w > 4 ? " wk" : ""}" data-act="triDay" data-d="${s}" aria-label="${d} ${GM[m]}${h.length ? ", " + names(h) : ""}"><span class="d">${d}</span>${h.length ? `<span class="tri-n">${esc((o || h[0]).n)}</span>` : ""}<span class="tri-b"><i class="bn">${bn(bangla(s).d)}</i><i>${q ? ar(q.d) : ""}</i></span></button>`;
    }
    const b1 = bangla(A), b2 = bangla(Z), h1 = hijri(A), h2 = hijri(Z), span = (a, b, N) => (a && b ? (a.m === b.m ? N[a.m] : a.y === b.y ? N[a.m] + "–" + N[b.m] : N[a.m] + " " + bn(a.y) + "–" + N[b.m]) + " " + bn(b.y) : "");
    const list = inYm(cur);
    return `<div class="tri"><div class="tri-l"><section class="trih">${three(t)}<div class="tri-up">${nx ? chip(nx) : ""}${eid && eid !== nx ? chip(eid) : ""}</div></section>
      ${list.length ? `<div class="card tri-list"><div class="cap">${GM[m]} ${y}</div>${list.map(hrow).join("")}</div>` : `<div class="card"><div class="empty-msg">No holiday in ${GM[m]}.</div></div>`}
      <button class="btn" data-act="triYear">All holidays of ${y}</button>${X.admin() ? moonCard() : ""}</div>
      <div class="tri-r"><div class="monthbar"><div class="tri-m"><span class="m">${GM[m]} ${y}</span><small class="bn"><span>${span(b1, b2, BM)}</span><span>${span(h1, h2, HB)}</span></small></div><div class="nav"><button class="today-btn" data-act="triGo" data-k="0">Today</button><button data-act="triGo" data-k="-1" aria-label="Previous month">‹</button><button data-act="triGo" data-k="1" aria-label="Next month">›</button></div></div>
      <div class="dow">${WD.map((x, i) => `<span${i > 4 ? ' class="wk"' : ""}>${x.slice(0, 2)}</span>`).join("")}</div><div class="grid">${c}</div>
      <div class="legend"><div class="it"><span class="sw M11"></span>Government holiday</div><div class="it"><span class="sw M5"></span>Special day</div></div><p class="sentence" style="margin:8px 2px 14px">In each box: English on top, Bangla on the left, Arabic on the right. Tap a day to see who is on duty.</p></div></div>`;
  }
  const note = (y) => `<p class="sentence" style="margin:12px 0 0">${LIST[y] ? "From the government list for " + y + ". " : "The full government list for " + y + " is not in the app. Fixed days and expected Eid dates are shown. "}Eid, Ramadan and other Islamic days depend on the moon.</p>`;
  function moonCard() {
    const now = hijri(today()); if (!now) return "";
    return `<div class="card"><button class="drawer" data-act="triMoon" aria-expanded="${moonOpen}"><span><small>Admin only</small><b>Moon sighting</b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${moonOpen ? `<div class="drawn"><p class="sentence" style="margin:0 0 10px">If the moon was seen on another day, move the first day of that Arabic month. Eid and the other days move with it, on every phone.</p>${[0, 1, 2, 3].map((k) => {
      const i = now.i + k, a = starts(), v = Math.round((a[i] - base[i]) / DAY), prev = a[i - 1];
      return `<div class="tri-moon"><div><b>${HE[i % 12]} ${Y0 + Math.floor(i / 12)}</b><small>begins ${dShort(iso(a[i]))}</small></div><div class="segs">${[-1, 0, 1].map((x) => { const len = Math.round((base[i] + x * DAY - prev) / DAY); return `<button class="seg${v === x ? " sel" : ""}" data-act="triSet" data-i="${i}" data-v="${x}" ${len < 29 || len > 30 ? "disabled" : ""}>${dShort(iso(base[i] + x * DAY)).slice(5)}</button>`; }).join("")}</div></div>`;
    }).join("")}</div>` : ""}</div>`;
  }
  function daySheet(s) {
    const ym = s.slice(0, 7), h = on(s); X.ensure(ym);
    const d = new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8)), r = S.rosters[ym] || {}, any = Object.values(r).some((q) => Object.keys(q || {}).length);
    if (!S.loaded[ym]) setTimeout(() => { if (S.sheet && S.sheet.type === "triday" && S.sheet.d === s) X.paint(); }, 500);
    return `<div class="stitle">${WD[d.getDay()]}, ${d.getDate()} ${GM[d.getMonth()]} ${d.getFullYear()}</div><section class="trih">${three(s)}</section>
      ${h.map((q) => `<div class="tri-h${off(q) ? " off" : ""}"><b>${esc(q.n)}</b><span class="bn">${q.b}</span><small>${q.k === "g" ? "Government holiday" : q.k === "x" ? "Government holiday by executive order" : "Special day, not a government holiday"}${q.moon ? ". Depends on the moon" : ""}</small></div>`).join("")}
      <div class="odt" style="margin:16px 0 8px">On duty this day</div>${!S.loaded[ym] ? '<p class="xt-none">Loading…</p>' : any ? `<div class="od">${X.duty(d)}</div>` : '<p class="xt-none">The roster of this month is not made yet.</p>'}
      <div class="sheet-actions"><button class="btn done" data-act="closeSheet">Close</button></div>`;
  }
  function yearSheet(y) {
    const a = year(y), g = GM.map((n, i) => [n, a.filter((h) => +h.d.slice(5, 7) === i + 1)]).filter((q) => q[1].length), count = a.filter(off).length;
    return `<div class="stitle">Holidays ${y}</div><p class="sentence" style="margin:4px 0 0">${count} government holidays, counting those on Friday and Saturday.</p>${g.map(([n, q]) => `<div class="xt-m">${n}</div><div class="tri-list">${q.map(hrow).join("")}</div>`).join("")}${note(y)}<div class="sheet-actions"><button class="btn done" data-act="closeSheet">Close</button></div>`;
  }

  // ---------- marks on the roster ----------
  const mark = (s) => { const h = X ? on(s).filter(off) : []; return h.length ? { cls: " hol", title: names(h) } : { cls: "", title: "" }; };
  const month = (ym) => { // days next to each other with the same name become one line: 8–12 Eid-ul-Fitr
    const g = []; (X ? inYm(ym).filter(off) : []).forEach((h) => { const n = h.n.replace(/ holiday$/, ""), d = +h.d.slice(8), l = g.find((q) => q.n === n && q.b === d - 1); if (l) l.b = d; else g.push({ n, a: d, b: d }); });
    return g.length ? `<div class="hol-l">${g.map((q) => `<p><i>${q.a === q.b ? q.a : q.a + "–" + q.b}</i>${esc(q.n)}</p>`).join("")}</div>` : "";
  };
  const line = (s) => { const h = X ? on(s) : []; return h.length ? `<div class="tri-h${h.some(off) ? " off" : ""}"><b>${names(h)}</b></div>` : ""; };

  const acts = {
    triFontBox(el) { openF = openF === el.dataset.k ? "" : el.dataset.k; X.render(); },
    triFont(el) { if (!X.admin()) return; const { k, v } = el.dataset; X.saveSettings(k === "bnFont" ? { bnFont: v } : v ? { greetFont: v, greetOff: false } : { greetOff: true }); },
    triGo(el) { const k = +el.dataset.k; cur = k ? iso(Date.UTC(+cur.slice(0, 4), +cur.slice(5, 7) - 1 + k, 1)).slice(0, 7) : today().slice(0, 7); X.render(); },
    triDay(el) { X.open({ type: "triday", d: el.dataset.d }); }, triYear() { X.open({ type: "triyear", y: +cur.slice(0, 4) }); }, triMoon() { moonOpen = !moonOpen; X.render(); },
    triSet(el) { if (!X.admin()) return; X.saveSettings({ moon: { [key(+el.dataset.i)]: +el.dataset.v } }); X.toast("Dates moved for everyone"); },
  };
  const init = M.init, shown = M.sheet;
  M.init = (x) => { const a = init(x); X = x; S = x.S; return Object.assign(a, acts); };
  M.sheet = (sh) => (sh.type === "triday" ? daySheet(sh.d) : sh.type === "triyear" ? yearSheet(sh.y) : shown(sh));
  M.tri = { page, greet, fonts, mark, month, line, bangla, hijri, year, greeting, icon: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M14.6 17.6a3.2 3.2 0 1 1-1.4-4.9 2.6 2.6 0 0 0 1.4 4.9z"/></svg>' };
})();
