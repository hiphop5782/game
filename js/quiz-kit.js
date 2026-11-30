/**
 * [퀴즈 공통 도구]
 * 새 퀴즈 게임이 같은 화면 규칙을 쓰도록 모아 둔 함수들입니다.
 * 화면 id 규칙: `${prefix}-score`, `${prefix}-total`, `${prefix}-options`, `${prefix}-feedback`,
 *             `${prefix}-hint-section`, `btn-${prefix}-hint`, `btn-next-${prefix}`
 */
const quizKit = {
    $(id) {
        return document.getElementById(id);
    },

    updateScore(prefix, game) {
        this.$(`${prefix}-score`).textContent = game.correctAnswers;
        this.$(`${prefix}-total`).textContent = game.totalQuestions;
    },

    // 새 문제를 시작할 때 버튼, 힌트, 피드백을 처음 상태로 되돌립니다.
    resetQuestion(prefix, game) {
        game.wrongAttempts = 0;
        game.hintVisible = false;
        this.$(`${prefix}-hint-section`).classList.add('hidden');
        this.$(`btn-next-${prefix}`).classList.add('hidden');
        const hintBtn = this.$(`btn-${prefix}-hint`);
        hintBtn.classList.remove('hidden', 'btn-gray');
        hintBtn.classList.add('btn-yellow');
        hintBtn.textContent = '💡 힌트 보기';
        this.setFeedback(prefix, '');
    },

    setFeedback(prefix, text, kind = '') {
        const el = this.$(`${prefix}-feedback`);
        el.textContent = text;
        el.className = kind ? `feedback-text ${kind}` : 'feedback-text';
    },

    // 보기 버튼을 그립니다. render(btn, option)로 버튼 안을 채웁니다.
    renderOptions(prefix, options, render, onPick) {
        const box = this.$(`${prefix}-options`);
        box.innerHTML = '';
        options.forEach(option => {
            const btn = document.createElement('button');
            btn.className = 'btn-option';
            render(btn, option);
            btn.onclick = () => onPick(btn, option);
            box.appendChild(btn);
        });
    },

    isLocked(prefix) {
        return !this.$(`btn-next-${prefix}`).classList.contains('hidden');
    },

    /**
     * 보기 하나를 골랐을 때의 공통 흐름 (기회 2번).
     * isRight: 고른 보기가 정답인지, isAnswerBtn(btn): 정답 버튼인지 판별
     */
    pick(prefix, type, game, btn, isRight, isAnswerBtn, messages) {
        if (this.isLocked(prefix)) return;
        if (isRight) {
            btn.classList.add('correct');
            this.setFeedback(prefix, messages.correct, 'success');
            game.correctAnswers++;
            game.totalQuestions++;
            rewards.answer(type, true, game.wrongAttempts === 0);
            this.finishQuestion(prefix, game, isAnswerBtn);
            if (messages.onCorrect) messages.onCorrect();
            return;
        }
        btn.classList.add('wrong');
        btn.style.pointerEvents = 'none';
        game.wrongAttempts++;
        if (game.wrongAttempts >= 2) {
            this.setFeedback(prefix, messages.reveal, 'error');
            game.totalQuestions++;
            rewards.answer(type, false, false);
            this.finishQuestion(prefix, game, isAnswerBtn);
            if (messages.onReveal) messages.onReveal();
        } else {
            this.setFeedback(prefix, messages.retry || '앗, 다시 한번 생각해 볼까? 🤔 (기회 1번 남았어요!)', 'error');
            rewards.retry();
        }
    },

    // 정답을 보여주고 "다음 문제" 버튼을 띄웁니다.
    finishQuestion(prefix, game, isAnswerBtn) {
        this.updateScore(prefix, game);
        this.$(`${prefix}-options`).querySelectorAll('.btn-option').forEach(b => {
            if (isAnswerBtn && isAnswerBtn(b)) b.classList.add('correct');
            b.style.pointerEvents = 'none';
        });
        this.$(`btn-next-${prefix}`).classList.remove('hidden');
        this.$(`btn-${prefix}-hint`).classList.add('hidden');
    },

    toggleHint(prefix, game, fillHint) {
        game.hintVisible = !game.hintVisible;
        const section = this.$(`${prefix}-hint-section`);
        const btn = this.$(`btn-${prefix}-hint`);
        section.classList.toggle('hidden', !game.hintVisible);
        if (game.hintVisible && fillHint) fillHint(section);
        btn.textContent = game.hintVisible ? '❌ 힌트 숨기기' : '💡 힌트 보기';
        btn.classList.toggle('btn-yellow', !game.hintVisible);
        btn.classList.toggle('btn-gray', game.hintVisible);
    },

    // 한국어 음성으로 읽어 줍니다. 소리를 꺼 두었거나 지원하지 않으면 조용히 넘어갑니다.
    speak(text) {
        if (sound.muted || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
        try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'ko-KR';
            utter.rate = 0.8;
            window.speechSynthesis.speak(utter);
        } catch (error) { /* 음성 미지원 기기 */ }
    },

    /**
     * 숫자를 소리 내어 읽을 때 마지막 글자에 받침이 있는지 (조사 선택용).
     * 영·일·삼·육·칠·팔, 십, 백으로 끝나면 받침이 있습니다.
     */
    numberHasBatchim(n) {
        if (n % 10 !== 0) return [1, 3, 6, 7, 8].includes(n % 10);
        return true; // 0(영), 10(십), 100(백)으로 끝나면 모두 받침이 있습니다.
    },
    // 예: josaNum(5, '은', '는') → "5는", josaNum(6, '은', '는') → "6은"
    josaNum(n, withBatchim, withoutBatchim) {
        return `${n}${this.numberHasBatchim(n) ? withBatchim : withoutBatchim}`;
    },

    randomInt(min, max) {
        return min + Math.floor(Math.random() * (max - min + 1));
    },

    pickOne(list) {
        return list[Math.floor(Math.random() * list.length)];
    }
};
