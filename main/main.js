// Electron 메인 프로세스: 창, 트레이, 데이터 저장, AI·구글 캘린더 중계, 알림 스케줄러.
const { app, BrowserWindow, ipcMain, Notification, shell, Tray, Menu, nativeImage, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const store = require('./store');
const ai = require('./ai');
const g = require('./google');
const upd = require('./updater');

// 데이터 폴더·실행 파일은 영문(Oneul), 사용자에게 보이는 이름은 '오늘정리'
app.setName('Oneul');
// 개발·테스트용: 별도 데이터 폴더와 화면 캡처
if (process.env.DAYLOG_USERDATA) app.setPath('userData', process.env.DAYLOG_USERDATA);
if (process.platform === 'win32') app.setAppUserModelId('com.oneul.planner');

let win = null, tray = null, quitting = false;
const ICON = path.join(__dirname, '..', 'src', 'assets', 'icon.png');

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => show());

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 840, minWidth: 980, minHeight: 640,
    title: '오늘정리',
    icon: ICON,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#191B1F' : '#F8F9FB',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 18, y: 18 },
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  win.loadFile(path.join(__dirname, '..', 'src', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
  // 개발·테스트용: 모든 화면의 ? 아이콘에 실제로 마우스를 올려 설명이 뜨는지 검사
  if (process.env.DAYLOG_TIPTEST) {
    win.webContents.on('did-finish-load', async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const views = ['today', 'calendar', 'meeting', 'history', 'pomodoro', 'settings', 'help'];
      const fails = []; let total = 0;
      await wait(800);
      const tabs = ['general', 'ai', 'calendar', 'notify', 'category', 'update', 'data'];
      const plan = views.flatMap((v) => v === 'settings' && tabs.length ? tabs.map((t) => [v, t]) : [[v, null]]);
      for (const [v, t] of plan) {
        await win.webContents.executeJavaScript(`document.querySelector('[data-view="${v}"]').click(); ${t ? `document.querySelector('[data-stab="${t}"]')?.click();` : ''} document.querySelector('#repToggle') && !document.querySelector('#repToggle').checked && document.querySelector('#repToggle').click();`);
        await wait(500);
        const n = await win.webContents.executeJavaScript(`document.querySelectorAll('.view.on .q').length`);
        for (let i = 0; i < n; i++) {
          const r = await win.webContents.executeJavaScript(`(()=>{const q=document.querySelectorAll('.view.on .q')[${i}]; q.scrollIntoView({block:'center'}); const b=q.getBoundingClientRect(); return {x:Math.round(b.left+b.width/2), y:Math.round(b.top+b.height/2), tip:q.dataset.tip||'', vis:b.width>0}})()`);
          if (!r.vis) continue;
          total++;
          win.webContents.sendInputEvent({ type: 'mouseMove', x: 5, y: 300 });
          await wait(60);
          win.webContents.sendInputEvent({ type: 'mouseMove', x: r.x, y: r.y });
          await wait(160);
          const ok = await win.webContents.executeJavaScript(`document.querySelector('#tip').classList.contains('on') && document.querySelector('#tip').textContent.length > 5`);
          if (!ok || !r.tip) fails.push(`${v}${t ? '/' + t : ''} #${i}: ${r.tip.slice(0, 30) || '(설명 없음)'}`);
        }
      }
      console.log(JSON.stringify({ total, fails }));
      quitting = true; app.quit();
    });
  }
  if (process.env.DAYLOG_SHOT) {
    win.webContents.on('did-finish-load', async () => {
      const views = (process.env.DAYLOG_VIEWS || 'today').split(',');
      if (process.env.DAYLOG_SIZE) { const [w, h] = process.env.DAYLOG_SIZE.split('x').map(Number); win.setMinimumSize(400, 300); win.setSize(w, h); }
      let i = 0;
      for (const v of views) {
        const [name, js] = v.split(':');
        await win.webContents.executeJavaScript(`document.querySelector('.modal-bg')?.remove(); document.querySelector('[data-view="${name}"]')?.click(); ${js ? decodeURIComponent(js) : ''}`).catch((e) => console.error(e));
        await new Promise((r) => setTimeout(r, 1200));
        const img = await win.webContents.capturePage();
        fs.writeFileSync(path.join(process.env.DAYLOG_SHOT, `${String(i++).padStart(2, '0')}-${name}.png`), img.toPNG());
      }
      quitting = true; app.quit();
    });
  }
  win.on('close', (e) => {
    if (!quitting && store.load().settings.runInBackground) { e.preventDefault(); win.hide(); }
  });
}

