/**
 * [한글 소리 블록 게임 로직]
 * 자음과 모음을 합치고, 받침을 붙이고, 글자를 소리 조각으로 나눠 봅니다.
 * 글자를 소리 단위로 합치고 나누는 힘(음운 인식)은 읽기 능력의 가장 중요한 기초입니다.
 *
 * 레벨: 1 = 자음+모음 합치기, 2 = 받침 붙이기·받침 소리 찾기, 3 = 글자 나누기(겹모음·쌍자음 포함)
 */
const HANGUL = {
    CHO: ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'],
    JUNG: ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'],
    JONG: ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'],

    BASIC_CHO: ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'],
    BASIC_JUNG: ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ'],
    EASY_JONG: ['ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ'],
    DOUBLE_CHO: ['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'],
    COMPLEX_JUNG: ['ㅐ', 'ㅔ', 'ㅘ', 'ㅝ', 'ㅚ', 'ㅟ', 'ㅢ'],

    // 헷갈리기 쉬운 짝: 나누기 문제의 오답 보기에 씁니다.
    SIMILAR: {
        'ㄱ': ['ㄲ', 'ㅋ'], 'ㄲ': ['ㄱ', 'ㅋ'], 'ㅋ': ['ㄱ', 'ㄲ'],
        'ㄷ': ['ㄸ', 'ㅌ'], 'ㄸ': ['ㄷ', 'ㅌ'], 'ㅌ': ['ㄷ', 'ㄸ'],
        'ㅂ': ['ㅃ', 'ㅍ'], 'ㅃ': ['ㅂ', 'ㅍ'], 'ㅍ': ['ㅂ', 'ㅃ'],
        'ㅅ': ['ㅆ', 'ㅈ'], 'ㅆ': ['ㅅ', 'ㅉ'], 'ㅈ': ['ㅉ', 'ㅊ'], 'ㅉ': ['ㅈ', 'ㅊ'], 'ㅊ': ['ㅈ', 'ㅉ'],
        'ㅐ': ['ㅔ', 'ㅒ'], 'ㅔ': ['ㅐ', 'ㅖ'], 'ㅘ': ['ㅝ', 'ㅗ'], 'ㅝ': ['ㅘ', 'ㅜ'], 'ㅚ': ['ㅟ', 'ㅙ'], 'ㅟ': ['ㅚ', 'ㅢ'], 'ㅢ': ['ㅟ', 'ㅡ'],
        'ㄴ': ['ㅁ', 'ㅇ'], 'ㅁ': ['ㄴ', 'ㅂ'], 'ㅇ': ['ㄴ', 'ㅁ'], 'ㄹ': ['ㄴ', 'ㅁ']
    },

    compose(cho, jung, jong = '') {
        return String.fromCharCode(0xAC00 + (this.CHO.indexOf(cho) * 21 + this.JUNG.indexOf(jung)) * 28 + this.JONG.indexOf(jong));
    },

    // 자음 이름 대신 읽기 쉬운 "소리"로 보여줍니다: ㄱ → 그, ㅏ → 아, 받침 ㄴ → 은
    choSound(cho) { return this.compose(cho, 'ㅡ'); },
    jungSound(jung) { return this.compose('ㅇ', jung); },
    jongSound(jong) { return this.compose('ㅇ', 'ㅡ', jong); }
};

// 받침 소리 찾기용 낱말 (그림과 함께)
const BATCHIM_WORDS = [
    { word: '달', emoji: '🌙', jong: 'ㄹ' }, { word: '곰', emoji: '🐻', jong: 'ㅁ' },
    { word: '별', emoji: '⭐', jong: 'ㄹ' }, { word: '밥', emoji: '🍚', jong: 'ㅂ' },
    { word: '책', emoji: '📚', jong: 'ㄱ' }, { word: '컵', emoji: '🥤', jong: 'ㅂ' },
    { word: '공', emoji: '⚽', jong: 'ㅇ' }, { word: '문', emoji: '🚪', jong: 'ㄴ' },
    { word: '귤', emoji: '🍊', jong: 'ㄹ' }, { word: '빵', emoji: '🍞', jong: 'ㅇ' },
    { word: '집', emoji: '🏠', jong: 'ㅂ' }, { word: '산', emoji: '⛰️', jong: 'ㄴ' },
    { word: '뱀', emoji: '🐍', jong: 'ㅁ' }, { word: '말', emoji: '🐴', jong: 'ㄹ' },
    { word: '수박', emoji: '🍉', jong: 'ㄱ' }, { word: '사람', emoji: '🧑', jong: 'ㅁ' },
    { word: '가방', emoji: '🎒', jong: 'ㅇ' }, { word: '연필', emoji: '✏️', jong: 'ㄹ' },
    { word: '시계', emoji: '⏰', jong: '' }, { word: '나비', emoji: '🦋', jong: '' }
];

