// MICU Roster: training. Loaded after extras.js and before app.js; adds to window.MICU_X.
// Data: one document, months/training = { types: {id: {name, gone?}}, slots: {id: {type, start, end, who[], note, st{emp: done|missed}, gone?}} }.
// The published database rules already let every approved doctor read it and only the admin write it. Nothing here changes a duty.
(() => {
  const M = window.MICU_X, MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const dt = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const add = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
  const gap = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);
  const okDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && iso(dt(s)) === s;
  const today = () => iso(new Date());
  const ymShift = (ym, k) => iso(new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + k, 1)).slice(0, 7);
  const d1 = (s) => +s.slice(8, 10) + " " + MON[+s.slice(5, 7) - 1];
  const span = (s) => (s.start === s.end ? d1(s.start) : s.start.slice(0, 7) === s.end.slice(0, 7) ? +s.start.slice(8, 10) + "–" + d1(s.end) : d1(s.start) + " – " + d1(s.end));
  const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const hash = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

  let X = null, S = null, D = null, I = null, all = false;
  const esc = (s) => X.esc(s);
  const store = () => (S.months || {}).training || {};
  const types = () => Object.entries(store().types || {}).filter(([, t]) => t && !t.gone).map(([id, t]) => ({ id, name: t.name })).sort((a, b) => a.name.localeCompare(b.name));
  const tname = (id) => ((store().types || {})[id] || {}).name || "Training";
  const slots = () => Object.entries(store().slots || {}).filter(([, s]) => s && !s.gone && okDate(s.start) && okDate(s.end) && Array.isArray(s.who)).map(([id, s]) => ({ id, ...s })).sort((a, b) => a.start.localeCompare(b.start) || tname(a.type).localeCompare(tname(b.type)));
  const person = (id) => S.people.find((p) => p.id === id);
  const inYm = (ym) => slots().filter((s) => s.start.slice(0, 7) <= ym && s.end.slice(0, 7) >= ym);
  const on = (day, id) => slots().filter((s) => s.start <= day && s.end >= day && (!id || s.who.includes(id)) && !(id && (s.st || {})[id] === "missed"));
  const duty = (id, day) => ((S.rosters[day.slice(0, 7)] || {})[id] || {})[day.slice(8, 10)] || "";
  const names = (s) => S.people.filter((p) => s.who.includes(p.id)).map((p) => esc(p.name) + (p.id === X.me() ? ' <span class="me">(Me)</span>' : ""));

  // duties that collide with a training: any duty on its days, and a night that ends on its first morning
  function clash(id, start, end) {
    const out = [];
    for (let i = -1, n = Math.min(60, gap(start, end)); i <= n; i++) {
      const day = add(start, i), v = duty(id, day);
      if (!v || (i < 0 && v === "M5")) continue;
      out.push(i < 0 ? `${v} the night before (${d1(day)})` : `${v} on ${d1(day)}`);
    }
    return out;
  }
  const loadFor = (start, end) => { const a = new Set([add(start, -1).slice(0, 7), start.slice(0, 7), end.slice(0, 7)]); a.forEach((m) => X.ensure(m)); return [...a].every((m) => S.loaded[m]); };

  // ---------- everyone ----------
  const leaf = (s) => { const x = +s.start.slice(8, 10), y = +s.end.slice(8, 10); return `<span class="xt-leaf"><i>${MON[+s.start.slice(5, 7) - 1]}</i><b class="${s.start === s.end ? "" : "two"}">${s.start === s.end ? x : x + "–" + y}</b></span>`; };
  const mineNext = () => { const me = X.me() && person(X.me()) ? X.me() : ""; return me ? slots().find((q) => q.end >= today() && q.who.includes(me) && (q.st || {})[me] !== "missed") : null; };
  const when = (s) => { const k = gap(today(), s.start), len = gap(s.start, s.end) + 1; return k > 1 ? "in " + k + " days" : k === 1 ? "tomorrow" : len > 1 ? `today, day ${1 - k} of ${len}` : "today"; };
  const count = (n) => n + (n === 1 ? " slot" : " slots");
  const button = (ym, pic, title, sub, tag) => `<button class="xcard xt-card" data-act="xTrain" data-ym="${ym}">${pic}<span class="xg-t"><b>${title}</b><small>${sub}</small>${tag ? `<em>${tag}</em>` : ""}</span><span class="xg-go" aria-hidden="true">›</span></button>`;
  const blank = '<span class="xt-leaf none"><i>&nbsp;</i><b>T</b></span>';

  // one card on Home; the list opens on tap
  function home() {
    if (!X || !S.people.length) return "";
    const ym = today().slice(0, 7), nx = ymShift(ym, 1), s = mineNext();
    if (s) return button("", leaf(s), "My training", `${esc(tname(s.type))}, ${span(s)}`, when(s));
    const left = inYm(ym).filter((q) => q.end >= today()).length, next = inYm(nx).filter((q) => q.start.slice(0, 7) === nx).length;
    const soon = slots().find((q) => q.end >= today());
    const team = left ? count(left) + " still to come this month" : next ? count(next) + " next month" : "Nobody is booked yet";
    return button("", soon ? leaf(soon) : blank, "Training", (X.me() ? "None for you. " : "") + team);
  }
  const row = (s) => {
    const who = S.people.filter((p) => s.who.includes(p.id)), me = X.me();
    return `<div class="xt-row${s.end < today() ? " past" : ""}${s.who.includes(me) ? " mine" : ""}">${leaf(s)}<div><b>${esc(tname(s.type))}</b>${who.length ? who.map((p) => `<p>${esc(p.name)}${p.id === me ? ' <span class="me">(Me)</span>' : ""}</p>`).join("") : "<p>Nobody yet</p>"}${s.note ? `<small>${esc(s.note)}</small>` : ""}</div></div>`;
  };
  function view(sh) {
    const now = today().slice(0, 7), nx = ymShift(now, 1), full = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleString("en", { month: "long" }) + " " + ym.slice(0, 4);
    const block = (ym, a) => `<div class="xt-m">${full(ym)}</div>${a.length ? a.map(row).join("") : '<p class="xt-none">Nobody is booked.</p>'}`;
    let top = "";
    const s = sh.ym ? null : mineNext();
    if (s) {
      loadFor(s.start, s.end); const c = clash(X.me(), s.start, s.end);
      top = `<div class="xt-hero"><span class="xt-hk">My training</span><b>${esc(tname(s.type))}</b><span>${DOW[dt(s.start).getDay()]}, ${span(s)}</span><em>${when(s)}</em>${s.note ? `<p>${esc(s.note)}</p>` : ""}</div>${c.length ? `<p class="xt-warn">You also have duty: ${c.join(", ")}</p>` : ""}`;
    }
    return `<div class="stitle">Training</div>${top}${sh.ym ? block(sh.ym, inYm(sh.ym)) : block(now, inYm(now)) + block(nx, inYm(nx).filter((q) => q.start.slice(0, 7) === nx))}<div class="sheet-actions"><button class="btn done" data-act="closeSheet">Close</button></div>`;
  }
  const cell = (day) => { const me = X && X.me(), a = me ? on(day, me) : []; return a.length ? { cls: " trn", tag: `<span class="tt" title="${esc(tname(a[0].type))}">T</span>` } : { cls: "", tag: "" }; };
  const month = (ym) => {
    const a = X ? inYm(ym) : []; if (!a.length) return "";
    const me = X.me(), my = me ? a.filter((q) => q.who.includes(me)) : [];
    return `<div class="xt-cal">${button(ym, leaf(my[0] || a[0]), "Training this month", my.length ? "Yours: " + my.map((q) => esc(tname(q.type)) + ", " + span(q)).join("; ") : count(a.length) + ", none for you")}</div>`;
  };
  const day = (ym, dd) => { const a = X ? on(ym + "-" + dd) : []; return a.length ? `<div class="xt-day">${a.map((s) => `<p><i>T</i><span><b>${esc(tname(s.type))}</b> ${names(s).join(", ")}</span></p>`).join("")}</div>` : ""; };
  const one = (ym, id, dd) => { const a = X ? on(ym + "-" + dd, id) : []; return a.length ? `<p class="xt-warn">In training on this day: ${esc(tname(a[0].type))}, ${span(a[0])}</p>` : ""; };

  // ---------- admin ----------
  const NEXT = { "": "done", done: "missed", missed: "" }, ST = { "": "Not marked", done: "Attended", missed: "Missed" };
  function admRow(s) {
    const t = today(), past = s.end < t, begun = s.start <= t; if (!past) loadFor(s.start, s.end);
    const who = S.people.filter((p) => s.who.includes(p.id)).map((p) => {
      const c = past ? [] : clash(p.id, s.start, s.end), st = (s.st || {})[p.id] || "";
      return `<div class="xt-p"><span>${esc(p.name)}${c.length ? `<small class="xt-warn">Duty: ${c.join(", ")}</small>` : ""}</span>${begun ? `<button class="xt-st ${st}" data-act="tMark" data-id="${esc(s.id)}" data-emp="${esc(p.id)}">${ST[st]}</button>` : ""}</div>`;
    }).join("");
    return `<div class="xt-slot"><div class="xt-sh"><div><b>${esc(tname(s.type))}</b><span>${span(s)} ${s.end.slice(0, 4)}${s.note ? " · " + esc(s.note) : ""}</span></div><button class="btn-sm" data-act="tEdit" data-id="${esc(s.id)}">Edit</button></div>${who || '<p class="xt-none">Nobody chosen yet.</p>'}</div>`;
  }
  function admin() {
    const t = today(), a = slots(), up = a.filter((s) => s.end >= t), old = a.filter((s) => s.end < t).reverse(), ty = types();
    return `<div class="sec-head"><span class="m">Training</span><div class="toolrow"><button class="head-btn" data-act="tNew">+ Add slot</button></div></div>
      <div class="card"><div class="cap">Now and coming</div>${up.map(admRow).join("") || '<div class="empty-msg">No training is planned.</div>'}</div>
      ${old.length ? `<div class="card"><div class="cap">Finished</div>${(all ? old : old.slice(0, 5)).map(admRow).join("")}${old.length > 5 && !all ? `<button class="btn" data-act="tAll">Show all ${old.length}</button>` : ""}</div>` : ""}
      <div class="card"><div class="cap">Training names</div>${ty.map((x) => `<div class="prow"><div><span class="pn">${esc(x.name)}</span></div><div class="toolrow"><button class="btn-sm" data-act="tType" data-id="${esc(x.id)}">Edit</button></div></div>`).join("") || '<div class="empty-msg">No names yet.</div>'}<div class="sheet-actions"><button class="btn" data-act="tType">+ Add name</button></div></div>
      <div class="card"><div class="cap">Bring in old records</div><p class="sentence" style="margin:0 0 12px">Take a backup in the ICU Training app, then choose that file here. Nothing already here is removed, and choosing the same file twice does not make copies.</p><button class="btn" data-act="tFile">Choose backup file</button><input type="file" id="tImp" accept=".json,application/json" hidden></div>`;
  }

  // ---------- sheets ----------
  function warnHtml() {
    if (!D || !okDate(D.start) || !okDate(D.end) || D.end < D.start || D.end < today() || gap(D.start, D.end) > 60 || !D.who.length) return "";
    if (!loadFor(D.start, D.end)) { setTimeout(warn, 500); return '<p class="xt-none">Checking duties…</p>'; }
    const out = [];
    S.people.filter((p) => D.who.includes(p.id)).forEach((p) => {
      const c = clash(p.id, D.start, D.end); if (c.length) out.push(`${esc(p.name)}: ${c.join(", ")}`);
      slots().filter((s) => s.id !== D.id && s.who.includes(p.id) && s.start <= D.end && s.end >= D.start).forEach((s) => out.push(`${esc(p.name)}: already in ${esc(tname(s.type))}, ${span(s)}`));
    });
    return out.length ? `<div class="xt-warn"><b>Check before saving</b>${out.map((x) => `<span>${x}</span>`).join("")}</div>` : '<p class="xt-ok">No duty clashes on these days.</p>';
  }
  const warn = () => { const el = document.getElementById("tWarn"); if (el) el.innerHTML = warnHtml(); };
  function sheet(sh) {
    if (sh.type === "tview") return view(sh);
    if (sh.type === "ttype") {
      return `<div class="stitle">${sh.id ? "Edit training name" : "Add training name"}</div><div class="field"><label for="tName">Name</label><input class="text-in" id="tName" maxlength="60" value="${esc(sh.id ? tname(sh.id) : "")}" placeholder="e.g. ACLS"></div>
        <div class="sheet-actions">${sh.id ? '<button class="btn danger" data-act="tTypeDel">Delete</button>' : ""}<button class="btn" data-act="closeSheet">Cancel</button><button class="btn done" data-act="tTypeSave">Save</button></div>`;
    }
    if (sh.type === "timp") {
      return `<div class="stitle">Bring in old records</div><p class="sentence" style="margin:6px 0 12px">${I.entries.length} records found. Check that each name matches the right person.</p>
        ${I.docs.map((d, i) => `<div class="xt-map"><label for="tm${i}">${esc(d.name)}</label><select class="text-in" id="tm${i}" data-tmap="${i}"><option value="">Leave out</option>${S.people.map((p) => `<option value="${esc(p.id)}" ${d.to === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>`).join("")}
        <div class="sheet-actions"><button class="btn" data-act="closeSheet">Cancel</button><button class="btn done" data-act="tImpSave">Bring in</button></div>`;
    }
    const ty = types(); if (D.type && !ty.some((x) => x.id === D.type)) ty.push({ id: D.type, name: tname(D.type) });
    const isNew = D.type === "+" || !ty.length;
    return `<div class="stitle">${D.id ? "Edit training slot" : "New training slot"}</div>
      ${ty.length ? `<div class="field"><label for="tType">Training</label><select class="text-in" id="tType" data-tf="type">${D.type ? "" : '<option value="">Choose…</option>'}${ty.map((x) => `<option value="${esc(x.id)}" ${x.id === D.type ? "selected" : ""}>${esc(x.name)}</option>`).join("")}<option value="+" ${isNew ? "selected" : ""}>+ New name</option></select></div>` : ""}
      ${isNew ? `<div class="field"><label for="tNewN">New training name</label><input class="text-in" id="tNewN" data-tf="fresh" maxlength="60" value="${esc(D.fresh)}" placeholder="e.g. ACLS"></div>` : ""}
      <div class="xt-two"><div class="field"><label for="tStart">First day</label><input class="text-in" type="date" id="tStart" data-tf="start" value="${esc(D.start)}"></div><div class="field"><label for="tEnd">Last day</label><input class="text-in" type="date" id="tEnd" data-tf="end" value="${esc(D.end)}"></div></div>
      <div class="field"><label>Who is going</label><div class="xt-pick">${S.people.map((p) => `<button data-act="tWho" data-emp="${esc(p.id)}" aria-pressed="${D.who.includes(p.id)}">${esc(p.name)}</button>`).join("")}</div></div>
      <div id="tWarn">${warnHtml()}</div>
      <div class="field"><label for="tNote">Place or note (optional)</label><input class="text-in" id="tNote" data-tf="note" maxlength="120" value="${esc(D.note)}"></div>
      <div class="sheet-actions">${D.id ? '<button class="btn danger" data-act="tDel">Delete</button>' : ""}<button class="btn" data-act="closeSheet">Cancel</button><button class="btn done" data-act="tSave">Save</button></div>`;
  }

  // ---------- old app backup ----------
  const plain = (s) => String(s || "").toLowerCase().replace(/\b(dr|md|prof)\b\.?/g, " ").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
  function match(name) {
    const a = plain(name); if (!a) return "";
    const same = S.people.filter((p) => plain(p.name) === a); if (same.length) return same.length === 1 ? same[0].id : "";
    const w = a.split(" "), sc = S.people.map((p) => { const b = plain(p.name).split(" "); return [w.filter((x) => x.length > 2 && b.includes(x)).length, p.id]; }).sort((x, y) => y[0] - x[0]);
    return sc.length && sc[0][0] > 0 && (sc.length < 2 || sc[0][0] > sc[1][0]) ? sc[0][1] : ""; // only a clear winner is suggested
  }
  async function readBackup(file) {
    try {
      const d = JSON.parse(await file.text());
      if (d.app !== "icu-training" || ![d.doctors, d.trainings, d.entries].every(Array.isArray)) throw 0;
      const entries = d.entries.map((e) => ({ ...e, end: e.end || e.start })).filter((e) => okDate(e.start) && okDate(e.end) && e.end >= e.start && d.doctors.some((x) => x.id === e.doctorId));
      if (!entries.length) { X.toast("No training records in this file"); return; }
      const docs = d.doctors.filter((x) => entries.some((e) => e.doctorId === x.id)).map((x) => ({ id: x.id, name: String(x.name || "?"), to: match(x.name) }));
      I = { entries, docs, trainings: d.trainings }; X.open({ type: "timp" });
    } catch (e) { X.toast("This is not an ICU Training backup file"); }
  }
  function bringIn() {
    const T = {}, L = {}, have = new Map(types().map((x) => [x.name.trim().toLowerCase(), x.id])); let n = 0;
    const tid = (old) => {
      const name = String((I.trainings.find((x) => x.id === old) || {}).name || "Training").trim().slice(0, 60), k = name.toLowerCase();
      if (!have.has(k)) { const id = "tb" + hash(k); have.set(k, id); T[id] = { name }; } return have.get(k);
    };
    for (const e of I.entries) {
      const to = (I.docs.find((x) => x.id === e.doctorId) || {}).to; if (!to) continue;
      const tn = String((I.trainings.find((x) => x.id === e.trainingId) || {}).name || "").trim().toLowerCase(), note = String(e.remark || "").trim().slice(0, 120);
      const id = "sb" + hash([tn, e.start, e.end, note].join("|"));
      if (!L[id]) { const was = (store().slots || {})[id]; L[id] = was && !was.gone ? { ...was, who: [...was.who], st: { ...(was.st || {}) } } : { type: tid(e.trainingId), start: e.start, end: e.end, who: [], note, st: {} }; }
      if (!L[id].who.includes(to)) L[id].who.push(to);
      if ((e.status === "done" || e.status === "missed") && !L[id].st[to]) L[id].st[to] = e.status;
      n++;
    }
    if (!n) { X.toast("Choose at least one person"); return; }
    X.save(Object.keys(T).length ? { types: T, slots: L } : { slots: L }); X.close(); X.toast(n + " records brought in"); I = null;
  }

  const bare = ({ id, ...s }) => s;
  const acts = {
    tNew() { D = { id: "", type: "", fresh: "", start: "", end: "", who: [], note: "", st: {} }; X.open({ type: "tslot" }); },
    tEdit(el) { const s = slots().find((x) => x.id === el.dataset.id); if (!s) return; D = { fresh: "", note: "", st: {}, ...s, who: [...s.who] }; X.open({ type: "tslot" }); },
    tWho(el) { const id = el.dataset.emp, k = D.who.indexOf(id); if (k < 0) D.who.push(id); else D.who.splice(k, 1); el.setAttribute("aria-pressed", k < 0); warn(); },
    tSave() {
      let type = D.type; const o = {}, fresh = D.fresh.trim();
      if (!type || type === "+") {
        if (!fresh) { X.toast("Choose or type the training name"); return; }
        const same = types().find((x) => x.name.toLowerCase() === fresh.toLowerCase());
        if (same) type = same.id; else { type = newId("t"); o.types = { [type]: { name: fresh } }; }
      }
      if (!okDate(D.start) || !okDate(D.end)) { X.toast("Choose the first and last day"); return; }
      if (D.end < D.start) { X.toast("The last day is before the first day"); return; }
      if (gap(D.start, D.end) > 60) { X.toast("The dates are more than 60 days apart. Check them."); return; }
      if (!D.who.length) { X.toast("Choose who is going"); return; }
      const st = {}; D.who.forEach((w) => { if ((D.st || {})[w]) st[w] = D.st[w]; });
      o.slots = { [D.id || newId("s")]: { type, start: D.start, end: D.end, who: D.who, note: D.note.trim(), st } };
      X.save(o); X.close(); X.toast("Training saved");
    },
    tDel() { if (!confirm("Delete this training slot? Everyone's record in it goes too.")) return; X.save({ slots: { [D.id]: { gone: true } } }); X.close(); X.toast("Training deleted"); },
    tMark(el) { const s = slots().find((x) => x.id === el.dataset.id); if (!s) return; const st = { ...(s.st || {}) }, v = NEXT[st[el.dataset.emp] || ""]; if (v) st[el.dataset.emp] = v; else delete st[el.dataset.emp]; X.save({ slots: { [s.id]: { ...bare(s), st } } }); },
    tAll() { all = true; X.render(); },
    tType(el) { X.open({ type: "ttype", id: el.dataset.id || "" }); },
    tTypeSave() {
      const id = S.sheet.id, name = document.getElementById("tName").value.trim(); if (!name) { X.toast("Type a name"); return; }
      if (types().some((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) { X.toast("That name is already in the list"); return; }
      X.save({ types: { [id || newId("t")]: { name } } }); X.close();
    },
    tTypeDel() { const id = S.sheet.id; if (!confirm("Delete this name from the list? Trainings already saved keep it.")) return; X.save({ types: { [id]: { name: tname(id), gone: true } } }); X.close(); },
    tFile() { const f = document.getElementById("tImp"); f.value = ""; f.click(); },
    tImpSave: bringIn,
  };
  const onField = (e) => {
    const t = e.target; if (!t.dataset) return;
    if (t.dataset.tmap && I) { I.docs[+t.dataset.tmap].to = t.value; return; }
    const k = t.dataset.tf; if (!k || !D || D[k] === t.value) return;
    D[k] = t.value;
    if (k === "type") X.paint();
    if (k === "start" && okDate(D.start) && (!okDate(D.end) || D.end < D.start)) { D.end = D.start; const el = document.getElementById("tEnd"); if (el) el.value = D.end; }
    if (k === "start" || k === "end") warn();
  };
  document.addEventListener("input", onField); document.addEventListener("change", (e) => { if (e.target.id === "tImp") { if (e.target.files[0]) readBackup(e.target.files[0]); } else onField(e); });

  const init = M.init, shown = M.sheet;
  M.init = (x) => { const a = init(x); X = x; S = x.S; for (const k in acts) a[k] = (el) => { if (X.admin()) return acts[k](el); }; a.xTrain = (el) => X.open({ type: "tview", ym: el.dataset.ym || "" }); return a; };
  M.sheet = (sh) => (sh.type[0] === "t" ? sheet(sh) : shown(sh));
  M.train = { home, cell, month, day, one, admin };
})();
