// 오늘정리 화면 로직
{
const L = window.Logic, api = window.api;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => L.dateKey();
const PRI = { 5: '매우 높음', 4: '높음', 3: '보통', 2: '낮음', 1: '매우 낮음' };
const COLORS = ['blue', 'purple', 'teal', 'orange', 'green', 'olive', 'cobalt', 'pink', 'navy', 'yellow', 'red', 'gray'];
const REMIND = [['', '알림 없음'], ['0', '정각'], ['5', '5분 전'], ['10', '10분 전'], ['15', '15분 전'], ['30', '30분 전'], ['60', '1시간 전'], ['1440', '하루 전']];

let D = null;
const S = {
  view: 'today', date: today(), sort: 'priority', busy: new Set(), lastToday: today(),
  cal: { mode: 'month', anchor: today(), hidden: {}, cache: {}, errors: [] },
  meetingId: null, meetingTab: 'report', meetingBusy: false, mq: '',
  hist: { range: 30, q: '', cat: '' },
  pomo: { mode: 'work', running: false, endAt: 0, left: 25 * 60, cycle: 0, taskId: '' }
};

// ---------- 아이콘 (선 아이콘, 24 그리드) ----------
const IC = {
  check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  note: '<path d="M7 3.5h7.5L19 8v11a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14 3.5V8h5M9.5 12.5h5M9.5 16h5"/>',
  archive: '<rect x="3.5" y="4" width="17" height="5" rx="1.5"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 3h5"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.7M12 17h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 13.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V19.5a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3.5a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3.5a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.1a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3z"/>',
  left: '<path d="M14.5 6l-6 6 6 6"/>', right: '<path d="M9.5 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', more: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
  grip: '<circle cx="9" cy="7" r="1"/><circle cx="15" cy="7" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="17" r="1"/><circle cx="15" cy="17" r="1"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  repeat: '<path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19l-3-3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5l3 3"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V6A2 2 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
  spark: '<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>', pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>', reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9M4.5 4.5V9H9"/>', skip: '<path d="M6 5.5l9 6.5-9 6.5zM18 5.5v13"/>',
  link: '<path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 0 1-13.3 4.8M4.5 12a7.5 7.5 0 0 1 13.3-4.8M18 3.5v4h-4M6 20.5v-4h4"/>',
  moon: '<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'
};
const ic = (n, s = 18, w = 1.9) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${IC[n] || ''}</svg>`;
const q = (text) => `<span class="q" data-tip="${esc(text)}">?</span>`;
const sw = (id, on, attrs = '') => `<span class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} ${attrs}><i></i></span>`;

// ---------- 저장 ----------
let saveT = null;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.saveData(D), 250); };

// ---------- 툴팁 ----------
const tip = $('#tip');
document.addEventListener('mouseover', (e) => {
  const el = e.target.closest('[data-tip]');
  if (!el || !el.dataset.tip) return;
  tip.textContent = el.dataset.tip;
  tip.classList.add('on');
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = r.left + r.width / 2 - tw / 2, y = r.bottom + 8;
  if (y + th > innerHeight - 8) y = r.top - th - 8;
  tip.style.left = Math.max(8, Math.min(x, innerWidth - tw - 8)) + 'px';
  tip.style.top = y + 'px';
});
document.addEventListener('mouseout', (e) => { if (e.target.closest('[data-tip]')) tip.classList.remove('on'); });

// ---------- 날짜·시간 칸: 칸 아무 곳이나 눌러도 선택 창이 열리게 ----------
document.addEventListener('click', (e) => {
  const i = e.target.closest('input[type=time], input[type=date], input[type=datetime-local]');
  if (i && !i.disabled && i.showPicker) { try { i.showPicker(); } catch (err) {} }
});

// ---------- 토스트 / 메뉴 / 모달 ----------
let toastT = null;
function toast(msg, action, fn, ms = 5000) {
  $('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = () => { el.remove(); fn(); };
  document.body.appendChild(el);
  clearTimeout(toastT);
  toastT = setTimeout(() => el.remove(), ms);
}

function menu(anchor, items) {
  closeMenu();
  const m = document.createElement('div');
  m.className = 'menu';
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : it.head ? `<div class="mh">${esc(it.head)}</div>` : `<button data-i="${i}" class="${it.on ? 'on' : ''} ${it.danger ? 'danger' : ''}">${it.icon ? ic(it.icon, 16) : ''}${it.html || esc(it.label)}</button>`).join('');
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect();
  const x = Math.min(r.left, innerWidth - m.offsetWidth - 8), y = r.bottom + 4 + m.offsetHeight > innerHeight ? r.top - m.offsetHeight - 4 : r.bottom + 4;
  m.style.left = Math.max(8, x) + 'px'; m.style.top = Math.max(8, y) + 'px';
  m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; closeMenu(); items[+b.dataset.i].fn(); };
  setTimeout(() => document.addEventListener('mousedown', outside), 0);
}
function outside(e) { if (!e.target.closest('.menu')) closeMenu(); }
function closeMenu() { $('.menu')?.remove(); document.removeEventListener('mousedown', outside); }

function modal(html, onMount) {
  closeModal();
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal">${html}</div>`;
  bg.addEventListener('mousedown', (e) => { if (e.target === bg) closeModal(); });
  document.body.appendChild(bg);
  onMount?.(bg.firstChild);
  bg.querySelector('input:not([type=checkbox]),textarea')?.focus();
  return bg.firstChild;
}
function closeModal() { $('.modal-bg')?.remove(); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenu(); closeModal(); } });

function ask(title, label, value = '') {
  return new Promise((res) => {
    const m = modal(`<h2>${esc(title)}</h2><div class="field"><label>${esc(label)}</label><input class="inp" id="askIn" value="${esc(value)}"></div><div class="foot"><span class="sp"></span><button class="btn" data-x>취소</button><button class="btn primary" data-ok>확인</button></div>`);
    const done = (v) => { closeModal(); res(v); };
    m.querySelector('[data-x]').onclick = () => done(null);
    m.querySelector('[data-ok]').onclick = () => done(m.querySelector('#askIn').value.trim());
    m.querySelector('#askIn').onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) done(e.target.value.trim()); };
  });
}
function confirmBox(title, body, okLabel = '확인', danger = false) {
  return new Promise((res) => {
    const m = modal(`<h2>${esc(title)}</h2><p style="color:var(--t-neutral);line-height:1.7">${esc(body)}</p><div class="foot"><span class="sp"></span><button class="btn" data-x>취소</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(okLabel)}</button></div>`);
    m.querySelector('[data-x]').onclick = () => { closeModal(); res(false); };
    m.querySelector('[data-ok]').onclick = () => { closeModal(); res(true); };
  });
}

async function copy(text, msg = '복사했어요') {
  try { await navigator.clipboard.writeText(text); toast(msg); } catch (e) { toast('복사하지 못했어요'); }
}

// ---------- 카테고리 ----------
const catColor = (name) => D.categories.find((c) => c.name === name)?.color || 'gray';
function ensureCategory(name) {
  if (!name || D.categories.some((c) => c.name === name)) return;
  const used = new Set(D.categories.map((c) => c.color));
  D.categories.push({ name, color: COLORS.find((c) => !used.has(c)) || COLORS[D.categories.length % COLORS.length] });
}
const chip = (name, attrs = '') => `<button class="chip" data-c="${catColor(name)}" ${attrs}>${esc(name || '미분류')}</button>`;

// ---------- 할 일 데이터 ----------
const dayTasks = (k) => D.tasks.filter((t) => t.date === k).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
function reorder(k, list) { list.forEach((t, i) => (t.order = i)); }
function insertByPriority(t) {
  const list = dayTasks(t.date).filter((x) => x.id !== t.id);
  let i = list.findIndex((x) => !x.done && (x.priority || 3) < (t.priority || 3));
  if (i < 0) { i = list.findIndex((x) => x.done); if (i < 0) i = list.length; }
  list.splice(i, 0, t);
  reorder(t.date, list);
}

function carryOver() {
  if (!D.settings.carryOver) return 0;
  const k = today();
  let n = 0;
  for (const t of D.tasks) if (!t.done && !t.routineId && t.date < k) { t.carriedFrom = t.carriedFrom || t.date; t.date = k; t.order = -1; n++; }
  if (n) reorder(k, dayTasks(k));
  return n;
}
function materializeFor(k) {
  if (k < today()) return;
  const added = L.materialize(D, k, uid);
  added.forEach(insertByPriority);
  if (added.length) save();
}

const parseTime = (text) => {
  let m = text.match(/(?:^|\s)(\d{1,2}):(\d{2})(?=\s|$)/);
  if (m && +m[1] < 24) return `${L.pad(+m[1])}:${m[2]}`;
  m = text.match(/(오전|오후)?\s*(\d{1,2})시(?:\s*(\d{1,2})분|\s*반)?/);
  if (!m) return null;
  let h = +m[2]; const min = m[3] ? +m[3] : /반/.test(m[0]) ? 30 : 0;
  if (m[1] === '오후' && h < 12) h += 12;
  if (!m[1] && h >= 1 && h <= 7) h += 12; // "3시 미팅" 은 보통 오후
  return h < 24 ? `${L.pad(h)}:${L.pad(min)}` : null;
};

function findRoutineByTitle(title) { const n = L.norm(title); return D.routines.find((r) => L.norm(r.title) === n && r.active !== false); }

async function addTask(text, date) {
  text = text.trim();
  if (!text) return;
  const rep = L.parseRepeatText(text);
  const title = (rep?.clean || text).replace(/\s{2,}/g, ' ');
  const rc = L.rulesClassify(title, D.categories);
  const time = parseTime(title);
  const t = { id: uid(), title, note: '', date, category: rc.category, priority: rc.priority, done: false, createdAt: Date.now(), aiReason: '', remindAt: time ? `${date}T${time}` : null };
  ensureCategory(t.category);
  let routine = null;
  if (rep?.rule) routine = { rule: rep.rule, why: '입력한 반복 표현' };
  else if (D.settings.autoRoutine && !findRoutineByTitle(title)) {
    const r = L.detectRoutine(D.tasks, title, date);
    if (r) routine = { rule: r, why: '같은 일이 일정한 주기로 반복돼서' };
  }
  D.tasks.push(t);
  if (routine) {
    const r = { id: uid(), title, rule: routine.rule, start: date, category: t.category, priority: t.priority, active: true, remindTime: time || '' };
    if (r.rule.type === 'biweekly' && !r.rule.anchor) r.rule.anchor = date;
    D.routines.push(r);
    t.routineId = r.id;
    toast(`루틴으로 등록했어요 · ${L.ruleLabel(r.rule)} (${routine.why})`, '취소', () => { D.routines = D.routines.filter((x) => x.id !== r.id); D.tasks = D.tasks.filter((x) => x.routineId !== r.id || x.id === t.id); delete t.routineId; save(); renderToday(); }, 7000);
  }
  insertByPriority(t);
  S.busy.add(t.id);
  save(); renderToday(); refreshCounts();
  const ctx = dayTasks(date).filter((x) => x.id !== t.id && !x.done).map((x) => x.title).slice(0, 15).join(' / ');
  try {
    const [res] = await api.classify([{ id: t.id, title: t.title, note: t.note }], ctx ? `같은 날 다른 할 일: ${ctx}` : '');
    const cur = D.tasks.find((x) => x.id === t.id);
    if (cur && res) {
      ensureCategory(res.category);
      const moved = cur.manual;
      cur.category = res.category; cur.priority = res.priority; cur.aiReason = res.reason || ''; cur.aiSource = res.source;
      if (cur.routineId) { const r = D.routines.find((x) => x.id === cur.routineId); if (r) { r.category = cur.category; r.priority = cur.priority; } }
      if (!moved) insertByPriority(cur);
      if (res.error && !S.aiErrShown) { S.aiErrShown = true; toast('AI 연결에 실패해 키워드 규칙으로 분류했어요 · ' + res.error.slice(0, 60)); }
    }
  } finally {
    S.busy.delete(t.id);
    save(); renderToday();
  }
}

async function aiResort() {
  const list = dayTasks(S.date).filter((t) => !t.done);
  if (!list.length) return toast('정렬할 할 일이 없어요');
  const enabled = await api.aiEnabled();
  list.forEach((t) => S.busy.add(t.id));
  renderToday();
  try {
    const res = await api.classify(list.map((t) => ({ id: t.id, title: t.title, note: t.note })), '하루 할 일 전체를 비교해서 중요도를 매겨라.');
    for (const r of res) {
      const t = D.tasks.find((x) => x.id === r.id);
      if (!t) continue;
      ensureCategory(r.category);
      t.category = r.category; t.priority = r.priority; t.aiReason = r.reason; t.manual = false;
    }
    const all = dayTasks(S.date);
    const undone = all.filter((t) => !t.done).sort((a, b) => b.priority - a.priority || (a.order ?? 0) - (b.order ?? 0));
    reorder(S.date, [...undone, ...all.filter((t) => t.done)]);
    toast(enabled ? 'AI가 중요도 순으로 다시 정렬했어요' : '키워드 규칙으로 다시 정렬했어요 · 설정에서 Gemini를 연결하면 더 정확해요');
  } finally {
    list.forEach((t) => S.busy.delete(t.id));
    save(); renderToday();
  }
}

function toggleDone(id) {
  const t = D.tasks.find((x) => x.id === id);
  if (!t) return;
  t.done = !t.done;
  t.doneAt = t.done ? Date.now() : null;
  t.doneDate = t.done ? today() : null;
  save(); renderToday(); refreshCounts();
  const left = dayTasks(S.date).filter((x) => !x.done).length;
  if (t.done && !left && S.date === today()) toast('오늘 할 일을 모두 끝냈어요. 수고했어요!');
}

function deleteTask(id) {
  const t = D.tasks.find((x) => x.id === id);
  if (!t) return;
  D.tasks = D.tasks.filter((x) => x.id !== id);
  if (t.routineId) (D.skipped[t.routineId] ||= []).push(t.date);
  save(); renderToday(); refreshCounts();
  toast('삭제했어요', '되돌리기', () => { D.tasks.push(t); if (t.routineId) D.skipped[t.routineId] = (D.skipped[t.routineId] || []).filter((d) => d !== t.date); save(); renderToday(); });
}

