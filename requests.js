// MICU Roster: roster requests. Loaded after training.js and before app.js; adds to window.MICU_X.
// A doctor marks X on the days needed off and writes a note, for one month. Nothing here changes a duty.
// Data: requests/{ym}_{emp} = { ym, emp, name, days: [7, 8], note, updatedAt }. Only that doctor and the admin can read it (database rules).
(() => {
  const M = window.MICU_X, MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const pad = (n) => String(n).padStart(2, "0"), AHEAD = 3;
  const shift = (ym, k) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + k, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
  const label = (ym) => MON[+ym.slice(5, 7) - 1] + " " + ym.slice(0, 4);
  const daysIn = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
  const now = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
  const can = (ym) => ym >= now() && ym <= shift(now(), AHEAD);

  let X = null, S = null, D = null;
  const live = {}; // key -> { stop, state: "wait" | "ok" | "no", data }
  // Listening starts when the card is first shown and ends when somebody else signs in.
  function listen(key, start) {
    const uid = S.user ? S.user.uid : "", k = uid + "|" + key;
    for (const o in live) if (!o.startsWith(uid + "|")) { live[o].stop(); delete live[o]; }
    if (!live[k]) {
      const l = (live[k] = { state: "wait", data: null, stop: () => {} });
      l.stop = start((data) => { l.state = "ok"; l.data = data; X.render(); refresh(); }, () => { l.state = "no"; X.render(); });
    }
    return live[k];
  }
  const mine = (ym) => listen("me" + X.me() + ym, (ok, no) => X.requests.one(ym, X.me(), ok, no));
  const everyone = () => listen("all", (ok, no) => X.requests.all(ok, no));
  const text = (r) => [r.days.length ? "X on " + r.days.join(", ") : "", r.note ? "note" : ""].filter(Boolean).join(" and ");
  const has = (r) => !!r && (r.days.length > 0 || !!r.note);
  const leaf = (ym, n) => `<span class="xt-leaf xr-leaf"><i>${MON[+ym.slice(5, 7) - 1].slice(0, 3)}</i><b>${n}</b></span>`;
  const button = (ym, big, title, sub, tag, act) => `<button class="xcard xt-card" data-act="${act}" data-ym="${ym}">${leaf(ym, big)}<span class="xg-t"><b>${title}</b><small>${sub}</small>${tag ? `<em>${tag}</em>` : ""}</span><span class="xg-go" aria-hidden="true">›</span></button>`;

  // The card above the notes.
  function card() {
    if (!X || !X.requests) return "";
    let h = "";
    if (X.me() && X.person()) {
      const ym = S.ym > now() && can(S.ym) ? S.ym : shift(now(), 1), l = mine(ym);
      if (l.state !== "no") h += button(ym, "X", "Roster request", has(l.data) ? "Sent for " + label(ym) + ": " + text(l.data) : "Ask for days off in " + label(ym) + " or write what you need", has(l.data) ? "Tap to change" : "", "reqOpen");
    }
    if (X.admin()) {
      const l = everyone(), n = (l.data || []).filter((r) => r.ym >= now() && has(r)).length;
      if (l.state !== "no") h += button(shift(now(), 1), n, "All roster requests", n ? "From doctors, this month and after" : "Nobody has sent one yet", "", "reqAll");
    }
    return h;
  }

  function grid() {
    const first = new Date(+D.ym.slice(0, 4), +D.ym.slice(5, 7) - 1, 1).getDay();
    let h = '<div class="cell blank"></div>'.repeat(first);
    for (let d = 1; d <= daysIn(D.ym); d++) h += `<button class="cell xr-d" data-act="reqDay" data-d="${d}" aria-pressed="${D.days.has(d)}" aria-label="${d} ${label(D.ym)}"><span class="d">${d}</span><span class="code">X</span></button>`;
    return h;
  }
  function form() {
    const l = mine(D.ym);
    if (!D.ready && l.state === "ok") { D.ready = true; D.days = new Set(l.data ? l.data.days : []); D.note = l.data ? l.data.note : ""; D.sent = has(l.data); }
    const top = `<div class="stitle">Roster request</div><p class="sentence" style="margin:6px 0 10px">Only you and the admin can see this. It is a request, the roster is made by the admin.</p>
      <div class="monthbar"><span class="m">${label(D.ym)}</span><div class="nav"><button data-act="reqMonth" data-k="-1" aria-label="Previous month" ${can(shift(D.ym, -1)) ? "" : "disabled"}>‹</button><button data-act="reqMonth" data-k="1" aria-label="Next month" ${can(shift(D.ym, 1)) ? "" : "disabled"}>›</button></div></div>`;
    if (!D.ready) return top + `<div class="empty-msg">${l.state === "no" ? "Could not open it. Check the connection and try again." : "Loading…"}</div><div class="sheet-actions"><button class="btn" data-act="closeSheet">Close</button></div>`;
    return top + `<p class="sentence" style="margin:0 0 8px">Tap the days you need off. Each gets an X.</p>
      <div class="dow">${["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((x) => `<span>${x}</span>`).join("")}</div><div class="grid">${grid()}</div>
      <div class="field" style="margin-top:14px"><label for="reqNote">Anything else you need</label><textarea class="text-in note-in" id="reqNote" rows="3" maxlength="500" placeholder="e.g. M11 on 5th, every Friday M11, every Sunday K2">${X.esc(D.note)}</textarea></div>
      <div class="sheet-actions">${D.sent ? '<button class="btn danger" data-act="reqDel">Take back</button>' : ""}<button class="btn" data-act="closeSheet">Cancel</button><button class="btn done" data-act="reqSave">${D.sent ? "Save changes" : "Send request"}</button></div>`;
  }
  function list() {
    const a = (everyone().data || []).filter((r) => r.ym >= now() && has(r)), yms = [...new Set(a.map((r) => r.ym))].sort();
    const name = (r) => (S.people.find((p) => p.id === r.emp) || {}).name || r.name || "ID " + r.emp;
    return `<div class="stitle">Roster requests</div>${yms.map((ym) => { const in1 = a.filter((r) => r.ym === ym), no = S.people.filter((p) => !in1.some((r) => r.emp === p.id)); return `<div class="xt-m">${label(ym)}</div>${in1.map((r) => `<div class="xt-row">${leaf(ym, r.days.length || "–")}<div><b>${X.esc(name(r))}</b>${r.days.length ? `<p>X on ${r.days.join(", ")}</p>` : ""}${r.note ? `<small>${X.esc(r.note)}</small>` : ""}</div></div>`).join("")}<p class="xt-none">Not sent: ${no.map((p) => X.esc(p.name)).join(", ") || "nobody, all have sent"}</p>`; }).join("") || '<p class="xt-none">Nobody has sent one yet.</p>'}<div class="sheet-actions"><button class="btn done" data-act="closeSheet">Close</button></div>`;
  }
  // Paint again when the saved request arrives, but never over what somebody is writing.
  const refresh = () => { const t = S.sheet && S.sheet.type; if ((t === "treq" && D && !D.ready) || t === "treqs") X.paint(); };

  const acts = {
    reqOpen(el) { D = { ym: el.dataset.ym, days: new Set(), note: "", ready: false }; X.open({ type: "treq" }); },
    reqMonth(el) { const ym = shift(D.ym, +el.dataset.k); if (!can(ym)) return; D = { ym, days: new Set(), note: "", ready: false }; X.paint(); },
    reqDay(el) { const d = +el.dataset.d, on = !D.days.has(d); if (on) D.days.add(d); else D.days.delete(d); el.setAttribute("aria-pressed", on); },
    reqSave() {
      const days = [...D.days].sort((a, b) => a - b), note = D.note.trim(), me = X.person(); if (!me) return;
      if (!days.length && !note) { X.toast(D.sent ? "Press Take back to remove your request" : "Tap a day or write what you need"); return; }
      X.requests.save({ ym: D.ym, emp: X.me(), name: String(me.name).slice(0, 80), days, note }); X.close(); X.toast(navigator.onLine ? "Request sent" : "No internet. It will be sent when you are online.");
    },
    reqDel() { if (!confirm("Take back your request for " + label(D.ym) + "?")) return; X.requests.del(D.ym, X.me()); X.close(); X.toast("Request taken back"); },
    reqAll() { if (X.admin()) X.open({ type: "treqs" }); },
  };
  document.addEventListener("input", (e) => { if (e.target.id === "reqNote" && D) D.note = e.target.value; });

  const init = M.init, shown = M.sheet;
  M.init = (x) => { const a = init(x); X = x; S = x.S; return Object.assign(a, acts); };
  M.sheet = (sh) => (sh.type === "treq" ? form() : sh.type === "treqs" ? list() : shown(sh));
  M.requests = { card };
})();
