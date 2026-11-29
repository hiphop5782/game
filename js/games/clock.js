/**
 * [시계 읽기 게임 로직]
 */
const clockGame = {
    totalQuestions: 0,
    correctAnswers: 0,
    currentTimeObj: null,
    hintVisible: false,
    wrongAttempts: 0,

    init() {
        this.totalQuestions = 0;
        this.correctAnswers = 0;
        this.updateScore();
        this.startNextQuestion();
    },

    updateScore() {
        document.getElementById('clock-total').textContent = this.totalQuestions;
        document.getElementById('clock-score').textContent = this.correctAnswers;
    },

    startNextQuestion() {
        this.hintVisible = false;
        this.wrongAttempts = 0;
        // UI 초기화
        document.getElementById('btn-next-clock').classList.add('hidden');
        
        const btnHint = document.getElementById('btn-clock-hint');
        btnHint.classList.remove('hidden');
        btnHint.textContent = '💡 힌트 보기';
        btnHint.classList.remove('btn-gray');
        btnHint.classList.add('btn-yellow');
        document.getElementById('clock-feedback').textContent = '';
        document.getElementById('clock-feedback').className = 'feedback-text';
        
        // 시계판 숫자 가리기
        document.querySelector('.analog-clock').classList.remove('show-numbers');

        // 난이도별 시간 랜덤 추출
        const level = adaptive.level('clock');
        this.currentTimeObj = getRandomTime(level);
        
        // 시계 바늘 각도 계산 및 CSS 회전(Transform) 반영 !!
        const hourHand = document.getElementById('hour-hand');
        const minHand = document.getElementById('min-hand');
        
        // 분침: 60분에 360도 즉, 1분당 6도 회전
        const minAngle = this.currentTimeObj.m * 6;
        // 시침: 12시간에 360도 (1시간에 30도) + 분에 비례한 이동(1분당 0.5도)
        const hourAngle = (this.currentTimeObj.h % 12) * 30 + (this.currentTimeObj.m * 0.5);
        
        hourHand.style.transform = `rotate(${hourAngle}deg)`;
        minHand.style.transform = `rotate(${minAngle}deg)`;

        // 객관식 4개 생성 (오답 3개 + 정답 1개)
        let options = [this.currentTimeObj];
        while(options.length < 4) {
            let fakeTime = getRandomTime(level);
            // 보기 안에 동일한 시간이 없도록 확인
            if (!options.some(t => t.digital === fakeTime.digital)) {
                options.push(fakeTime);
            }
        }
        
        // 보기 무작위 섞기
        shuffle(options);

        const optionsContainer = document.getElementById('clock-options');
        optionsContainer.innerHTML = '';

        // 보기 버튼 렌더링
        options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'btn-option';
            // "3시 정각", "3시 30분" 등 읽기 쉬운 문자로 선택지 제공
            btn.textContent = opt.str; 
            btn.onclick = () => this.checkAnswer(btn, opt);
            optionsContainer.appendChild(btn);
        });
    },
    
    toggleHint() {
        this.hintVisible = !this.hintVisible;
        const clock = document.querySelector('.analog-clock');
        const btn = document.getElementById('btn-clock-hint');

        if (this.hintVisible) {
            clock.classList.add('show-numbers');
            btn.textContent = '❌ 힌트 숨기기';
            btn.classList.remove('btn-yellow');
            btn.classList.add('btn-gray');
        } else {
            clock.classList.remove('show-numbers');
            btn.textContent = '💡 힌트 보기';
            btn.classList.remove('btn-gray');
            btn.classList.add('btn-yellow');
        }
    },

    checkAnswer(btn, clickedTime) {
        if (!document.getElementById('btn-next-clock').classList.contains('hidden')) return;

        const feedback = document.getElementById('clock-feedback');

        // 정답인 경우
        if (clickedTime.digital === this.currentTimeObj.digital) {
            btn.classList.add('correct');
            feedback.textContent = '딩동댕! 정말 잘 맞췄어요! ⏰';
            feedback.className = 'feedback-text success';
            this.correctAnswers++;
            this.totalQuestions++;
            rewards.answer('clock', true, this.wrongAttempts === 0);
            this.updateScore();
            this.revealAnswers();
        } 
        // 오답인 경우
        else {
            btn.classList.add('wrong');
            btn.style.pointerEvents = 'none'; // 오답버튼 비활성화
            this.wrongAttempts++;
            
            if (this.wrongAttempts >= 2) {
                feedback.textContent = `아쉬워요! 정답은 '${this.currentTimeObj.str}' 이었어요!`;
                feedback.className = 'feedback-text error';
                
                // 정답 버튼 힌트 표시 (revealAnswers에서 일괄 처리되지만 시각적 보완용)
                const buttons = document.querySelectorAll('#clock-options .btn-option');
                buttons.forEach(b => {
                    if (b.textContent === this.currentTimeObj.str) {
                        b.classList.add('correct');
                    }
                });
                
                this.totalQuestions++;
                rewards.answer('clock', false, false);
                this.updateScore();
                this.revealAnswers();
            } else {
                feedback.textContent = '앗, 시간을 다시 한 번 자세히 볼까? 🤔 (기회 1번 남음!)';
                rewards.retry();
                feedback.className = 'feedback-text error';
            }
        }
    },

    // 선택 후 버튼 비활성화 및 다음 버튼 생성을 담당
    revealAnswers() {
        const buttons = document.querySelectorAll('#clock-options .btn-option');
        buttons.forEach(btn => {
            btn.style.pointerEvents = 'none'; // 클릭 방지
        });
        document.getElementById('btn-next-clock').classList.remove('hidden');
        document.getElementById('btn-clock-hint').classList.add('hidden'); // 힌트 버튼 숨김
    },

    nextQuestion() {
        this.startNextQuestion();
    }
};
