// Gemini 호출 경로를 가짜 응답으로 점검한다 (네트워크 사용 안 함).
const test = require('node:test');
const assert = require('node:assert');
const ai = require('../main/ai.js');
const cfg = { provider: 'gemini', geminiKey: 'test-key', geminiModel: 'gemini-2.5-flash' };
const reply = (obj) => async (url, opts) => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: typeof obj === 'function' ? JSON.stringify(obj(url, opts)) : JSON.stringify(obj) }] } }] }) });

test('키가 없으면 규칙으로 분류', async () => {
  const r = await ai.classify({ provider: 'gemini', geminiKey: '' }, [{ id: '1', title: '화장실 청소' }], []);
  assert.equal(r[0].category, '집안일');
  assert.equal(r[0].source, 'rules');
});

test('Gemini 분류 응답 반영 + 요청 형식', async () => {
  let seen;
  global.fetch = reply((url, opts) => { seen = { url, opts }; return [{ id: '1', category: '기획', priority: 5, reason: '대표 보고' }]; });
  const r = await ai.classify(cfg, [{ id: '1', title: '신제품 기획안' }], [{ name: '기획' }]);
  assert.deepEqual([r[0].category, r[0].priority, r[0].source], ['기획', 5, 'ai']);
  assert.match(seen.url, /models\/gemini-2\.5-flash:generateContent$/);
  assert.equal(seen.opts.headers['x-goog-api-key'], 'test-key');
  assert.equal(JSON.parse(seen.opts.body).generationConfig.responseMimeType, 'application/json');
});

test('Gemini 오류면 규칙으로 대체하고 오류를 알려줌', async () => {
  global.fetch = async () => ({ ok: false, status: 429, json: async () => ({ error: { message: 'quota exceeded' } }) });
  const r = await ai.classify(cfg, [{ id: '1', title: '1월 발주' }], []);
  assert.equal(r[0].source, 'rules');
  assert.match(r[0].error, /한도/);
});

test('회의록 2단계(정리 → QA) 흐름', async () => {
  let n = 0;
  global.fetch = reply(() => (++n === 1
    ? { title: '원료 회의', summary: '단가 협상', report: '■ 회의 개요\n- 단가 1.2만원', decisions: ['샘플 1/8'], actions: [{ task: '서류 전달', owner: '박매니저', due: '금요일' }] }
    : { qa: [{ level: 'warn', item: '단맛 10% 줄이기가 빠졌어요' }], report: '■ 회의 개요\n- 단가 1.2만원\n- 단맛 10% 줄이기', actions: [{ task: '서류 전달', owner: '박매니저', due: '금요일' }], decisions: ['샘플 1/8'] }));
  const r = await ai.meeting(cfg, { date: '2026-12-21', place: 'A', attendees: '김', agenda: '단가', raw: '단가 1.2만원\n단맛 10% 줄이기' });
  assert.equal(n, 2);
  assert.equal(r.source, 'ai');
  assert.match(r.report, /단맛 10%/);
  assert.ok(r.qa.some((q) => q.item.includes('단맛')));
});

test('모델 순위: 정식판 → 높은 버전 → flash-lite', () => {
  const r = ai.rankModels(['gemini-2.5-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-flash-preview-05-20', 'gemini-3.5-pro', 'gemini-3.5-flash-image', 'text-embedding-004']);
  assert.deepEqual(r, ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-preview-05-20']);
});

test('종료된 모델이면 쓸 수 있는 모델로 자동 변경', async () => {
  const c = { ...cfg, geminiModel: 'gemini-2.5-flash' };
  let changed = null;
  ai.setModelListener((m) => (changed = m));
  global.fetch = async (url) => {
    if (url.includes('/models?')) return { ok: true, json: async () => ({ models: [{ name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] }] }) };
    if (url.includes('gemini-2.5-flash:')) return { ok: false, status: 404, json: async () => ({ error: { message: 'This model models/gemini-2.5-flash is no longer available to new users.' } }) };
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify([{ id: '1', category: '기획', priority: 4 }]) }] } }] }) };
  };
  const r = await ai.classify(c, [{ id: '1', title: '기획안' }], []);
  assert.equal(r[0].source, 'ai');
  assert.equal(changed, 'gemini-3.5-flash-lite');
  assert.equal(c.geminiModel, 'gemini-3.5-flash-lite');
});

test('연결 테스트가 모델을 골라 줌', async () => {
  global.fetch = async (url) => url.includes('/models?')
    ? { ok: true, json: async () => ({ models: [{ name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] }] }) }
    : { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }) };
  const r = await ai.test({ ...cfg, geminiModel: 'gemini-2.5-flash' });
  assert.ok(r.ok);
  assert.equal(r.model, 'gemini-3.5-flash-lite');
  assert.ok(r.changed);
});
