// 로컬 JSON 저장소. 사용자 데이터 폴더(userData)에 data.json 하나로 저장한다.
// 비밀값(API 키, OAuth 토큰)은 OS 키체인 기반 safeStorage 로 암호화해 둔다.
const fs = require('fs');
const path = require('path');
const { app, safeStorage } = require('electron');

const FILE = () => path.join(app.getPath('userData'), 'data.json');

const DEFAULT = () => ({
  version: 1,
  tasks: [],
  routines: [],
  skipped: {},
  events: [],
  meetings: [],
  categories: [
    { name: '기획', color: 'blue' },
    { name: '개발', color: 'purple' },
    { name: '회의', color: 'teal' },
    { name: '보고', color: 'orange' },
    { name: '거래처', color: 'green' },
    { name: '구매·발주', color: 'olive' },
    { name: '품질·R&D', color: 'cobalt' },
    { name: '마케팅', color: 'pink' },
    { name: '서류·행정', color: 'navy' },
    { name: '집안일', color: 'yellow' },
    { name: '개인', color: 'red' }
  ],
  settings: {
    name: '',
    team: '',
    ai: { provider: 'gemini', geminiKey: '', geminiModel: 'gemini-3.5-flash-lite' },
    google: { clientId: '', clientSecret: '' },
    accounts: [],
    pomodoro: { work: 25, short: 5, long: 15, every: 4 },
    notify: { eventMin: 10, sound: true },
    autoRoutine: true,
    autoUpdate: true,
    carryOver: true,
    runInBackground: true,
    theme: 'system'
  }
});

const SECRET_PATHS = [['settings', 'ai', 'geminiKey'], ['settings', 'google', 'clientSecret']];

function enc(v) {
  if (!v || typeof v !== 'string' || v.startsWith('enc:')) return v;
  try { if (safeStorage.isEncryptionAvailable()) return 'enc:' + safeStorage.encryptString(v).toString('base64'); } catch (e) {}
  return v;
}
function dec(v) {
  if (typeof v !== 'string' || !v.startsWith('enc:')) return v;
  try { return safeStorage.decryptString(Buffer.from(v.slice(4), 'base64')); } catch (e) { return ''; }
}
function walk(obj, p, fn) {
  let o = obj;
  for (let i = 0; i < p.length - 1; i++) { o = o?.[p[i]]; if (!o) return; }
  const k = p[p.length - 1];
  if (k in o) o[k] = fn(o[k]);
}

function merge(def, val) {
  if (Array.isArray(def) || typeof def !== 'object' || def === null) return val === undefined ? def : val;
  const out = { ...def };
  for (const k of Object.keys(val || {})) out[k] = k in def ? merge(def[k], val[k]) : val[k];
  return out;
}

let cache = null;

function load() {
  if (cache) return cache;
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(FILE(), 'utf8')); } catch (e) {}
  const data = merge(DEFAULT(), raw);
  for (const p of SECRET_PATHS) walk(data, p, dec);
  for (const a of data.settings.accounts) if (a.tokens) a.tokens = JSON.parse(dec(a.tokens) || 'null');
  cache = data;
  return cache;
}

let timer = null;
function save(data) {
  cache = data;
  clearTimeout(timer);
  timer = setTimeout(flush, 150);
}
function flush() {
  if (!cache) return;
  const out = JSON.parse(JSON.stringify(cache));
  for (const p of SECRET_PATHS) walk(out, p, enc);
  for (const a of out.settings.accounts) if (a.tokens) a.tokens = enc(JSON.stringify(a.tokens));
  const f = FILE();
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + '.tmp', JSON.stringify(out, null, 1));
  fs.renameSync(f + '.tmp', f);
}

module.exports = { load, save, flush, FILE };
