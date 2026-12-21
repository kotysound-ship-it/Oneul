# 오늘정리 (개발자용)

화면 이름은 '오늘정리', 앱 폴더·실행 파일·데이터 폴더는 영문 `Oneul` 이에요(한글 경로 문제 방지).

Electron 데스크톱 앱. 사용자 설명서는 [MANUAL.md](MANUAL.md).

```
main/main.js     창·트레이·IPC·알림 스케줄러
main/store.js    data.json 저장 (비밀값 safeStorage 암호화)
main/ai.js       Gemini 호출 (실패하면 규칙 기반으로 대체), 회의록 2단계 정리·QA
main/google.js   구글 캘린더 OAuth(루프백+PKCE)·일정 CRUD
src/logic.js     공용 순수 로직 (루틴 감지, 분류 규칙, 보고 메시지, 회의록 QA)
src/app.js       화면
src/help.js      사용법 탭 내용
build/make-icons.js  아이콘 생성
```

```bash
npm install
npm start               # 개발 실행
npm test                # 로직·AI(가짜 응답) 테스트
npm run dist:mac        # dist/*.dmg (arm64, x64)
npm run dist:win        # dist/*.exe (x64, NSIS)
```

디자인: 뱅크샐러드(쿨 그레이, 초록 주 액션, 면과 선의 위계, tnum) + 멋쟁이사자처럼(오렌지는 집중과 긴급에만) + Bezier(라이트·다크, 틴트 칩, 세그먼트 컨트롤, 150ms 곡선). 서체는 Pretendard(OFL)를 내장해요.

서명: 사내 배포용이라 코드 서명이 없어요. 외부에 배포하려면 Apple Developer ID와 공증, Windows 코드 서명 인증서를 `build` 설정에 추가하세요.
