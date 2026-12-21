// 사용법 탭 내용 (앱 안 매뉴얼). MANUAL.md 와 같은 내용을 화면용으로 담는다.
window.HELP_HTML = `
<div class="toc">
  <a class="btn sm" data-jump="start">처음 시작하기</a>
  <a class="btn sm" data-jump="todo">할 일</a>
  <a class="btn sm" data-jump="routine">루틴</a>
  <a class="btn sm" data-jump="report">보고 메시지</a>
  <a class="btn sm" data-jump="gcal">구글 캘린더 연동</a>
  <a class="btn sm" data-jump="meeting">회의록</a>
  <a class="btn sm" data-jump="etc">히스토리·뽀모도로·알림</a>
  <a class="btn sm" data-jump="update">업데이트</a>
  <a class="btn sm" data-jump="faq">자주 묻는 질문</a>
</div>

<div class="card" id="start">
  <h2>처음 시작하기</h2>
  <ol>
    <li><b>설정 → AI 자동 분류</b>에서 무료 Gemini API 키를 연결해요. <a data-open="https://aistudio.google.com/apikey">키 발급 페이지 열기</a><br>
      <span class="muted">키가 없어도 앱은 동작해요. 이때는 키워드 규칙으로 분류해요.</span></li>
    <li><b>설정 → 일반</b>에 이름과 팀을 적어요. 보고 메시지 첫 줄에 들어가요.</li>
    <li>구글 캘린더를 쓰면 아래 <a data-jump="gcal">구글 캘린더 연동</a> 순서대로 한 번만 설정해요.</li>
    <li>Mac은 처음 알림이 올 때 <b>허용</b>을 눌러 주세요. 놓쳤다면 시스템 설정 → 알림 → 오늘정리에서 켜요.</li>
  </ol>
  <h3>단축키</h3>
  <p><span class="kbd">⌘/Ctrl</span> + <span class="kbd">1</span>~<span class="kbd">5</span> 화면 이동 · <span class="kbd">⌘/Ctrl</span> + <span class="kbd">N</span> 할 일 입력 · <span class="kbd">⌘/Ctrl</span> + <span class="kbd">,</span> 설정 · <span class="kbd">Esc</span> 창 닫기</p>
</div>

<div class="card" id="todo">
  <h2>날짜별 할 일</h2>
  <ul>
    <li>입력칸에 적고 <b>Enter</b>를 누르면 바로 추가돼요. AI가 내용을 읽고 <b>카테고리</b>(기획, 개발, 집안일 등)와 <b>중요도</b>를 정해서 알맞은 자리에 넣어요.</li>
    <li>오른쪽 막대 아이콘이 중요도예요. 막대에 마우스를 올리면 AI가 그렇게 판단한 이유가 보여요.</li>
    <li><b>마우스로 끌어서</b> 순서를 바꾸면 그 순서가 우선순위가 돼요. <b>카테고리별</b> 보기에서 다른 그룹으로 끌면 카테고리도 바뀌어요.</li>
    <li><b>AI로 다시 정렬</b>을 누르면 남은 할 일 전체를 서로 비교해서 다시 정렬해요.</li>
    <li>체크하면 줄이 그어지고, 다음 날에도 <b>히스토리</b>에 남아요. 못 끝낸 일은 다음 날로 자동으로 넘어가요(설정에서 끌 수 있어요).</li>
    <li>"오후 3시", "15:00"처럼 시간을 함께 적으면 그 시각에 알림이 와요.</li>
    <li>제목을 누르면 메모, 날짜, 알림, 반복을 고칠 수 있어요. 날짜 옆 화살표로 다른 날의 할 일을 미리 적을 수도 있어요.</li>
  </ul>
</div>

<div class="card" id="routine">
  <h2>루틴(반복 업무)</h2>
  <ul>
    <li>할 일에 <code>매일</code>, <code>평일</code>, <code>매주 월요일</code>, <code>격주 화요일</code>, <code>매월 25일</code>을 쓰면 바로 루틴으로 등록돼요. 예: <code>매주 월요일 주간 매출 보고</code></li>
    <li>반복 표현이 없어도 <b>같은 일을 일정한 주기로 3번 이상</b> 적으면(매일, 평일, 매주 같은 요일, 매월 같은 날) 자동으로 루틴이 돼요. 알림 토스트의 <b>취소</b>로 되돌릴 수 있어요.</li>
    <li>루틴은 해당하는 날짜의 할 일 목록에 저절로 들어가요. 하루만 빼려면 그날 것만 지우면 돼요.</li>
    <li><b>루틴 관리</b> 버튼에서 켜고 끄거나, 지우거나, 새로 만들 수 있어요.</li>
  </ul>
</div>

<div class="card" id="report">
  <h2>메신저 보고 메시지</h2>
  <ol>
    <li>할 일 화면 오른쪽 위 <b>메신저 보고</b> 스위치를 켜요.</li>
    <li>완료, 진행 중, 다음 근무일 예정으로 나뉜 보고 메시지가 만들어져요. 카테고리 표시나 묶기, 메모 포함 여부를 고를 수 있어요.</li>
    <li>필요하면 <b>AI로 다듬기</b>로 보고체 문장으로 바꾸고, <b>복사하기</b>를 누른 뒤 카톡, 잔디, 슬랙에 붙여넣어요.</li>
  </ol>
</div>

<div class="card" id="gcal">
  <h2>구글 캘린더 연동 (사용자마다 한 번만)</h2>
  <p>보안을 위해 각자 자기 Google Cloud 프로젝트의 <b>OAuth 클라이언트 ID</b>를 만들어 연결해요. 무료이고 5분쯤 걸려요. 회사 계정과 개인 계정을 함께 연결할 수 있어요.</p>
  <h3>1. 프로젝트 만들고 Calendar API 켜기</h3>
  <ol>
    <li><a data-open="https://console.cloud.google.com/projectcreate">Google Cloud 콘솔 · 새 프로젝트</a>에서 이름(예: <code>oneul</code>)을 적고 <b>만들기</b>를 눌러요.</li>
    <li><a data-open="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com">Google Calendar API</a> 페이지에서 방금 만든 프로젝트를 고르고 <b>사용</b>을 눌러요.</li>
  </ol>
  <h3>2. OAuth 동의 화면 만들기</h3>
  <ol>
    <li><a data-open="https://console.cloud.google.com/auth/overview">OAuth 동의 화면(Google 인증 플랫폼)</a>에서 <b>시작하기</b>를 눌러요.</li>
    <li>앱 이름(예: <code>오늘정리</code>)과 내 이메일을 적어요. 대상은 <b>외부</b>를 고르세요. 회사 Google Workspace 안에서만 쓸 거면 <b>내부</b>를 골라도 돼요.</li>
    <li><b>대상(Audience) → 테스트 사용자</b>에 연결할 구글 계정(개인, 회사)을 모두 추가해요.</li>
    <li><b>권장:</b> 대상 화면에서 <b>앱 게시(Publish app)</b>를 눌러 프로덕션으로 바꿔 두세요. 테스트 상태에서는 7일마다 다시 로그인해야 해요. 게시해도 나만 쓰는 앱이라 심사는 필요 없어요. 로그인할 때 "확인되지 않은 앱" 경고가 뜨면 <b>고급 → 이동</b>을 누르면 돼요.</li>
  </ol>
  <h3>3. 클라이언트 ID 만들기</h3>
  <ol>
    <li><a data-open="https://console.cloud.google.com/apis/credentials">사용자 인증 정보</a>에서 <b>+ 사용자 인증 정보 만들기 → OAuth 클라이언트 ID</b>를 눌러요.</li>
    <li>애플리케이션 유형은 <b>데스크톱 앱</b>을 고르고, 이름을 적은 뒤 <b>만들기</b>를 눌러요.</li>
    <li>나오는 <b>클라이언트 ID</b>와 <b>클라이언트 보안 비밀번호</b>를 복사해요.</li>
  </ol>
  <h3>4. 앱에서 연결하기</h3>
  <ol>
    <li><a data-go="settings">설정</a> → 구글 캘린더에 클라이언트 ID와 보안 비밀을 붙여넣어요.</li>
    <li>계정 이름(예: <code>회사</code>)을 적고 <b>구글 계정 연결</b>을 눌러요. 브라우저에서 로그인하고 권한을 허용하면 끝이에요.</li>
    <li>다른 계정도 같은 방법으로 추가해요. 계정마다 <b>보여줄 캘린더</b>와 <b>일정 저장 위치</b>, 색을 정할 수 있어요.</li>
  </ol>
  <h3>캘린더 쓰기</h3>
  <ul>
    <li>캘린더 탭 위쪽의 <b>일, 주, 월</b> 버튼으로 보기를 바꿔요. 날짜를 누르면 그날의 일 보기로 가요.</li>
    <li><b>일정 추가</b>나, 일·주 보기의 빈 시간대를 <b>더블클릭</b>하면 새 일정을 만들어요. 저장할 곳에서 구글 계정을 고르면 구글 캘린더에도 바로 저장돼요.</li>
    <li>구글 일정을 누르면 수정하거나 삭제할 수 있어요. 바뀐 내용은 구글 캘린더에 그대로 반영돼요.</li>
    <li>회사 계정에서 연결이 막히면 Workspace 관리자가 외부 앱 접근을 막아 둔 경우예요. 관리자에게 허용을 요청하세요.</li>
  </ul>
</div>

<div class="card" id="meeting">
  <h2>회의록</h2>
  <ol>
    <li><b>새 회의록</b>을 누르고 날짜, 시간, 장소, 참석자, 어젠다(한 줄에 하나)를 적어요.</li>
    <li>회의 중에는 <b>회의 메모</b>에 편하게 적기만 하면 돼요. 자동으로 저장돼요.</li>
    <li>회의가 끝나면 <b>작성 완료 · AI 정리</b>를 눌러요.
      <ul><li><b>1단계 정리:</b> 회의 개요, 안건별 논의, 결정 사항, 이슈, 후속 조치(담당, 기한)로 보고 형식을 갖춰요.</li>
      <li><b>2단계 QA:</b> 원문 메모와 한 줄씩 대조해서 빠진 숫자, 이름, 요청사항이나 원문에 없던 내용을 찾아 고치고 <b>QA 결과</b> 탭에 알려줘요.</li></ul></li>
    <li>정리본은 직접 고칠 수 있고, <b>복사</b>해서 메일이나 메신저로 공유해요. <b>후속 조치 → 할 일로 추가</b>를 누르면 기한 날짜의 할 일로 들어가요.</li>
  </ol>
</div>

<div class="card" id="etc">
  <h2>히스토리 · 뽀모도로 · 알림</h2>
  <ul>
    <li><b>히스토리</b>: 완료한 일이 날짜별로 쌓여요. 기간, 카테고리, 검색으로 찾고, <b>기간 요약 복사</b>로 주간·월간 보고에 쓸 수 있어요.</li>
    <li><b>뽀모도로</b>: 25분 집중하고 5분 쉬어요. 4번 집중하면 긴 휴식을 가져요. 할 일의 <b>…</b> 메뉴에서 <b>이 일에 집중하기</b>를 누르면 그 할 일에 집중 횟수가 쌓여요. 다른 화면에서는 왼쪽 아래 작은 타이머로 보여요.</li>
    <li><b>알림</b>: 할 일의 알림 시각과 일정 시작 전(기본 10분)에 컴퓨터 알림 팝업이 떠요. 창을 닫아도 메뉴 막대나 트레이에서 계속 실행되면서 알림을 보내요.</li>
  </ul>
</div>

<div class="card" id="update">
  <h2>업데이트</h2>
  <ul>
    <li>새 버전이 나오면 알림 팝업이 떠요. <b>설정 → 앱 업데이트</b>에서 직접 확인할 수도 있어요.</li>
    <li><b>지금 업데이트</b>를 누르면 앱 안에서 새 버전을 받아요. 다 받으면 <b>지금 다시 시작</b>을 눌러 설치해요. Mac과 Windows 모두 같아요.</li>
    <li>Mac은 응용 프로그램 폴더에 옮긴 앱에서 업데이트해 주세요. 설치 디스크(dmg)에서 바로 실행하면 업데이트할 수 없어요.</li>
    <li>업데이트한 뒤 처음 켜면 새로워진 점을 보여줘요. 데이터는 그대로 남아요.</li>
  </ul>
</div>

<div class="card" id="faq">
  <h2>자주 묻는 질문</h2>
  <h3>Mac에서 "확인되지 않은 개발자" 경고가 떠요</h3>
  <p>사내 배포용 앱이라 Apple 서명이 없어서 그래요. 응용 프로그램 폴더에서 앱을 <b>Control+클릭 → 열기</b>를 한 번 하면 다음부터는 그냥 열려요. 그래도 안 되면 터미널에서 <code>xattr -cr /Applications/Oneul.app</code>을 실행해요.</p>
  <h3>Windows에서 "PC 보호" 창이 떠요</h3>
  <p><b>추가 정보 → 실행</b>을 누르면 설치돼요.</p>
  <h3>AI 분류가 안 돼요</h3>
  <p>설정 → AI에서 <b>연결 테스트</b>를 눌러 보세요. 무료 한도를 넘으면 잠시 뒤에 다시 돼요. 그동안은 키워드 규칙으로 자동 분류해요.</p>
  <h3>구글 캘린더가 "연결 필요"로 바뀌었어요</h3>
  <p>OAuth 앱이 테스트 상태면 7일마다 만료돼요. 설정에서 <b>다시 연결</b>을 누르고, 위 2-4단계의 <b>앱 게시</b>를 해 두면 다시 생기지 않아요.</p>
  <h3>데이터는 어디에 저장되나요?</h3>
  <p>이 컴퓨터에만 저장돼요. 설정 → 데이터 → <b>저장 폴더 열기</b>로 확인할 수 있어요. AI 기능을 쓸 때만 해당 텍스트가 Google Gemini로 전송돼요.</p>
</div>
`;