const hangulGame = {
    prefix: 'hangul',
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

    startNextQuestion() {
        quizKit.resetQuestion(this.prefix, this);
        const level = adaptive.level('hangul');
        const kinds = { 1: ['combine'], 2: ['batchim', 'batchim', 'endSound'], 3: ['split', 'split', 'batchim'] }[level];
        const kind = quizKit.pickOne(kinds);
        this.question = this[`make_${kind}`](level);
        this.render();
    },

    // 서로 다른 보기 4개를 만듭니다. makeWrong()이 정답과 다른 값을 돌려줄 때까지 반복합니다.
    buildOptions(answer, makeWrong) {
        const options = [answer];
        let guard = 0;
        while (options.length < 4 && guard++ < 200) {
            const wrong = makeWrong();
            if (wrong && !options.includes(wrong)) options.push(wrong);
        }
        return shuffle(options);
    },

    make_combine() {
        const cho = quizKit.pickOne(HANGUL.BASIC_CHO);
        const jung = quizKit.pickOne(HANGUL.BASIC_JUNG);
        const answer = HANGUL.compose(cho, jung);
        return {
            kind: 'combine',
            title: '두 소리를 합치면 어떤 글자가 될까요?',
            blocks: [cho, jung],
            answer,
            speakText: answer,
            options: this.buildOptions(answer, () => {
                const changeCho = Math.random() < 0.5;
                return HANGUL.compose(
                    changeCho ? quizKit.pickOne(HANGUL.BASIC_CHO) : cho,
                    changeCho && Math.random() < 0.5 ? jung : quizKit.pickOne(HANGUL.BASIC_JUNG)
                );
            }),
            hint: `${cho} 소리는 "${HANGUL.choSound(cho)}", ${jung} 소리는 "${HANGUL.jungSound(jung)}". 두 소리를 빠르게 이어서 읽어 보세요!`
        };
    },

    make_batchim(level) {
        const choPool = level >= 3 ? [...HANGUL.BASIC_CHO, ...HANGUL.DOUBLE_CHO] : HANGUL.BASIC_CHO;
        const cho = quizKit.pickOne(choPool);
        const jung = quizKit.pickOne(HANGUL.BASIC_JUNG);
        const jong = quizKit.pickOne(HANGUL.EASY_JONG);
        const base = HANGUL.compose(cho, jung);
        const answer = HANGUL.compose(cho, jung, jong);
        return {
            kind: 'batchim',
            title: '받침을 붙이면 어떤 글자가 될까요?',
            blocks: [base, jong],
            answer,
            speakText: answer,
            options: this.buildOptions(answer, () => {
                const r = Math.random();
                if (r < 0.6) return HANGUL.compose(cho, jung, quizKit.pickOne(HANGUL.EASY_JONG));
                if (r < 0.8) return HANGUL.compose(cho, quizKit.pickOne(HANGUL.BASIC_JUNG), jong);
                return HANGUL.compose(quizKit.pickOne(HANGUL.BASIC_CHO), jung, jong);
            }),
            hint: `"${base}" 소리를 내고 나서 받침 ${jong} 소리("${HANGUL.jongSound(jong)}"의 끝소리)로 입을 닫아 보세요.`
        };
    },

    make_endSound() {
        const item = quizKit.pickOne(BATCHIM_WORDS);
        const answer = item.jong || '받침 없음';
        const choices = [...HANGUL.EASY_JONG, '받침 없음'];
        return {
            kind: 'endSound',
            title: '마지막 글자의 받침은 무엇일까요?',
            picture: item.emoji,
            word: item.word,
            answer,
            speakText: item.word,
            options: this.buildOptions(answer, () => quizKit.pickOne(choices)),
            hint: `"${item.word}" 낱말을 아주 천천히 말해 보세요. 마지막에 입이나 혀가 어떻게 멈추나요?`
        };
    },

    make_split() {
        const useDouble = Math.random() < 0.5;
        const cho = quizKit.pickOne(useDouble ? HANGUL.DOUBLE_CHO : HANGUL.BASIC_CHO);
        const jung = quizKit.pickOne(useDouble ? HANGUL.BASIC_JUNG : HANGUL.COMPLEX_JUNG);
        const jong = Math.random() < 0.6 ? quizKit.pickOne(HANGUL.EASY_JONG) : '';
        const letter = HANGUL.compose(cho, jung, jong);
        const format = (c, v, j) => [c, v, j].filter(Boolean).join(' + ');
        const answer = format(cho, jung, jong);
        // 헷갈리기 쉬운 짝이 있으면 그걸로, 없으면 같은 종류의 다른 자모로 바꿉니다.
        const swapFrom = (x, pool) => {
            const similar = HANGUL.SIMILAR[x];
            if (similar && Math.random() < 0.7) return quizKit.pickOne(similar);
            return quizKit.pickOne(pool.filter(p => p !== x));
        };
        const swap = (x, part) => {
            if (part === 0) return swapFrom(x, [...HANGUL.BASIC_CHO, ...HANGUL.DOUBLE_CHO]);
            if (part === 1) return swapFrom(x, [...HANGUL.BASIC_JUNG, ...HANGUL.COMPLEX_JUNG]);
            return swapFrom(x, HANGUL.EASY_JONG);
        };
        return {
            kind: 'split',
            title: '이 글자를 소리 조각으로 나누면?',
            letter,
            answer,
            speakText: letter,
            options: this.buildOptions(answer, () => {
                const part = quizKit.randomInt(0, jong ? 2 : 1);
                return format(part === 0 ? swap(cho, 0) : cho, part === 1 ? swap(jung, 1) : jung, part === 2 ? swap(jong, 2) : jong);
            }),
            hint: `"${letter}" 글자를 천천히 읽으며 처음 소리, 가운데 소리${jong ? ', 받침 소리' : ''}를 하나씩 떼어 보세요.`
        };
    },

    render() {
        const q = this.question;
        document.getElementById('hangul-title').textContent = q.title;
        const stage = document.getElementById('hangul-stage');
        stage.innerHTML = '';
        const block = (text, cls = 'hangul-block') => {
            const el = document.createElement('span');
            el.className = cls;
            el.textContent = text;
            stage.appendChild(el);
        };

        if (q.kind === 'combine' || q.kind === 'batchim') {
            block(q.blocks[0]);
            block('+', 'hangul-plus');
            block(q.blocks[1], 'hangul-block hangul-block-accent');
            block('=', 'hangul-plus');
            block('?', 'hangul-block hangul-block-question');
        } else if (q.kind === 'endSound') {
            block(q.picture, 'hangul-picture');
            block(q.word, 'hangul-block hangul-word');
        } else {
            block(q.letter, 'hangul-block hangul-big');
        }

        quizKit.renderOptions(this.prefix, q.options, (btn, opt) => {
            btn.textContent = opt;
            btn.classList.add('hangul-option');
            btn.dataset.value = opt;
        }, (btn, opt) => this.checkAnswer(btn, opt));
    },

    checkAnswer(btn, opt) {
        const q = this.question;
        quizKit.pick(this.prefix, 'hangul', this, btn, opt === q.answer, b => b.dataset.value === q.answer, {
            correct: `딩동댕! "${q.speakText}" 맞아요! 🎉`,
            reveal: `아쉬워요! 정답은 "${q.answer}"!`,
            onCorrect: () => quizKit.speak(q.speakText),
            onReveal: () => quizKit.speak(q.speakText)
        });
    },

    toggleHint() {
        quizKit.toggleHint(this.prefix, this, (section) => {
            section.querySelector('p').textContent = this.question.hint;
        });
    },

    nextQuestion() {
        this.startNextQuestion();
    }
};
