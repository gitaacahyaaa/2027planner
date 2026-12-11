// Frontend vanilla JS. Semua data lewat /api (database). Tidak ada data penting di localStorage.
const YEAR = 2027, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date()), P = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c) }, add = (s, n) => { const d = P(s); d.setDate(d.getDate() + n); return iso(d) };
const rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID'), meter = (v, big) => `<span class="meter ${big ? 'big' : ''}"><i style="width:${Math.min(100, Math.max(0, v))}%"></i></span>`;
const startDate = () => new Date().getFullYear() === YEAR ? today() : YEAR + '-01-01';
const QUOTES = ['Sedikit demi sedikit, lama-lama menjadi bukit.', 'Mulai dari yang kecil, konsisten setiap hari.', 'Fokus pada proses, hasil akan mengikuti.', 'Hari ini adalah kesempatan baru.', 'Disiplin adalah jembatan antara tujuan dan pencapaian.', 'Jangan menunggu siap, mulai saja.', 'Satu langkah hari ini lebih baik dari seribu rencana.'];
let ME, META, RES = {}, REFS = {}, remTimer;
async function api(u, m = 'GET', b) {
  const o = { method: m, credentials: 'same-origin' }; if (b instanceof FormData) o.body = b; else if (b) { o.headers = { 'Content-Type': 'application/json' }; o.body = JSON.stringify(b) }
  const r = await fetch(u, o), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Terjadi kesalahan'), { status: r.status }); return j
}
function toast(m, e) { const d = document.createElement('div'); d.textContent = m; if (e) d.className = 'e'; $('#toast').append(d); setTimeout(() => d.remove(), 4000) }
const fld = (r, n) => r.fields.find(f => f.n === n);

// ---------- auth ----------
function authView(mode = 'login') {
  const q = new URLSearchParams(location.search); if (q.get('reset')) mode = 'reset';
  const cfg = { login: ['Masuk', ['email', 'password']], register: ['Daftar', ['name', 'email', 'password']], forgot: ['Lupa password', ['email']], reset: ['Reset password', ['password']] }[mode];
  const L = { name: 'Nama', email: 'Email', password: mode === 'reset' ? 'Password baru (min 8)' : 'Password' };
  $('#app').innerHTML = `<div class="auth"><form><h1>2027 Planner</h1><h2>${cfg[0]}</h2>${cfg[1].map(f => `<label>${L[f]}<input name="${f}" type="${f === 'name' ? 'text' : f}" required ${f === 'password' ? 'minlength="8" autocomplete="' + (mode === 'login' ? 'current' : 'new') + '-password"' : ''}></label>`).join('')}<p class="err"></p><p class="ok"></p><button class="primary">${cfg[0]}</button>${mode === 'login' ? '<p class="muted" style="text-align:center;margin:.6rem 0 0">atau</p><button type="button" id="demo" style="width:100%;margin-top:.4rem">👀 Lihat demo(tanpa daftar)</button>' : ''}<p class="links">${mode === 'login' ? '<button type="button" data-m="register">Daftar</button><button type="button" data-m="forgot">Lupa password?</button>' : '<button type="button" data-m="login">Kembali ke login</button>'}</p></form></div>`;
  if ($('#demo')) $('#demo').onclick = async () => { try { await api('/api/auth/demo', 'POST'); boot() } catch (x) { $('.err').textContent = x.message } };
  $$('[data-m]').forEach(b => b.onclick = () => { history.replaceState({}, '', '/'); authView(b.dataset.m) });
  $('form').onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); $('.err').textContent = '';
    try {
      if (mode === 'login' || mode === 'register') { await api('/api/auth/' + mode, 'POST', d); boot() }
      else if (mode === 'forgot') { const r = await api('/api/auth/forgot', 'POST', d); $('.ok').innerHTML = esc(r.message) + (r.devLink ? `<br><small>(mode dev) <a href="${esc(r.devLink)}">buka link reset</a></small>` : '') }
      else { await api('/api/auth/reset', 'POST', { token: q.get('reset'), password: d.password }); history.replaceState({}, '', '/'); authView('login'); $('.ok').textContent = 'Password diubah. Silakan login.' }
    }
    catch (x) { $('.err').textContent = x.message }
  }
}

