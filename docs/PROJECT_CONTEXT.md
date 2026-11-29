# 프로젝트 맥락

## 저장소

- GitHub: `https://github.com/hiphop5782/game`
- 로컬 작업 폴더: `C:\Users\PC\Documents\Codex\2026-06-14\hiphop5782-game-https-github-com-hiphop5782`

## 앱 성격

아이들이 사용할 수 있는 미니게임 모음 웹앱입니다. 별도 빌드 과정 없이 `index.html`을 브라우저에서 열어 실행하는 정적 웹페이지 구조입니다.

## 주요 파일

- `index.html`: 현재 가장 중요한 파일입니다. 홈 화면, 게임 화면, 스타일, 게임 로직이 대부분 이 파일에 들어 있습니다.
- `images/`: 국기 힌트 이미지, 동물 이미지 등이 들어 있습니다.
- 사용하지 않던 초기 `css/style.css`, `js/*.js`, 이미지 다운로드/빌드 스크립트는 삭제했습니다. 모든 구현은 `index.html` 안에 있습니다.
- 동물 이미지는 `images/animal_*.jpg`(480px), 국기 힌트 이미지는 `images/hint_*.webp`(480px)입니다. 알맞은 그림이 없는 항목은 동물은 `noImage: true`(이모지 표시), 국기는 `hintImage: null`(글 힌트만 표시)로 둡니다.

## 화면 전환 구조

`index.html` 내부의 `app` 객체가 화면 전환을 담당합니다.

- `views` 배열에 화면 id를 등록합니다.
- `startGame(type)`에서 게임 타입별로 화면을 보여주고 해당 게임의 `init()`을 호출합니다.
- 새 게임을 추가할 때는 홈 카드, `<section id="...-view">`, `views` 배열, `startGame()` 분기, 게임 객체를 함께 추가해야 합니다.

## 현재 게임 목록

- 국기 맞추기
- 동물 이름 맞추기
- 시계 읽기
- 숫자 패턴 맞추기
- 미니 스도쿠
- 마법의 숫자
- 미로찾기
- 사진 퍼즐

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