function show(view) {
  if (!win) createWindow();
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
  if (view) win.webContents.send('navigate', view);
}

function createTray() {
  try {
    const img = nativeImage.createFromPath(path.join(__dirname, '..', 'src', 'assets', 'tray.png'));
    if (process.platform === 'darwin') img.setTemplateImage(true);
    tray = new Tray(img);
    tray.setToolTip('오늘정리');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: '열기', click: () => show() },
      { label: '오늘 할 일', click: () => show('today') },
      { label: '캘린더', click: () => show('calendar') },
      { type: 'separator' },
      { label: '종료', click: () => { quitting = true; app.quit(); } }
    ]));
    tray.on('click', () => show());
  } catch (e) { console.error('tray', e); }
}

// ---------- 데이터 ----------
const stripTokens = (d) => {
  const c = JSON.parse(JSON.stringify(d));
  c.settings.accounts = c.settings.accounts.map(({ tokens, ...a }) => ({ ...a, connected: !!tokens }));
  return c;
};
const persist = () => store.save(store.load());

ipcMain.handle('data:get', () => stripTokens(store.load()));
ipcMain.handle('data:save', (_e, next) => {
  const cur = store.load();
  // 토큰은 메인에만 두고, 화면에서 넘어온 계정 목록에 다시 붙인다.
  next.settings.accounts = (next.settings.accounts || []).map((a) => {
    const { connected, ...rest } = a;
    return { ...rest, tokens: cur.settings.accounts.find((x) => x.id === a.id)?.tokens || null };
  });
  store.save(next);
  return true;
});
ipcMain.handle('data:path', () => store.FILE());
ipcMain.handle('data:reveal', () => shell.showItemInFolder(store.FILE()));
ipcMain.handle('data:export', () => JSON.stringify(stripTokens(store.load()), null, 1));

// ---------- AI ----------
ai.setModelListener((m) => { store.load().settings.ai.geminiModel = m; persist(); win?.webContents.send('ai-model', m); });
ipcMain.handle('ai:classify', (_e, items, context) => { const d = store.load(); return ai.classify(d.settings.ai, items, d.categories, context); });
ipcMain.handle('ai:polish', (_e, text) => ai.polishReport(store.load().settings.ai, text));
ipcMain.handle('ai:meeting', (_e, m) => ai.meeting(store.load().settings.ai, m));
ipcMain.handle('ai:test', (_e, cfg) => ai.test(cfg));
ipcMain.handle('ai:enabled', () => ai.useAI(store.load().settings.ai));

// ---------- 구글 캘린더 ----------
const gcfg = () => store.load().settings.google;
const acc = (id) => { const a = store.load().settings.accounts.find((x) => x.id === id); if (!a) throw new Error('계정을 찾을 수 없어요'); return a; };

ipcMain.handle('g:connect', async (_e, label, existingId) => {
  const cfg = gcfg();
  if (!cfg.clientId) throw new Error('먼저 OAuth 클라이언트 ID 를 입력해 주세요');
  const r = await g.connect(cfg.clientId, cfg.clientSecret);
  const d = store.load();
  let a = d.settings.accounts.find((x) => x.id === existingId || (r.email && x.email === r.email));
  if (a) { a.tokens = r.tokens; a.email = r.email || a.email; if (label) a.label = label; }
  else { a = { id: 'a' + Date.now().toString(36), label: label || r.email, email: r.email, tokens: r.tokens, calendarIds: ['primary'], writeCalendarId: 'primary', color: d.settings.accounts.length ? 'orange' : 'green' }; d.settings.accounts.push(a); }
  persist();
  win?.webContents.send('accounts-changed', stripTokens(d).settings.accounts);
  return stripTokens(d).settings.accounts;
});
ipcMain.handle('g:disconnect', (_e, id) => {
  const d = store.load();
  d.settings.accounts = d.settings.accounts.filter((a) => a.id !== id);
  persist();
  return stripTokens(d).settings.accounts;
});
ipcMain.handle('g:calendars', (_e, id) => g.calendars(acc(id), gcfg(), persist));
ipcMain.handle('g:events', async (_e, timeMin, timeMax) => {
  const out = { events: [], errors: [] };
  for (const a of store.load().settings.accounts) {
    if (!a.tokens || a.hidden) continue;
    try { out.events.push(...(await g.listEvents(a, gcfg(), persist, timeMin, timeMax))); }
    catch (e) { out.errors.push(e.message); }
  }
  return out;
});
ipcMain.handle('g:insert', (_e, id, cid, ev) => g.insert(acc(id), gcfg(), persist, cid, ev));
ipcMain.handle('g:update', (_e, id, cid, gid, ev) => g.update(acc(id), gcfg(), persist, cid, gid, ev));
ipcMain.handle('g:remove', (_e, id, cid, gid) => g.remove(acc(id), gcfg(), persist, cid, gid));