// ---------- shell & router ----------
async function boot() {
  try { ME = await api('/api/me') } catch { return authView() }
  META = await api('/api/meta'); RES = Object.fromEntries(META.resources.map(r => [r.id, r]));
  $('#app').innerHTML = `<header><button id="burger">☰</button><b>2027 Planner</b></header><nav id="nav"><a href="#/home">🏠 Home</a>${META.modules.map(m => `<a href="#/m/${m.id}">${esc(m.label)}</a>`).join('')}<a href="#/profile">👤 Profil</a></nav>${ME.is_demo ? '<div class="demobar">🧪 Mode demo: data sampel, otomatis dihapus setelah 24 jam. <button id="mk">Buat akun</button></div>' : ''}<main id="main"></main>`;
  if (ME.is_demo) $('#mk').onclick = async () => { await api('/api/auth/logout', 'POST'); authView('register') };
  $('#burger').onclick = () => $('#nav').classList.toggle('open'); window.onhashchange = route; route(); startReminders()
}
async function route() {
  const [, a, b, c] = (location.hash || '#/home').slice(1).split('/'), el = $('#main');
  $$('#nav a').forEach(x => x.classList.toggle('on', x.getAttribute('href') === '#/' + (a === 'm' ? 'm/' + b : a))); $('#nav').classList.remove('open');
  try { if (a === 'm') await moduleView(el, b, c); else if (a === 'profile') await profileView(el); else await homeView(el) }
  catch (e) { if (e.status === 401) return boot(); el.innerHTML = `<p class="err">${esc(e.message)}</p>` }
}
async function moduleView(el, id, tab) {
  const m = META.modules.find(x => x.id === id); if (!m) return location.hash = '#/home';
  const tabs = [...(m.special ? [{ id: m.special[0], l: m.special[1] }] : []), ...m.res.map(r => ({ id: r, l: RES[r].label }))]; tab = tab || tabs[0].id;
  el.innerHTML = `<h1>${esc(m.label)}</h1><div class="tabs">${tabs.map(t => `<a href="#/m/${id}/${t.id}" class="${t.id === tab ? 'on' : ''}">${esc(t.l)}</a>`).join('')}</div><div id="body"><p class="muted">Memuat…</p></div>`;
  const b = $('#body'); if (tab === '_calendar') return calendarView(b); if (tab === '_habits') return habitsView(b); if (tab === '_money') return moneyView(b); return resourceView(b, tab)
}
function startReminders() {
  if (remTimer) return; const seen = new Set();
  remTimer = setInterval(async () => {
    try {
      const t = today(), n = new Date(), hm = n.getHours() * 60 + n.getMinutes();
      for (const e of await api(`/api/r/events?from=${t}&to=${t}`)) {
        if (!e.start_time || e.reminder_minutes == null) continue; const [h, m] = e.start_time.split(':').map(Number), s = h * 60 + m;
        if (hm >= s - e.reminder_minutes && hm <= s && !seen.has(e.id + t)) { seen.add(e.id + t); toast(`⏰ ${e.title} (${e.start_time})`) }
      }
    } catch { }
  }, 60000)
}

// ---------- tampilan nilai ----------
async function loadRefs(r) { for (const ref of new Set(r.fields.filter(f => f.t === 'ref').map(f => f.ref))) { const rows = await api('/api/r/' + ref); REFS[ref] = Object.fromEntries(rows.map(x => [x.id, x[RES[ref].title]])) } }
function cell(r, f, v) {
  if (f.n === 'checklist') { const l = String(v || '').split('\n').filter(x => x.trim()); return l.length ? `${l.filter(x => /^x /i.test(x)).length}/${l.length}` : '–' }
  if (v == null || v === '') return '<span class="muted">–</span>';
  switch (f.t) {
    case 'bool': return v ? '✓' : ''; case 'image': return `<img class="thumb" src="/api/files/${v}" alt="">`;
    case 'ref': return esc(REFS[f.ref]?.[v] ?? '?'); case 'select': return `<span class="tag ${esc(String(v).replace(/\s/g, ''))}">${esc(v)}</span>`;
    case 'url': return `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer">link</a>`;
    case 'number': return f.n === 'progress' ? meter(v) + ' ' + v + '%' : /amount|budget/.test(f.n) ? rp(v) : esc(v)
  }
  v = String(v); return esc(v.length > 70 ? v.slice(0, 70) + '…' : v)
}