// ---------- 화면 전환 ----------
function go(view) {
  closeMenu();
  S.view = view;
  $$('.nav').forEach((b) => b.classList.toggle('on', b.dataset.view === view));
  $$('.view').forEach((v) => v.classList.toggle('on', v.id === 'v-' + view));
  ({ today: renderToday, calendar: renderCalendar, meeting: renderMeeting, history: renderHistory, pomodoro: renderPomodoro, settings: renderSettings, help: renderHelp })[view]();
}
$$('.nav').forEach((b) => (b.onclick = () => go(b.dataset.view)));
$$('.side svg[data-i]').forEach((s) => (s.outerHTML = ic(s.dataset.i, 18)));
api.on('navigate', (v) => go(v));
api.on('ai-model', (m) => { D.settings.ai.geminiModel = m; save(); toast(`쓰던 AI 모델이 종료돼서 ${m}(으)로 자동 변경했어요`); if (S.view === 'settings') renderSettings(); });
api.on('accounts-changed', (accs) => { D.settings.accounts = accs; if (S.view === 'settings') renderSettings(); S.cal.cache = {}; });
function refreshCounts() { const n = dayTasks(today()).filter((t) => !t.done).length; $('#navTodayCnt').textContent = n || ''; }

// =====================================================================
// 오늘 할 일
// =====================================================================
function taskRow(t) {
  const r = t.routineId && D.routines.find((x) => x.id === t.routineId);
  const sub = [];
  if (t.carriedFrom) sub.push(`${L.fmtDay(t.carriedFrom)}에서 이월`);
  if (t.note) sub.push(esc(t.note));
  const time = t.remindAt ? t.remindAt.slice(11, 16) : '';
  return `<div class="task ${t.done ? 'done' : ''} ${S.busy.has(t.id) ? 'ai-busy' : ''}" data-id="${t.id}">
    <span class="grip">${ic('grip', 16)}</span>
    <button class="chk" data-act="done" aria-label="완료">${ic('check', 14, 3)}</button>
    <div class="ttl" data-act="edit"><b>${esc(t.title)}</b>${sub.length || S.busy.has(t.id) ? `<small>${sub.join(' · ')}</small>` : ''}</div>
    <div class="meta">
      ${time ? `<span class="badge" data-tip="알림 ${time}">${ic('bell', 12, 2.2)}${time}</span>` : ''}
      ${t.pomodoros ? `<span class="badge orange" data-tip="뽀모도로 ${t.pomodoros}회 집중">${ic('timer', 12, 2.2)}${t.pomodoros}</span>` : ''}
      ${r ? `<span class="badge green" data-tip="루틴 · ${esc(L.ruleLabel(r.rule))}">${ic('repeat', 12, 2.2)}루틴</span>` : ''}
      ${chip(t.category, 'data-act="cat"')}
      <span class="pri p${t.priority || 3}" data-act="pri" data-tip="우선순위 ${PRI[t.priority || 3]}${t.aiReason ? '\n' + esc(t.aiReason) : ''}"><i></i><i></i><i></i><i></i></span>
      <button class="btn ghost sm icon more" data-act="more" aria-label="더보기">${ic('more', 16)}</button>
    </div>
  </div>`;
}

