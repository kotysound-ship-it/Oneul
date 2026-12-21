const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');

const T = (title, date, extra = {}) => ({ id: title + date, title, date, ...extra });

test('날짜 계산', () => {
  assert.equal(L.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(L.diffDays('2026-12-21', '2026-12-28'), 7);
  assert.equal(L.fmtDay('2026-12-21'), '12/21(월)');
});

test('반복 표현 파싱', () => {
  assert.deepEqual(L.parseRepeatText('매주 월요일 주간 매출 보고').rule, { type: 'weekly', days: [1] });
  assert.equal(L.parseRepeatText('매주 월요일 주간 매출 보고').clean, '주간 매출 보고');
  assert.deepEqual(L.parseRepeatText('매주 월, 수 운동').rule, { type: 'weekly', days: [1, 3] });
  assert.deepEqual(L.parseRepeatText('매월 25일 급여 정산').rule, { type: 'monthly', dom: 25 });
  assert.deepEqual(L.parseRepeatText('평일 매일 메일 확인').rule, { type: 'weekdays' });
  assert.deepEqual(L.parseRepeatText('매일 물 2L').rule, { type: 'daily' });
  assert.equal(L.parseRepeatText('거래처 견적 회신'), null);
});

test('루틴 자동 감지: 매주 같은 요일', () => {
  const tasks = [T('주간 회의 준비', '2026-12-07'), T('주간 회의 준비', '2026-12-14')];
  assert.deepEqual(L.detectRoutine(tasks, '주간회의 준비', '2026-12-21'), { type: 'weekly', days: [1] });
});
test('루틴 자동 감지: 평일 (금→월 건너뜀)', () => {
  const tasks = [T('메일 확인', '2026-12-17'), T('메일 확인', '2026-12-18')];
  assert.deepEqual(L.detectRoutine(tasks, '메일 확인', '2026-12-21'), { type: 'weekdays' });
});
test('루틴 자동 감지: 매일 / 매월 / 불규칙', () => {
  assert.deepEqual(L.detectRoutine([T('일기', '2026-12-19'), T('일기', '2026-12-20')], '일기', '2026-12-21'), { type: 'daily' });
  assert.deepEqual(L.detectRoutine([T('카드값 확인', '2026-10-15'), T('카드값 확인', '2026-11-15')], '카드값 확인', '2026-12-15'), { type: 'monthly', dom: 15 });
  assert.equal(L.detectRoutine([T('보고', '2026-12-01'), T('보고', '2026-12-09')], '보고', '2026-12-21'), null);
  assert.equal(L.detectRoutine([T('보고', '2026-12-14')], '보고', '2026-12-21'), null);
});

test('루틴 규칙 매칭과 인스턴스 생성', () => {
  assert.ok(L.ruleMatches({ type: 'monthly', dom: 31 }, '2026-02-28'));
  assert.ok(!L.ruleMatches({ type: 'weekdays' }, '2026-12-20'));
  assert.ok(L.ruleMatches({ type: 'biweekly', days: [1], anchor: '2026-12-07' }, '2026-12-21'));
  assert.ok(!L.ruleMatches({ type: 'biweekly', days: [1], anchor: '2026-12-07' }, '2026-12-14'));
  const data = { routines: [{ id: 'r1', title: '주간 보고', rule: { type: 'weekly', days: [1] }, start: '2026-12-01', category: '보고', priority: 4 }], tasks: [], skipped: {} };
  let n = 0;
  const uid = () => 'x' + n++;
  assert.equal(L.materialize(data, '2026-12-21', uid).length, 1);
  assert.equal(L.materialize(data, '2026-12-21', uid).length, 0, '같은 날 두 번 만들지 않음');
  data.skipped.r1 = ['2026-12-28'];
  assert.equal(L.materialize(data, '2026-12-28', uid).length, 0, '지운 날은 건너뜀');
});

test('규칙 기반 분류', () => {
  const cats = [{ name: '기획' }, { name: '개발' }];
  assert.equal(L.rulesClassify('PM 대시보드 픽스', cats).category, '개발');
  assert.equal(L.rulesClassify('녹차분말 원료사 먼저 연락', cats).priority, 5);
  assert.equal(L.rulesClassify('화장실 청소', cats).category, '집안일');
  assert.equal(L.rulesClassify('1월 발주 관련 논의', cats).category, '구매·발주');
});

test('보고 메시지', () => {
  const tasks = [T('A', '2026-12-21', { done: true, category: '기획' }), T('B', '2026-12-21', { done: false, category: '개발' })];
  const r = L.buildReport(tasks, '2026-12-21', { name: '홍길동', nextTasks: [T('C', '2026-12-22', { category: '보고' })] });
  assert.match(r, /\[일일 업무 보고\] 12\/21\(월\) 홍길동/);
  assert.match(r, /완료 1건 \/ 전체 2건 \(50%\)/);
  assert.match(r, /✅ 완료\n- \[기획\] A/);
  assert.match(r, /🔄 진행 중\n- \[개발\] B/);
  assert.match(r, /📌 다음 예정\n- \[보고\] C/);
});

test('회의록 규칙 정리와 QA', () => {
  const m = { date: '2026-12-21', place: '', attendees: '김대표, 이팀장', agenda: '원료 단가\n샘플 일정', raw: '- 녹차분말 단가 kg당 1.2만원 → 1.1만원 요청\n- 2차 샘플 1/8까지 받기로 함\n- 박매니저 원산지 서류 금요일까지 전달 예정' };
  const r = L.rulesMeeting(m);
  assert.ok(r.decisions.some((d) => d.includes('2차 샘플')));
  assert.ok(r.actions.some((a) => a.task.includes('원산지') && a.due === '금요일'));
  const qa = L.qaMeeting(m, r);
  assert.ok(qa.some((x) => x.item.includes('장소')));
  assert.ok(!qa.some((x) => x.item.includes('원문 메모가')), '규칙 정리본은 원문을 모두 담음');
  const bad = L.qaMeeting(m, { report: '회의 개요만 있음', actions: [] });
  assert.ok(bad.some((x) => x.item.includes('1.2만원') || x.item.includes('원문 메모가')));
});

test('줄머리 번호만 지우고 내용 숫자는 남김', () => {
  assert.deepEqual(L.splitLines('1. 원료 단가\n2차 샘플 일정\n- 1.2만원 확인\n3) 서류'), ['원료 단가', '2차 샘플 일정', '1.2만원 확인', '서류']);
});
