/**
 * [수직선 점프 게임 로직]
 * 숫자가 수직선의 어디쯤인지 눌러서 개구리를 점프시킵니다.
 * 수의 크기를 "위치"로 느끼는 감각(수직선 어림하기)은 초등 수학 성취와 관련이 깊다고 알려져 있습니다.
 *
 * 레벨: 1 = 0~10 (눈금 있음), 2 = 0~20 (5마다 눈금), 3 = 0~100 (양 끝만)
 */
const numberLineGame = {
    prefix: 'numline',
    totalQuestions: 0,
    correctAnswers: 0,
    wrongAttempts: 0,
    hintVisible: false,
    target: 0,
    config: null,
    locked: false,

    levels: {
        1: { max: 10, tickEvery: 1, tolerance: 0 },
        2: { max: 20, tickEvery: 5, tolerance: 1 },
        3: { max: 100, tickEvery: 100, tolerance: 5 }
    },

    // SVG 안에서 수직선이 차지하는 x 범위
    lineStart: 60,
    lineEnd: 940,
    lineY: 120,

    init() {
        this.totalQuestions = 0;
        this.correctAnswers = 0;
        quizKit.updateScore(this.prefix, this);
        this.startNextQuestion();
    },

    startNextQuestion() {
        quizKit.resetQuestion(this.prefix, this);
        this.locked = false;
        this.config = this.levels[adaptive.level('numberLine')];
        const { max } = this.config;
        // 양 끝 숫자는 너무 쉬우므로 빼고 고릅니다.
        const margin = max === 100 ? 3 : 1;
        this.target = quizKit.randomInt(margin, max - margin);
        document.getElementById('numline-target').textContent = this.target;
        document.getElementById('numline-josa').textContent = quizKit.numberHasBatchim(this.target) ? '은' : '는';
        this.drawLine();
    },

    xFor(value) {
        return this.lineStart + (value / this.config.max) * (this.lineEnd - this.lineStart);
    },

    drawLine() {
        const svg = document.getElementById('numline-svg');
        const { max, tickEvery } = this.config;
        const ns = 'http://www.w3.org/2000/svg';
        svg.innerHTML = '';

        const make = (tag, attrs, text) => {
            const el = document.createElementNS(ns, tag);
            Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
            if (text !== undefined) el.textContent = text;
            svg.appendChild(el);
            return el;
        };

        // 누르기 쉬운 넓은 투명 영역
        make('rect', { x: 0, y: 40, width: 1000, height: 140, fill: 'transparent', class: 'numline-hit' });
        make('line', { x1: this.lineStart, y1: this.lineY, x2: this.lineEnd, y2: this.lineY, class: 'numline-axis' });
        for (let v = 0; v <= max; v += tickEvery) {
            const big = v === 0 || v === max;
            make('line', { x1: this.xFor(v), y1: this.lineY - (big ? 22 : 14), x2: this.xFor(v), y2: this.lineY + (big ? 22 : 14), class: 'numline-tick' });
        }
        make('text', { x: this.xFor(0), y: this.lineY + 60, class: 'numline-label' }, '0');
        make('text', { x: this.xFor(max), y: this.lineY + 60, class: 'numline-label' }, String(max));
        this.hintGroup = make('g', { class: 'numline-hint hidden' });
        this.frog = make('text', { x: this.xFor(0), y: this.lineY - 30, class: 'numline-frog' }, '🐸');
        this.answerMark = make('text', { x: 0, y: this.lineY - 88, class: 'numline-answer hidden' }, '🚩');

        svg.onpointerdown = (event) => this.onTap(event);
    },

    // 화면 좌표를 SVG 좌표로 바꿔서 수직선 위의 값으로 계산합니다.
    valueFromEvent(event) {
        const svg = document.getElementById('numline-svg');
        const point = svg.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        const local = point.matrixTransform(svg.getScreenCTM().inverse());
        const ratio = (local.x - this.lineStart) / (this.lineEnd - this.lineStart);
        // 가장 가까운 자연수로 맞춥니다.
        return Math.round(Math.max(0, Math.min(1, ratio)) * this.config.max);
    },

    onTap(event) {
        if (this.locked) return;
        event.preventDefault();
        const value = this.valueFromEvent(event);
        this.jumpFrog(value);

        const diff = value - this.target;
        if (Math.abs(diff) <= this.config.tolerance) {
            this.locked = true;
            this.correctAnswers++;
            this.totalQuestions++;
            const exact = diff === 0 ? '딱 맞았어요!' : `아주 가까워요! (${value})`;
            quizKit.setFeedback(this.prefix, `🎉 ${exact} ${quizKit.josaNum(this.target, '은', '는')} 바로 여기예요.`, 'success');
            rewards.answer('numberLine', true, this.wrongAttempts === 0);
            this.showAnswer();
            this.finish();
            return;
        }

        this.wrongAttempts++;
        if (this.wrongAttempts >= 2) {
            this.locked = true;
            this.totalQuestions++;
            quizKit.setFeedback(this.prefix, `아쉬워요! ${quizKit.josaNum(this.target, '은', '는')} 깃발 🚩 자리예요.`, 'error');
            rewards.answer('numberLine', false, false);
            this.showAnswer();
            this.finish();
        } else {
            const direction = diff < 0 ? '조금 더 오른쪽이에요 ➡️' : '⬅️ 조금 더 왼쪽이에요';
            quizKit.setFeedback(this.prefix, `${value}에 내렸어요. ${direction} (기회 1번 남았어요!)`, 'error');
            rewards.retry();
        }
    },

    jumpFrog(value) {
        this.frog.setAttribute('x', this.xFor(value));
        this.frog.classList.remove('jump');
        // 애니메이션을 다시 시작하려면 한 프레임 쉬어야 합니다.
        void this.frog.getBBox();
        this.frog.classList.add('jump');
    },

    showAnswer() {
        this.answerMark.setAttribute('x', this.xFor(this.target));
        this.answerMark.classList.remove('hidden');
    },

    finish() {
        quizKit.updateScore(this.prefix, this);
        document.getElementById('btn-next-numline').classList.remove('hidden');
        document.getElementById('btn-numline-hint').classList.add('hidden');
    },

    toggleHint() {
        quizKit.toggleHint(this.prefix, this, (section) => {
            const mid = this.config.max / 2;
            const side = this.target < mid ? '작으니까 왼쪽' : this.target > mid ? '크니까 오른쪽' : '같으니까 가운데';
            section.querySelector('p').textContent =
                `수직선의 딱 가운데는 ${quizKit.josaNum(mid, '이에요', '예요')}. ${quizKit.josaNum(this.target, '은', '는')} ${mid}보다 ${side}에 있어요!`;
        });
        // 가운데 눈금을 수직선 위에 표시합니다.
        const ns = 'http://www.w3.org/2000/svg';
        this.hintGroup.innerHTML = '';
        if (this.hintVisible) {
            const mid = this.config.max / 2;
            const tick = document.createElementNS(ns, 'line');
            [['x1', this.xFor(mid)], ['y1', this.lineY - 22], ['x2', this.xFor(mid)], ['y2', this.lineY + 22]].forEach(([k, v]) => tick.setAttribute(k, v));
            const label = document.createElementNS(ns, 'text');
            label.setAttribute('x', this.xFor(mid));
            label.setAttribute('y', this.lineY + 60);
            label.textContent = String(mid);
            this.hintGroup.append(tick, label);
        }
        this.hintGroup.classList.toggle('hidden', !this.hintVisible);
    },

    nextQuestion() {
        this.startNextQuestion();
    }
};
