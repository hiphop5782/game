# 프로젝트 맥락

## 저장소

- GitHub: `https://github.com/hiphop5782/game`
- 로컬 작업 폴더: `C:\Users\PC\Documents\Codex\2026-06-14\hiphop5782-game-https-github-com-hiphop5782`

## 앱 성격

아이들이 사용할 수 있는 미니게임 모음 웹앱입니다. 별도 빌드 과정 없이 `index.html`을 브라우저에서 열어 실행하는 정적 웹페이지 구조입니다.

## 주요 파일

- `index.html`: 화면 마크업(홈, 기록, 게임별 `<section>`)만 있습니다.
- `css/app.css`: 기본 스타일.
- `css/brain-games.css`: 수직선 점프, 한글 소리 블록, 도형 돌리기, 반대로 눌러요 스타일.
- `css/fit.css`: 화면 맞춤 층. 마지막에 불러와 크기 관련 값만 덮어씁니다(아래 "화면 맞춤" 참고).
- `js/quiz-kit.js`: 새 퀴즈 게임이 함께 쓰는 화면 도구(`quizKit`): 보기 그리기, 기회 2번 흐름, 힌트, 한국어 음성, 숫자 조사(은/는).
- `js/data.js`: 공통 `shuffle()`, 나라·동물·시계 데이터와 레벨별 출제 함수.
- `js/records.js`: 프로필·플레이 기록(`gameRecords`), 퀴즈 기록(`quizRecorder`), 백업 내보내기/불러오기.
- `js/engine.js`: 효과음(`sound`), 진행 데이터(`progress`), 자동 난이도(`adaptive`), 오늘의 미션(`missions`), 보상(`rewards`), 화면 요소(`ui`), 휴식 알림(`breakReminder`).
- `js/games/*.js`: 게임별 로직 객체.
- `js/app.js`: 화면 전환. 마지막에 로드됩니다.
- `images/`: 동물 `animal_*.jpg`(480px), 국기 힌트 `hint_*.webp`(480px). 알맞은 그림이 없으면 동물은 `noImage: true`(이모지 표시), 국기는 `hintImage: null`(글 힌트만).

`file://`로 열어도 동작하도록 ES 모듈이 아닌 일반 `<script>`를 순서대로 불러옵니다. 각 파일의 최상위 `const` 객체는 전역으로 서로 보입니다.

## 화면 전환 구조

`js/app.js`의 `app.games` 표가 게임 종류 → 화면 id → 게임 객체를 연결합니다.

새 게임을 추가할 때:

1. `index.html`에 홈 카드와 `<section id="...-view">`를 추가하고 `<script src="js/games/...">`를 `app.js` 앞에 넣습니다.
2. `js/games/새게임.js`에 `init()`이 있는 게임 객체를 만듭니다.
3. `app.games`에 한 줄 추가합니다.
4. 퀴즈형이면 `quizRecorder.games`와 `adaptive.games`에 등록하고, 문제가 끝날 때 `rewards.answer(type, 맞힘, 한번에맞힘)`, 재도전 기회가 남은 오답에 `rewards.retry()`를 부릅니다. 완성형이면 `rewards.win(type)`을 부릅니다.
5. 미션에 넣으려면 `missions.pool`에 추가합니다.

## 진행 데이터

`miniGamePlayRecords.v1` 안의 `progress[userId]`에 별(`stars`), 게임별 레벨(`levels[type] = { level, recent }`), 오늘의 미션(`daily`)이 저장됩니다. 소리 설정은 기기별로 `miniGameSettings.v1`에 저장됩니다.

## 화면 맞춤

게임 화면(`<section class="view game-view">`)은 스크롤 없이 한 화면에 들어오도록 `css/fit.css`가 맞춥니다.

- 게임 화면 높이 = 화면 높이(`100dvh`). 본문이 넘칠 때만 본문 안에서 스크롤됩니다.
- 글자·여백·그림 크기는 `clamp(최소, vh, 최대)`로 화면 높이에 맞춰 바뀝니다.
- 보기 고르기형 게임은 본문에 `quiz-layout` 클래스를 붙이면, 가로로 넓은 화면에서 그림(왼쪽)과 보기·버튼·힌트(오른쪽)가 나란히 배치됩니다.
- 새 게임을 만들 때 고정 px 크기 대신 vh 기반 크기를 쓰고, 1280×720, 1024×768, 768×1024, 390×844에서 넘침이 없는지 확인하세요.

## 현재 게임 목록

- 국기 맞추기
- 동물 이름 맞추기
- 시계 읽기
- 숫자 패턴 맞추기
- 미니 스도쿠
- 마법의 숫자
- 미로찾기
- 사진 퍼즐
- 수직선 점프 (수 감각)
- 한글 소리 블록 (음운 인식)
- 도형 돌리기 (공간 능력)
- 반대로 눌러요 (참는 힘, 규칙 바꾸기)

## 주의할 점

- 파일 인코딩은 UTF-8입니다. PowerShell `Get-Content` 출력에서는 한글/이모지가 깨져 보일 수 있지만 파일 자체는 정상입니다.
- 현재 `.git` 폴더 권한 문제 때문에 기존 작업 폴더에서 Codex가 직접 커밋을 만들지 못한 적이 있습니다.
- 기능 확인은 사용자가 인앱 브라우저에서 `file://.../index.html`을 열어 확인하는 방식으로 진행했습니다.
- 인앱 브라우저 자동화는 `file://` 보안 정책으로 차단될 수 있습니다. 자동 검증은 주로 스크립트 문법 검사와 내부 로직 스모크 테스트로 수행했습니다.

## 다른 Codex에게 전달할 때

같은 결과물을 재현해야 한다면 아래 문서를 우선순위 높게 전달하세요.

1. `docs/REPRODUCTION_PROMPT.md`
2. `docs/IMPLEMENTATION_BLUEPRINT.md`
3. `docs/QA_CHECKLIST.md`
4. `docs/FEATURE_SPECS.md`
5. `docs/WORKLOG.md`

특히 `IMPLEMENTATION_BLUEPRINT.md`에는 `index.html` 안에서 어떤 DOM id, CSS class, JS 객체, 알고리즘을 사용해야 하는지 상세히 적혀 있습니다.
