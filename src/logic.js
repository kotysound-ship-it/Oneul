// 화면과 메인 프로세스가 함께 쓰는 순수 로직 (날짜, 루틴, 규칙 기반 분류, 보고 메시지, 회의록 정리·QA).
// 브라우저에서는 window.Logic, Node 에서는 require 로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  const pad = (n) => String(n).padStart(2, '0');
  const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); };
  const diffDays = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const fmtDay = (k) => { const d = parseKey(k); return `${d.getMonth() + 1}/${d.getDate()}(${WD[d.getDay()]})`; };

  // ---------- 루틴 ----------
  function ruleMatches(rule, key) {
    const d = parseKey(key), wd = d.getDay();
    switch (rule.type) {
      case 'daily': return true;
      case 'weekdays': return wd >= 1 && wd <= 5;
      case 'weekly': return (rule.days || []).includes(wd);
      case 'biweekly': return (rule.days || []).includes(wd) && rule.anchor && Math.floor(diffDays(rule.anchor, key) / 7) % 2 === 0 && diffDays(rule.anchor, key) >= 0;
      case 'monthly': {
        const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        return d.getDate() === Math.min(rule.dom || 1, last);
      }
      default: return false;
    }
  }
  function ruleLabel(rule) {
    switch (rule.type) {
      case 'daily': return '매일';
      case 'weekdays': return '평일 매일';
      case 'weekly': return '매주 ' + (rule.days || []).map((x) => WD[x]).join('·') + '요일';
      case 'biweekly': return '격주 ' + (rule.days || []).map((x) => WD[x]).join('·') + '요일';
      case 'monthly': return `매월 ${rule.dom}일`;
      default: return '';
    }
  }
  const norm = (t) => String(t || '').toLowerCase().replace(/\d{1,2}[\/.월]\s?\d{1,2}일?/g, '').replace(/[\s\p{P}\p{S}]/gu, '');

  // 같은 제목의 할 일이 일정한 간격으로 3번 이상 나오면 루틴 규칙을 돌려준다.
  function detectRoutine(tasks, title, key) {
    const n = norm(title);
    if (!n) return null;
    const dates = [...new Set(tasks.filter((t) => norm(t.title) === n && !t.routineId).map((t) => t.date).concat(key))].sort();
    if (dates.length < 3) return null;
    const recent = dates.slice(-4);
    const gaps = recent.slice(1).map((d, i) => diffDays(recent[i], d));
    const wds = recent.map((d) => parseKey(d).getDay());
    if (gaps.every((g) => g === 1)) return { type: 'daily' };
    if (wds.every((w) => w >= 1 && w <= 5) && gaps.every((g, i) => g === 1 || (g === 3 && wds[i] === 5))) return { type: 'weekdays' };
    if (gaps.every((g) => g === 7)) return { type: 'weekly', days: [wds[0]] };
    if (gaps.every((g) => g === 14)) return { type: 'biweekly', days: [wds[0]], anchor: recent[0] };
    const doms = recent.map((d) => parseKey(d).getDate());
    if (doms.every((x) => x === doms[0]) && gaps.every((g) => g >= 28 && g <= 31)) return { type: 'monthly', dom: doms[0] };
    return null;
  }

  // 입력 문장 속 "매일 / 평일 / 매주 월요일 / 매월 15일 / 격주 화요일" 표현을 규칙으로 바꾼다.
  function parseRepeatText(text) {
    const t = String(text || '');
    const days = [];
    const re = /([월화수목금토일])(?:요일)?/g;
    let m;
    const pickDays = (s) => { while ((m = re.exec(s))) days.push(WD.indexOf(m[1])); return [...new Set(days)].sort(); };
    let mm;
    if ((mm = t.match(/매월\s*(\d{1,2})\s*일/))) return { rule: { type: 'monthly', dom: +mm[1] }, clean: t.replace(mm[0], '').trim() };
    if ((mm = t.match(/격주\s*((?:[월화수목금토일](?:요일)?[,·\s]*)+)/))) return { rule: { type: 'biweekly', days: pickDays(mm[1]) }, clean: t.replace(mm[0], '').trim() };
    if ((mm = t.match(/매주\s*((?:[월화수목금토일](?:요일)?[,·\s]*)+)/))) return { rule: { type: 'weekly', days: pickDays(mm[1]) }, clean: t.replace(mm[0], '').trim() };
    if ((mm = t.match(/(평일\s*매일|매\s*평일|평일마다)/))) return { rule: { type: 'weekdays' }, clean: t.replace(mm[0], '').trim() };
    if ((mm = t.match(/(매일|날마다)/))) return { rule: { type: 'daily' }, clean: t.replace(mm[0], '').trim() };
    return null;
  }

  // 그날에 해당하는 루틴 인스턴스를 만든다(이미 있거나 지운 날은 건너뜀).
  function materialize(data, key, uid) {
    const added = [];
    for (const r of data.routines) {
      if (r.active === false) continue;
      if (r.start && key < r.start) continue;
      if (r.end && key > r.end) continue;
      if (!ruleMatches(r.rule, key)) continue;
      if ((data.skipped[r.id] || []).includes(key)) continue;
      if (data.tasks.some((t) => t.routineId === r.id && t.date === key)) continue;
      const t = { id: uid(), title: r.title, note: r.note || '', date: key, category: r.category || '', priority: r.priority || 3, order: 0, done: false, routineId: r.id, createdAt: Date.now(), remindAt: r.remindTime ? `${key}T${r.remindTime}` : null };
      data.tasks.push(t);
      added.push(t);
    }
    return added;
  }

  // ---------- 규칙 기반 분류 (AI 가 없을 때 / 실패할 때) ----------
  const KW = {
    기획: ['기획', '전략', '계획', '수립', '로드맵', '컨셉', '제안', '아이디어', '브레인스토밍', '시장조사', '리서치', '포지셔닝'],
    개발: ['개발', '코딩', '코드', '버그', '배포', 'api', '서버', '앱', '프론트', '백엔드', '대시보드', 'db', '픽스', 'fix', '리팩터', '테스트'],
    회의: ['회의', '미팅', '논의', '협의', '정기회의', '콜', '면담', '인터뷰'],
    보고: ['보고', '공유', '리포트', '업데이트', '진척', '진행상황', '브리핑', '결과정리'],
    거래처: ['거래처', '원료사', '업체', '연락', '컨택', '협력사', '파트너', '고객사', '샘플'],
    '구매·발주': ['발주', '구매', '주문', '견적', '입고', '재고', '수입', '통관', '단가'],
    '품질·R&D': ['관능', '품질', '분석', '시험', '성분', '배합', '레시피', '연구', '검사', 'r&d', '원료', '분말'],
    마케팅: ['마케팅', '광고', '콘텐츠', 'sns', '인스타', '홍보', '캠페인', '브랜딩', '상세페이지', '키워드'],
    '서류·행정': ['서류', '문서', '계약', '증빙', '정산', '세금', '신고', '인증', '허가', '요청서류', '결재'],
    집안일: ['청소', '빨래', '설거지', '장보기', '분리수거', '정리정돈', '요리', '세탁', '마트'],
    개인: ['운동', '병원', '약속', '독서', '공부', '취미', '생일', '여행', '헬스', '산책']
  };
  // 여러 분야에 두루 쓰이는 말은 약하게 센다 (예: "발주 관련 논의" 는 회의보다 발주)
  const WEAK = new Set(['논의', '협의', '공유', '업데이트', '연락', '진행상황', '앱', '샘플']);
  const URGENT = ['긴급', '급함', '급히', 'asap', '오늘까지', '오늘중', '마감', '즉시', '먼저', '최우선', '데드라인'];
  const HIGH = ['보고', '대표', '고객', '발주', '계약', '마감', '회의', '제출'];
  const LOW = ['정리정돈', '취미', '여유', '나중', '언젠가', '검토만', '아이디어'];

  function rulesClassify(title, categories) {
    const t = String(title).toLowerCase();
    const names = (categories || []).map((c) => c.name);
    let best = '', score = 0;
    for (const [cat, words] of Object.entries(KW)) {
      const s = words.reduce((a, w) => a + (t.includes(w) ? (WEAK.has(w) ? 1 : w.length) : 0), 0);
      if (s > score) { score = s; best = cat; }
    }
    for (const n of names) if (n && t.includes(n.toLowerCase()) && n.length * 2 > score) { best = n; score = n.length * 2; }
    let priority = 3;
    if (URGENT.some((w) => t.includes(w))) priority = 5;
    else if (HIGH.some((w) => t.includes(w))) priority = 4;
    else if (LOW.some((w) => t.includes(w))) priority = 2;
    return { category: best || '기타', priority, reason: best ? '키워드 기준 분류' : '분류할 단서가 부족함' };
  }

  // ---------- 메신저 보고 메시지 ----------
  function buildReport(tasks, key, opts = {}) {
    const day = tasks.filter((t) => t.date === key);
    const done = day.filter((t) => t.done);
    const todo = day.filter((t) => !t.done);
    const next = opts.nextTasks || [];
    const style = opts.style || 'plain';
    const head = style === 'slack' ? `*[일일 업무 보고] ${fmtDay(key)}${opts.name ? ' ' + opts.name : ''}*` : `[일일 업무 보고] ${fmtDay(key)}${opts.name ? ' ' + opts.name : ''}`;
    const line = (t) => `- ${opts.withCategory !== false && t.category ? `[${t.category}] ` : ''}${t.title}${t.note && opts.withNote ? ` (${t.note})` : ''}`;
    const block = (title, list) => {
      if (!list.length) return '';
      if (opts.groupByCategory) {
        const g = {};
        list.forEach((t) => (g[t.category || '기타'] ||= []).push(t));
        return `${title}\n` + Object.entries(g).map(([c, ts]) => `· ${c}\n` + ts.map((t) => `  - ${t.title}`).join('\n')).join('\n');
      }
      return `${title}\n` + list.map(line).join('\n');
    };
    const pct = day.length ? Math.round((done.length / day.length) * 100) : 0;
    const parts = [head, `완료 ${done.length}건 / 전체 ${day.length}건 (${pct}%)`, block('✅ 완료', done), block('🔄 진행 중', todo), block('📌 다음 예정', next)];
    if (opts.memo) parts.push(`💬 특이사항\n${opts.memo}`);
    return parts.filter(Boolean).join('\n\n');
  }

  // ---------- 회의록 (규칙 기반 정리 + QA) ----------
  const splitLines = (s) => String(s || '').split(/\n+/).map((x) => x.replace(/^\s*(?:[-*•·▶>]+|\d{1,2}[.)](?!\d))\s*/, '').trim()).filter(Boolean);

  function rulesMeeting(m) {
    const lines = splitLines(m.raw);
    const decisions = [], actions = [], issues = [], discussion = [];
    for (const l of lines) {
      if (/(결정|확정|합의|승인|채택|기로\s*(함|했|정함|결정)|으로\s*정함)/.test(l)) decisions.push(l);
      else if (/(까지|담당|TODO|todo|할\s*일|액션|해야|요청|진행\s*예정|전달\s*예정|준비)/.test(l)) {
        const owner = (l.match(/(?:담당|@)\s*[:：]?\s*([가-힣A-Za-z]{2,10})/) || l.match(/([가-힣]{1,4}(?:매니저|팀장|대리|과장|차장|부장|대표|실장|이사|주임|사원|책임|선임))/) || [])[1] || '';
        const due = (l.match(/(\d{1,2}\/\d{1,2}|\d{1,2}월\s*\d{1,2}일|[월화수목금토일]요일|내일|모레|이번\s*주|다음\s*주|금주|차주|월말|주말)(?:\s*까지)?/) || [])[1] || '';
        actions.push({ task: l, owner, due });
      } else if (/(이슈|문제|리스크|우려|지연|불만|보류|확인\s*필요|\?)/.test(l)) issues.push(l);
      else discussion.push(l);
    }
    const agenda = splitLines(m.agenda);
    const report = [
      `■ 회의 개요`,
      `- 일시: ${m.date || ''}${m.time ? ' ' + m.time : ''}`,
      `- 장소: ${m.place || ''}`,
      `- 참석: ${m.attendees || ''}`,
      agenda.length ? `- 안건: ${agenda.join(' / ')}` : '',
      '',
      `■ 주요 논의`,
      ...(discussion.length ? discussion.map((l) => `- ${l}`) : ['- (기록 없음)']),
      '',
      `■ 결정 사항`,
      ...(decisions.length ? decisions.map((l) => `- ${l}`) : ['- (기록 없음)']),
      '',
      `■ 이슈·확인 필요`,
      ...(issues.length ? issues.map((l) => `- ${l}`) : ['- 없음']),
      '',
      `■ 후속 조치 (Action Items)`,
      ...(actions.length ? actions.map((a) => `- ${a.task}${a.owner ? ` / 담당: ${a.owner}` : ''}${a.due ? ` / 기한: ${a.due}` : ''}`) : ['- (기록 없음)'])
    ].filter((x) => x !== false).join('\n');
    return { title: m.title || (agenda[0] ? `${agenda[0]} 회의` : '회의록'), summary: decisions[0] || discussion[0] || '', report, decisions, actions };
  }

  // 원문 메모의 핵심 단어가 정리본에 빠짐없이 들어갔는지, 필수 항목이 비었는지 점검한다.
  function tokens(s) {
    const stop = new Set(['그리고', '그래서', '하지만', '있음', '없음', '관련', '대한', '대해', '진행', '내용', '부분', '정도', '이번', '해당', '위해', '함', '것', '등']);
    return [...new Set(String(s || '').toLowerCase().match(/[가-힣a-z0-9]{2,}/g) || [])].filter((w) => !stop.has(w));
  }
  function qaMeeting(m, result) {
    const qa = [];
    const rep = String(result.report || '').toLowerCase();
    if (!m.date) qa.push({ level: 'warn', item: '회의 날짜가 비어 있어요.' });
    if (!m.place) qa.push({ level: 'info', item: '장소가 비어 있어요.' });
    if (!m.attendees) qa.push({ level: 'warn', item: '참석자가 비어 있어요.' });
    if (!m.agenda) qa.push({ level: 'info', item: '어젠다가 비어 있어요.' });
    for (const l of splitLines(m.raw)) {
      const tk = tokens(l);
      if (!tk.length) continue;
      const hit = tk.filter((w) => rep.includes(w.replace(/(은|는|이|가|을|를|에|의|로|와|과|도)$/, ''))).length;
      if (hit / tk.length < 0.5) qa.push({ level: 'warn', item: `원문 메모가 정리본에 충분히 반영되지 않았어요: "${l}"` });
    }
    for (const a of splitLines(m.agenda)) {
      const tk = tokens(a);
      if (tk.length && !tk.some((w) => rep.includes(w))) qa.push({ level: 'warn', item: `어젠다 "${a}"에 대한 논의 내용이 정리본에 없어요.` });
    }
    for (const a of result.actions || []) {
      if (!a.owner) qa.push({ level: 'info', item: `후속 조치에 담당자가 없어요: "${a.task}"` });
      if (!a.due) qa.push({ level: 'info', item: `후속 조치에 기한이 없어요: "${a.task}"` });
    }
    const nums = String(m.raw || '').match(/\d[\d,.]*\s?(%|원|만원|억|kg|g|개|박스|건|일|시)?/g) || [];
    for (const n of nums) if (!rep.includes(n.trim().replace(/\s/g, '').toLowerCase()) && !rep.includes(n.trim().toLowerCase())) qa.push({ level: 'warn', item: `숫자 "${n.trim()}"가 정리본에 없어요.` });
    return qa;
  }

  return { pad, dateKey, parseKey, addDays, diffDays, fmtDay, WD, ruleMatches, ruleLabel, detectRoutine, parseRepeatText, materialize, rulesClassify, buildReport, rulesMeeting, qaMeeting, norm, splitLines };
});
