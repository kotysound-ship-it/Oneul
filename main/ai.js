// AI 호출: Google Gemini(무료 API 키) 또는 Ollama(내 컴퓨터에서 도는 무료 모델).
// 공급자가 'rules' 이거나 호출이 실패하면 규칙 기반 로직으로 되돌아간다.
const L = require('../src/logic.js');

async function callGemini(cfg, prompt) {
  const model = cfg.geminiModel || 'gemini-2.5-flash';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.geminiKey },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } }),
    signal: AbortSignal.timeout(60000)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error?.message || `Gemini 오류 ${r.status}`);
  return j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
}

async function callOllama(cfg, prompt) {
  const base = (cfg.ollamaUrl || 'http://127.0.0.1:11434').replace(/\/$/, '');
  const r = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: cfg.ollamaModel, stream: false, format: 'json', options: { temperature: 0.2 }, messages: [{ role: 'user', content: prompt }] }),
    signal: AbortSignal.timeout(180000)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Ollama 오류 ${r.status}`);
  return j.message?.content || '';
}

const useAI = (cfg) => !!cfg && ((cfg.provider === 'gemini' && !!cfg.geminiKey) || cfg.provider === 'ollama');

function parseJSON(s) {
  try { return JSON.parse(s); } catch (e) {}
  const m = String(s).match(/[\[{][\s\S]*[\]}]/);
  if (m) return JSON.parse(m[0]);
  throw new Error('AI 응답을 읽지 못했어요');
}

async function ask(cfg, prompt) {
  if (cfg.provider === 'gemini') {
    if (!cfg.geminiKey) throw new Error('Gemini API 키가 없어요');
    return parseJSON(await callGemini(cfg, prompt));
  }
  if (cfg.provider === 'ollama') return parseJSON(await callOllama(cfg, prompt));
  throw new Error('rules');
}

// 할 일 여러 개를 한 번에 분류·우선순위화
async function classify(cfg, items, categories, context) {
  const fallback = () => items.map((it) => ({ id: it.id, ...L.rulesClassify(it.title, categories), source: 'rules' }));
  if (!useAI(cfg)) return fallback();
  const names = categories.map((c) => c.name);
  const prompt = `너는 한국어 업무·생활 할 일 비서다. 각 할 일을 읽고 카테고리와 중요도를 정해라.
규칙:
- category: 가능하면 기존 목록 중 하나를 고른다: ${JSON.stringify(names)}. 정말 맞는 게 없으면 2~5글자 한국어 새 카테고리를 만든다(예: 기획, 집안일, 개발).
- priority: 1(낮음)~5(매우 높음). 마감/보고/외부 상대(거래처·상사·고객)가 기다리는 일, 다른 일의 선행 작업, '먼저/긴급/오늘' 표현은 높게. 혼자 하는 정리·아이디어는 낮게.
- reason: 판단 이유 한 줄(25자 이내).
${context ? '참고 맥락: ' + context + '\n' : ''}할 일 목록(JSON): ${JSON.stringify(items.map((i) => ({ id: i.id, title: i.title, note: i.note || '' })))}
출력은 JSON 배열만: [{"id":"...","category":"...","priority":3,"reason":"..."}]`;
  try {
    const out = await ask(cfg, prompt);
    const arr = Array.isArray(out) ? out : out.items || out.tasks || out.result || [];
    const map = new Map(arr.map((x) => [String(x.id), x]));
    return items.map((it) => {
      const x = map.get(String(it.id));
      if (!x || !x.category) return { id: it.id, ...L.rulesClassify(it.title, categories), source: 'rules' };
      const p = Math.max(1, Math.min(5, Math.round(Number(x.priority) || 3)));
      return { id: it.id, category: String(x.category).slice(0, 12), priority: p, reason: String(x.reason || '').slice(0, 60), source: 'ai' };
    });
  } catch (e) {
    return fallback().map((x) => ({ ...x, error: e.message }));
  }
}

async function polishReport(cfg, text) {
  if (!useAI(cfg)) return { text };
  const prompt = `다음 일일 업무 보고 메시지를 사내 메신저에 올리기 좋게 다듬어라. 사실·항목·숫자는 하나도 빼거나 지어내지 말고, 간결한 개조식 존댓말(~했습니다/~예정입니다)로, 기존 머리줄과 이모지 구분은 유지해라.
