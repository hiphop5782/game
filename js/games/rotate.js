/**
 * [도형 돌리기 게임 로직]
 * 왼쪽 블록을 돌렸을 때 똑같아지는 블록을 고릅니다. 뒤집힌(거울) 모양은 아무리 돌려도 같아지지 않습니다.
 * 머릿속으로 도형을 돌려 보는 힘(심적 회전)은 공간 능력의 핵심이고, 공간 능력은 수학 학습과 관련이 깊습니다.
 *
 * 레벨: 1 = 4칸 블록, 보기 3개 / 2 = 4~5칸 블록, 보기 4개 / 3 = 5칸 블록, 오답이 모두 거울 모양
 */
const ROTATE_SHAPES = {
    // 거울에 비추면 다른 모양이 되는(비대칭) 블록만 씁니다.
    small: [
        [[0, 0], [0, 1], [0, 2], [1, 2]],          // L
        [[1, 0], [2, 0], [0, 1], [1, 1]],          // S
        [[0, 0], [1, 0], [2, 0], [2, 1]]           // 누운 L
    ],
    big: [
        [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],  // F
        [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],  // 긴 L
        [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]],  // N
        [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],  // P
        [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]],  // Y
        [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]]   // Z
    ]
};

const rotateGame = {
    prefix: 'rotate',
    totalQuestions: 0,
    correctAnswers: 0,
    wrongAttempts: 0,
    hintVisible: false,
    question: null,

    init() {
        this.totalQuestions = 0;
        this.correctAnswers = 0;
        quizKit.updateScore(this.prefix, this);
        this.startNextQuestion();
    },

    // 칸 목록의 순서를 지킨 채로 좌표만 바꿉니다. (힌트에서 같은 칸을 짚기 위해)
    normalize(cells) {
        const minX = Math.min(...cells.map(c => c[0]));
        const minY = Math.min(...cells.map(c => c[1]));
        return cells.map(([x, y]) => [x - minX, y - minY]);
    },
    rotate90(cells) {
        return this.normalize(cells.map(([x, y]) => [-y, x]));
    },
    rotateTimes(cells, times) {
        let out = this.normalize(cells);
        for (let i = 0; i < times; i++) out = this.rotate90(out);
        return out;
    },
    mirror(cells) {
        return this.normalize(cells.map(([x, y]) => [-x, y]));
    },
    // 모양 비교용 열쇠: 칸 순서와 상관없이 같은 모양이면 같은 문자열
    key(cells) {
        return this.normalize(cells).map(c => c.join(',')).sort().join('|');
    },
    // 돌려서 같아질 수 있는지
    sameByRotation(a, b) {
        const target = this.key(b);
        for (let t = 0; t < 4; t++) if (this.key(this.rotateTimes(a, t)) === target) return true;
        return false;
    },

    startNextQuestion() {
        quizKit.resetQuestion(this.prefix, this);
        const level = adaptive.level('rotate');
        const pool = level === 1 ? ROTATE_SHAPES.small : level === 2 ? [...ROTATE_SHAPES.small, ...ROTATE_SHAPES.big] : ROTATE_SHAPES.big;
        const base = quizKit.pickOne(pool);
        const optionCount = level === 1 ? 3 : 4;

        const target = this.rotateTimes(base, quizKit.randomInt(0, 3));
        // 정답: 0도가 아닌 회전
        const answer = this.rotateTimes(target, quizKit.randomInt(1, 3));
        const options = [{ cells: answer, correct: true }];
        const used = new Set([this.key(answer)]);

        const addWrong = (cells) => {
            const k = this.key(cells);
            if (used.has(k) || this.sameByRotation(cells, target)) return false;
            used.add(k);
            options.push({ cells, correct: false });
            return true;
        };

        let guard = 0;
        while (options.length < optionCount && guard++ < 100) {
            // 레벨 3은 거울 모양을 우선 쓰고, 대칭 블록이라 거울 모양이 모자라면 다른 블록으로 채웁니다.
            const useMirror = level === 3 ? guard < 40 : (options.length === 1 || Math.random() < 0.6);
            if (useMirror) {
                addWrong(this.rotateTimes(this.mirror(target), quizKit.randomInt(0, 3)));
            } else {
                const other = quizKit.pickOne(pool.filter(s => s !== base));
                addWrong(this.rotateTimes(Math.random() < 0.5 ? this.mirror(other) : other, quizKit.randomInt(0, 3)));
            }
        }

        this.question = { target, options: shuffle(options) };
        this.render();
    },

    drawShape(cells, container, markFirst) {
        const w = Math.max(...cells.map(c => c[0])) + 1;
        const h = Math.max(...cells.map(c => c[1])) + 1;
        const grid = document.createElement('div');
        grid.className = 'rotate-shape';
        grid.style.gridTemplateColumns = `repeat(${w}, var(--cell))`;
        grid.style.gridTemplateRows = `repeat(${h}, var(--cell))`;
        cells.forEach(([x, y], i) => {
            const cell = document.createElement('span');
            cell.className = 'rotate-cell' + (markFirst && i === 0 ? ' rotate-cell-mark' : '');
            cell.style.gridColumn = String(x + 1);
            cell.style.gridRow = String(y + 1);
            grid.appendChild(cell);
        });
        container.appendChild(grid);
        return grid;
    },

    render(markFirst = false) {
        const stage = document.getElementById('rotate-target');
        stage.innerHTML = '';
        this.drawShape(this.question.target, stage, markFirst);

        quizKit.renderOptions(this.prefix, this.question.options, (btn, opt) => {
            btn.classList.add('rotate-option');
            btn.dataset.correct = opt.correct ? '1' : '0';
            btn.setAttribute('aria-label', '블록 보기');
            this.drawShape(opt.cells, btn, markFirst && opt.correct);
        }, (btn, opt) => this.checkAnswer(btn, opt));
    },

    checkAnswer(btn, opt) {
        quizKit.pick(this.prefix, 'rotate', this, btn, opt.correct, b => b.dataset.correct === '1', {
            correct: '딩동댕! 돌리면 똑같아져요! 🎉',
            reveal: '아쉬워요! 초록색 블록이 돌리면 똑같아지는 모양이에요.',
            retry: '앗, 그건 뒤집힌 모양이거나 다른 모양이에요. 다시 볼까? 🤔 (기회 1번 남았어요!)'
        });
    },

    // 힌트: 왼쪽 블록과 정답 블록의 같은 칸에 별을 표시합니다.
    toggleHint() {
        quizKit.toggleHint(this.prefix, this, (section) => {
            section.querySelector('p').textContent = '⭐ 별이 있는 칸을 따라가 보세요. 블록을 손으로 돌린다고 생각해 봐요!';
        });
        // 이미 고른 오답 표시는 유지해야 하므로 별 표시만 다시 붙입니다.
        const mark = this.hintVisible;
        const firstTarget = document.querySelector('#rotate-target .rotate-cell');
        if (firstTarget) firstTarget.classList.toggle('rotate-cell-mark', mark);
        document.querySelectorAll('#rotate-options .btn-option').forEach(btn => {
            const first = btn.querySelector('.rotate-cell');
            if (first && btn.dataset.correct === '1') first.classList.toggle('rotate-cell-mark', mark);
        });
    },

    nextQuestion() {
        this.startNextQuestion();
    }
};
