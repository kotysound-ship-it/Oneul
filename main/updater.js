// 앱 업데이트: GitHub Releases(kotysound-ship-it/Oneul)에서 새 버전을 확인하고 앱 안에서 설치한다.
// - Windows: electron-updater(NSIS)로 받기 → 다시 시작하며 설치.
// - Mac: Apple 개발자 서명이 없으면 기본 설치기(Squirrel)가 막혀 있어서, 직접 설치한다.
//   새 버전 zip 받기 → SHA-512 확인 → 압축 풀기 → 앱이 꺼진 뒤 작은 스크립트가 앱 폴더를 바꾸고 다시 연다.
const { app, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');

const OWNER = 'kotysound-ship-it', REPO = 'Oneul';
const RELEASES = `https://github.com/${OWNER}/${REPO}/releases/latest`;
const IS_MAC = process.platform === 'darwin';
// 테스트용: ONEUL_UPDATE_URL 을 주면 그 주소(latest-mac.yml·zip 이 있는 폴더)에서 받는다
const TEST_URL = process.env.ONEUL_UPDATE_URL || '';

let updater = null;
let send = () => {};
let beforeInstall = () => {};
let info = null; // 마지막으로 찾은 새 버전 정보
let macReady = null; // { appPath, newApp }
let state = { status: 'idle', current: app.getVersion(), canInstall: true, checkedAt: 0 };

const set = (patch) => { state = { ...state, ...patch }; send(state); };
const notesText = (n) => {
  if (!n) return '';
  const raw = Array.isArray(n) ? n.map((x) => x.note).join('\n') : String(n);
  return raw.replace(/<\/(p|li|h\d)>/g, '\n').replace(/<li>/g, '• ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
};
const NO_RELEASE = /404|Cannot find latest|No published versions|Unable to find latest version|HttpError: 404/i;
const friendly = (e) => {
  const m = String(e?.message || e);
  if (NO_RELEASE.test(m)) return '업데이트 파일을 찾지 못했어요.';
  if (/net::|ENOTFOUND|ETIMEDOUT|ECONNRESET|network|fetch failed/i.test(m)) return '인터넷 연결을 확인해 주세요.';
  if (/sha512|checksum/i.test(m)) return '받은 파일이 손상됐어요. 다시 시도해 주세요.';
  if (/EACCES|EPERM|permission/i.test(m)) return '앱 폴더에 쓸 권한이 없어요. 응용 프로그램 폴더에 있는 앱에서 다시 시도해 주세요.';
  return '업데이트 중 문제가 생겼어요: ' + m.split('\n')[0].slice(0, 120);
};

function init(opts) {
  send = opts.send;
  beforeInstall = opts.beforeInstall;
  if (!app.isPackaged) { set({ status: 'dev' }); return; }
  ({ autoUpdater: updater } = require('electron-updater'));
  if (TEST_URL) updater.setFeedURL({ provider: 'generic', url: TEST_URL });
  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = !IS_MAC;
  updater.on('checking-for-update', () => set({ status: 'checking', error: '' }));
  updater.on('update-available', (i) => { info = i; set({ status: 'available', version: i.version, notes: notesText(i.releaseNotes), date: i.releaseDate, checkedAt: Date.now() }); });
  updater.on('update-not-available', () => set({ status: 'latest', checkedAt: Date.now() }));
  if (!IS_MAC) {
    updater.on('download-progress', (p) => set({ status: 'downloading', percent: Math.round(p.percent || 0) }));
    updater.on('update-downloaded', (i) => set({ status: 'ready', version: i.version, notes: notesText(i.releaseNotes) || state.notes }));
  }
  // 릴리스를 못 찾으면(없거나 비공개 저장소) 빨간 오류 대신 '정보를 찾지 못했어요'로 알린다
  updater.on('error', (e) => {
    if (state.status === 'downloading' || state.status === 'installing') return;
    NO_RELEASE.test(String(e?.message || e)) ? set({ status: 'none', checkedAt: Date.now() }) : set({ status: 'error', error: friendly(e), checkedAt: Date.now() });
  });
}

async function check() {
  if (!updater) { set({ status: 'dev' }); return state; }
  if (['checking', 'downloading', 'ready', 'installing'].includes(state.status)) return state;
  try { await updater.checkForUpdates(); } catch (e) { if (NO_RELEASE.test(String(e?.message || e))) set({ status: 'none', checkedAt: Date.now() }); else set({ status: 'error', error: friendly(e), checkedAt: Date.now() }); }
  return state;
}

async function download() {
  if (!updater) { shell.openExternal(RELEASES); return state; }
  if (state.status === 'downloading') return state;
  set({ status: 'downloading', percent: 0, error: '' });
  try {
    if (IS_MAC) await macDownload();
    else await updater.downloadUpdate();
  } catch (e) { set({ status: 'error', error: friendly(e) }); }
  return state;
}

function install() {
  if (state.status !== 'ready') return;
  beforeInstall();
  if (IS_MAC) return macInstall();
  setImmediate(() => updater.quitAndInstall(false, true));
}

// ---------- Mac 직접 설치 ----------
const run = (cmd, args) => new Promise((res, rej) => execFile(cmd, args, (err, out, errOut) => (err ? rej(new Error(errOut || err.message)) : res(out))));

// 지금 실행 중인 .app 경로 (예: /Applications/Oneul.app)
function currentAppPath() {
  const exe = app.getPath('exe'); // …/Oneul.app/Contents/MacOS/Oneul
  const i = exe.indexOf('.app/');
  return i > 0 ? exe.slice(0, i + 4) : null;
}

async function macDownload() {
  if (!info) throw new Error('새 버전 정보가 없어요. 먼저 업데이트를 확인해 주세요.');
  const appPath = currentAppPath();
  if (!appPath) throw new Error('앱 위치를 찾지 못했어요.');
  if (appPath.startsWith('/Volumes/')) throw new Error('permission: 설치 디스크(dmg)에서 실행 중이에요');
  fs.accessSync(path.dirname(appPath), fs.constants.W_OK);

  const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
  const file = (info.files || []).find((f) => /\.zip$/.test(f.url) && f.url.includes(arch)) || (info.files || []).find((f) => /\.zip$/.test(f.url));
  if (!file) throw new Error('404 이 Mac 용 업데이트 파일이 없어요');
  const url = /^https?:/.test(file.url) ? file.url : TEST_URL ? `${TEST_URL.replace(/\/$/, '')}/${file.url}` : `https://github.com/${OWNER}/${REPO}/releases/download/v${info.version}/${encodeURIComponent(file.url)}`;

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oneul-update-'));
  const zip = path.join(dir, 'update.zip');
  const r = await fetch(url, { redirect: 'follow' });
  if (!r.ok) throw new Error(`${r.status} 다운로드 실패`);
  const total = Number(r.headers.get('content-length')) || file.size || 0;
  const hash = crypto.createHash('sha512');
  const out = fs.createWriteStream(zip);
  let got = 0, last = 0;
  for await (const chunk of r.body) {
    hash.update(chunk); out.write(chunk); got += chunk.length;
    const pct = total ? Math.min(99, Math.round((got / total) * 100)) : 0;
    if (pct !== last) { last = pct; set({ status: 'downloading', percent: pct }); }
  }
  await new Promise((res, rej) => out.end((e) => (e ? rej(e) : res())));
  if (file.sha512 && hash.digest('base64') !== file.sha512) throw new Error('sha512 불일치');

  const unpacked = path.join(dir, 'app');
  await run('/usr/bin/ditto', ['-x', '-k', zip, unpacked]);
  const newApp = fs.readdirSync(unpacked).find((n) => n.endsWith('.app'));
  if (!newApp) throw new Error('압축 파일 안에 앱이 없어요');
  await run('/usr/bin/xattr', ['-cr', path.join(unpacked, newApp)]).catch(() => {});
  fs.rmSync(zip, { force: true });
  macReady = { appPath, newApp: path.join(unpacked, newApp), dir };
  set({ status: 'ready', percent: 100, version: info.version, notes: notesText(info.releaseNotes) || state.notes });
}

function macInstall() {
  if (!macReady) return;
  const { appPath, newApp, dir } = macReady;
  const relaunch = process.env.ONEUL_UPDATE_NO_RELAUNCH ? '0' : '1';
  // 앱이 완전히 꺼질 때까지 기다린 뒤 바꾸고, 실패하면 원래 앱으로 되돌린다
  const script = `#!/bin/bash
PID="$1"; OLD="$2"; NEW="$3"; TMP="$4"; RELAUNCH="$5"
for i in $(seq 1 100); do kill -0 "$PID" 2>/dev/null || break; sleep 0.2; done
BAK="$TMP/previous.app"
if /bin/mv "$OLD" "$BAK" && /usr/bin/ditto "$NEW" "$OLD"; then
  /bin/rm -rf "$BAK"
else
  /bin/rm -rf "$OLD"; /bin/mv "$BAK" "$OLD"
fi
/usr/bin/xattr -cr "$OLD" 2>/dev/null
[ "$RELAUNCH" = "1" ] && /usr/bin/open "$OLD"
/bin/rm -rf "$TMP"
`;
  const sh = path.join(dir, 'install.sh');
  fs.writeFileSync(sh, script, { mode: 0o755 });
  const child = spawn('/bin/bash', [sh, String(process.pid), appPath, newApp, dir, relaunch], { detached: true, stdio: 'ignore' });
  child.unref();
  set({ status: 'installing' });
  setTimeout(() => app.quit(), 300);
}

module.exports = { init, check, download, install, getState: () => state, RELEASES };
