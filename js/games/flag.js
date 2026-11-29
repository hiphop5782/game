/**
 * [국기 맞추기 게임 로직]
 */
const flagGame = {
    totalQuestions: 0,
    correctAnswers: 0,
    currentCountry: null,
    wrongAttempts: 0,
    hintVisible: false,

    init() {
        this.totalQuestions = 0;
        this.correctAnswers = 0;
        this.updateScore();
        this.startNextQuestion();
    },

    updateScore() {
        document.getElementById('flag-total').textContent = this.totalQuestions;
        document.getElementById('flag-score').textContent = this.correctAnswers;
    },

    startNextQuestion() {
        this.wrongAttempts = 0;
        this.hintVisible = false;
        
        // UI 초기화 (힌트, 버튼 숨기기)
        document.getElementById('hint-section').classList.add('hidden');
        document.getElementById('btn-next-flag').classList.add('hidden');
        document.getElementById('flag-feedback').textContent = '';
        document.getElementById('flag-feedback').className = 'feedback-text';
        
        const btnHint = document.getElementById('btn-hint');
        btnHint.textContent = '💡 힌트 보기';
        btnHint.classList.remove('btn-gray');
        btnHint.classList.add('btn-yellow');

        // 랜덤 국기 4개 추출
        let countries = getMultipleRandomCountries(4, adaptive.level('flag'));
        
        // 그 중 하나를 무작위로 정답 처리
        this.currentCountry = countries[Math.floor(Math.random() * 4)];
        
        // 국기 아이콘 업데이트 (flag-icons 라이브러리 클래스 변경)
        document.getElementById('flag-display').className = `fi fi-${this.currentCountry.code}`;
        
        // 힌트 내용이 있으면 힌트 버튼 보여주기
        if (this.currentCountry.hintImage || this.currentCountry.hintText) {
            document.getElementById('btn-hint').classList.remove('hidden');
        } else {
            document.getElementById('btn-hint').classList.add('hidden');
        }
        
        // 보기 버튼 동적 생성
        const optionsContainer = document.getElementById('flag-options');
        optionsContainer.innerHTML = '';
        
        countries.forEach(c => {
            const btn = document.createElement('button');
            btn.className = 'btn-option';
            btn.textContent = c.name;
            btn.onclick = () => this.checkAnswer(btn, c);
            optionsContainer.appendChild(btn);
        });
    },

    // 힌트보기 클릭 시 작동 (토글 기능)
    toggleHint() {
        this.hintVisible = !this.hintVisible;
        const hintSec = document.getElementById('hint-section');
        const btn = document.getElementById('btn-hint');
        
        if (this.hintVisible) {
            // 힌트 켜기
            hintSec.classList.remove('hidden');
            const hintImg = document.getElementById('hint-image');
            const hintText = document.getElementById('hint-text');
            
            if (this.currentCountry.hintImage) {
                hintImg.src = this.currentCountry.hintImage;
                hintImg.style.display = 'inline-block';
            } else {
                hintImg.style.display = 'none';
            }
            hintText.textContent = this.currentCountry.hintText || '힌트가 없어요! 잘 생각해 보세요.';
            
            btn.textContent = '❌ 힌트 숨기기';
            btn.classList.remove('btn-yellow');
            btn.classList.add('btn-gray'); /* 회색 버튼으로 전환 효과를 줄 수도 있음 */
        } else {
            // 힌트 끄기
            hintSec.classList.add('hidden');
            btn.textContent = '💡 힌트 보기';
            btn.classList.remove('btn-gray');
            btn.classList.add('btn-yellow');
        }
    },

    // 답을 선택했을 때 체크하는 부분
    checkAnswer(btn, clickedCountry) {
        // 이미 정답이 공개된 상태라면 입력을 처리하지 않음
        if (!document.getElementById('btn-next-flag').classList.contains('hidden')) return;

        const feedback = document.getElementById('flag-feedback');

        // 정답 로직
        if (clickedCountry.code === this.currentCountry.code) {
            btn.classList.add('correct');
            feedback.textContent = '정답이에요! 참 잘했어요 🥳!!';
            feedback.className = 'feedback-text success';
            this.correctAnswers++;
            this.totalQuestions++;
            rewards.answer('flag', true, this.wrongAttempts === 0);
            this.updateScore();
            this.revealAnswers(); // 나머지 처리
        } 
        // 오답 로직
        else {
            btn.classList.add('wrong');
            btn.style.pointerEvents = 'none'; // 이미 고른 오답은 재클릭 방지
            this.wrongAttempts++;
            
            if (this.wrongAttempts >= 2) {
                // 두 번 틀리면 정답을 자동으로 공개하고 카운트 증가 처리
                feedback.textContent = `아쉬워요! 정답은 '${this.currentCountry.name}' 이랍니다!`;
                feedback.className = 'feedback-text error';
                this.totalQuestions++;
                rewards.answer('flag', false, false);
                this.updateScore();
                this.revealAnswers();
            } else {
                // 한 번 틀렸을 때의 재도전 메시지
                feedback.textContent = '앗, 다시 한번 해볼까? 🤔 (기회가 1번 남았어요!)';
                rewards.retry();
                feedback.className = 'feedback-text error';
            }
        }
    },

    // 화면을 잠금하고 "다음 문제" 버튼 띄우기
    revealAnswers() {
        const buttons = document.querySelectorAll('#flag-options .btn-option');
        buttons.forEach(btn => {
            // 혹시 정답을 못맞췄다면 초록색으로 답을 표시해줌
            if (btn.textContent === this.currentCountry.name) {
                btn.classList.add('correct');
            }
            btn.style.pointerEvents = 'none'; // 클릭 방지
        });
        
        document.getElementById('btn-next-flag').classList.remove('hidden');
        document.getElementById('btn-hint').classList.add('hidden'); // 힌트 버튼 숨김
    },

    nextQuestion() {
        this.startNextQuestion();
    }
};