function renderToday() {
  const v = $('#v-today');
  const k = S.date;
  if (k >= today()) materializeFor(k);
  const list = dayTasks(k);
  const done = list.filter((t) => t.done).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  const isToday = k === today();
  const d = L.parseKey(k);
  const msg = !list.length ? '할 일을 적어 보세요. 분류와 정렬은 AI가 맡아요.' : pct === 100 ? '모두 끝냈어요. 멋진 하루예요!' : pct >= 50 ? '절반 넘게 왔어요. 조금만 더 힘내요!' : '하나씩 차근차근 해 봐요.';
  const focus = document.activeElement?.id === 'addIn';
  const addVal = $('#addIn')?.value || '';
  const rep = D.settings.report || (D.settings.report = { on: false, style: 'plain', withCategory: true, group: false, withNote: false, next: true, memo: '' });

  let body = '';
  if (!list.length) body = `<div class="empty"><b>${isToday ? '오늘' : L.fmtDay(k)} 할 일이 비어 있어요</b>위 입력칸에 적고 Enter를 누르세요.</div>`;
  else if (S.sort === 'category') {
    const groups = {};
    list.forEach((t) => (groups[t.category || '미분류'] ||= []).push(t));
    const order = Object.keys(groups).sort((a, b) => Math.max(...groups[b].map((t) => t.done ? 0 : t.priority)) - Math.max(...groups[a].map((t) => t.done ? 0 : t.priority)));
    body = order.map((c) => `<div class="group-h">${chip(c)}<span class="muted small">${groups[c].filter((t) => t.done).length}/${groups[c].length}</span></div><div class="list" data-cat="${esc(c)}">${groups[c].map(taskRow).join('')}</div>`).join('');
  } else body = `<div class="list">${list.map(taskRow).join('')}</div>`;

  v.innerHTML = `
  <div class="top">
    <div class="datebar">
      <button class="btn ghost icon" data-act="prev" aria-label="이전 날">${ic('left')}</button>
      <div class="d">${d.getMonth() + 1}월 ${d.getDate()}일 ${L.WD[d.getDay()]}요일<input type="date" id="datePick" value="${k}"></div>
      <button class="btn ghost icon" data-act="next" aria-label="다음 날">${ic('right')}</button>
      ${isToday ? '<span class="badge green">오늘</span>' : '<button class="btn sm" data-act="today">오늘로</button>'}
    </div>
    <div class="sp"></div>
    <button class="btn sm" data-act="routines">${ic('repeat', 15)}루틴 관리</button>
    <label class="row" style="font-weight:600;color:var(--t-neutral);font-size:13px">메신저 보고 ${q('오늘 한 일을 사내 메신저에 붙여넣기 좋은 보고 메시지로 정리해요.\n완료·진행 중·다음 예정으로 나눠지고, 복사 버튼 한 번이면 끝나요.')} ${sw('repToggle', rep.on)}</label>
  </div>
  <div class="scroll"><div class="today-grid ${rep.on ? 'with-report' : ''}">
    <div>
      <div class="sum"><div class="big">${done}<small>/ ${list.length}</small></div><div style="flex:1;display:flex;flex-direction:column;gap:8px"><div class="bar"><i style="width:${pct}%"></i></div><span class="msg">${msg}</span></div></div>
      <form class="add" id="addForm">
        ${ic('plus', 20)}
        <input id="addIn" placeholder="할 일을 입력하고 Enter  ·  예) 견적서 회신 오후 3시" autocomplete="off" value="${esc(addVal)}">
        ${q('Enter를 누르면 바로 추가되고 AI가 내용을 읽어 카테고리와 중요도를 정해요.\n\n• "오후 3시", "15:00"처럼 시간을 쓰면 그 시각에 알림이 와요.\n• "매일", "평일", "매주 월요일", "격주 화요일", "매월 25일"을 쓰면 루틴으로 등록돼요.\n• 같은 일을 일정한 주기로 3번 넘게 적으면 자동으로 루틴이 돼요.')}
        <button class="btn primary" type="submit">추가</button>
      </form>
      <div class="toolbar">
        <div class="seg" id="sortSeg"><button data-s="priority" class="${S.sort === 'priority' ? 'on' : ''}">중요도순</button><button data-s="category" class="${S.sort === 'category' ? 'on' : ''}">카테고리별</button></div>
        ${q('중요도순: AI가 매긴 중요도대로 놓여요. 마우스로 끌어서 순서를 바꾸면 그 순서가 우선순위가 돼요.\n카테고리별: AI가 묶은 그룹으로 보여요. 다른 그룹으로 끌어다 놓으면 카테고리도 바뀌어요.')}
        <span class="sp"></span>
        <button class="btn sm" data-act="resort">${ic('spark', 15)}AI로 다시 정렬</button>${q('오늘 남은 할 일 전체를 AI가 다시 읽고 서로 비교해서 중요도 순으로 정렬해요. 직접 바꾼 순서는 초기화돼요.')}
      </div>
      ${body}
    </div>
    ${rep.on ? reportPanel(rep) : ''}
  </div></div>`;

  if (focus) { const i = $('#addIn'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  bindSortable(v);
  if (rep.on) fillReport();
}

function reportPanel(rep) {
  return `<div class="card report">
    <h2>메신저 보고 메시지 ${q('완료한 일, 진행 중인 일, 다음 근무일 예정 업무로 나눠서 정리돼요.\n아래 칸에서 직접 고친 다음 복사해도 돼요.\n"AI로 다듬기"는 항목을 빼거나 지어내지 않고 문장만 보고체로 매끄럽게 바꿔요.')}</h2>
    <div class="seg" id="repStyle"><button data-v="plain" class="${rep.style === 'plain' ? 'on' : ''}">일반 (카톡·잔디)</button><button data-v="slack" class="${rep.style === 'slack' ? 'on' : ''}">슬랙 굵게</button></div>
    <div class="opts">
      <label class="opt">카테고리 표시 ${sw('repCat', rep.withCategory)}</label>
      <label class="opt">카테고리별 묶기 ${sw('repGroup', rep.group)}</label>
      <label class="opt">메모 포함 ${sw('repNote', rep.withNote)}</label>
      <label class="opt">다음 예정 포함 ${sw('repNext', rep.next)}</label>
    </div>
    <input class="inp" id="repMemo" placeholder="특이사항 (선택)" value="${esc(rep.memo || '')}">
    <textarea class="inp" id="repText" spellcheck="false"></textarea>
    <div class="row"><button class="btn" data-act="polish">${ic('spark', 15)}AI로 다듬기</button><span class="sp" style="flex:1"></span><button class="btn primary" data-act="copyRep">${ic('copy', 15)}복사하기</button></div>
  </div>`;
}
function nextWorkday(k) { let n = L.addDays(k, 1); while ([0, 6].includes(L.parseKey(n).getDay())) n = L.addDays(n, 1); return n; }
function fillReport() {
  const rep = D.settings.report;
  const nk = nextWorkday(S.date);
  if (nk >= today()) L.materialize(D, nk, uid);
  const txt = L.buildReport(D.tasks, S.date, { style: rep.style, withCategory: rep.withCategory, groupByCategory: rep.group, withNote: rep.withNote, memo: rep.memo, name: [D.settings.team, D.settings.name].filter(Boolean).join(' '), nextTasks: rep.next ? dayTasks(nk).filter((t) => !t.done) : [] });
  $('#repText').value = txt;
}

function bindSortable(v) {
  if (!window.Sortable) return;
  $$('.list', v).forEach((el) => Sortable.create(el, {
    group: 'tasks', animation: 160, easing: 'cubic-bezier(.3,0,0,1)', ghostClass: 'ghost', chosenClass: 'chosen',
    filter: '.chk,.chip,.more,.pri,.badge', preventOnFilter: false, delay: 0,
    onEnd: (e) => {
      const ids = $$('.task', v).map((x) => x.dataset.id);
      const t = D.tasks.find((x) => x.id === e.item.dataset.id);
      ids.forEach((id, i) => { const x = D.tasks.find((y) => y.id === id); if (x) x.order = i; });
      if (t) {
        const newCat = e.to.dataset.cat;
        if (newCat && newCat !== t.category) { t.category = newCat === '미분류' ? '' : newCat; toast(`카테고리를 "${newCat}"(으)로 바꿨어요`); }
        // 끌어 놓은 위치에 맞춰 중요도도 이웃과 맞춘다.
        const prev = D.tasks.find((x) => x.id === e.item.previousElementSibling?.dataset.id);
        const next = D.tasks.find((x) => x.id === e.item.nextElementSibling?.dataset.id);
        if (prev && !prev.done && prev.priority < t.priority) t.priority = prev.priority;
        if (next && !next.done && next.priority > t.priority) t.priority = next.priority;
        t.manual = true;
      }
      save(); renderToday();
    }
  }));
}

$('#v-today').addEventListener('click', async (e) => {
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const id = a.closest('.task')?.dataset.id;
  const t = id && D.tasks.find((x) => x.id === id);
  switch (a.dataset.act) {
    case 'prev': S.date = L.addDays(S.date, -1); renderToday(); break;
    case 'next': S.date = L.addDays(S.date, 1); renderToday(); break;
    case 'today': S.date = today(); renderToday(); break;
    case 'done': toggleDone(id); break;
    case 'edit': editTask(t); break;
    case 'resort': aiResort(); break;
    case 'routines': routineManager(); break;
    case 'copyRep': copy($('#repText').value, '보고 메시지를 복사했어요. 메신저에 붙여넣으세요'); break;
    case 'polish': {
      a.disabled = true; a.innerHTML = '<span class="spin"></span>다듬는 중';
      if (!(await api.aiEnabled())) { toast('설정에서 Gemini API 키를 연결하면 쓸 수 있어요'); a.disabled = false; a.innerHTML = ic('spark', 15) + 'AI로 다듬기'; break; }
      const r = await api.polish($('#repText').value);
      $('#repText').value = r.text;
      a.disabled = false; a.innerHTML = ic('spark', 15) + 'AI로 다듬기';
      toast(r.error ? 'AI 다듬기 실패 · ' + r.error.slice(0, 60) : '보고체로 다듬었어요');
      break;
    }
    case 'cat': menu(a, [{ head: '카테고리' }, ...D.categories.map((c) => ({ html: `<span class="chip" data-c="${c.color}">${esc(c.name)}</span>`, on: c.name === t.category, fn: () => { t.category = c.name; syncRoutine(t); save(); renderToday(); } })), '-', { label: '새 카테고리…', icon: 'plus', fn: async () => { const n = await ask('새 카테고리', '이름'); if (n) { ensureCategory(n); t.category = n; syncRoutine(t); save(); renderToday(); } } }]); break;
    case 'pri': menu(a, [{ head: '우선순위' }, ...[5, 4, 3, 2, 1].map((p) => ({ label: PRI[p], on: p === t.priority, fn: () => { t.priority = p; t.manual = false; syncRoutine(t); insertByPriority(t); save(); renderToday(); } }))]); break;
    case 'more': menu(a, [
      { label: '수정·알림·반복 설정', icon: 'note', fn: () => editTask(t) },
      { label: '이 일에 집중하기 (뽀모도로)', icon: 'timer', fn: () => { S.pomo.taskId = t.id; go('pomodoro'); if (!S.pomo.running) pomoStart(); } },
      { label: '내일로 미루기', icon: 'arrowR', fn: () => { t.date = L.addDays(t.date, 1); t.order = -1; save(); renderToday(); toast('내일로 옮겼어요'); } },
      '-',
      { label: '삭제', icon: 'trash', danger: true, fn: () => deleteTask(t.id) }
    ]); break;
  }
});
$('#v-today').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#addIn'); const v = i.value; i.value = ''; addTask(v, S.date); });
$('#v-today').addEventListener('change', (e) => {
  const rep = D.settings.report;
  const id = e.target.id;
  if (id === 'datePick' && e.target.value) { S.date = e.target.value; renderToday(); return; }
  if (id === 'repToggle') { rep.on = e.target.checked; save(); renderToday(); return; }
  const map = { repCat: 'withCategory', repGroup: 'group', repNote: 'withNote', repNext: 'next' };
  if (map[id]) { rep[map[id]] = e.target.checked; save(); fillReport(); }
});
$('#v-today').addEventListener('input', (e) => { if (e.target.id === 'repMemo') { D.settings.report.memo = e.target.value; save(); fillReport(); } });
$('#v-today').addEventListener('click', (e) => {
  const s = e.target.closest('#sortSeg button'); if (s) { S.sort = s.dataset.s; renderToday(); }
  const r = e.target.closest('#repStyle button'); if (r) { D.settings.report.style = r.dataset.v; save(); renderToday(); }
});
$('#v-today').addEventListener('dblclick', (e) => { if (e.target.closest('.d')) $('#datePick')?.showPicker?.(); });

function syncRoutine(t) { const r = t.routineId && D.routines.find((x) => x.id === t.routineId); if (r) { r.category = t.category; r.priority = t.priority; } }

function ruleFields(rule) {
  const type = rule?.type || '';
  const days = rule?.days || [];
  return `<div class="field full"><label>반복 ${q('반복을 정하면 루틴이 돼요. 해당 날짜의 할 일 목록에 자동으로 들어가요.\n루틴 하나를 지운 날은 그날만 빠지고, 루틴 자체는 "루틴 관리"에서 끄거나 지울 수 있어요.')}</label>
    <div class="row wrap">
      <select class="inp" id="eRule" style="width:160px">${[['', '반복 안 함'], ['daily', '매일'], ['weekdays', '평일 매일'], ['weekly', '매주'], ['biweekly', '격주'], ['monthly', '매월']].map(([v, l]) => `<option value="${v}" ${v === type ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span id="eDays" class="row" style="display:${['weekly', 'biweekly'].includes(type) ? 'flex' : 'none'}">${L.WD.map((w, i) => `<label class="badge" style="cursor:pointer"><input type="checkbox" value="${i}" ${days.includes(i) ? 'checked' : ''} style="margin:0 2px 0 0">${w}</label>`).join('')}</span>
      <span id="eDom" class="row" style="display:${type === 'monthly' ? 'flex' : 'none'}"><input class="inp" id="eDomIn" type="number" min="1" max="31" value="${rule?.dom || 1}" style="width:80px">일</span>
    </div></div>`;
}
function readRule(m, key) {
  const type = m.querySelector('#eRule').value;
  if (!type) return null;
  if (type === 'weekly' || type === 'biweekly') {
    let days = $$('#eDays input:checked', m).map((x) => +x.value);
    if (!days.length) days = [L.parseKey(key).getDay()];
    return type === 'biweekly' ? { type, days, anchor: key } : { type, days };
  }
  if (type === 'monthly') return { type, dom: Math.max(1, Math.min(31, +m.querySelector('#eDomIn').value || 1)) };
  return { type };
}
function bindRule(m) {
  m.querySelector('#eRule').onchange = (e) => {
    m.querySelector('#eDays').style.display = ['weekly', 'biweekly'].includes(e.target.value) ? 'flex' : 'none';
    m.querySelector('#eDom').style.display = e.target.value === 'monthly' ? 'flex' : 'none';
  };
}

function editTask(t) {
  if (!t) return;
  const r = t.routineId && D.routines.find((x) => x.id === t.routineId);
  const m = modal(`<h2>할 일 수정</h2>
    <div class="grid">
      <div class="field full"><label>제목</label><input class="inp" id="eTitle" value="${esc(t.title)}"></div>
      <div class="field full"><label>메모</label><textarea class="inp" id="eNote" rows="2" placeholder="자세한 내용 (보고 메시지에 넣을 수 있어요)">${esc(t.note || '')}</textarea></div>
      <div class="field"><label>날짜</label><input class="inp" type="date" id="eDate" value="${t.date}"></div>
      <div class="field"><label>알림 시각 ${q('정한 시각에 Mac·Windows 알림 팝업이 떠요. 앱 창을 닫아도 메뉴 막대(트레이)에서 계속 실행되면 알림이 와요.')}</label><input class="inp" type="time" id="eTime" value="${t.remindAt ? t.remindAt.slice(11, 16) : ''}"></div>
      <div class="field"><label>카테고리</label><select class="inp" id="eCat">${D.categories.map((c) => `<option ${c.name === t.category ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}${t.category && !D.categories.some((c) => c.name === t.category) ? `<option selected>${esc(t.category)}</option>` : ''}</select></div>
      <div class="field"><label>우선순위</label><select class="inp" id="ePri">${[5, 4, 3, 2, 1].map((p) => `<option value="${p}" ${p === t.priority ? 'selected' : ''}>${PRI[p]}</option>`).join('')}</select></div>
      ${ruleFields(r?.rule)}
      ${t.aiReason ? `<div class="note full">${ic('spark', 13)} AI 판단: ${esc(t.aiReason)}</div>` : ''}
    </div>
    <div class="foot"><button class="btn danger" data-x="del">${ic('trash', 15)}삭제</button><span class="sp"></span><button class="btn" data-x="cancel">취소</button><button class="btn primary" data-x="save">저장</button></div>`, bindRule);
  m.querySelector('[data-x=cancel]').onclick = closeModal;
  m.querySelector('[data-x=del]').onclick = () => { closeModal(); deleteTask(t.id); };
  m.querySelector('[data-x=save]').onclick = () => {
    const oldDate = t.date;
    t.title = m.querySelector('#eTitle').value.trim() || t.title;
    t.note = m.querySelector('#eNote').value.trim();
    t.date = m.querySelector('#eDate').value || t.date;
    const tm = m.querySelector('#eTime').value;
    t.remindAt = tm ? `${t.date}T${tm}` : null;
    t.category = m.querySelector('#eCat').value;
    const p = +m.querySelector('#ePri').value;
    const rule = readRule(m, t.date);
    if (rule) {
      if (r) Object.assign(r, { rule, title: t.title, category: t.category, priority: p, remindTime: tm || '', active: true });
      else { const nr = { id: uid(), title: t.title, rule, start: t.date, category: t.category, priority: p, active: true, remindTime: tm || '' }; D.routines.push(nr); t.routineId = nr.id; toast(`루틴으로 등록했어요 · ${L.ruleLabel(rule)}`); }
    } else if (r) { r.active = false; r.end = L.addDays(t.date, -1); delete t.routineId; toast('반복을 껐어요. 이 할 일만 남아요'); }
    if (p !== t.priority || oldDate !== t.date) { t.priority = p; insertByPriority(t); }
    closeModal(); save(); renderToday(); refreshCounts();
  };
}

function routineManager() {
  const draw = () => D.routines.length ? D.routines.map((r) => `<div class="hrow" data-id="${r.id}" style="gap:10px">
      ${sw('r_' + r.id, r.active !== false, 'data-r="toggle"')}
      <div class="t">${esc(r.title)}<div class="muted small">${esc(L.ruleLabel(r.rule))}${r.remindTime ? ' · ' + r.remindTime + ' 알림' : ''}${r.start ? ' · ' + L.fmtDay(r.start) + '부터' : ''}</div></div>
      ${chip(r.category)}
      <button class="btn ghost sm icon" data-r="del" data-tip="루틴 삭제 (이미 만들어진 지난 할 일은 남아요)">${ic('trash', 15)}</button></div>`).join('') : '<div class="empty"><b>루틴이 아직 없어요</b>할 일에 "매일", "매주 월요일"처럼 적거나, 같은 일을 주기적으로 적으면 자동으로 생겨요.</div>';
  const m = modal(`<h2>루틴 관리 ${q('반복되는 업무 목록이에요. 끄면 앞으로 자동 추가되지 않고, 다시 켜면 이어서 추가돼요.')}</h2>
    <div id="rList" style="max-height:50vh;overflow:auto">${draw()}</div>
    <h3 style="font-size:14px;margin:18px 0 8px;color:var(--t-strong)">새 루틴</h3>
    <div class="grid"><div class="field full"><input class="inp" id="nrTitle" placeholder="예: 주간 매출 보고"></div>${ruleFields({ type: 'weekly', days: [1] })}</div>
    <div class="foot"><span class="sp"></span><button class="btn" data-x>닫기</button><button class="btn primary" data-add>루틴 추가</button></div>`, bindRule);
  m.querySelector('[data-x]').onclick = () => { closeModal(); renderToday(); };
  m.querySelector('#rList').addEventListener('change', (e) => { const r = D.routines.find((x) => x.id === e.target.closest('[data-id]')?.dataset.id); if (r) { r.active = e.target.checked; if (r.active) delete r.end; save(); } });
  m.querySelector('#rList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-r=del]'); if (!b) return;
    const id = b.closest('[data-id]').dataset.id;
    D.routines = D.routines.filter((x) => x.id !== id);
    D.tasks = D.tasks.filter((t) => !(t.routineId === id && !t.done && t.date >= today()));
    D.tasks.forEach((t) => { if (t.routineId === id) delete t.routineId; });
    save(); m.querySelector('#rList').innerHTML = draw();
  });
  m.querySelector('[data-add]').onclick = async () => {
    const title = m.querySelector('#nrTitle').value.trim();
    const rule = readRule(m, today());
    if (!title || !rule) return toast('제목과 반복을 정해 주세요');
    const rc = L.rulesClassify(title, D.categories);
    const r = { id: uid(), title, rule, start: today(), category: rc.category, priority: rc.priority, active: true };
    ensureCategory(r.category);
    D.routines.push(r);
    m.querySelector('#nrTitle').value = '';
    m.querySelector('#rList').innerHTML = draw();
    save();
    const [res] = await api.classify([{ id: r.id, title }], '반복 업무');
    if (res) { ensureCategory(res.category); r.category = res.category; r.priority = res.priority; save(); if ($('#rList')) $('#rList').innerHTML = draw(); }
  };
}

// =====================================================================
// 캘린더
// =====================================================================
const accColor = (a) => a?.color || 'green';
const tz = () => new Date().getTimezoneOffset();
function evRange(mode, anchor) {
  const d = L.parseKey(anchor);
  if (mode === 'day') return [anchor, L.addDays(anchor, 1)];
  if (mode === 'week') { const s = L.addDays(anchor, -d.getDay()); return [s, L.addDays(s, 7)]; }
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const s = L.addDays(L.dateKey(first), -first.getDay());
  return [s, L.addDays(s, 42)];
}
function localEvents() { return D.events.map((e) => ({ ...e, source: 'local' })); }
function allEvents() {
  const key = evRange(S.cal.mode, S.cal.anchor).join('_');
  const g = S.cal.cache[key]?.events || [];
  return [...localEvents(), ...g].filter((e) => !S.cal.hidden[e.source === 'local' ? 'local' : e.accountId]);
}
function evColor(e) { if (e.source === 'local') return 'blue'; return accColor(D.settings.accounts.find((a) => a.id === e.accountId)); }
function evDays(e) {
  if (e.allDay) { const out = []; let k = e.start.slice(0, 10); const end = (e.end || L.addDays(k, 1)).slice(0, 10); while (k < end) { out.push(k); k = L.addDays(k, 1); } return out.length ? out : [e.start.slice(0, 10)]; }
  const s = new Date(e.start), en = new Date(e.end || e.start);
  const out = []; let k = L.dateKey(s); const last = L.dateKey(new Date(en.getTime() - 1));
  while (k <= last) { out.push(k); k = L.addDays(k, 1); }
  return out.length ? out : [L.dateKey(s)];
}
const hm = (iso) => { const d = new Date(iso); return `${L.pad(d.getHours())}:${L.pad(d.getMinutes())}`; };

async function loadGoogle(force) {
  const accs = D.settings.accounts.filter((a) => a.connected);
  if (!accs.length) return;
  const [s, e] = evRange(S.cal.mode, S.cal.anchor);
  const key = s + '_' + e;
  if (!force && S.cal.cache[key] && Date.now() - S.cal.cache[key].at < 120000) return;
  S.cal.loading = true;
  const r = await api.gEvents(L.parseKey(s).toISOString(), L.parseKey(e).toISOString()).catch((err) => ({ events: [], errors: [err.message] }));
  S.cal.cache[key] = { at: Date.now(), events: r.events };
  S.cal.errors = r.errors;
  S.cal.loading = false;
  if (S.view === 'calendar') drawCalendar();
}

function renderCalendar() { drawCalendar(); loadGoogle(); }
function drawCalendar() {
  const v = $('#v-calendar');
  const { mode, anchor } = S.cal;
  const d = L.parseKey(anchor);
  let title = `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
  if (mode === 'week') { const [s] = evRange('week', anchor); const e = L.addDays(s, 6); title = `${L.fmtDay(s)} – ${L.fmtDay(e)}`; }
  if (mode === 'day') title = `${d.getMonth() + 1}월 ${d.getDate()}일 ${L.WD[d.getDay()]}요일`;
  const accs = D.settings.accounts;
  v.innerHTML = `<div class="top">
      <h1>${esc(title)}</h1>
      <div class="row"><button class="btn ghost icon" data-c="prev">${ic('left')}</button><button class="btn sm" data-c="today">오늘</button><button class="btn ghost icon" data-c="next">${ic('right')}</button></div>
      <div class="sp"></div>
      ${S.cal.loading ? '<span class="muted small row"><span class="spin" style="width:12px;height:12px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spin .7s linear infinite"></span>불러오는 중</span>' : ''}
      ${S.cal.errors?.length ? `<span class="badge red" data-tip="${esc(S.cal.errors.join('\n'))}">연동 오류 ${S.cal.errors.length}</span>` : ''}
      <div class="seg" id="calMode"><button data-m="day" class="${mode === 'day' ? 'on' : ''}">일</button><button data-m="week" class="${mode === 'week' ? 'on' : ''}">주</button><button data-m="month" class="${mode === 'month' ? 'on' : ''}">월</button></div>
      ${accs.some((a) => a.connected) ? `<button class="btn icon" data-c="refresh" data-tip="구글 캘린더 새로고침">${ic('refresh', 16)}</button>` : ''}
      <button class="btn primary" data-c="add">${ic('plus', 16)}일정 추가</button>
    </div>
    <div class="cal-wrap">
      <div class="row" style="margin-bottom:10px;justify-content:space-between">
        <div class="legend">
          <button data-src="local" data-c="blue" class="${S.cal.hidden.local ? 'off' : ''}"><i></i>앱 일정</button>
          ${accs.map((a) => `<button data-src="${a.id}" data-c="${accColor(a)}" class="${S.cal.hidden[a.id] ? 'off' : ''}" data-tip="${esc(a.email || '')}${a.connected ? '' : '\n연결이 끊겼어요. 설정에서 다시 연결하세요'}"><i></i>${esc(a.label || a.email)}${a.connected ? '' : ' (연결 필요)'}</button>`).join('')}
          ${q('색깔 버튼을 누르면 그 캘린더를 켜고 끌 수 있어요.\n개인·회사 구글 계정을 여러 개 연결할 수 있어요 (설정 → 구글 캘린더).')}
        </div>
        ${accs.length ? '' : '<button class="btn sm soft" data-c="connect">구글 캘린더 연결하기</button>'}
      </div>
      ${mode === 'month' ? monthView() : mode === 'week' ? `<div class="cal-side" style="grid-template-columns:minmax(0,1fr)">${timeGrid(evRange('week', anchor)[0], 7)}</div>` : `<div class="cal-side">${timeGrid(anchor, 1)}${dayPanel(anchor)}</div>`}
    </div>`;
  const tg = $('.tgrid', v);
  if (tg && !S.cal.scrolled) { tg.scrollTop = 7.5 * 48; }
}

function monthView() {
  const [s] = evRange('month', S.cal.anchor);
  const m = L.parseKey(S.cal.anchor).getMonth();
  const evs = allEvents();
  const byDay = {};
  for (const e of evs) for (const k of evDays(e)) (byDay[k] ||= []).push(e);
  let html = `<div class="month"><div class="wh">${L.WD.map((w) => `<div>${w}</div>`).join('')}</div>`;
  for (let w = 0; w < 6; w++) {
    html += '<div class="wk">';
    for (let i = 0; i < 7; i++) {
      const k = L.addDays(s, w * 7 + i);
      const dd = L.parseKey(k);
      const list = (byDay[k] || []).sort((a, b) => (b.allDay - a.allDay) || String(a.start).localeCompare(String(b.start)));
      const tc = D.tasks.filter((t) => t.date === k);
      const undone = tc.filter((t) => !t.done).length;
      html += `<div class="cell ${dd.getMonth() !== m ? 'out' : ''} ${k === today() ? 'today' : ''} ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}" data-day="${k}">
        <div class="row"><span class="n">${dd.getDate()}</span>${tc.length ? `<span class="tc" data-tip="할 일 ${tc.length}개 중 ${tc.length - undone}개 완료">할 일 ${undone ? undone : '✓'}</span>` : ''}</div>
        ${list.slice(0, 3).map((e) => `<div class="ev ${e.allDay ? 'solid' : ''}" data-c="${evColor(e)}" data-ev="${esc(e.id)}">${e.allDay ? '' : `<span class="tm">${hm(e.start)}</span>`}<span class="tt">${esc(e.title)}</span></div>`).join('')}
        ${list.length > 3 ? `<div class="ev more">+${list.length - 3}개 더</div>` : ''}
      </div>`;
    }
    html += '</div>';
  }
  return html + '</div>';
}

function layoutDay(list) {
  const items = list.map((e) => { const s = new Date(e.start), en = new Date(e.end || e.start); return { e, s: s.getHours() * 60 + s.getMinutes(), en: Math.max(s.getHours() * 60 + s.getMinutes() + 20, L.dateKey(en) > L.dateKey(s) ? 1440 : en.getHours() * 60 + en.getMinutes()) }; }).sort((a, b) => a.s - b.s || b.en - a.en);
  const out = []; let cluster = [], end = -1;
  const flush = () => { const lanes = []; for (const it of cluster) { let l = lanes.findIndex((x) => x <= it.s); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = it.en; it.lane = l; } cluster.forEach((it) => (it.lanes = lanes.length)); out.push(...cluster); cluster = []; };
  for (const it of items) { if (it.s >= end && cluster.length) flush(); cluster.push(it); end = Math.max(end, it.en); }
  if (cluster.length) flush();
  return out;
}

function timeGrid(start, n) {
  const days = Array.from({ length: n }, (_, i) => L.addDays(start, i));
  const evs = allEvents();
  const cols = `66px repeat(${n}, minmax(0, 1fr))`;
  const now = new Date();
  const nowTop = (now.getHours() * 60 + now.getMinutes()) / 60 * 48;
  let head = `<div class="tg-head" style="grid-template-columns:${cols}"><div></div>${days.map((k) => { const d = L.parseKey(k); return `<div class="dh ${k === today() ? 'today' : ''}" data-day="${k}" style="cursor:pointer">${L.WD[d.getDay()]}<b>${d.getDate()}</b></div>`; }).join('')}`;
  const allday = days.map((k) => evs.filter((e) => e.allDay && evDays(e).includes(k)));
  if (allday.some((x) => x.length)) head += `<div class="muted small" style="padding:4px 8px;text-align:right">종일</div>${allday.map((l) => `<div style="display:flex;flex-direction:column;gap:2px;padding:2px">${l.map((e) => `<div class="ev solid" data-c="${evColor(e)}" data-ev="${esc(e.id)}">${esc(e.title)}</div>`).join('')}</div>`).join('')}`;
  head += '</div>';
  let body = `<div class="tg-body" style="grid-template-columns:${cols}"><div>${Array.from({ length: 24 }, (_, h) => `<div class="hr">${h ? `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시` : ''}</div>`).join('')}</div>`;
  for (const k of days) {
    const list = evs.filter((e) => !e.allDay && evDays(e).includes(k) && L.dateKey(new Date(e.start)) === k);
    body += `<div class="tg-col ${k === today() ? 'today' : ''}" data-col="${k}" style="height:${24 * 48}px">
      ${layoutDay(list).map((it) => `<div class="tg-ev" data-c="${evColor(it.e)}" data-ev="${esc(it.e.id)}" style="top:${it.s / 60 * 48}px;height:${Math.max(22, (it.en - it.s) / 60 * 48 - 2)}px;left:calc(${(it.lane / it.lanes) * 100}% + 3px);width:calc(${100 / it.lanes}% - 6px)">${esc(it.e.title)}<small>${hm(it.e.start)}–${hm(it.e.end || it.e.start)}${it.e.location ? ' · ' + esc(it.e.location) : ''}</small></div>`).join('')}
      ${k === today() ? `<div class="now-line" style="top:${nowTop}px"></div>` : ''}
    </div>`;
  }
  body += '</div>';
  return `<div class="tgrid">${head}${body}</div>`;
}

function dayPanel(k) {
  const list = dayTasks(k);
  return `<div class="daylist"><div class="card" style="padding:16px"><h2 style="margin-bottom:10px">이날 할 일 <span class="muted small">${list.filter((t) => t.done).length}/${list.length}</span></h2>
    ${list.length ? list.map((t) => `<div class="row" style="padding:6px 0" data-tid="${t.id}"><button class="chk" data-c="tdone" style="${t.done ? 'background:var(--green);border-color:var(--green)' : ''}">${t.done ? ic('check', 14, 3).replace('<svg', '<svg style="opacity:1;transform:none"') : ''}</button><span style="flex:1;${t.done ? 'text-decoration:line-through;color:var(--t-alt)' : ''}">${esc(t.title)}</span>${chip(t.category)}</div>`).join('') : '<p class="muted small">할 일이 없어요</p>'}
    <button class="btn sm" style="margin-top:10px;width:100%" data-c="gotoday">할 일 화면에서 보기</button></div></div>`;
}

function findEvent(id) { return allEvents().find((e) => e.id === id) || localEvents().find((e) => e.id === id); }

$('#v-calendar').addEventListener('click', (e) => {
  const ev = e.target.closest('[data-ev]');
  if (ev) { e.stopPropagation(); return eventModal(findEvent(ev.dataset.ev)); }
  const src = e.target.closest('[data-src]');
  if (src) { S.cal.hidden[src.dataset.src] = !S.cal.hidden[src.dataset.src]; return drawCalendar(); }
  const mb = e.target.closest('#calMode button');
  if (mb) { S.cal.mode = mb.dataset.m; S.cal.scrolled = false; return renderCalendar(); }
  const c = e.target.closest('[data-c]');
  const act = c?.dataset.c;
  const step = { day: 1, week: 7 }[S.cal.mode];
  const shiftMonth = (n) => { const d = L.parseKey(S.cal.anchor); return L.dateKey(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
  if (act === 'prev') { S.cal.anchor = step ? L.addDays(S.cal.anchor, -step) : shiftMonth(-1); return renderCalendar(); }
  if (act === 'next') { S.cal.anchor = step ? L.addDays(S.cal.anchor, step) : shiftMonth(1); return renderCalendar(); }
  if (act === 'today') { S.cal.anchor = today(); return renderCalendar(); }
  if (act === 'refresh') { S.cal.cache = {}; return loadGoogle(true).then(drawCalendar); }
  if (act === 'add') return eventModal(null, S.cal.mode === 'month' ? today() : S.cal.anchor);
  if (act === 'connect') return go('settings');
  if (act === 'gotoday') { S.date = S.cal.anchor; return go('today'); }
  if (act === 'tdone') { toggleDone(c.closest('[data-tid]').dataset.tid); return drawCalendar(); }
  const cell = e.target.closest('.cell');
  if (cell) { S.cal.anchor = cell.dataset.day; S.cal.mode = 'day'; S.cal.scrolled = false; return renderCalendar(); }
  const dh = e.target.closest('.dh[data-day]');
  if (dh) { S.cal.anchor = dh.dataset.day; S.cal.mode = 'day'; return renderCalendar(); }
});
$('#v-calendar').addEventListener('dblclick', (e) => {
  const col = e.target.closest('.tg-col');
  if (!col || e.target.closest('[data-ev]')) return;
  const y = e.clientY - col.getBoundingClientRect().top;
  const min = Math.floor((y / 48) * 2) * 30;
  eventModal(null, col.dataset.col, `${L.pad(Math.floor(min / 60))}:${L.pad(min % 60)}`);
});
$('#v-calendar').addEventListener('scroll', () => (S.cal.scrolled = true), true);

function eventModal(ev, day, time) {
  const isNew = !ev;
  const accs = D.settings.accounts.filter((a) => a.connected);
  const startD = ev ? (ev.allDay ? ev.start.slice(0, 10) : L.dateKey(new Date(ev.start))) : day || today();
  const st = ev && !ev.allDay ? hm(ev.start) : time || (() => { const n = new Date(); return `${L.pad(Math.min(23, n.getHours() + 1))}:00`; })();
  const en = ev && !ev.allDay ? hm(ev.end) : (() => { const [h, m] = st.split(':').map(Number); return `${L.pad(Math.min(23, h + 1))}:${L.pad(m)}`; })();
  const endD = ev ? (ev.allDay ? L.addDays(ev.end.slice(0, 10), -1) : L.dateKey(new Date(ev.end))) : startD;
  const target = ev ? (ev.source === 'local' ? 'local' : ev.accountId) : accs[0]?.id || 'local';
  const rm = ev ? (ev.remindMin ?? '') : String(D.settings.notify.eventMin ?? 10);
  const m = modal(`<h2>${isNew ? '새 일정' : '일정'} ${q('구글 계정을 고르면 그 구글 캘린더에도 바로 저장돼요 (휴대폰 구글 캘린더에도 보여요).\n"앱에만 저장"은 이 컴퓨터에만 남아요.\n알림을 정하면 시작 전에 컴퓨터 알림 팝업이 떠요.')}</h2>
    <div class="grid">
      <div class="field full"><label>제목</label><input class="inp" id="evT" value="${esc(ev?.title || '')}" placeholder="예: 주간 팀 회의"></div>
      <div class="field full"><label class="row" style="justify-content:space-between">종일 ${sw('evAll', ev?.allDay)}</label></div>
      <div class="field full"><label>시작</label><div class="row"><input class="inp" type="date" id="evSD" value="${startD}" style="flex:1"><input class="inp" type="time" id="evST" value="${st}" style="width:150px;flex:none"></div></div>
      <div class="field full"><label>종료</label><div class="row"><input class="inp" type="date" id="evED" value="${endD}" style="flex:1"><input class="inp" type="time" id="evET" value="${en}" style="width:150px;flex:none"></div></div>
      <div class="field full"><label>장소</label><input class="inp" id="evL" value="${esc(ev?.location || '')}"></div>
      <div class="field full"><label>메모</label><textarea class="inp" id="evDsc" rows="2">${esc(ev?.desc || '')}</textarea></div>
      <div class="field"><label>알림</label><select class="inp" id="evR">${REMIND.map(([v, l]) => `<option value="${v}" ${String(rm) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>저장할 곳</label><select class="inp" id="evTo" ${isNew ? '' : 'disabled'}><option value="local">앱에만 저장</option>${accs.map((a) => `<option value="${a.id}" ${a.id === target ? 'selected' : ''}>구글 · ${esc(a.label || a.email)}</option>`).join('')}</select></div>
      ${ev?.link ? `<div class="full"><a class="btn sm ghost" data-open="${esc(ev.link)}">${ic('link', 14)}구글 캘린더에서 열기</a></div>` : ''}
    </div>
    <div class="foot">${isNew ? '' : `<button class="btn danger" data-x="del">${ic('trash', 15)}삭제</button>`}<span class="sp"></span><button class="btn" data-x="cancel">취소</button><button class="btn primary" data-x="save">저장</button></div>`, (mm) => {
    const all = mm.querySelector('#evAll');
    const sync = () => { mm.querySelector('#evST').style.display = mm.querySelector('#evET').style.display = all.checked ? 'none' : ''; };
    all.onchange = sync; sync();
    mm.querySelector('#evSD').onchange = (e) => { if (mm.querySelector('#evED').value < e.target.value) mm.querySelector('#evED').value = e.target.value; };
  });
  m.querySelector('[data-open]')?.addEventListener('click', (e) => api.open(e.currentTarget.dataset.open));
  m.querySelector('[data-x=cancel]').onclick = closeModal;
  m.querySelector('[data-x=del]')?.addEventListener('click', async () => {
    if (!(await confirmBox('일정 삭제', ev.source === 'google' ? '구글 캘린더에서도 삭제돼요.' : '이 일정을 삭제할까요?', '삭제', true))) return;
    try {
      if (ev.source === 'google') await api.gRemove(ev.accountId, ev.calendarId, ev.googleId);
      else D.events = D.events.filter((x) => x.id !== ev.id);
      save(); S.cal.cache = {}; toast('삭제했어요'); renderCalendar();
    } catch (err) { toast('삭제 실패 · ' + err.message); }
  });
  m.querySelector('[data-x=save]').onclick = async () => {
    const allDay = m.querySelector('#evAll').checked;
    const sd = m.querySelector('#evSD').value, ed = m.querySelector('#evED').value || sd;
    const title = m.querySelector('#evT').value.trim();
    if (!title) return toast('제목을 적어 주세요');
    const start = allDay ? sd : new Date(`${sd}T${m.querySelector('#evST').value || '09:00'}`).toISOString();
    let end = allDay ? L.addDays(ed, 1) : new Date(`${ed}T${m.querySelector('#evET').value || '10:00'}`).toISOString();
    if (!allDay && end <= start) end = new Date(new Date(start).getTime() + 3600000).toISOString();
    const rv = m.querySelector('#evR').value;
    const body = { title, allDay, start, end, location: m.querySelector('#evL').value.trim(), desc: m.querySelector('#evDsc').value.trim(), remindMin: rv === '' ? null : +rv };
    const to = isNew ? m.querySelector('#evTo').value : target;
    const btn = m.querySelector('[data-x=save]'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span>저장 중';
    try {
      if (to === 'local') {
        if (isNew) D.events.push({ id: uid(), ...body });
        else Object.assign(D.events.find((x) => x.id === ev.id), body);
      } else {
        const a = D.settings.accounts.find((x) => x.id === to);
        if (isNew) await api.gInsert(to, a.writeCalendarId || 'primary', body);
        else await api.gUpdate(to, ev.calendarId, ev.googleId, body);
      }
      save(); closeModal(); S.cal.cache = {}; S.cal.anchor = sd;
      toast(to === 'local' ? '일정을 저장했어요' : '구글 캘린더에도 저장했어요');
      if (S.view === 'calendar') renderCalendar();
    } catch (err) { btn.disabled = false; btn.textContent = '저장'; toast('저장 실패 · ' + err.message, null, null, 8000); }
  };
}

// =====================================================================
// 회의록
// =====================================================================
const curMeeting = () => D.meetings.find((m) => m.id === S.meetingId);
function newMeeting() {
  const n = new Date();
  const m = { id: uid(), title: '', date: today(), time: `${L.pad(n.getHours())}:${L.pad(n.getMinutes() < 30 ? 0 : 30)}`, place: '', attendees: '', agenda: '', raw: '', report: '', qa: [], actions: [], decisions: [], status: 'draft', createdAt: Date.now() };
  D.meetings.unshift(m);
  S.meetingId = m.id; S.meetingTab = 'report';
  save(); renderMeeting();
  setTimeout(() => $('#mTitle')?.focus(), 30);
}
function meetingItem(m) {
  return `<div class="mt-item ${m.id === S.meetingId ? 'on' : ''}" data-mid="${m.id}"><b>${esc(m.title || '제목 없는 회의')}</b><small>${m.date ? L.fmtDay(m.date) : ''}${m.place ? ' · ' + esc(m.place) : ''}<span style="margin-left:auto" class="badge ${m.status === 'done' ? 'green' : ''}">${m.status === 'done' ? '정리 완료' : '작성 중'}</span></small></div>`;
}
function renderMeeting() {
  const v = $('#v-meeting');
  if (!S.meetingId && D.meetings.length) S.meetingId = D.meetings[0].id;
  const m = curMeeting();
  const list = D.meetings.filter((x) => !S.mq || [x.title, x.raw, x.attendees, x.agenda, x.report].join(' ').toLowerCase().includes(S.mq.toLowerCase()));
  v.innerHTML = `<div class="top"><h1>회의록 ${q('회의 중에는 아래 메모 칸에 편하게 적기만 하세요.\n끝나고 "작성 완료"를 누르면\n1) AI가 보고용 형식(개요·안건별 논의·결정·후속 조치)으로 정리하고\n2) 원문과 한 줄씩 대조해 빠진 숫자·이름·요청사항이 없는지 QA를 거쳐요.\n입력한 내용은 자동 저장돼요.')}</h1><div class="sp"></div><button class="btn primary" data-m="new">${ic('plus', 16)}새 회의록</button></div>
  <div class="mt">
    <div style="display:flex;flex-direction:column;gap:8px;overflow:hidden">
      <input class="inp" id="mq" placeholder="회의록 검색" value="${esc(S.mq)}">
      <div class="mt-list" id="mList">${list.map(meetingItem).join('') || '<p class="muted small" style="padding:8px">회의록이 없어요</p>'}</div>
    </div>
    <div class="mt-ed">${m ? meetingEditor(m) : `<div class="empty card"><b>회의를 시작해 볼까요?</b><p style="margin:6px 0 16px">회의 중엔 메모만, 정리는 AI가 해요.</p><button class="btn primary lg" data-m="new">${ic('plus', 18)}새 회의록 쓰기</button></div>`}</div>
  </div>`;
}
function meetingEditor(m) {
  const warn = (m.qa || []).filter((x) => x.level === 'warn').length;
  const step = m.status === 'done' ? 3 : 1;
  return `<div class="card" style="display:flex;flex-direction:column;gap:14px">
    <input class="mt-title" id="mTitle" data-f="title" value="${esc(m.title)}" placeholder="회의 제목 (비워 두면 AI가 붙여요)">
    <div class="steps"><span class="${step >= 1 ? 'on' : ''}">1 메모 작성</span>${ic('right', 12)}<span class="${step >= 3 ? 'on' : ''}">2 AI 정리</span>${ic('right', 12)}<span class="${step >= 3 ? 'on' : ''}">3 누락 QA</span></div>
    <div class="mt-fields">
      <div class="field"><label>회의 날짜</label><input class="inp" type="date" data-f="date" value="${esc(m.date)}"></div>
      <div class="field"><label>시간</label><input class="inp" type="time" data-f="time" value="${esc(m.time || '')}"></div>
      <div class="field w2"><label>${ic('pin', 13)}장소</label><input class="inp" data-f="place" value="${esc(m.place)}" placeholder="예: 본사 3층 회의실 / 줌"></div>
      <div class="field w4"><label>${ic('user', 13)}참석자 ${q('쉼표로 구분해서 적어요. 예: 김대표, 이팀장(협력사), 박매니저')}</label><input class="inp" data-f="attendees" value="${esc(m.attendees)}" placeholder="이름을 쉼표로 구분"></div>
      <div class="field w4"><label>어젠다 ${q('안건을 한 줄에 하나씩 적어요. AI가 안건별로 논의 내용을 나눠 정리하고, 논의 기록이 없는 안건은 QA에서 알려줘요.')}</label><textarea class="inp" data-f="agenda" rows="3" placeholder="한 줄에 안건 하나">${esc(m.agenda)}</textarea></div>
    </div>
    <div class="field"><label>회의 메모 ${q('맞춤법이나 형식은 신경 쓰지 말고 들리는 대로 적어요.\n숫자·이름·날짜·"~하기로 함" 같은 결정은 꼭 남겨 주세요. QA가 빠짐없이 옮겨졌는지 확인해요.')}</label>
      <textarea class="inp mt-raw" data-f="raw" placeholder="예)\n- 녹차분말 원료 단가 kg당 1.2만원 → 1.1만원 협상 요청\n- 2차 샘플 1/8까지 받기로 함\n- 관능평가: 쓴맛 강함, 단맛 10% 줄이기\n- 박매니저 원산지 증빙 서류 금요일까지 전달">${esc(m.raw)}</textarea></div>
    <div class="row"><span class="muted small" id="mSaved">자동 저장됨</span><span style="flex:1"></span><button class="btn ghost danger" data-m="del">${ic('trash', 15)}삭제</button><button class="btn primary lg" data-m="finish" ${S.meetingBusy ? 'disabled' : ''}>${S.meetingBusy ? '<span class="spin"></span>AI가 정리하고 검수하는 중…' : `${ic('spark', 18)}${m.status === 'done' ? '다시 정리하기' : '작성 완료 · AI 정리'}`}</button></div>
  </div>
  ${m.report ? `<div class="card result" style="display:flex;flex-direction:column;gap:12px">
    <div class="row"><div class="seg" id="mTab"><button data-t="report" class="${S.meetingTab === 'report' ? 'on' : ''}">정리본</button><button data-t="qa" class="${S.meetingTab === 'qa' ? 'on' : ''}">QA 결과 ${warn ? `<span class="badge mustard" style="margin-left:4px">${warn}</span>` : ''}</button><button data-t="actions" class="${S.meetingTab === 'actions' ? 'on' : ''}">후속 조치 ${(m.actions || []).length}</button></div>
    <span style="flex:1"></span><span class="badge ${m.source === 'ai' ? 'green' : ''}" data-tip="${m.source === 'ai' ? 'Gemini가 정리하고 원문과 대조 검수했어요' : 'AI 없이 규칙으로 정리했어요. 설정에서 Gemini를 연결하면 훨씬 깔끔해져요'}">${m.source === 'ai' ? 'AI 정리' : '규칙 정리'}</span>
    <button class="btn" data-m="copy">${ic('copy', 15)}복사</button></div>
    ${S.meetingTab === 'report' ? `<textarea class="inp" data-f="report" spellcheck="false">${esc(m.report)}</textarea><p class="muted small">정리본은 직접 고칠 수 있어요. 고친 내용도 자동 저장돼요.</p>`
    : S.meetingTab === 'qa' ? `<div class="qa">${(m.qa || []).length ? m.qa.map((x) => `<div class="${x.level}"><span class="badge ${x.level === 'warn' ? 'mustard' : ''}">${x.level === 'warn' ? '확인' : '참고'}</span><span>${esc(x.item)}</span></div>`).join('') : `<div class="ok">${ic('check', 16, 2.5)}빠진 내용 없이 정리됐어요.</div>`}</div>`
    : `<div class="qa">${(m.actions || []).length ? m.actions.map((a, i) => `<div><span style="flex:1">${esc(a.task)}${a.owner ? ` <span class="badge">${ic('user', 11)}${esc(a.owner)}</span>` : ''}${a.due ? ` <span class="badge">${esc(a.due)}</span>` : ''}</span><button class="btn sm" data-m="act" data-i="${i}">할 일로 추가</button></div>`).join('') + `<button class="btn soft" data-m="actAll" style="align-self:flex-start">모두 할 일로 추가</button>` : '<p class="muted">후속 조치가 없어요.</p>'}</div>`}
  </div>` : ''}`;
}
function dueToKey(due) {
  if (!due) return today();
  let m = due.match(/(\d{1,2})[\/.월]\s*(\d{1,2})/);
  if (m) { const y = new Date().getFullYear(); let k = `${y}-${L.pad(+m[1])}-${L.pad(+m[2])}`; if (k < L.addDays(today(), -60)) k = `${y + 1}-${L.pad(+m[1])}-${L.pad(+m[2])}`; return k; }
  if (/내일/.test(due)) return L.addDays(today(), 1);
  const wd = due.match(/([월화수목금토일])요일/);
  if (wd) { const target = L.WD.indexOf(wd[1]); let k = today(); for (let i = 0; i < 7 && L.parseKey(k).getDay() !== target; i++) k = L.addDays(k, 1); return k; }
  return today();
}
function actionToTask(m, a) {
  const k = dueToKey(a.due);
  const rc = L.rulesClassify(a.task, D.categories);
  const t = { id: uid(), title: a.task, note: [`회의: ${m.title || m.date}`, a.owner ? `담당 ${a.owner}` : '', a.due ? `기한 ${a.due}` : ''].filter(Boolean).join(' · '), date: k, category: rc.category, priority: Math.max(rc.priority, 4), done: false, createdAt: Date.now() };
  ensureCategory(t.category);
  D.tasks.push(t); insertByPriority(t);
  return k;
}
$('#v-meeting').addEventListener('click', async (e) => {
  const it = e.target.closest('[data-mid]');
  if (it) { S.meetingId = it.dataset.mid; S.meetingTab = 'report'; return renderMeeting(); }
  const tb = e.target.closest('#mTab button');
  if (tb) { S.meetingTab = tb.dataset.t; return renderMeeting(); }
  const b = e.target.closest('[data-m]');
  if (!b) return;
  const m = curMeeting();
  switch (b.dataset.m) {
    case 'new': newMeeting(); break;
    case 'del':
      if (await confirmBox('회의록 삭제', `"${m.title || '제목 없는 회의'}"를 삭제할까요?`, '삭제', true)) { D.meetings = D.meetings.filter((x) => x.id !== m.id); S.meetingId = D.meetings[0]?.id || null; save(); renderMeeting(); }
      break;
    case 'copy': copy(m.report, '정리본을 복사했어요'); break;
    case 'act': { const k = actionToTask(m, m.actions[+b.dataset.i]); save(); refreshCounts(); toast(`${L.fmtDay(k)} 할 일에 추가했어요`); break; }
    case 'actAll': { m.actions.forEach((a) => actionToTask(m, a)); save(); refreshCounts(); toast(`후속 조치 ${m.actions.length}개를 할 일에 추가했어요`); break; }
    case 'finish': {
      if (!m.raw.trim()) return toast('회의 메모를 먼저 적어 주세요');
      S.meetingBusy = true; renderMeeting();
      try {
        const r = await api.meeting({ title: m.title, date: m.date, time: m.time, place: m.place, attendees: m.attendees, agenda: m.agenda, raw: m.raw });
        Object.assign(m, { report: r.report, qa: r.qa || [], actions: r.actions || [], decisions: r.decisions || [], summary: r.summary || '', source: r.source, status: 'done', processedAt: Date.now() });
        if (!m.title && r.title) m.title = r.title;
        S.meetingTab = (r.qa || []).some((x) => x.level === 'warn') ? 'qa' : 'report';
        toast(r.source === 'ai' ? `정리와 QA를 마쳤어요${(r.qa || []).length ? ` · 확인할 점 ${r.qa.length}개` : ''}` : 'AI 없이 규칙으로 정리했어요. 설정에서 Gemini를 연결해 보세요');
      } catch (err) { toast('정리 실패 · ' + err.message); }
      S.meetingBusy = false; save(); renderMeeting();
      setTimeout(() => $('.result')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
      break;
    }
  }
});
$('#v-meeting').addEventListener('input', (e) => {
  if (e.target.id === 'mq') { S.mq = e.target.value; const list = D.meetings.filter((x) => !S.mq || [x.title, x.raw, x.attendees, x.agenda, x.report].join(' ').toLowerCase().includes(S.mq.toLowerCase())); $('#mList').innerHTML = list.map(meetingItem).join(''); return; }
  const f = e.target.dataset.f;
  const m = curMeeting();
  if (!f || !m) return;
  m[f] = e.target.value; m.updatedAt = Date.now();
  save();
  const li = $(`.mt-item[data-mid="${m.id}"]`);
  if (li && ['title', 'date', 'place'].includes(f)) li.outerHTML = meetingItem(m);
  const s = $('#mSaved'); if (s) { s.textContent = '저장 중…'; clearTimeout(S.msT); S.msT = setTimeout(() => (s.textContent = '자동 저장됨'), 600); }
});

// =====================================================================
// 히스토리
// =====================================================================
function renderHistory() {
  const v = $('#v-history');
  const H = S.hist;
  const from = H.range ? L.addDays(today(), -H.range + 1) : '0000';
  const doneList = D.tasks.filter((t) => t.done && (t.doneDate || t.date) >= from && (!H.cat || t.category === H.cat) && (!H.q || (t.title + ' ' + (t.note || '')).toLowerCase().includes(H.q.toLowerCase())));
  const byDay = {};
  doneList.forEach((t) => (byDay[t.doneDate || t.date] ||= []).push(t));
  const days = Object.keys(byDay).sort().reverse();
  const cats = {};
  doneList.forEach((t) => (cats[t.category || '미분류'] = (cats[t.category || '미분류'] || 0) + 1));
  const catArr = Object.entries(cats).sort((a, b) => b[1] - a[1]);
  const max = catArr[0]?.[1] || 1;
  const activeDays = days.length || 1;
  const focus = (D.focusLog || []).filter((f) => f.date >= from);
  const missed = D.tasks.filter((t) => !t.done && t.date < today() && t.date >= from).length;
  v.innerHTML = `<div class="top"><h1>히스토리 ${q('완료한 일은 다음 날 사라지지 않고 여기에 날짜별로 쌓여요.\n기간·카테고리·검색으로 찾아보고, "기간 요약 복사"로 주간·월간 보고에 쓸 수 있어요.')}</h1><div class="sp"></div>
    <div class="seg" id="hRange">${[[7, '7일'], [30, '30일'], [90, '90일'], [0, '전체']].map(([n, l]) => `<button data-r="${n}" class="${H.range === n ? 'on' : ''}">${l}</button>`).join('')}</div></div>
  <div class="scroll"><div class="hist">
    <div>
      <div class="row" style="margin-bottom:14px"><input class="inp" id="hq" placeholder="완료한 일 검색" value="${esc(H.q)}" style="flex:1"><select class="inp" id="hcat" style="width:160px"><option value="">모든 카테고리</option>${D.categories.map((c) => `<option ${H.cat === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      ${days.length ? days.map((k) => `<div class="hday"><h3>${L.fmtDay(k)}${k === today() ? ' <span class="badge green">오늘</span>' : ''}<span class="muted small">${byDay[k].length}개 완료</span></h3>
        ${byDay[k].sort((a, b) => (a.doneAt || 0) - (b.doneAt || 0)).map((t) => `<div class="hrow" data-id="${t.id}">${ic('check', 16, 2.4).replace('<svg', '<svg style="color:var(--green)"')}<span class="t">${esc(t.title)}${t.note ? `<div class="muted small">${esc(t.note)}</div>` : ''}</span>${t.date !== k ? `<span class="tm" data-tip="원래 ${L.fmtDay(t.date)} 할 일">${L.fmtDay(t.date)} 일</span>` : ''}${t.doneAt ? `<span class="tm">${hm(new Date(t.doneAt).toISOString())}</span>` : ''}${chip(t.category)}<button class="btn ghost sm" data-h="undo" data-tip="완료를 취소하고 원래 날짜의 할 일로 되돌려요">되돌리기</button></div>`).join('')}</div>`).join('') : '<div class="empty card"><b>이 기간에 완료한 일이 없어요</b>할 일을 체크하면 여기에 쌓여요.</div>'}
    </div>
    <div style="display:flex;flex-direction:column;gap:14px;position:sticky;top:0">
      <div class="card"><h2>요약</h2>
        <div class="row" style="gap:24px;margin-bottom:16px"><div><div class="statn">${doneList.length}</div><span class="muted small">완료</span></div><div><div class="statn">${(doneList.length / activeDays).toFixed(1)}</div><span class="muted small">하루 평균</span></div><div><div class="statn">${focus.length}</div><span class="muted small">뽀모도로</span></div></div>
        ${missed ? `<p class="small" style="color:var(--mustard);margin-bottom:12px">지난 날짜에 끝내지 못한 일 ${missed}개</p>` : ''}
        ${catArr.map(([c, n]) => `<div class="cbar" data-c="${catColor(c)}"><span>${esc(c)}</span><span class="b"><i style="width:${(n / max) * 100}%"></i></span><span>${n}</span></div>`).join('')}
        <button class="btn" style="width:100%;margin-top:10px" data-h="copy">${ic('copy', 15)}기간 요약 복사</button>
      </div>
    </div>
  </div></div>`;
  v.dataset.summary = [`[완료 업무 요약] ${H.range ? `최근 ${H.range}일` : '전체'} · ${doneList.length}건`, ...catArr.map(([c, n]) => `· ${c} ${n}건`), '', ...days.map((k) => `${L.fmtDay(k)}\n` + byDay[k].map((t) => `- [${t.category || '기타'}] ${t.title}`).join('\n'))].join('\n');
}
$('#v-history').addEventListener('click', (e) => {
  const r = e.target.closest('#hRange button'); if (r) { S.hist.range = +r.dataset.r; return renderHistory(); }
  const b = e.target.closest('[data-h]'); if (!b) return;
  if (b.dataset.h === 'copy') return copy($('#v-history').dataset.summary, '기간 요약을 복사했어요');
  if (b.dataset.h === 'undo') { const t = D.tasks.find((x) => x.id === b.closest('[data-id]').dataset.id); t.done = false; t.doneAt = t.doneDate = null; save(); renderHistory(); refreshCounts(); toast('할 일로 되돌렸어요'); }
});
$('#v-history').addEventListener('input', (e) => { if (e.target.id === 'hq') { S.hist.q = e.target.value; clearTimeout(S.hqT); S.hqT = setTimeout(() => { renderHistory(); const i = $('#hq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); } });
$('#v-history').addEventListener('change', (e) => { if (e.target.id === 'hcat') { S.hist.cat = e.target.value; renderHistory(); } });

// =====================================================================
// 뽀모도로
// =====================================================================
const P = () => D.settings.pomodoro;
const MODES = { work: '집중', short: '짧은 휴식', long: '긴 휴식' };
const modeSec = (m) => (m === 'work' ? P().work : m === 'short' ? P().short : P().long) * 60;
const mmss = (s) => `${L.pad(Math.floor(Math.max(0, s) / 60))}:${L.pad(Math.floor(Math.max(0, s) % 60))}`;
function pomoStart() { const p = S.pomo; p.running = true; p.endAt = Date.now() + p.left * 1000; pomoUI(); }
function pomoPause() { const p = S.pomo; p.running = false; p.left = Math.max(0, (p.endAt - Date.now()) / 1000); pomoUI(); }
function pomoSet(mode) { const p = S.pomo; p.mode = mode; p.running = false; p.left = modeSec(mode); pomoUI(); }
function pomoFinish(skipped) {
  const p = S.pomo;
  if (p.mode === 'work') {
    if (!skipped) {
      p.cycle++;
      const t = D.tasks.find((x) => x.id === p.taskId);
      if (t) t.pomodoros = (t.pomodoros || 0) + 1;
      (D.focusLog ||= []).push({ date: today(), at: Date.now(), min: P().work, taskId: p.taskId || null, title: t?.title || '' });
      save();
      api.notify('집중 시간 끝!', `${t ? t.title + ' · ' : ''}잘했어요. 이제 ${p.cycle % P().every === 0 ? P().long : P().short}분 쉬어요.`, 'pomodoro');
    }
    pomoSet(p.cycle && p.cycle % P().every === 0 && !skipped ? 'long' : 'short');
  } else {
    if (!skipped) api.notify('휴식 끝', '다시 집중해 볼까요?', 'pomodoro');
    pomoSet('work');
  }
}
setInterval(() => {
  if (!D) return;
  const p = S.pomo;
  if (p.running) { p.left = (p.endAt - Date.now()) / 1000; if (p.left <= 0) pomoFinish(false); }
  pomoUI(true);
}, 500);
function pomoUI(light) {
  const p = S.pomo;
  const mini = $('#mini');
  const show = p.running || p.left < modeSec(p.mode) - 1;
  mini.classList.toggle('on', show && S.view !== 'pomodoro');
  if (show) { $('#miniMode').textContent = `${MODES[p.mode]}${p.running ? '' : ' · 일시정지'}`; $('#miniTime').textContent = mmss(p.left); $('#miniTask').textContent = D.tasks.find((x) => x.id === p.taskId)?.title || ''; }
  if (S.view !== 'pomodoro') return;
  if (!light) return renderPomodoro();
  const total = modeSec(p.mode), C = 2 * Math.PI * 140;
  const fg = $('#pomoFg'); if (fg) fg.style.strokeDashoffset = C * (1 - Math.max(0, p.left) / total);
  const tt = $('#pomoTime'); if (tt) tt.textContent = mmss(p.left);
  document.title = p.running ? `${mmss(p.left)} · ${MODES[p.mode]}` : '오늘정리';
}
$('#mini').onclick = () => go('pomodoro');
function renderPomodoro() {
  const v = $('#v-pomodoro');
  const p = S.pomo;
  const total = modeSec(p.mode), C = 2 * Math.PI * 140;
  const tasks = dayTasks(today()).filter((t) => !t.done);
  const log = (D.focusLog || []).filter((f) => f.date === today());
  v.innerHTML = `<div class="top"><h1>뽀모도로 ${q('25분 집중하고 5분 쉬는 걸 반복하는 집중법이에요. 4번 집중하면 긴 휴식을 가져요.\n집중할 할 일을 고르면 그 할 일에 횟수가 기록돼요.\n시간이 끝나면 컴퓨터 알림이 와요. 다른 화면으로 가도 왼쪽 아래 작은 타이머로 계속 보여요.')}</h1></div>
  <div class="scroll"><div class="pomo">
    <div class="card timer">
      <div class="seg" id="pMode">${Object.entries(MODES).map(([k, l]) => `<button data-p="${k}" class="${p.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="ring ${p.mode === 'work' ? '' : 'brk'}"><svg viewBox="0 0 300 300"><circle class="bg" cx="150" cy="150" r="140"/><circle class="fg" id="pomoFg" cx="150" cy="150" r="140" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.max(0, p.left) / total)}"/></svg>
        <div class="lbl2"><b id="pomoTime">${mmss(p.left)}</b><span>${p.mode === 'work' ? (D.tasks.find((x) => x.id === p.taskId)?.title ? '집중: ' + esc(D.tasks.find((x) => x.id === p.taskId).title) : '집중할 시간이에요') : '잠깐 쉬어요. 물 한 잔 어때요?'}</span></div></div>
      <div class="dots">${Array.from({ length: P().every }, (_, i) => `<i class="${i < p.cycle % P().every || (p.cycle && p.cycle % P().every === 0 && p.mode === 'long') ? 'on' : ''}"></i>`).join('')}</div>
      <div class="row">
        <button class="btn icon lg" data-p="reset" data-tip="처음부터">${ic('reset', 20)}</button>
        <button class="btn ${p.mode === 'work' ? 'focus' : 'primary'} lg" data-p="toggle" style="min-width:160px">${p.running ? ic('pause', 20) + '일시정지' : ic('play', 20) + (p.left < total - 1 ? '계속하기' : '시작')}</button>
        <button class="btn icon lg" data-p="skip" data-tip="다음 단계로 건너뛰기">${ic('skip', 20)}</button>
      </div>
      <select class="inp" id="pTask" style="max-width:360px"><option value="">집중할 할 일 고르기 (선택)</option>${tasks.map((t) => `<option value="${t.id}" ${t.id === p.taskId ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select>
    </div>
    <div style="display:flex;flex-direction:column;gap:14px">
      <div class="card"><h2>오늘 집중 기록</h2>
        <div class="row" style="gap:24px;margin-bottom:12px"><div><div class="statn">${log.length}</div><span class="muted small">완료한 집중</span></div><div><div class="statn">${log.reduce((a, f) => a + f.min, 0)}</div><span class="muted small">분</span></div></div>
        ${log.length ? log.slice().reverse().map((f) => `<div class="row small" style="padding:4px 0"><span class="muted">${hm(new Date(f.at).toISOString())}</span><span style="flex:1">${esc(f.title || '자유 집중')}</span><span class="badge orange">${f.min}분</span></div>`).join('') : '<p class="muted small">아직 기록이 없어요. 첫 집중을 시작해 볼까요?</p>'}
      </div>
      <div class="card"><h2>시간 설정</h2>
        <div class="grid" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          ${[['work', '집중 (분)'], ['short', '짧은 휴식 (분)'], ['long', '긴 휴식 (분)'], ['every', '긴 휴식 주기 (회)']].map(([k, l]) => `<div class="field"><label>${l}</label><input class="inp" type="number" min="1" max="120" data-pset="${k}" value="${P()[k]}"></div>`).join('')}
        </div>
      </div>
    </div>
  </div></div>`;
}
$('#v-pomodoro').addEventListener('click', (e) => {
  const b = e.target.closest('[data-p]'); if (!b) return;
  const a = b.dataset.p;
  if (MODES[a]) return pomoSet(a);
  if (a === 'toggle') return S.pomo.running ? pomoPause() : pomoStart();
  if (a === 'reset') return pomoSet(S.pomo.mode);
  if (a === 'skip') return pomoFinish(true);
});
$('#v-pomodoro').addEventListener('change', (e) => {
  if (e.target.id === 'pTask') { S.pomo.taskId = e.target.value; return renderPomodoro(); }
  const k = e.target.dataset.pset;
  if (k) { P()[k] = Math.max(1, Math.min(120, +e.target.value || 1)); save(); if (!S.pomo.running) S.pomo.left = modeSec(S.pomo.mode); renderPomodoro(); }
});

// =====================================================================
// 설정
// =====================================================================
const getPath = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const setPath = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };
// 설정 화면: 왼쪽 섹션 목록 + 오른쪽 한 섹션. 각 줄은 "이름·설명 | 조작" 형태로 통일한다.
const SET_TABS = [
  { id: 'general', icon: 'gear', label: '일반', desc: '프로필, 할 일 동작, 화면 테마' },
  { id: 'ai', icon: 'spark', label: 'AI 자동 분류', desc: '무료 Gemini API로 할 일 분류·정렬, 보고 다듬기, 회의록 정리를 해요.' },
  { id: 'calendar', icon: 'cal', label: '구글 캘린더', desc: '개인·회사 구글 캘린더를 연결해 일정을 보고 앱에서 만든 일정을 저장해요.' },
  { id: 'notify', icon: 'bell', label: '알림', desc: '할 일 알림 시각과 일정 시작 전에 컴퓨터 알림을 보내요.' },
  { id: 'category', icon: 'archive', label: '카테고리', desc: 'AI는 가능하면 이 목록에서 고르고, 맞는 게 없으면 새로 만들어요.' },
  { id: 'update', icon: 'refresh', label: '앱 업데이트', desc: '새 버전 확인과 변경 내역' },
  { id: 'data', icon: 'note', label: '데이터', desc: '모든 데이터는 이 컴퓨터에만 저장돼요.' }
];
S.stab = 'general';
const srow = (label, desc, ctl, tip) => `<div class="srow"><div class="lab"><b>${label}${tip ? ' ' + q(tip) : ''}</b>${desc ? `<small>${desc}</small>` : ''}</div><div class="ctl">${ctl}</div></div>`;
const sgroup = (title, body) => `<section class="sgroup">${title ? `<h3>${title}</h3>` : ''}${body}</section>`;

function setNavBadge(id) {
  const st = D.settings;
  if (id === 'ai') return st.ai.provider === 'gemini' && st.ai.geminiKey ? '<small class="ok">연결됨</small>' : '<small>키 없음</small>';
  if (id === 'calendar') { const n = st.accounts.filter((a) => a.connected).length; return n ? `<small class="ok">${n}개 계정</small>` : '<small>연결 안 됨</small>'; }
  if (id === 'update' && ['available', 'ready'].includes(S.upd.status)) return '<small class="new">새 버전</small>';
  return '';
}

function renderSettings() {
  const v = $('#v-settings');
  const tab = SET_TABS.find((t) => t.id === S.stab) || SET_TABS[0];
  const keep = v.querySelector('.setbody')?.scrollTop || 0;
  v.innerHTML = `<div class="top"><h1>설정</h1></div>
  <div class="setwrap">
    <nav class="setnav">${SET_TABS.map((t) => `<button data-stab="${t.id}" class="${t.id === tab.id ? 'on' : ''}">${ic(t.icon, 17)}<span>${t.label}</span>${setNavBadge(t.id)}</button>`).join('')}</nav>
    <div class="setbody">
      <header class="sethead"><h2>${tab.label}</h2><p>${tab.desc}</p></header>
      ${settingsBody(tab.id)}
    </div>
  </div>`;
  if (S.stabKeep) v.querySelector('.setbody').scrollTop = keep;
  S.stabKeep = false;
}

function settingsBody(id) {
  const st = D.settings, ai = st.ai;
  if (id === 'general') return sgroup('프로필',
      srow('이름', '보고 메시지 첫 줄에 들어가요.', `<input class="inp" data-set="name" value="${esc(st.name)}" placeholder="예: 홍길동">`)
    + srow('팀', '', `<input class="inp" data-set="team" value="${esc(st.team)}" placeholder="예: 상품기획팀">`))
    + sgroup('할 일',
      srow('반복 업무 자동 등록', '같은 일을 매일·평일·매주·매월 같은 주기로 3번 넘게 적으면 루틴으로 만들어요.', sw('sAuto', st.autoRoutine, 'data-set="autoRoutine"'))
    + srow('못 끝낸 일 넘기기', '어제 못 끝낸 일을 오늘 목록으로 옮기고 "이월" 표시를 붙여요.', sw('sCarry', st.carryOver, 'data-set="carryOver"')))
    + sgroup('앱',
      srow('창을 닫아도 실행', '메뉴 막대(Windows는 트레이)에 남아 알림을 보내요. 완전히 끄려면 트레이 아이콘 → 종료.', sw('sBg', st.runInBackground, 'data-set="runInBackground"'))
    + srow('화면 테마', '', `<div class="seg" id="themeSeg">${[['system', '시스템'], ['light', '라이트'], ['dark', '다크']].map(([k, l]) => `<button data-th="${k}" class="${st.theme === k ? 'on' : ''}">${l}</button>`).join('')}</div>`));

  if (id === 'ai') {
    const models = S.models || [];
    const stat = S.aiStat ? `<div class="sbanner ${S.aiStat.ok ? 'ok' : 'err'}">${ic(S.aiStat.ok ? 'check' : 'help', 16)}<span>${esc(S.aiStat.message)}</span></div>` : '';
    return sgroup('',
      `<div class="sblock"><div class="steps2">
        <div><b>1</b><span><a data-open="https://aistudio.google.com/apikey">Google AI Studio</a>에 구글 계정으로 로그인</span></div>
        <div><b>2</b><span><b>Create API key</b>를 눌러 키 복사</span></div>
        <div><b>3</b><span>아래에 붙여넣고 <b>연결 테스트</b></span></div>
      </div>
      <div class="row wrap"><button class="btn soft" data-open="https://aistudio.google.com/apikey">${ic('link', 15)}API 키 발급받기</button><button class="btn ghost" data-open="https://ai.google.dev/gemini-api/docs/rate-limits">무료 한도 보기</button></div></div>`)
    + sgroup('연결',
      srow('API 키', '이 컴퓨터의 키체인으로 암호화해서 저장돼요.', `<input class="inp" type="password" id="gk" data-set="ai.geminiKey" value="${esc(ai.geminiKey)}" placeholder="AIza…" spellcheck="false"><button class="btn icon" data-s="peek" data-tip="키 보기/숨기기">${ic('eye', 16)}</button>`)
    + srow('모델', '연결 테스트를 누르면 쓸 수 있는 최신 무료 모델을 자동으로 골라요.', models.length ? `<select class="inp" data-set="ai.geminiModel">${[...new Set([ai.geminiModel, ...models])].map((m) => `<option ${m === ai.geminiModel ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>` : `<input class="inp" data-set="ai.geminiModel" value="${esc(ai.geminiModel)}">`, 'Google이 모델을 종료해도 앱이 알아서 다음 모델로 바꿔요.')
    + srow('연결 테스트', ai.geminiKey ? '키와 모델이 잘 동작하는지 확인해요.' : '키를 붙여넣은 뒤 눌러 주세요.', `<button class="btn primary" data-s="testai">연결 테스트</button>`)
    + (stat ? `<div class="sblock">${stat}</div>` : '')
    + srow('AI 사용', '끄면 인터넷 없이 키워드 규칙으로만 분류해요.', sw('aiOn', ai.provider === 'gemini')))
    + `<p class="snote">무료 등급은 분당·하루 호출 수에 한도가 있고, 보낸 내용이 Google 서비스 개선에 쓰일 수 있어요. 민감한 정보는 적지 않는 걸 권해요.</p>`;
  }

  if (id === 'calendar') {
    const accs = st.accounts.map((a) => `<div class="sblock acc2" data-acc="${a.id}">
        <div class="row"><span class="dot" data-c="${accColor(a)}"></span><input class="inp" data-acc-f="label" value="${esc(a.label || '')}" placeholder="이름 (예: 회사)" style="max-width:180px"><span class="muted small" style="flex:1;overflow:hidden;text-overflow:ellipsis">${esc(a.email || '')}</span><span class="badge ${a.connected ? 'green' : 'red'}">${a.connected ? '연결됨' : '연결 필요'}</span>${a.connected ? '' : '<button class="btn sm primary" data-s="reconnect">다시 연결</button>'}<button class="btn ghost sm" data-s="disc">해제</button></div>
        <div class="row"><span class="muted small" style="width:64px">색</span><div class="colors">${COLORS.slice(0, 11).map((c) => `<button data-c="${c}" data-acc-color="${c}" class="${a.color === c ? 'on' : ''}"></button>`).join('')}</div></div>
        <div class="row" style="align-items:flex-start"><span class="muted small" style="width:64px;padding-top:4px">캘린더</span><div class="cals" data-cals="${a.id}" style="flex:1">${S.calLists?.[a.id] ? S.calLists[a.id].map((c) => `<label><input type="checkbox" data-cal="${esc(c.id)}" ${(a.calendarIds || ['primary']).includes(c.id) || ((a.calendarIds || ['primary']).includes('primary') && c.primary) ? 'checked' : ''}>${esc(c.name)}${c.primary ? ' <span class="badge">기본</span>' : ''}</label>`).join('') : `<button class="btn sm" data-s="loadcals" ${a.connected ? '' : 'disabled'} style="align-self:flex-start">보여줄 캘린더 고르기</button>`}</div></div>
        ${S.calLists?.[a.id] ? `<div class="row"><span class="muted small" style="width:64px">저장 위치</span><select class="inp" data-acc-f="writeCalendarId" style="max-width:280px">${S.calLists[a.id].filter((c) => c.writable).map((c) => `<option value="${esc(c.primary ? 'primary' : c.id)}" ${(a.writeCalendarId || 'primary') === (c.primary ? 'primary' : c.id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>` : ''}
      </div>`).join('');
    return sgroup('1단계 · Google Cloud 준비 (처음 한 번만, 약 5분)',
      `<div class="sblock"><div class="steps2">
        <div><b>1</b><span><a data-open="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com">Google Calendar API</a>를 사용 설정</span></div>
        <div><b>2</b><span><a data-open="https://console.cloud.google.com/auth/overview">OAuth 동의 화면</a>을 만들고 내 계정을 테스트 사용자로 추가</span></div>
        <div><b>3</b><span><a data-open="https://console.cloud.google.com/apis/credentials">사용자 인증 정보</a> → OAuth 클라이언트 ID → <b>데스크톱 앱</b></span></div>
      </div><a data-go="help" data-anchor="gcal" class="small">자세한 단계별 안내 보기 →</a></div>`
      + srow('클라이언트 ID', '', `<input class="inp" data-set="google.clientId" value="${esc(st.google.clientId)}" placeholder="…apps.googleusercontent.com" spellcheck="false">`)
      + srow('클라이언트 보안 비밀', '키체인으로 암호화해서 저장돼요.', `<input class="inp" type="password" data-set="google.clientSecret" value="${esc(st.google.clientSecret)}" placeholder="GOCSPX-…" spellcheck="false">`))
    + sgroup('2단계 · 계정 연결', (accs || '<div class="sblock muted small">아직 연결된 계정이 없어요.</div>')
      + `<div class="sblock"><div class="row"><input class="inp" id="accLabel" placeholder="계정 이름 (예: 개인, 회사)" style="flex:1"><button class="btn primary" data-s="connect">${ic('plus', 15)}구글 계정 연결</button></div><span class="muted small">버튼을 누르면 브라우저가 열려요. 로그인하고 허용한 뒤 앱으로 돌아오세요. 계정은 여러 개 연결할 수 있어요.</span></div>`);
  }

  if (id === 'notify') return sgroup('',
      srow('새 일정 기본 알림', '일정을 만들 때 미리 정해지는 알림이에요.', `<select class="inp" data-set="notify.eventMin" data-num>${REMIND.map(([v, l]) => `<option value="${v}" ${String(st.notify.eventMin ?? '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`)
    + srow('알림 소리', '', sw('nSound', st.notify.sound, 'data-set="notify.sound"'))
    + srow('테스트 알림', '알림이 잘 뜨는지 확인해요.', `<button class="btn" data-s="testnoti">${ic('bell', 15)}보내기</button>`))
    + `<p class="snote">Mac에서 알림이 안 뜨면 시스템 설정 → 알림 → 오늘정리에서 알림을 허용해 주세요. Windows는 설정 → 시스템 → 알림을 확인하세요.</p>`;

  if (id === 'category') return sgroup('',
      D.categories.map((c, i) => `<div class="srow" data-cat-i="${i}"><span class="dot" data-c="${c.color}"></span><input class="inp" data-cat-name value="${esc(c.name)}" style="width:160px;flex:none"><div class="colors" style="flex:1">${COLORS.map((k) => `<button data-c="${k}" data-cat-color="${k}" class="${c.color === k ? 'on' : ''}"></button>`).join('')}</div><button class="btn ghost sm icon" data-s="catdel" data-tip="카테고리 삭제">${ic('trash', 14)}</button></div>`).join('')
      + `<div class="sblock"><button class="btn sm" data-s="catadd" style="align-self:flex-start">${ic('plus', 14)}카테고리 추가</button></div>`)
    + `<p class="snote">이름을 바꾸면 기존 할 일과 루틴에도 바로 반영돼요.</p>`;

  if (id === 'update') return updCard();

  if (id === 'data') return sgroup('',
      srow('저장 폴더', 'Mac: ~/Library/Application Support/Oneul<br>Windows: %APPDATA%\\Oneul', `<button class="btn" data-s="reveal">폴더 열기</button>`)
    + srow('백업', '할 일·회의록·설정을 복사해 메모장 등에 보관해요. API 키와 로그인 정보는 빠져요.', `<button class="btn" data-s="backup">${ic('copy', 15)}백업 복사</button>`))
    + `<p class="snote">API 키와 구글 로그인 정보는 운영체제 키체인으로 암호화돼요. AI 기능을 쓸 때만 해당 텍스트가 Google Gemini로 전송돼요.</p>`;
  return '';
}
$('#v-settings').addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.set && el.type !== 'checkbox') { setPath(D.settings, el.dataset.set, el.dataset.num !== undefined ? (el.value === '' ? null : +el.value) : el.value.trim()); if (el.dataset.set.startsWith('ai.')) S.aiStat = null; save(); }
  const accEl = el.closest('[data-acc]');
  if (accEl && el.dataset.accF) { const a = D.settings.accounts.find((x) => x.id === accEl.dataset.acc); a[el.dataset.accF] = el.value; save(); S.cal.cache = {}; }
  const ci = el.closest('[data-cat-i]');
  if (ci && el.dataset.catName !== undefined) {
    const c = D.categories[+ci.dataset.catI]; const old = c.name; const nn = el.value.trim();
    if (!nn || D.categories.some((x, i) => x.name === nn && i !== +ci.dataset.catI)) return;
    c.name = nn; D.tasks.forEach((t) => { if (t.category === old) t.category = nn; }); D.routines.forEach((r) => { if (r.category === old) r.category = nn; }); save();
  }
});
$('#v-settings').addEventListener('change', (e) => {
  const el = e.target;
  if (el.type === 'checkbox' && el.dataset.set) { setPath(D.settings, el.dataset.set, el.checked); save(); }
  if (el.id === 'aiOn') { D.settings.ai.provider = el.checked ? 'gemini' : 'rules'; save(); }
  if (el.tagName === 'SELECT' && el.dataset.set) { setPath(D.settings, el.dataset.set, el.dataset.num !== undefined ? (el.value === '' ? null : +el.value) : el.value); save(); }
  if (el.dataset.cal !== undefined) {
    const a = D.settings.accounts.find((x) => x.id === el.closest('[data-cals]').dataset.cals);
    a.calendarIds = $$(`[data-cals="${a.id}"] input:checked`).map((x) => { const c = S.calLists[a.id].find((y) => y.id === x.dataset.cal); return c?.primary ? 'primary' : x.dataset.cal; });
    save(); S.cal.cache = {};
  }
  if (el.dataset.accF === 'writeCalendarId') { const a = D.settings.accounts.find((x) => x.id === el.closest('[data-acc]').dataset.acc); a.writeCalendarId = el.value; save(); }
});
$('#v-settings').addEventListener('click', async (e) => {
  const tb = e.target.closest('[data-stab]'); if (tb) { S.stab = tb.dataset.stab; return renderSettings(); }
  const o = e.target.closest('[data-open]'); if (o) return api.open(o.dataset.open);
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); setTimeout(() => $('#' + g.dataset.anchor)?.scrollIntoView({ behavior: 'smooth' }), 50); return; }
  const th = e.target.closest('[data-th]'); if (th) { D.settings.theme = th.dataset.th; save(); applyTheme(); return renderSettings(); }
  const cc = e.target.closest('[data-cat-color]'); if (cc) { D.categories[+cc.closest('[data-cat-i]').dataset.catI].color = cc.dataset.catColor; save(); return renderSettings(); }
  const ac = e.target.closest('[data-acc-color]'); if (ac) { D.settings.accounts.find((x) => x.id === ac.closest('[data-acc]').dataset.acc).color = ac.dataset.accColor; save(); return renderSettings(); }
  const b = e.target.closest('[data-s]'); if (!b) return;
  const accId = b.closest('[data-acc]')?.dataset.acc;
  switch (b.dataset.s) {
    case 'peek': { const i = $('#gk'); i.type = i.type === 'password' ? 'text' : 'password'; break; }
    case 'testai': {
      b.disabled = true; b.innerHTML = '<span class="spin"></span>확인 중';
      const r = await api.testAI({ ...D.settings.ai, provider: 'gemini' });
      S.aiStat = r; if (r.models?.length) S.models = r.models;
      if (r.ok) { D.settings.ai.provider = 'gemini'; D.settings.ai.geminiModel = r.model; }
      save(); S.stabKeep = true; renderSettings(); break;
    }
    case 'connect': case 'reconnect': {
      if (!D.settings.google.clientId) return toast('먼저 OAuth 클라이언트 ID를 입력해 주세요');
      await api.saveData(D);
      b.disabled = true; b.innerHTML = '<span class="spin"></span>브라우저에서 로그인하세요';
      try { D.settings.accounts = await api.gConnect(b.dataset.s === 'connect' ? $('#accLabel').value.trim() : '', accId); toast('구글 캘린더를 연결했어요'); S.cal.cache = {}; }
      catch (err) { toast('연결 실패 · ' + err.message, null, null, 8000); }
      renderSettings(); break;
    }
    case 'disc': if (await confirmBox('연결 해제', '이 구글 계정의 일정이 앱에서 더 이상 보이지 않아요. 구글 캘린더의 일정은 그대로 남아요.', '해제', true)) { D.settings.accounts = await api.gDisconnect(accId); S.cal.cache = {}; renderSettings(); } break;
    case 'loadcals': {
      b.disabled = true; b.innerHTML = '<span class="spin"></span>불러오는 중';
      try { (S.calLists ||= {})[accId] = await api.gCalendars(accId); } catch (err) { toast('불러오기 실패 · ' + err.message); }
      renderSettings(); break;
    }
    case 'testnoti': api.notify('오늘정리 알림 테스트', '알림이 잘 보이면 준비 완료예요.', 'settings'); break;
    case 'catadd': { const n = await ask('카테고리 추가', '이름'); if (n) { ensureCategory(n); save(); renderSettings(); } break; }
    case 'catdel': { const i = +b.closest('[data-cat-i]').dataset.catI; D.categories.splice(i, 1); save(); renderSettings(); break; }
    case 'reveal': api.revealData(); break;
    case 'updcheck': S.updManual = true; api.updCheck(); break;
    case 'updget': api.updDownload(); break;
    case 'updinstall': api.updInstall(); break;
    case 'changelog': changelogModal(); break;
    case 'backup': copy(await api.exportData(), '백업 데이터를 복사했어요. 메모장 등에 붙여넣어 보관하세요'); break;
  }
});

// =====================================================================
// 업데이트
// =====================================================================
const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };
S.upd = { status: 'idle' }; S.updShown = {};
const notesHtml = (t) => esc(t || '').replace(/\n/g, '<br>');
function updateModal(st) {
  const ready = st.status === 'ready', dl = st.status === 'downloading';
  const m = modal(`<h2>${ready ? '업데이트 준비 완료' : `새 버전 ${esc(st.version || '')}이 나왔어요`}</h2>
    <p class="muted" style="margin-bottom:12px">현재 ${esc(st.current)} → 새 버전 ${esc(st.version || '')}</p>
    ${st.notes ? `<div class="note" style="max-height:220px;overflow:auto;margin-bottom:12px">${notesHtml(st.notes)}</div>` : ''}
    ${dl ? `<div class="sum" style="padding:12px 14px;margin:0"><div class="bar"><i id="updBar" style="width:${st.percent || 0}%"></i></div><span class="msg" id="updPct" style="flex:none">${st.percent || 0}%</span></div>` : ''}
    ${ready ? '<p style="line-height:1.7">지금 다시 시작하면 바로 설치돼요. 나중에 앱을 끌 때 설치되게 해도 돼요. 데이터는 그대로 남아요.</p>' : ''}
    ${!st.canInstall && !ready ? '<p class="note">Mac은 다운로드 페이지에서 새 <b>dmg</b>(M1~M4는 arm64, 인텔은 x64)를 받아 열고, 앱을 응용 프로그램 폴더에 덮어쓰면 돼요. 할 일과 설정은 그대로 남아요.</p>' : ''}
    <div class="foot"><span class="sp"></span>
      ${ready ? '<button class="btn" data-u="later">다음에 끌 때 설치</button><button class="btn primary" data-u="install">지금 다시 시작</button>'
      : dl ? '<button class="btn" data-u="later">숨기기</button>'
      : `<button class="btn" data-u="later">나중에</button><button class="btn primary" data-u="get">${st.canInstall ? '지금 업데이트' : '다운로드 페이지 열기'}</button>`}
    </div>`);
  m.onclick = async (e) => {
    const b = e.target.closest('[data-u]'); if (!b) return;
    if (b.dataset.u === 'later') return closeModal();
    if (b.dataset.u === 'install') return api.updInstall();
    if (b.dataset.u === 'get') { if (!st.canInstall) { closeModal(); } await api.updDownload(); }
  };
}
function onUpdateState(st) {
  const prev = S.upd.status;
  S.upd = st;
  const open = $('.modal-bg');
  if (st.status === 'downloading') { const bar = $('#updBar'); if (bar) { bar.style.width = st.percent + '%'; $('#updPct').textContent = st.percent + '%'; } else if (!open) updateModal(st); }
  if ((st.status === 'available' || st.status === 'ready') && !S.updShown[st.status + st.version] && (!open || $('#updBar') || $('[data-u]'))) { S.updShown[st.status + st.version] = 1; updateModal(st); }
  if (S.updManual && prev === 'checking') {
    if (st.status === 'latest') toast(`최신 버전(${st.current})을 쓰고 있어요`);
    if (st.status === 'none') toast('업데이트 정보를 찾지 못했어요. 배포처(GitHub 릴리스)를 확인해 주세요.', null, null, 7000);
    if (st.status === 'error') toast(st.error, null, null, 7000);
    S.updManual = false;
  }
  if (S.view === 'settings') { const c = $('#updCard'); if (c) c.outerHTML = updCard(); }
}
api.on('update-state', onUpdateState);
function updStatusText(st) {
  return ({ dev: '개발 모드에서는 업데이트를 확인하지 않아요.', checking: '확인하는 중…', latest: '최신 버전이에요.', none: '업데이트 정보를 찾지 못했어요. 배포처를 확인해 주세요.', available: `새 버전 ${st.version}이 있어요.`, downloading: `받는 중… ${st.percent || 0}%`, ready: `${st.version} 설치 준비 완료. 다시 시작하면 설치돼요.`, error: st.error || '확인하지 못했어요.' })[st.status] || '아직 확인하지 않았어요.';
}
function updCard() {
  const st = S.upd;
  const btn = st.status === 'available' ? `<button class="btn primary" data-s="updget">${st.canInstall ? '지금 업데이트' : '다운로드 페이지 열기'}</button>` : st.status === 'ready' ? '<button class="btn primary" data-s="updinstall">다시 시작해서 설치</button>' : `<button class="btn primary" data-s="updcheck" ${st.status === 'checking' || st.status === 'downloading' ? 'disabled' : ''}>${st.status === 'checking' ? '<span class="spin"></span>확인 중' : '업데이트 확인'}</button>`;
  const color = st.status === 'error' ? 'err' : st.status === 'available' || st.status === 'ready' ? 'ok' : '';
  return `<div id="updCard">${sgroup('',
      srow(`현재 버전 <span class="badge green">${esc(st.current || S.version || '')}</span>`, `<span class="${color}">${esc(updStatusText(st))}</span>${st.checkedAt ? ` · 마지막 확인 ${new Date(st.checkedAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : ''}`, btn)
    + srow('자동으로 확인', '앱을 켤 때와 6시간마다 새 버전을 확인해요.', sw('sUpd', D.settings.autoUpdate !== false, 'data-set="autoUpdate"'))
    + srow('변경 내역', '버전별로 바뀐 점을 봐요.', '<button class="btn" data-s="changelog">보기</button>'))}
    <p class="snote">Windows는 앱 안에서 받아 설치까지 해요. Mac은 다운로드 페이지에서 새 dmg를 받아 응용 프로그램 폴더에 덮어쓰면 돼요. 데이터는 그대로 남아요.</p></div>`;
}
function changelogModal(fromVer) {
  const list = (window.CHANGELOG || []).filter((e) => !fromVer || cmpVer(e.version, fromVer) > 0);
  const m = modal(`<h2>${fromVer ? `${esc(S.version)}(으)로 업데이트됐어요` : '변경 내역'}</h2>
    ${fromVer ? '<p class="muted" style="margin:-8px 0 14px">이번 버전에서 새로워진 점이에요.</p>' : ''}
    <div style="max-height:56vh;overflow:auto;display:flex;flex-direction:column;gap:16px">${list.map((e) => `<div><div class="row" style="margin-bottom:6px"><span class="badge green">${esc(e.version)}</span><span class="muted small">${esc(e.date || '')}</span></div><ul style="margin:0;padding-left:20px;line-height:1.75">${e.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('') || '<p class="muted">변경 내역이 없어요.</p>'}</div>
    <div class="foot"><span class="sp"></span><button class="btn primary" data-x>확인</button></div>`);
  m.querySelector('[data-x]').onclick = closeModal;
}

// =====================================================================
// 사용법
// =====================================================================
function renderHelp() {
  $('#v-help').innerHTML = `<div class="top"><h1>사용법</h1></div><div class="scroll"><div class="help">${window.HELP_HTML || ''}</div></div>`;
}
$('#v-help').addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); api.open(o.dataset.open); }
  const t = e.target.closest('[data-jump]'); if (t) { e.preventDefault(); $('#' + t.dataset.jump)?.scrollIntoView({ behavior: 'smooth' }); }
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); }
});

