// 앱 업데이트: GitHub Releases(kotysound-ship-it/Oneul)에서 새 버전을 확인한다.
// - Windows: 받기 → 설치(재시작)까지 앱 안에서 자동으로 한다.
// - Mac: Apple 개발자 서명이 없으면 자동 설치가 막혀 있어서, 새 dmg 다운로드 페이지를 열어 준다.
const { app, shell } = require('electron');

const RELEASES = 'https://github.com/kotysound-ship-it/Oneul/releases/latest';
const CAN_INSTALL = process.platform === 'win32'; // Mac 은 서명 인증서가 생기면 true 로 바꾸면 된다
let updater = null;
let send = () => {};
let beforeInstall = () => {};
let state = { status: 'idle', current: app.getVersion(), canInstall: CAN_INSTALL, checkedAt: 0 };

const set = (patch) => { state = { ...state, ...patch }; send(state); };
const notesText = (n) => {
  if (!n) return '';
  const raw = Array.isArray(n) ? n.map((x) => x.note).join('\n') : String(n);
  return raw.replace(/<\/(p|li|h\d)>/g, '\n').replace(/<li>/g, '• ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
};
const NO_RELEASE = /404|Cannot find latest|No published versions|Unable to find latest version|HttpError: 404/i;
const friendly = (e) => {
  const m = String(e?.message || e);
  if (/404|Cannot find latest|No published versions|HttpError: 404/i.test(m)) return '아직 올라온 업데이트가 없어요.';
  if (/net::|ENOTFOUND|ETIMEDOUT|ECONNRESET|network/i.test(m)) return '인터넷 연결을 확인해 주세요.';
  if (/signature|code sign/i.test(m)) return '설치 파일 서명 확인에 실패했어요. 다운로드 페이지에서 직접 받아 주세요.';
  return '업데이트 확인 중 문제가 생겼어요: ' + m.split('\n')[0].slice(0, 120);
};

function init(opts) {
  send = opts.send;
  beforeInstall = opts.beforeInstall;
  if (!app.isPackaged) { set({ status: 'dev' }); return; }
  ({ autoUpdater: updater } = require('electron-updater'));
  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = CAN_INSTALL;
  updater.on('checking-for-update', () => set({ status: 'checking', error: '' }));
  updater.on('update-available', (i) => set({ status: 'available', version: i.version, notes: notesText(i.releaseNotes), date: i.releaseDate, checkedAt: Date.now() }));
  updater.on('update-not-available', () => set({ status: 'latest', checkedAt: Date.now() }));
  updater.on('download-progress', (p) => set({ status: 'downloading', percent: Math.round(p.percent || 0) }));
  updater.on('update-downloaded', (i) => set({ status: 'ready', version: i.version, notes: notesText(i.releaseNotes) || state.notes }));
  // 릴리스를 못 찾으면(없거나 비공개 저장소) 빨간 오류 대신 '정보를 찾지 못했어요'로 알린다
  const onErr = (e) => NO_RELEASE.test(String(e?.message || e)) ? set({ status: 'none', checkedAt: Date.now() }) : set({ status: 'error', error: friendly(e), checkedAt: Date.now() });
  updater.on('error', onErr);
}

async function check() {
  if (!updater) { set({ status: 'dev' }); return state; }
  if (['checking', 'downloading'].includes(state.status)) return state;
  try { await updater.checkForUpdates(); } catch (e) { if (NO_RELEASE.test(String(e?.message || e))) set({ status: 'none', checkedAt: Date.now() }); else set({ status: 'error', error: friendly(e), checkedAt: Date.now() }); }
  return state;
}

async function download() {
  if (!CAN_INSTALL || !updater) { shell.openExternal(RELEASES); return state; }
  set({ status: 'downloading', percent: 0 });
  try { await updater.downloadUpdate(); } catch (e) { set({ status: 'error', error: friendly(e) }); }
  return state;
}

function install() {
  if (!updater || state.status !== 'ready') return;
  beforeInstall();
  setImmediate(() => updater.quitAndInstall(false, true));
}

module.exports = { init, check, download, install, getState: () => state, RELEASES };
