/**
 * [반대로 눌러요 게임 로직]
 * 해(☀️)가 나오면 "밤", 달(🌙)이 나오면 "낮"을 누릅니다. 보이는 대로 누르고 싶은 마음을 참는 연습입니다.
 * 참는 힘(억제 조절)과 규칙 바꾸기(인지 유연성)는 실행 기능의 핵심이며, 학교생활 적응과 관련이 깊습니다.
 *
 * 한 판 = 10문제. 8개 이상 맞히면 통과입니다.
 * 레벨: 1 = 항상 반대로(3초) / 2 = 항상 반대로(2초) / 3 = 테두리 색으로 규칙이 바뀜(초록=똑같이, 빨강=반대로, 2.5초)
 */
const oppositeGame = {
    prefix: 'opposite',
    totalQuestions: 0,   // 진행한 판 수
    correctAnswers: 0,   // 통과한 판 수
    wrongAttempts: 0,
    hintVisible: false,
    trialsPerRound: 10,
    passScore: 8,

    levels: {
        1: { timeMs: 3000, switching: false },
        2: { timeMs: 2000, switching: false },
        3: { timeMs: 2500, switching: true }
    },

    round: null,
    timer: null,
    keyHandler: null,

    init() {
        this.stop();
        this.totalQuestions = 0;
        this.correctAnswers = 0;
        quizKit.updateScore(this.prefix, this);
        this.bindKeys();
        this.showReady();
    },

    // 홈으로 나가거나 다른 게임으로 갈 때 타이머를 멈춥니다.
    stop() {
        clearTimeout(this.timer);
        this.timer = null;
        this.round = null;
        if (this.keyHandler) {
            window.removeEventListener('keydown', this.keyHandler);
            this.keyHandler = null;
        }
    },

    bindKeys() {
        this.keyHandler = (event) => {
            const view = document.getElementById('opposite-view');
            if (!view.classList.contains('active') || !this.round) return;
            if (event.key === 'ArrowLeft') { event.preventDefault(); this.press('day'); }
            if (event.key === 'ArrowRight') { event.preventDefault(); this.press('night'); }
        };
        window.addEventListener('keydown', this.keyHandler);
    },

    config() {
        return this.levels[adaptive.level('opposite')];
    },

    ruleText() {
        return this.config().switching
            ? '🟩 초록 테두리면 똑같이, 🟥 빨간 테두리면 반대로 눌러요!'
            : '☀️ 해가 나오면 🌙 밤, 🌙 달이 나오면 ☀️ 낮을 눌러요!';
    },

    showReady() {
        quizKit.resetQuestion(this.prefix, this);
        document.getElementById('opposite-rule').textContent = this.ruleText();
        const card = document.getElementById('opposite-card');
        card.className = 'opposite-card';
        card.textContent = '🌗';
        document.getElementById('opposite-progress').textContent = `${this.trialsPerRound}문제 중 ${this.passScore}개를 맞히면 통과!`;
        document.getElementById('opposite-buttons').classList.add('hidden');
        document.getElementById('btn-opposite-start').classList.remove('hidden');
        document.getElementById('btn-next-opposite').classList.add('hidden');
    },

    // "시작" 버튼과 "다음 판" 버튼이 부릅니다.
    startRound() {
        sound.ensureContext();
        quizKit.resetQuestion(this.prefix, this);
        document.getElementById('opposite-rule').textContent = this.ruleText();
        document.getElementById('btn-opposite-start').classList.add('hidden');
        document.getElementById('opposite-buttons').classList.remove('hidden');
        this.round = { index: 0, hits: 0, current: null, answered: false };
        this.nextTrial();
    },

    nextTrial() {
        const round = this.round;
        if (!round) return;
        if (round.index >= this.trialsPerRound) {
            this.finishRound();
            return;
        }
        const cfg = this.config();
        const stimulus = Math.random() < 0.5 ? 'day' : 'night';
        const same = cfg.switching && Math.random() < 0.5;
        round.current = { stimulus, same };
        round.answered = false;
        round.index++;

        const card = document.getElementById('opposite-card');
        card.className = 'opposite-card show' + (cfg.switching ? (same ? ' rule-same' : ' rule-opposite') : '');
        card.textContent = stimulus === 'day' ? '☀️' : '🌙';
        document.getElementById('opposite-progress').textContent = `${round.index} / ${this.trialsPerRound}   ⭕ ${round.hits}`;

        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.resolve(null), cfg.timeMs);
    },

    press(choice) {
        if (!this.round || this.round.answered) return;
        this.resolve(choice);
    },

    // choice가 null이면 시간이 다 된 것입니다.
    resolve(choice) {
        const round = this.round;
        if (!round || round.answered) return;
        round.answered = true;
        clearTimeout(this.timer);

        const { stimulus, same } = round.current;
        const expected = same ? stimulus : (stimulus === 'day' ? 'night' : 'day');
        const ok = choice === expected;
        if (ok) round.hits++;

        const card = document.getElementById('opposite-card');
        card.classList.add(ok ? 'flash-ok' : 'flash-bad');
        if (ok) sound.play('star');
        else sound.play('wrong');
        quizKit.setFeedback(this.prefix, ok ? '좋아요!' : (choice === null ? '시간이 지났어요 ⏰' : '앗, 반대였어요!'), ok ? 'success' : 'error');
        document.getElementById('opposite-progress').textContent = `${round.index} / ${this.trialsPerRound}   ⭕ ${round.hits}`;

        this.timer = setTimeout(() => this.nextTrial(), 600);
    },

    finishRound() {
        const hits = this.round.hits;
        this.round = null;
        clearTimeout(this.timer);
        const passed = hits >= this.passScore;

        this.totalQuestions++;
        if (passed) this.correctAnswers++;
        quizKit.updateScore(this.prefix, this);
        // 8개 이상이면 통과, 9개 이상이면 "한 번에 맞힘"으로 쳐서 레벨 업에 반영합니다.
        rewards.answer('opposite', passed, hits >= 9);

        const card = document.getElementById('opposite-card');
        card.className = 'opposite-card';
        card.textContent = passed ? '🏅' : '💪';
        document.getElementById('opposite-buttons').classList.add('hidden');
        document.getElementById('opposite-progress').textContent = `${this.trialsPerRound}개 중 ${hits}개 맞혔어요!`;
        quizKit.setFeedback(this.prefix, passed ? '통과! 참는 힘이 쑥쑥 자라요 🎉' : '아깝다! 한 판 더 해 볼까요?', passed ? 'success' : 'error');
        document.getElementById('btn-next-opposite').classList.remove('hidden');
    },

    toggleHint() {
        quizKit.toggleHint(this.prefix, this, (section) => {
            section.querySelector('p').textContent = this.config().switching
                ? '테두리 색을 먼저 보세요. 초록이면 보이는 대로, 빨강이면 반대로! 서두르지 않아도 괜찮아요.'
                : '그림을 보고 바로 누르지 말고, 마음속으로 "반대!"라고 한 번 말한 다음 눌러 보세요.';
        });
    },

    nextQuestion() {
        this.startRound();
    }
};