// ---------- form modal ----------
function input(f, v) {
  const n = `name="${f.n}"`; v = v ?? '';
  switch (f.t) {
    case 'textarea': return `<textarea ${n} rows="4">${esc(v)}</textarea>`;
    case 'select': return `<select ${n}>${f.o.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    case 'ref': return `<select ${n}><option value="">—</option>${Object.entries(REFS[f.ref] || {}).map(([k, l]) => `<option value="${k}" ${k == v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    case 'bool': return `<input type="checkbox" ${n} ${v ? 'checked' : ''}>`;
    case 'image': return `<input type="hidden" ${n} value="${esc(v)}"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif"> <img class="thumb" ${v ? `src="/api/files/${v}"` : 'hidden'} alt="">`;
    case 'number': return `<input type="number" step="any" ${n} value="${esc(v)}" ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''}>`;
    default: return `<input type="${{ text: 'text', date: 'date', time: 'time', url: 'url' }[f.t]}" ${n} value="${esc(v)}" ${f.sug ? `list="dl-${f.n}"` : ''} ${f.req ? 'required' : ''}>${f.sug ? `<datalist id="dl-${f.n}">${f.sug.map(s => `<option>${esc(s)}</option>`).join('')}</datalist>` : ''}`
  }
}
async function openForm(rid, rec = {}, onSaved, defs = {}) {
  const r = RES[rid]; await loadRefs(r); const d = document.createElement('dialog');
  d.innerHTML = `<form><h3>${rec.id ? 'Edit' : 'Tambah'} ${esc(r.label)}</h3>${r.fields.map(f => `<label>${esc(f.l)}${f.req ? ' *' : ''} ${input(f, rec[f.n] ?? defs[f.n] ?? (f.d ?? ''))}</label>`).join('')}<p class="err"></p><div class="row"><button type="button" class="cancel">Batal</button><button class="primary">Simpan</button></div></form>`;
  document.body.append(d); d.showModal(); d.onclose = () => d.remove(); const form = $('form', d); $('.cancel', d).onclick = () => d.close();
  $$('input[type=file]', d).forEach(fi => fi.onchange = async () => {
    const fd = new FormData(); fd.append('file', fi.files[0]);
    try { const { id } = await api('/api/upload', 'POST', fd); const hid = fi.previousElementSibling, im = fi.nextElementSibling.nextElementSibling || fi.parentNode.querySelector('img'); hid.value = id; im.src = '/api/files/' + id; im.hidden = false } catch (e) { $('.err', d).textContent = e.message }
  });
  form.onsubmit = async e => {
    e.preventDefault(); const body = {}; for (const f of r.fields) { const x = form.elements.namedItem(f.n); body[f.n] = f.t === 'bool' ? x.checked : x.value }
    try { await api(`/api/r/${rid}${rec.id ? '/' + rec.id : ''}`, rec.id ? 'PUT' : 'POST', body); d.close(); toast('Tersimpan'); onSaved && onSaved() } catch (x) { $('.err', d).textContent = x.message }
  }
}

// ---------- tampilan resource generik (CRUD, search, filter, sort) ----------
const EXTRAS = {
  async memories(el, rows) {
    const g = {}; rows.forEach(x => (g[x.memory_date.slice(0, 7)] ??= []).push(x));
    el.innerHTML = `<div class="box"><h3>Recap ${YEAR}: ${rows.length} kenangan, ${rows.filter(x => x.achievement).length} pencapaian</h3></div>` + Object.keys(g).sort().reverse().map(m => `<h3>${new Date(m + '-01T00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })} <small class="muted">${g[m].length} momen · ${g[m].filter(x => x.achievement).length} pencapaian</small></h3><div class="gallery">${g[m].map(x => `<div class="card">${x.image_id ? `<img src="/api/files/${x.image_id}" alt="">` : ''}<b>${x.achievement ? '🏆 ' : ''}${esc(x.title)}</b><div class="muted">${esc(x.memory_date)}</div><div>${esc(x.caption || '')}</div></div>`).join('')}</div>`).join('')
  },
  async savings_goals(el, rows) { const en = await api('/api/r/savings_entries'); el.innerHTML = rows.map(g => { const s = en.filter(e => e.goal_id === g.id).reduce((a, e) => a + e.amount, 0); return `<div class="box"><b>${esc(g.name)}</b> ${rp(s)} / ${rp(g.target_amount)} ${meter(s / g.target_amount * 100, 1)}</div>` }).join('') },
  async projects(el, rows) { const t = await api('/api/r/project_tasks'); el.innerHTML = rows.map(p => { const a = t.filter(x => x.project_id === p.id), d = a.filter(x => x.status === 'Done').length; return `<div class="box"><b>${esc(p.name)}</b> ${d}/${a.length} tugas ${meter(a.length ? d / a.length * 100 : 0, 1)}</div>` }).join('') },
  async semesters(el, rows) { const n = Date.now(); el.innerHTML = rows.filter(s => s.start_date && s.end_date).map(s => { const a = +P(s.start_date), b = +P(s.end_date); return `<div class="box"><b>${esc(s.name)}</b> progres semester ${meter((n - a) / (b - a) * 100, 1)}</div>` }).join('') }
};
async function resourceView(el, rid) {
  const r = RES[rid], st = { q: '', sort: r.sort || 'id', dir: r.dir || 'asc', f: {} }; let cur = [];
  const sel = r.fields.filter(f => ['select', 'ref', 'bool'].includes(f.t)); await loadRefs(r);
  el.innerHTML = `<div class="bar"><input id="q" type="search" placeholder="Cari…">${sel.map(f => `<select data-f="${f.n}"><option value="">${esc(f.l)}: semua</option>${f.t === 'bool' ? '<option value="1">Ya</option><option value="0">Tidak</option>' : f.t === 'select' ? f.o.map(o => `<option>${esc(o)}</option>`).join('') : Object.entries(REFS[f.ref]).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select>`).join('')}<select id="sort">${r.fields.map(f => `<option value="${f.n}" ${f.n === st.sort ? 'selected' : ''}>Urut: ${esc(f.l)}</option>`).join('')}</select><button id="dir">${st.dir === 'asc' ? '↑' : '↓'}</button><button class="primary" id="add">+ Tambah</button></div><div id="extra"></div><div id="list"></div>`;
  const L = $('#list', el), load = async () => {
    L.innerHTML = '<p class="muted">Memuat…</p>';
    try { const qs = new URLSearchParams({ q: st.q, sort: st.sort, dir: st.dir }); for (const k in st.f) if (st.f[k] !== '') qs.set(k, st.f[k]); await loadRefs(r); cur = await api(`/api/r/${rid}?${qs}`); draw() } catch (e) { L.innerHTML = `<p class="err">${esc(e.message)}</p>` }
  };
  const draw = () => {
    const X = $('#extra', el); X.innerHTML = '';
    if (r.done && cur.length) { const [f, v] = r.done, n = cur.filter(x => x[f] == v).length; X.innerHTML = `<div class="box">Selesai ${n}/${cur.length} (${Math.round(n / cur.length * 100)}%) ${meter(n / cur.length * 100, 1)}</div>`; }
    if (EXTRAS[rid]) { const d = document.createElement('div'); X.append(d); EXTRAS[rid](d, cur) }
    if (!cur.length) { L.innerHTML = '<div class="empty">Belum ada data. Klik “+ Tambah”.</div>'; return }
    if (r.view === 'kanban') { const cs = fld(r, 'status').o; L.innerHTML = `<div class="kanban">${cs.map((c, i) => `<div class="col"><h3>${esc(c)} (${cur.filter(x => x.status === c).length})</h3>${cur.filter(x => x.status === c).map(x => `<div class="card" data-id="${x.id}"><b>${esc(x.title)}</b><div class="muted">${esc(REFS.projects[x.project_id] || '')} ${x.due_date ? '· ' + esc(x.due_date) : ''} · ${esc(x.priority)}</div><div class="act">${i ? '<button data-move="-1">◀</button>' : ''}${i < cs.length - 1 ? '<button data-move="1">▶</button>' : ''}<button data-edit>Edit</button><button data-del>Hapus</button></div></div>`).join('')}</div>`).join('')}</div>`; return }
    L.innerHTML = `<div class="tw"><table><thead><tr>${r.cols.map(c => `<th>${esc(fld(r, c).l)}</th>`).join('')}<th></th></tr></thead><tbody>${cur.map(x => `<tr data-id="${x.id}">${r.cols.map(c => `<td>${cell(r, fld(r, c), x[c])}</td>`).join('')}<td class="act"><button data-edit>Edit</button><button data-del>Hapus</button></td></tr>`).join('')}</tbody></table></div>`
  };
  L.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const row = cur.find(x => x.id == b.closest('[data-id]').dataset.id);
    if ('edit' in b.dataset) openForm(rid, row, load);
    else if ('del' in b.dataset) { if (confirm('Hapus data ini? Tindakan tidak dapat dibatalkan.')) try { await api(`/api/r/${rid}/${row.id}`, 'DELETE'); toast('Dihapus'); load() } catch (x) { toast(x.message, 1) } }
    else if (b.dataset.move) { const cs = fld(r, 'status').o; try { await api(`/api/r/${rid}/${row.id}`, 'PUT', { ...row, status: cs[cs.indexOf(row.status) + Number(b.dataset.move)] }); load() } catch (x) { toast(x.message, 1) } }
  };
  let t; $('#q', el).oninput = e => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value; load() }, 250) };
  $$('[data-f]', el).forEach(s => s.onchange = () => { st.f[s.dataset.f] = s.value; load() });
  $('#sort', el).onchange = e => { st.sort = e.target.value; load() }; $('#dir', el).onclick = e => { st.dir = st.dir === 'asc' ? 'desc' : 'asc'; e.target.textContent = st.dir === 'asc' ? '↑' : '↓'; load() };
  $('#add', el).onclick = () => openForm(rid, {}, load); load()
}

