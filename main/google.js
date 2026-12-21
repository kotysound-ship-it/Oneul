// 구글 캘린더 연동: 데스크톱 OAuth(루프백 + PKCE), 토큰 갱신, 캘린더/일정 조회·추가·수정·삭제.
// 각 사용자가 자기 Google Cloud 프로젝트의 "데스크톱 앱" OAuth 클라이언트 ID 를 넣어 쓴다(사용법 탭 참고).
const http = require('http');
const crypto = require('crypto');
const { shell } = require('electron');

const SCOPES = ['openid', 'email', 'https://www.googleapis.com/auth/calendar.readonly', 'https://www.googleapis.com/auth/calendar.events'];
const API = 'https://www.googleapis.com/calendar/v3';
const b64url = (b) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function connect(clientId, clientSecret) {
  return new Promise((resolve, reject) => {
    const verifier = b64url(crypto.randomBytes(48));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
    const state = b64url(crypto.randomBytes(16));
    let redirect = '';
    const server = http.createServer(async (req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname !== '/') { res.writeHead(404); return res.end(); }
      const page = (msg) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(`<!doctype html><meta charset=utf-8><body style="font-family:Pretendard,system-ui,sans-serif;display:grid;place-items:center;height:90vh;color:#272A30"><div style="text-align:center"><h2>${msg}</h2><p>이 창을 닫고 오늘정리 앱으로 돌아가세요.</p></div>`); };
      if (u.searchParams.get('state') !== state) { page('요청이 올바르지 않아요'); return; }
      const code = u.searchParams.get('code');
      if (!code) { page('연결이 취소되었어요'); server.close(); return reject(new Error(u.searchParams.get('error') || '취소됨')); }
      try {
        const r = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret || '', redirect_uri: redirect, grant_type: 'authorization_code', code_verifier: verifier })
        });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error_description || j.error || '토큰 발급 실패');
        let email = '';
        try { email = JSON.parse(Buffer.from(j.id_token.split('.')[1], 'base64').toString()).email || ''; } catch (e) {}
        page('구글 캘린더 연결 완료');
        server.close();
        resolve({ email, tokens: { access_token: j.access_token, refresh_token: j.refresh_token, expiry: Date.now() + (j.expires_in - 60) * 1000 } });
      } catch (e) { page('연결 실패: ' + e.message); server.close(); reject(e); }
    });
    server.listen(0, '127.0.0.1', () => {
      redirect = `http://127.0.0.1:${server.address().port}`;
      const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: clientId, redirect_uri: redirect, response_type: 'code', scope: SCOPES.join(' '), code_challenge: challenge, code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent select_account', state });
      shell.openExternal(url);
    });
    setTimeout(() => { try { server.close(); } catch (e) {} reject(new Error('5분 안에 로그인이 끝나지 않았어요')); }, 5 * 60 * 1000);
  });
}

async function token(acc, cfg, onUpdate) {
  const t = acc.tokens;
  if (!t) throw new Error(`${acc.label || acc.email}: 다시 연결해 주세요`);
  if (t.access_token && t.expiry > Date.now()) return t.access_token;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.clientSecret || '', refresh_token: t.refresh_token, grant_type: 'refresh_token' })
  });
  const j = await r.json();
  if (!r.ok) { if (j.error === 'invalid_grant') { acc.tokens = null; onUpdate(); } throw new Error(`${acc.label || acc.email}: ${j.error === 'invalid_grant' ? '연결이 만료됐어요. 설정에서 다시 연결해 주세요' : j.error_description || j.error}`); }
  acc.tokens = { ...t, access_token: j.access_token, expiry: Date.now() + (j.expires_in - 60) * 1000 };
  onUpdate();
  return acc.tokens.access_token;
}

async function api(acc, cfg, onUpdate, path, opts = {}) {
  const at = await token(acc, cfg, onUpdate);
  const r = await fetch(API + path, { ...opts, headers: { Authorization: `Bearer ${at}`, 'Content-Type': 'application/json', ...(opts.headers || {}) }, signal: AbortSignal.timeout(30000) });
  if (r.status === 204) return {};
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error?.message || `구글 캘린더 오류 ${r.status}`);
  return j;
}

async function calendars(acc, cfg, onUpdate) {
  const j = await api(acc, cfg, onUpdate, '/users/me/calendarList?maxResults=250');
  return (j.items || []).map((c) => ({ id: c.id, name: c.summaryOverride || c.summary, color: c.backgroundColor, primary: !!c.primary, writable: ['owner', 'writer'].includes(c.accessRole) }));
}

async function listEvents(acc, cfg, onUpdate, timeMin, timeMax) {
  const ids = acc.calendarIds?.length ? acc.calendarIds : ['primary'];
  const out = [];
  for (const cid of ids) {
    let pageToken = '';
    do {
      const q = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
      if (pageToken) q.set('pageToken', pageToken);
      const j = await api(acc, cfg, onUpdate, `/calendars/${encodeURIComponent(cid)}/events?${q}`);
      for (const e of j.items || []) {
        if (e.status === 'cancelled') continue;
        const allDay = !!e.start?.date;
        out.push({
          id: `g:${acc.id}:${e.id}`, googleId: e.id, accountId: acc.id, calendarId: cid, title: e.summary || '(제목 없음)', location: e.location || '', desc: e.description || '', allDay,
          start: allDay ? e.start.date : e.start.dateTime, end: allDay ? e.end.date : e.end.dateTime, link: e.htmlLink, meet: e.hangoutLink || '',
          remindMin: e.reminders?.overrides?.find((o) => o.method === 'popup')?.minutes ?? null, source: 'google'
        });
      }
      pageToken = j.nextPageToken || '';
    } while (pageToken);
  }
  return out;
}

function toGoogle(ev) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const body = { summary: ev.title, location: ev.location || undefined, description: ev.desc || undefined };
  if (ev.allDay) { body.start = { date: ev.start.slice(0, 10) }; body.end = { date: ev.end.slice(0, 10) }; }
  else { body.start = { dateTime: new Date(ev.start).toISOString(), timeZone: tz }; body.end = { dateTime: new Date(ev.end).toISOString(), timeZone: tz }; }
  body.reminders = ev.remindMin == null || ev.remindMin === '' ? { useDefault: true } : { useDefault: false, overrides: [{ method: 'popup', minutes: Number(ev.remindMin) }] };
  return body;
}

const insert = (acc, cfg, up, cid, ev) => api(acc, cfg, up, `/calendars/${encodeURIComponent(cid || 'primary')}/events`, { method: 'POST', body: JSON.stringify(toGoogle(ev)) });
const update = (acc, cfg, up, cid, gid, ev) => api(acc, cfg, up, `/calendars/${encodeURIComponent(cid || 'primary')}/events/${encodeURIComponent(gid)}`, { method: 'PATCH', body: JSON.stringify(toGoogle(ev)) });
const remove = (acc, cfg, up, cid, gid) => api(acc, cfg, up, `/calendars/${encodeURIComponent(cid || 'primary')}/events/${encodeURIComponent(gid)}`, { method: 'DELETE' });

module.exports = { connect, calendars, listEvents, insert, update, remove };