// ---------- 알림 ----------
const FIRED = () => path.join(app.getPath('userData'), 'fired.json');
let fired = {};
try { fired = JSON.parse(fs.readFileSync(FIRED(), 'utf8')); } catch (e) {}
const saveFired = () => { const cut = Date.now() - 3 * 86400000; for (const k in fired) if (fired[k] < cut) delete fired[k]; fs.writeFile(FIRED(), JSON.stringify(fired), () => {}); };

function notify(title, body, view) {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, silent: !store.load().settings.notify.sound, icon: process.platform === 'win32' ? ICON : undefined });
  n.on('click', () => show(view));
  n.show();
}
ipcMain.handle('notify', (_e, title, body, view) => notify(title, body, view));
ipcMain.handle('open', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });

// ---------- 업데이트 ----------
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('upd:state', () => upd.getState());
ipcMain.handle('upd:check', () => upd.check());
ipcMain.handle('upd:download', () => upd.download());
ipcMain.handle('upd:install', () => upd.install());

let gCache = { at: 0, events: [] };
async function refreshGoogle() {
  const now = new Date(), end = new Date(Date.now() + 36 * 3600000);
  const list = [];
  for (const a of store.load().settings.accounts) {
    if (!a.tokens) continue;
    try { list.push(...(await g.listEvents(a, gcfg(), persist, now.toISOString(), end.toISOString()))); } catch (e) {}
  }
  gCache = { at: Date.now(), events: list };
}

function tick() {
  const d = store.load();
  const now = Date.now();
  const due = (key, at, title, body, view) => {
    if (fired[key] || at > now || now - at > 10 * 60000) return;
    fired[key] = now; saveFired();
    notify(title, body, view);
  };
  for (const t of d.tasks) {
    if (!t.remindAt || t.done) continue;
    const at = new Date(t.remindAt).getTime();
    due(`t:${t.id}:${t.remindAt}`, at, '할 일 알림', t.title + (t.category ? ` · ${t.category}` : ''), 'today');
  }
  const evs = [...d.events.filter((e) => !e.googleId), ...gCache.events];
  for (const e of evs) {
    if (e.allDay) continue;
    const min = e.remindMin ?? d.settings.notify.eventMin;
    if (min == null || min === '' || min < 0) continue;
    const start = new Date(e.start).getTime();
    const at = start - min * 60000;
    const when = new Date(start).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    due(`e:${e.id}:${e.start}:${min}`, at, min ? `${min}분 뒤 일정` : '일정 시작', `${when} ${e.title}${e.location ? ' · ' + e.location : ''}`, 'calendar');
  }
  if (now - gCache.at > 5 * 60000) refreshGoogle();
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  if (process.platform === 'darwin' && app.dock) app.dock.setIcon(ICON);
  setInterval(tick, 20000);
  setTimeout(tick, 3000);
  upd.init({ send: (st) => win?.webContents.send('update-state', st), beforeInstall: () => { quitting = true; store.flush(); } });
  // 켜고 10초 뒤, 그리고 6시간마다 새 버전 확인 (설정에서 끌 수 있음)
  const autoCheck = () => { if (store.load().settings.autoUpdate !== false) upd.check(); };
  setTimeout(autoCheck, 10000);
  // 테스트용: 확인 → 받기 → 설치를 자동으로 진행하고 상태를 출력
  if (process.env.DAYLOG_UPDTEST) {
    let lastS = '';
    setTimeout(() => upd.check(), 1500);
    setInterval(() => {
      const st = upd.getState();
      const line = `${st.status} ${st.version || ''} ${st.percent ?? ''} ${st.error || ''}`;
      if (line !== lastS) { lastS = line; console.log('UPD', line); }
      if (st.status === 'available') upd.download();
      if (st.status === 'ready') upd.install();
      if (['error', 'none', 'latest'].includes(st.status)) { quitting = true; app.quit(); }
    }, 300);
  }
  setInterval(autoCheck, 6 * 3600000);
});
app.on('activate', () => show());
app.on('before-quit', () => { quitting = true; store.flush(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin' && !store.load().settings.runInBackground) app.quit(); });
