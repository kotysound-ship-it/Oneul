// 화면(renderer)에 노출하는 안전한 API. Node 기능은 직접 열지 않는다.
const { contextBridge, ipcRenderer } = require('electron');
const inv = (ch) => (...a) => ipcRenderer.invoke(ch, ...a);

contextBridge.exposeInMainWorld('api', {
  platform: process.platform,
  getData: inv('data:get'),
  saveData: inv('data:save'),
  dataPath: inv('data:path'),
  revealData: inv('data:reveal'),
  exportData: inv('data:export'),
  classify: inv('ai:classify'),
  polish: inv('ai:polish'),
  meeting: inv('ai:meeting'),
  testAI: inv('ai:test'),
  aiEnabled: inv('ai:enabled'),
  gConnect: inv('g:connect'),
  gDisconnect: inv('g:disconnect'),
  gCalendars: inv('g:calendars'),
  gEvents: inv('g:events'),
  gInsert: inv('g:insert'),
  gUpdate: inv('g:update'),
  gRemove: inv('g:remove'),
  notify: inv('notify'),
  open: inv('open'),
  version: inv('app:version'),
  updState: inv('upd:state'),
  updCheck: inv('upd:check'),
  updDownload: inv('upd:download'),
  updInstall: inv('upd:install'),
  on: (ch, fn) => { if (['navigate', 'accounts-changed', 'ai-model', 'update-state'].includes(ch)) ipcRenderer.on(ch, (_e, ...a) => fn(...a)); }
});