// ---------- 테마 ----------
const mq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() { const t = D.settings.theme; document.documentElement.dataset.theme = t === 'system' ? (mq.matches ? 'dark' : 'light') : t; }
mq.addEventListener('change', () => D && applyTheme());

// ---------- 날짜 변경 감시 ----------
setInterval(() => {
  if (!D) return;
  const k = today();
  if (k !== S.lastToday) {
    if (S.date === S.lastToday) S.date = k;
    S.lastToday = k;
    const n = carryOver();
    materializeFor(k);
    save(); refreshCounts();
    if (S.view === 'today') renderToday();
    if (n) toast(`어제 못 끝낸 일 ${n}개를 오늘로 옮겼어요`);
  }
  if (S.view === 'calendar' && S.cal.mode !== 'month') { const nl = $('.now-line'); if (nl) { const n = new Date(); nl.style.top = (n.getHours() * 60 + n.getMinutes()) / 60 * 48 + 'px'; } }
}, 30000);

// ---------- 키보드 단축키 ----------
document.addEventListener('keydown', (e) => {
  const mod = e.metaKey || e.ctrlKey;
  if (!mod) return;
  const map = { 1: 'today', 2: 'calendar', 3: 'meeting', 4: 'history', 5: 'pomodoro' };
  if (map[e.key]) { e.preventDefault(); go(map[e.key]); }
  if (e.key === 'n' && S.view === 'today') { e.preventDefault(); $('#addIn')?.focus(); }
  if (e.key === ',') { e.preventDefault(); go('settings'); }
});

// ---------- 시작 ----------
(async () => {
  if (api.platform === 'darwin') document.body.classList.add('mac');
  D = await api.getData();
  D.focusLog ||= [];
  applyTheme();
  S.pomo.left = modeSec('work');
  const n = carryOver();
  materializeFor(today());
  save();
  refreshCounts();
  renderToday();
  if (n) toast(`지난 날 못 끝낸 일 ${n}개를 오늘로 옮겼어요`);
  // 업데이트 직후 첫 실행이면 새로워진 점을 보여준다
  S.version = await api.version();
  S.upd = await api.updState();
  const prevVer = D.lastVersion;
  if (prevVer && cmpVer(S.version, prevVer) > 0) setTimeout(() => changelogModal(prevVer), 600);
  if (D.lastVersion !== S.version) { D.lastVersion = S.version; save(); }
  if (!D.settings.ai.geminiKey && !D.seenWelcome) {
    D.seenWelcome = true; save();
    setTimeout(() => toast('설정에서 무료 Gemini API 키를 연결하면 AI 분류가 켜져요', '설정 열기', () => go('settings'), 9000), 800);
  }
})();
}