// ---------- kalender (tahun/bulan/minggu/hari) ----------
async function calendarView(el) {
  const st = calendarView.st || (calendarView.st = { v: 'month', d: startDate() });
  const [ev, tk, as, ex] = await Promise.all(['events', 'tasks', 'assignments', 'exams'].map(x => api('/api/r/' + x)));
  const items = [...ev.map(e => ({ d: e.event_date, t: e.title, k: 'event', time: e.start_time, imp: e.important, id: e.id, rec: e })), ...tk.filter(x => x.due_date).map(x => ({ d: x.due_date, t: '☑ ' + x.title, k: 'task' })), ...as.filter(x => x.due_date).map(x => ({ d: x.due_date, t: '📝 ' + x.title, k: 'assignment' })), ...ex.map(x => ({ d: x.exam_date, t: '🧪 ' + x.title, k: 'exam', time: x.exam_time }))];
  const by = {}; items.forEach(i => (by[i.d] ??= []).push(i)); const td = today(), D = P(st.d), y = D.getFullYear();
  const chip = i => `<span class="chip ${i.k}" ${i.id ? `data-ev="${i.id}"` : ''}>${i.imp ? '★ ' : ''}${i.time ? esc(i.time) + ' ' : ''}${esc(i.t)}</span>`;
  const cell7 = (s, full) => `<div data-d="${s}" class="${s === td ? 'today' : ''}"><b>${P(s).getDate()}</b>${(by[s] || []).slice(0, full ? 99 : 3).map(chip).join('')}${!full && (by[s] || []).length > 3 ? `<small>+${by[s].length - 3}</small>` : ''}</div>`;
  const month = (yy, mm, mini) => {
    const off = (new Date(yy, mm, 1).getDay() + 6) % 7, n = new Date(yy, mm + 1, 0).getDate();
    return (mini ? '' : ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(x => `<div class="hd">${x}</div>`).join('')) + '<div></div>'.repeat(off).replace(/<div><\/div>/g, mini ? '<div></div>' : '<div style="background:none;border:0;cursor:default"></div>') + [...Array(n)].map((_, i) => { const s = `${yy}-${String(mm + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`; return mini ? `<div data-d="${s}" class="${by[s] ? 'has' : ''} ${s === td ? 'today' : ''}">${i + 1}</div>` : cell7(s) }).join('')
  };
  let title, body;
  if (st.v === 'year') { title = y; body = `<div class="years">${[...Array(12)].map((_, m) => `<div class="box"><b>${new Date(y, m, 1).toLocaleDateString('id-ID', { month: 'long' })}</b><div class="cal7 mini">${month(y, m, 1)}</div></div>`).join('')}</div>` }
  else if (st.v === 'month') { title = D.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }); body = `<div class="cal7">${month(y, D.getMonth())}</div>` }
  else if (st.v === 'week') { const s = add(st.d, -((D.getDay() + 6) % 7)); title = `Minggu ${s} – ${add(s, 6)}`; body = `<div class="cal7">${[...Array(7)].map((_, i) => cell7(add(s, i), 1)).join('')}</div>` }
  else { title = D.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); body = `<div class="box">${(by[st.d] || []).map(chip).join('') || '<span class="muted">Tidak ada agenda.</span>'}</div>` }
  el.innerHTML = `<div class="bar"><button data-n="-1">◀</button><button data-n="1">▶</button><button data-t>Hari ini</button><b style="flex:1">${esc(title)}</b>${['year', 'month', 'week', 'day'].map(v => `<button data-v="${v}" class="${st.v === v ? 'primary' : ''}">${{ year: 'Tahun', month: 'Bulan', week: 'Minggu', day: 'Hari' }[v]}</button>`).join('')}<button class="primary" data-add>+ Event</button></div>${body}`;
  const redo = () => calendarView(el);
  $$('[data-v]', el).forEach(b => b.onclick = () => { st.v = b.dataset.v; redo() }); $('[data-t]', el).onclick = () => { st.d = td; redo() };
  $$('[data-n]', el).forEach(b => b.onclick = () => { const n = +b.dataset.n, d = P(st.d); if (st.v === 'year') d.setFullYear(d.getFullYear() + n); else if (st.v === 'month') d.setMonth(d.getMonth() + n, 1); else d.setDate(d.getDate() + n * (st.v === 'week' ? 7 : 1)); st.d = iso(d); redo() });
  $('[data-add]', el).onclick = () => openForm('events', {}, redo, { event_date: st.d });
  el.onclick = e => {
    const c = e.target.closest('[data-ev]'); if (c) return openForm('events', ev.find(x => x.id == c.dataset.ev), redo);
    const dd = e.target.closest('[data-d]'); if (dd) { st.d = dd.dataset.d; if (st.v === 'year' || st.v === 'month') { st.v = 'day'; redo() } }
  }
}