출력은 JSON: {"text":"..."}
원문:
${text}`;
  try { const o = await ask(cfg, prompt); return { text: o.text || text }; } catch (e) { return { text, error: e.message }; }
}

// 회의록: 1차 정리 → 2차 QA(원문 대비 누락 점검 후 보완)
async function meeting(cfg, m) {
  const base = L.rulesMeeting(m);
  if (!useAI(cfg)) return { ...base, qa: L.qaMeeting(m, base), source: 'rules' };
  const head = `회의 정보\n- 날짜: ${m.date} ${m.time || ''}\n- 장소: ${m.place}\n- 참석자: ${m.attendees}\n- 어젠다:\n${m.agenda}\n\n회의 중 수기 메모(원문):\n${m.raw}`;
  const p1 = `너는 꼼꼼한 회의록 담당자다. 아래 수기 메모를 사내 보고용 회의록으로 정리해라.
원칙: 원문에 있는 사실·숫자·이름·날짜는 하나도 빠뜨리지 말 것. 원문에 없는 내용은 지어내지 말 것. 개조식, 명사형 종결(~함, ~예정).
구성(report 문자열 안에서 이 순서와 머리표 사용):
■ 회의 개요 (일시/장소/참석/안건)
■ 안건별 논의 내용 (안건마다 소제목 "▶ 안건명")
■ 결정 사항
■ 이슈·확인 필요
■ 후속 조치 (항목 / 담당 / 기한)
${head}
출력 JSON: {"title":"회의 제목","summary":"한 줄 요약","report":"...","decisions":["..."],"actions":[{"task":"...","owner":"","due":""}]}`;
  try {
    const r1 = await ask(cfg, p1);
    const p2 = `너는 회의록 QA 검수자다. 원문 메모와 정리본을 한 줄씩 대조해라.
1) 원문의 사실·숫자·이름·날짜·요청사항 중 정리본에 빠진 것, 2) 원문에 없는데 정리본에 들어간 것(지어낸 내용), 3) 어젠다 중 논의 기록이 없는 것, 4) 담당자나 기한이 빠진 후속 조치를 찾아라.
그리고 1)과 2)를 바로잡은 최종 정리본을 만들어라(형식은 유지).
${head}

정리본:
${r1.report}

후속 조치: ${JSON.stringify(r1.actions || [])}
출력 JSON: {"qa":[{"level":"warn|info","item":"무엇이 문제인지 한 문장"}],"report":"보완된 최종 정리본","actions":[{"task":"...","owner":"","due":""}],"decisions":["..."]}`;
    let r2 = {};
    try { r2 = await ask(cfg, p2); } catch (e) { r2 = { qa: [{ level: 'info', item: 'AI QA 단계 실패 — 규칙 기반 점검만 적용: ' + e.message }] }; }
    const final = { title: r1.title || base.title, summary: r1.summary || '', report: r2.report || r1.report || base.report, decisions: r2.decisions || r1.decisions || [], actions: r2.actions || r1.actions || [] };
    const qa = [...(r2.qa || []).map((q) => ({ level: q.level === 'warn' ? 'warn' : 'info', item: String(q.item || q) })), ...L.qaMeeting(m, final).filter((q) => q.level === 'warn' && /비어|숫자/.test(q.item))];
    return { ...final, qa, source: 'ai' };
  } catch (e) {
    return { ...base, qa: [{ level: 'info', item: `AI 정리 실패로 규칙 기반 정리를 했어요 (${e.message})` }, ...L.qaMeeting(m, base)], source: 'rules' };
  }
}

async function test(cfg) {
  if (cfg.provider === 'rules') return { ok: true, message: '규칙 기반 분류를 쓰고 있어요. 인터넷과 API 키가 필요 없어요.' };
  try {
    const o = await ask(cfg, '다음 JSON을 그대로 돌려줘: {"ok":true}');
    let models = [];
    if (cfg.provider === 'gemini') {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', { headers: { 'x-goog-api-key': cfg.geminiKey } });
      const j = await r.json();
      models = (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m) => m.name.replace('models/', ''));
    } else {
      const r = await fetch(`${cfg.ollamaUrl.replace(/\/$/, '')}/api/tags`);
      const j = await r.json();
      models = (j.models || []).map((m) => m.name);
    }
    return { ok: !!o, message: '연결 성공', models };
  } catch (e) {
    return { ok: false, message: e.message };
  }
}

module.exports = { useAI, classify, polishReport, meeting, test };
