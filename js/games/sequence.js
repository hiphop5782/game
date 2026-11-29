/**
 * [숫자 패턴 맞추기 게임 로직]
 */
const sequenceGame = {
    totalQuestions: 0,
    correctAnswers: 0,
    currentRule: null,
    currentSequence: [],
    correctOption: 0,
    wrongAttempts: 0,
    hintVisible: false,

    init() {
        this.totalQuestions = 0;
        this.correctAnswers = 0;
        this.updateScore();
        this.startNextQuestion();
    },

    updateScore() {
        document.getElementById('sequence-total').textContent = this.totalQuestions;
        document.getElementById('sequence-score').textContent = this.correctAnswers;
    },

    startNextQuestion() {
        this.wrongAttempts = 0;
        this.hintVisible = false;
        
        // UI 초기화
        document.getElementById('sequence-hint-section').classList.add('hidden');
        document.getElementById('btn-next-sequence').classList.add('hidden');
        document.getElementById('sequence-feedback').textContent = '';
        document.getElementById('sequence-feedback').className = 'feedback-text';
        
        const btnHint = document.getElementById('btn-sequence-hint');
        btnHint.textContent = '💡 힌트 보기';
        btnHint.classList.remove('btn-gray');
        btnHint.classList.add('btn-yellow');
        btnHint.classList.remove('hidden');

        // 규칙 정의: tier는 이 규칙이 처음 나오는 레벨입니다.
        // 레벨 1: 1씩·2씩·반복 / 레벨 2: 10씩·뛰어 세기 추가 / 레벨 3: 피보나치·곱하기 추가 (드물게)
        const level = adaptive.level('sequence');
        const allRules = [
            { type: '+1', hint: '1씩 커지고 있어요!', weight: 10, tier: 1 },
            { type: '+2', hint: '2씩 커지고 있어요!', weight: 10, tier: 1 },
            { type: '-1', hint: '1씩 작아지고 있어요!', weight: 10, tier: 1 },
            { type: 'repeat', hint: '같은 숫자들이 반복되고 있어요!', weight: 10, tier: 1 },
            { type: '+10', hint: '10씩 커지고 있어요!', weight: 10, tier: 2 },
            { type: 'times_table', hint: '구구단 규칙이에요! (일정한 수가 더해짐)', weight: 10, tier: 2 },
            { type: 'fibonacci', hint: '앞의 두 숫자를 더해보세요!', weight: 4, tier: 3 },
            { type: 'multiply', hint: '같은 수를 계속 곱하고 있어요!', weight: 4, tier: 3 }
        ];
        const rules = allRules.filter(rule => rule.tier <= level);

        let totalWeight = rules.reduce((sum, rule) => sum + rule.weight, 0);
        let random = Math.random() * totalWeight;
        for (let rule of rules) {
            if (random < rule.weight) {
                this.currentRule = rule;
                break;
            }
            random -= rule.weight;
        }
        
        let seq = [];
        let startNum = 0;
        
        if (this.currentRule.type === '+1') {
            startNum = Math.floor(Math.random() * 5) + 1; // 1~5
            for(let i=0; i<5; i++) seq.push(startNum + i);
        } else if (this.currentRule.type === '+2') {
            startNum = Math.floor(Math.random() * 5) + 1; // 1~5
            for(let i=0; i<5; i++) seq.push(startNum + (i * 2));
        } else if (this.currentRule.type === '+10') {
            startNum = Math.floor(Math.random() * 5) * 10 + 10; // 10, 20, 30, 40, 50
            for(let i=0; i<5; i++) seq.push(startNum + (i * 10));
        } else if (this.currentRule.type === '-1') {
            startNum = Math.floor(Math.random() * 5) + 5; // 5~9
            for(let i=0; i<5; i++) seq.push(startNum - i);
        } else if (this.currentRule.type === 'repeat') {
            let a = Math.floor(Math.random() * 9) + 1;
            let b = Math.floor(Math.random() * 9) + 1;
            while(a === b) b = Math.floor(Math.random() * 9) + 1;
            seq = [a, b, a, b, a];
        } else if (this.currentRule.type === 'times_table') {
            let table = Math.floor(Math.random() * 7) + 3; // 3단~9단
            startNum = table * (Math.floor(Math.random() * 3) + 1); // table * 1, 2, 3
            for(let i=0; i<5; i++) seq.push(startNum + (i * table));
        } else if (this.currentRule.type === 'fibonacci') {
            let a = Math.floor(Math.random() * 3) + 1; // 1~3
            let b = Math.floor(Math.random() * 3) + 1; // 1~3
            seq = [a, b, a+b, a+2*b, 2*a+3*b];
        } else if (this.currentRule.type === 'multiply') {
            startNum = Math.floor(Math.random() * 3) + 1; // 1~3
            let r = Math.floor(Math.random() * 2) + 2; // 2 or 3
            for(let i=0; i<5; i++) seq.push(startNum * Math.pow(r, i));
        }
        
        this.currentSequence = seq;
        this.correctOption = seq[4];
        
        // 화면에 카드 표시
        const displayContainer = document.getElementById('sequence-display');
        displayContainer.innerHTML = '';
        for(let i=0; i<5; i++) {
            const card = document.createElement('div');
            card.className = 'number-card';
            if (i === 4) {
                card.classList.add('question-mark');
                card.textContent = '?';
            } else {
                card.textContent = seq[i];
            }
            displayContainer.appendChild(card);
        }
        
        // 보기 생성 (정답 1개 + 오답 3개)
        let options = [this.correctOption];
        while(options.length < 4) {
            let offset = Math.floor(Math.random() * 5) + 1;
            let sign = Math.random() > 0.5 ? 1 : -1;
            let fake = this.correctOption + (offset * sign);
            
            if (this.currentRule.type === '+10') {
                fake = this.correctOption + (offset * 10 * sign);
            } else if (this.currentRule.type === 'repeat') {
                fake = Math.floor(Math.random() * 9) + 1;
            } else if (this.currentRule.type === 'fibonacci' || this.currentRule.type === 'multiply') {
                // 결과값이 커질 수 있으므로 오차 범위를 넓게 주어 보기 생성
                let largeOffset = Math.floor(Math.random() * 10) + 1;
                fake = this.correctOption + (largeOffset * sign);
            }
            
            if (fake >= 0 && !options.includes(fake)) {
                options.push(fake);
            }
        }
        
        shuffle(options);
        
        const optionsContainer = document.getElementById('sequence-options');
        optionsContainer.innerHTML = '';
        
        options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'btn-option';
            btn.textContent = opt;
            btn.onclick = () => this.checkAnswer(btn, opt);
            optionsContainer.appendChild(btn);
        });
    },

    toggleHint() {
        this.hintVisible = !this.hintVisible;
        const hintSec = document.getElementById('sequence-hint-section');
        const btn = document.getElementById('btn-sequence-hint');
        const hintText = document.getElementById('sequence-hint-text');
        
        if (this.hintVisible) {
            hintSec.classList.remove('hidden');
            hintText.textContent = this.currentRule.hint;
            
            btn.textContent = '❌ 힌트 숨기기';
            btn.classList.remove('btn-yellow');
            btn.classList.add('btn-gray');
        } else {
            hintSec.classList.add('hidden');
            btn.textContent = '💡 힌트 보기';
            btn.classList.remove('btn-gray');
            btn.classList.add('btn-yellow');
        }
    },

    checkAnswer(btn, clickedOption) {
        if (!document.getElementById('btn-next-sequence').classList.contains('hidden')) return;

        const feedback = document.getElementById('sequence-feedback');

        if (clickedOption === this.correctOption) {
            btn.classList.add('correct');
            feedback.textContent = '딩동댕! 정확해요! 참 잘했어요 🥳';
            feedback.className = 'feedback-text success';
            this.correctAnswers++;
            this.totalQuestions++;
            rewards.answer('sequence', true, this.wrongAttempts === 0);
            this.updateScore();
            this.revealAnswers();
        } else {
            btn.classList.add('wrong');
            btn.style.pointerEvents = 'none';
            this.wrongAttempts++;
            
            if (this.wrongAttempts >= 2) {
                feedback.textContent = `아쉬워요! 정답은 '${this.correctOption}' 이랍니다!`;
                feedback.className = 'feedback-text error';
                this.totalQuestions++;
                rewards.answer('sequence', false, false);
                this.updateScore();
                this.revealAnswers();
            } else {
                feedback.textContent = '앗, 다시 한번 잘 생각해보자! 🤔 (기회 1번 남음)';
                rewards.retry();
                feedback.className = 'feedback-text error';
            }
        }
    },

    revealAnswers() {
        const buttons = document.querySelectorAll('#sequence-options .btn-option');
        buttons.forEach(btn => {
            if (parseInt(btn.textContent) === this.correctOption) {
                btn.classList.add('correct');
            }
            btn.style.pointerEvents = 'none';
        });
        
        // 물음표 카드를 정답으로 바꿈
        const cards = document.querySelectorAll('#sequence-display .number-card');
        if (cards.length > 0) {
            cards[4].textContent = this.correctOption;
            cards[4].classList.remove('question-mark');
            cards[4].style.background = '#A8E6CF';
            cards[4].style.borderColor = '#8FDFBE';
            cards[4].style.color = '#2D3748';
        }
        
        document.getElementById('btn-next-sequence').classList.remove('hidden');
        document.getElementById('btn-sequence-hint').classList.add('hidden');
    },

    nextQuestion() {
        this.startNextQuestion();
    }
};