// ---------- habit tracker ----------
async function habitsView(el) {
  const st = habitsView.st || (habitsView.st = { m: startDate().slice(0, 7) });
  const [hs, logs] = await Promise.all([api('/api/r/habits'), api('/api/r/habit_logs')]);
  if (!hs.length) { el.innerHTML = '<div class="empty">Belum ada habit. Tambahkan di tab “Daftar Habit”.</div>'; return }
  const set = new Set(logs.map(l => l.habit_id + '|' + l.log_date)), [y, mo] = st.m.split('-').map(Number), n = new Date(y, mo, 0).getDate(), td = today();
  const dates = [...Array(n)].map((_, i) => `${st.m}-${String(i + 1).padStart(2, '0')}`), el_ = dates.filter(d => d <= td).length;
  const streak = id => { let s = 0, d = td; if (!set.has(id + '|' + d)) d = add(d, -1); while (set.has(id + '|' + d)) { s++; d = add(d, -1) } return s };
  const rows = hs.map(h => { const m = dates.filter(d => set.has(h.id + '|' + d)).length, w = [...Array(7)].map((_, i) => add(td, -i)).filter(d => set.has(h.id + '|' + d)).length; return { h, m, w, s: streak(h.id), p: el_ ? Math.round(m / el_ * 100) : 0 } });
  el.innerHTML = `<div class="bar"><input type="month" id="mon" value="${st.m}"><span class="muted">Streak terbaik: <b>${Math.max(...rows.map(r => r.s))}</b> hari · Hari ini: <b>${rows.filter(r => set.has(r.h.id + '|' + td)).length}/${hs.length}</b></span></div><div class="tw"><table class="hgrid"><thead><tr><th>Habit</th>${dates.map((d, i) => `<th>${i + 1}</th>`).join('')}<th>7 hari</th><th>Streak</th><th>Bulan ini</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.h.name)}</td>${dates.map(d => `<td><input type="checkbox" data-h="${r.h.id}" data-d="${d}" ${set.has(r.h.id + '|' + d) ? 'checked' : ''}></td>`).join('')}<td>${r.w}/7</td><td>🔥${r.s}</td><td>${meter(r.p)} ${r.p}%</td></tr>`).join('')}</tbody></table></div>`;
  $('#mon', el).onchange = e => { if (e.target.value) { st.m = e.target.value; habitsView(el) } };
  el.onchange = async e => { const c = e.target.dataset.h; if (!c) return; try { await api(`/api/habits/${c}/toggle`, 'POST', { date: e.target.dataset.d }); habitsView(el) } catch (x) { toast(x.message, 1); habitsView(el) } }
}

// ---------- ringkasan keuangan ----------
async function moneyView(el) {
  const tx = await api('/api/r/transactions'), st = moneyView.st || (moneyView.st = { m: '' }), sel = tx.filter(x => !st.m || x.tx_date.startsWith(st.m));
  const sum = (a, t) => a.filter(x => x.type === t).reduce((s, x) => s + x.amount, 0), inc = sum(sel, 'Income'), exp = sum(sel, 'Expense'), cat = {};
  sel.filter(x => x.type === 'Expense').forEach(x => { const k = x.category || 'Lainnya'; cat[k] = (cat[k] || 0) + x.amount });
  const mo = [...Array(12)].map((_, i) => `${YEAR}-${String(i + 1).padStart(2, '0')}`), mi = mo.map(m => sum(tx.filter(x => x.tx_date.startsWith(m)), 'Income')), me = mo.map(m => sum(tx.filter(x => x.tx_date.startsWith(m)), 'Expense')), mx = Math.max(1, ...mi, ...me);
  el.innerHTML = `<div class="bar"><select id="mm"><option value="">Semua waktu</option>${mo.map((m, i) => `<option value="${m}" ${st.m === m ? 'selected' : ''}>${new Date(YEAR, i, 1).toLocaleDateString('id-ID', { month: 'long' })} ${YEAR}</option>`).join('')}</select></div>
  <div class="grid"><div class="box">Pemasukan<div class="stat ok">${rp(inc)}</div></div><div class="box">Pengeluaran<div class="stat err">${rp(exp)}</div></div><div class="box">Saldo<div class="stat">${rp(inc - exp)}</div></div></div>
  <div class="grid" style="margin-top:.8rem"><div class="box"><h3>Pengeluaran per kategori</h3>${Object.entries(cat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div>${esc(k)} — ${rp(v)}${meter(v / exp * 100, 1)}</div>`).join('') || '<span class="muted">Belum ada pengeluaran.</span>'}</div>
  <div class="box"><h3>Pemasukan vs pengeluaran ${YEAR}</h3><div class="chart">${mo.map((m, i) => `<div title="${m}"><i style="height:${mi[i] / mx * 100}%"></i><i class="e" style="height:${me[i] / mx * 100}%"></i></div>`).join('')}</div><div class="chart-l">${mo.map((m, i) => `<span>${i + 1}</span>`).join('')}</div><small class="muted">Hijau: pemasukan · Merah: pengeluaran</small></div></div>`;
  $('#mm', el).onchange = e => { st.m = e.target.value; moneyView(el) }
}

// ---------- dashboard ----------
async function homeView(el) {
  const t = today(), D = await api('/api/dashboard?today=' + t), now = new Date(), hr = now.getHours();
  const g = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam', s = new Date(YEAR, 0, 1), e = new Date(YEAR, 11, 31, 23, 59, 59);
  const cd = now < s ? `${Math.ceil((s - now) / 864e5)} hari lagi menuju 1 Januari ${YEAR}` : now > e ? `Tahun ${YEAR} telah berakhir` : `${Math.ceil((e - now) / 864e5)} hari menuju akhir ${YEAR}`;
  const done = D.today.filter(x => x.status === 'Done').length, pct = D.today.length ? Math.round(done / D.today.length * 100) : 0, hd = D.habits.filter(x => x.done).length;
  const [logs, journals, sessions] = await Promise.all(['habit_logs', 'journal_entries', 'study_sessions'].map(x => api('/api/r/' + x)));
  const activity = {};
  const addActivity = date => { if (date && date.startsWith(String(YEAR))) activity[date] = (activity[date] || 0) + 1 };
  logs.forEach(x => addActivity(x.log_date)); journals.forEach(x => addActivity(x.entry_date)); sessions.forEach(x => addActivity(x.session_date));
  const first = new Date(YEAR, 0, 1), last = new Date(YEAR, 11, 31), start = new Date(first); start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const weeks = []; let week = [], activeDays = 0, currentStreak = 0, bestStreak = 0, streakDate = null;
  for (const d = new Date(start); d <= last || d.getDay() !== 1; d.setDate(d.getDate() + 1)) {
    const date = iso(d), inYear = d.getFullYear() === YEAR, count = inYear ? (activity[date] || 0) : 0;
    if (inYear && count) { activeDays++; if (!streakDate || (P(date) - P(streakDate)) / 864e5 === 1) currentStreak++; else currentStreak = 1; streakDate = date; bestStreak = Math.max(bestStreak, currentStreak) }
    else if (inYear) { currentStreak = 0; streakDate = null }
    week.push(`<span class="heat-cell ${inYear ? 'level-' + Math.min(4, count) : 'is-empty'}" ${inYear ? `title="${date}: ${count} aktivitas"` : 'aria-hidden="true"'}></span>`);
    if (d.getDay() === 0) { weeks.push(`<div class="heat-week">${week.join('')}</div>`); week = [] }
  }
  const heatmap = `<div class="heatmap-wrap"><div class="heat-months"><span>Jan</span><span>Mar</span><span>Mei</span><span>Jul</span><span>Sep</span><span>Nov</span><span>Des</span></div><div class="heatmap-grid">${weeks.join('')}</div><div class="heatmap-foot"><span>${activeDays} hari aktif · rentetan terbaik ${bestStreak} hari</span><span class="heat-legend">Sedikit <i class="level-0"></i><i class="level-1"></i><i class="level-2"></i><i class="level-3"></i><i class="level-4"></i> Banyak</span></div></div>`;
  const focusKey = 'planner-focus-' + t, savedFocus = localStorage.getItem(focusKey), focus = D.today.find(x => String(x.id) === savedFocus && x.status !== 'Done') || D.today.find(x => x.status !== 'Done');
  if (focus && savedFocus !== String(focus.id)) localStorage.setItem(focusKey, String(focus.id));
  const focusCard = focus ? `<div class="focus-task"><span class="focus-icon">✦</span><div><small>LANGKAH UTAMA HARI INI</small><strong>${esc(focus.title)}</strong><span class="muted">Satu hal penting, dikerjakan dengan tenang.</span></div><label class="focus-done"><input type="checkbox" data-t="${focus.id}"> Selesai</label></div>` : `<div class="focus-empty"><span class="focus-icon">✦</span><div><strong>${D.today.length ? 'Semua tugas hari ini selesai.' : 'Pilih satu langkah kecil untuk hari ini.'}</strong><span class="muted">${D.today.length ? 'Rayakan progresmu, lalu lanjutkan dengan ritmemu.' : 'Tambahkan tugas lewat kolom di bawah.'}</span></div></div>`;
  const journalCount = journals.filter(x => (x.entry_date || '').startsWith(String(YEAR))).length, studyCount = sessions.filter(x => (x.session_date || '').startsWith(String(YEAR))).length, checkinCount = logs.filter(x => (x.log_date || '').startsWith(String(YEAR))).length;
  el.innerHTML = `<section class="welcome-panel"><div class="welcome-copy"><span class="eyebrow">2027 · YOUR YEAR, YOUR PACE</span><h1>${g}, ${esc(ME.name || ME.email)} <span class="wave">✦</span></h1><p class="muted">${now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} <span class="welcome-dot">·</span> ${cd}</p><p class="welcome-quote">“${QUOTES[now.getDate() % QUOTES.length]}”</p></div><div class="year-orbit"><span>2027</span><small>sedikit demi sedikit</small></div></section>
  <section class="focus-panel"><div class="section-heading"><div><span class="eyebrow">MULAI DARI SINI</span><h2>Fokus hari ini</h2></div><span class="focus-date">${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span></div>${focusCard}</section>
  <section class="box heat-card"><div class="section-heading"><div><span class="eyebrow">SETIAP LANGKAH TETAP BERARTI</span><h2>Jejak aktivitas ${YEAR}</h2><p class="muted">Habit, jurnal, dan sesi belajar yang kamu catat.</p></div><span class="heat-badge">${activeDays} <small>hari aktif</small></span></div>${heatmap}</section>
  <section class="grid dashboard-grid"><div class="box task-box"><div class="section-heading"><div><span class="eyebrow">SATU PER SATU</span><h2>Tugas hari ini</h2></div><span class="progress-pill">${done}/${D.today.length} selesai</span></div><form id="qa" class="bar quick-add"><input name="title" placeholder="Tambah tugas cepat…" required maxlength="200"><button class="primary" aria-label="Tambah tugas">+</button></form>${D.today.map(x => `<label class="line task-line"><input type="checkbox" data-t="${x.id}" ${x.status === 'Done' ? 'checked' : ''}> <span>${esc(x.title)}</span> <span class="tag ${x.priority}">${x.priority}</span></label>`).join('') || '<span class="muted empty-note">Belum ada tugas untuk hari ini.</span>'}<div class="daily-progress"><span>Progres harian</span>${meter(pct, 1)}<b>${pct}%</b></div></div>
  <div class="box habit-box"><div class="section-heading"><div><span class="eyebrow">RITME KECIL, DAMPAK BESAR</span><h2>Habit hari ini</h2></div><span class="progress-pill">${hd}/${D.habits.length}</span></div>${D.habits.map(h => `<label class="line habit-line"><input type="checkbox" data-h="${h.id}" ${h.done ? 'checked' : ''}> <span>${esc(h.name)}</span></label>`).join('') || '<span class="muted empty-note">Tambahkan habit pertamamu.</span>'}</div>
  <div class="box upcoming-box"><div class="section-heading"><div><span class="eyebrow">JANGAN LEWATKAN</span><h2>Event mendatang</h2></div><span class="muted">14 hari</span></div>${D.upcoming.map(x => `<div class="line event-line"><span class="event-star">${x.important ? '★' : '•'}</span><span class="event-date">${esc(x.event_date)} ${esc(x.start_time || '')}</span><span>${esc(x.title)}</span></div>`).join('') || '<span class="muted empty-note">Belum ada event terjadwal.</span>'}</div>
  <div class="box milestone-box"><div class="section-heading"><div><span class="eyebrow">PROGRES YANG SUDAH ADA</span><h2>Pencapaian kecil</h2></div><span class="milestone-spark">✧</span></div><div class="milestone-stats"><div><strong>${checkinCount}</strong><span>check-in habit</span></div><div><strong>${studyCount}</strong><span>sesi belajar</span></div><div><strong>${journalCount}</strong><span>catatan jurnal</span></div></div><p class="muted milestone-note">Semua langkah ini ikut membentuk tahunmu.</p></div>
  <div class="box goals-box"><div class="section-heading"><div><span class="eyebrow">GAMBAR BESAR</span><h2>Goals ${YEAR}</h2></div><span class="goal-ring">${Math.round(D.goals.avg)}%</span></div><p class="goal-summary"><strong>${D.goals.done}</strong> dari ${D.goals.total} goals selesai</p>${meter(D.goals.avg, 1)}<p class="muted">Progres rata-rata</p><a class="text-link" href="#/m/goals">Lihat goals <span>↗</span></a></div></section>`;
  $('#qa', el).onsubmit = async ev => { ev.preventDefault(); try { await api('/api/r/tasks', 'POST', { title: ev.target.title.value, scope: 'Daily', due_date: t, status: 'Todo', priority: 'Medium' }); homeView(el) } catch (x) { toast(x.message, 1) } };
  el.onchange = async ev => {
    const c = ev.target; try {
      if (c.dataset.t) { const row = D.today.find(x => x.id == c.dataset.t); await api('/api/r/tasks/' + row.id, 'PUT', { ...row, status: c.checked ? 'Done' : 'Todo' }) }
      else if (c.dataset.h) await api(`/api/habits/${c.dataset.h}/toggle`, 'POST', { date: t }); else return; homeView(el)
    } catch (x) { toast(x.message, 1) }
  }
}

// ---------- profil ----------
async function profileView(el) {
  el.innerHTML = `<h1>Profil</h1><div class="grid"><form class="box" id="pf"><h3>Informasi</h3><label>Email<input value="${esc(ME.email)}" disabled></label><label>Nama<input name="name" value="${esc(ME.name)}" maxlength="100"></label><label>Tanggal lahir<input type="date" name="birthday" value="${esc(ME.birthday)}"></label><label>Bio<textarea name="bio" rows="3">${esc(ME.bio)}</textarea></label><button class="primary">Simpan</button></form>
  <form class="box" id="pw"><h3>Ubah password</h3><label>Password saat ini<input type="password" name="current" required autocomplete="current-password"></label><label>Password baru (min 8)<input type="password" name="password" minlength="8" required autocomplete="new-password"></label><button class="primary">Ubah</button></form>
  <div class="box"><h3>Sesi</h3><button id="lo">Logout</button></div></div>`;
  $('#pf').onsubmit = async e => { e.preventDefault(); try { await api('/api/me', 'PUT', Object.fromEntries(new FormData(e.target))); ME = await api('/api/me'); toast('Profil disimpan') } catch (x) { toast(x.message, 1) } };
  $('#pw').onsubmit = async e => { e.preventDefault(); try { await api('/api/me/password', 'POST', Object.fromEntries(new FormData(e.target))); e.target.reset(); toast('Password diubah') } catch (x) { toast(x.message, 1) } };
  $('#lo').onclick = async () => { await api('/api/auth/logout', 'POST'); location.href = '/' }
}
boot();
