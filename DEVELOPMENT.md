# 오늘정리 개발 문서

화면 이름은 '오늘정리', 앱 폴더·실행 파일·데이터 폴더는 영문 `Oneul` 이에요(한글 경로 문제 방지).

Electron 데스크톱 앱. 사용자 설명서는 [MANUAL.md](MANUAL.md).

```
main/main.js     창·트레이·IPC·알림 스케줄러
main/store.js    data.json 저장 (비밀값 safeStorage 암호화)
main/ai.js       Gemini 호출 (실패하면 규칙 기반으로 대체), 회의록 2단계 정리·QA
main/google.js   구글 캘린더 OAuth(루프백+PKCE)·일정 CRUD
main/updater.js  자동 업데이트 (GitHub Releases, electron-updater)
src/changelog.js 버전별 변경 내용 (업데이트 후 팝업)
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

## 새 버전 내는 법 (자동 업데이트)

앱은 GitHub Releases(`kotysound-ship-it/Oneul`)의 **최신 정식 릴리스**를 보고 업데이트를 알려요.

1. `package.json`의 `version`을 올려요 (예: 1.1.0 → 1.2.0).
2. `src/changelog.js` 맨 위에 그 버전의 변경 내용을 적어요. 업데이트 후 팝업에 그대로 나와요.
3. 빌드하고 올려요. 둘 중 편한 방법을 쓰세요.
   - **자동:** GitHub에서 `repo` 권한의 토큰을 만들고 `GH_TOKEN=토큰 npm run release`를 실행해요. 초안(draft) 릴리스가 생기면 GitHub에서 **Publish release**를 눌러요.
   - **수동:** `npm run dist`를 실행한 뒤, GitHub → Releases → **Draft a new release**에서 태그 `v1.2.0`을 만들고 `dist/`의 아래 파일을 **모두** 올린 뒤 Publish를 눌러요.
     - `latest.yml`, `Oneul-1.2.0-x64.exe`, `Oneul-1.2.0-x64.exe.blockmap` (Windows 자동 업데이트용)
     - `latest-mac.yml`, `Oneul-1.2.0-arm64.dmg`, `Oneul-1.2.0-x64.dmg`, `Oneul-1.2.0-arm64.zip`, `Oneul-1.2.0-x64.zip`와 각 `.blockmap` (Mac 앱 내 업데이트용: zip 을 받아 직접 설치)
4. 릴리스 본문에 쓴 내용은 '새 버전이 나왔어요' 팝업에도 보여요.

Mac 은 서명이 없어서 기본 설치기(Squirrel) 대신 `main/updater.js` 가 직접 설치해요: zip 받기 → SHA-512 확인 → 압축 풀기 → 앱이 꺼진 뒤 스크립트가 앱 폴더를 바꾸고 다시 열기. 릴리스 태그는 반드시 `v버전`(예: v1.3.0) 이어야 해요(Mac 다운로드 주소에 씀).

로컬 테스트: `ONEUL_UPDATE_URL=http://127.0.0.1:포트` 로 latest-mac.yml·zip 이 있는 폴더를 가리키면 그곳에서 받아요. `ONEUL_UPDATE_NO_RELAUNCH=1` 은 설치 후 다시 열지 않아요.
