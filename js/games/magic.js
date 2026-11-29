/**
 * [마법의 숫자 게임 로직]
 */
const magicGame = {
    totalQuestions: 0,
    correctAnswers: 0,
    currentGrid: [],
    idx: 0,
    val: 0,
    idxA: 0,
    idxB: 0,
    valA: 0,
    valB: 0,
    isLevel2: false,
    wrongAttempts: 0,
    hintVisible: false,

    init() {
        this.totalQuestions = 0;
        this.correctAnswers = 0;
        this.updateScore();
        this.startNextQuestion();
    },

    updateScore() {
        document.getElementById('magic-total').textContent = this.totalQuestions;
        document.getElementById('magic-score').textContent = this.correctAnswers;
    },

    generateMagicSquare() {
        let sq = [[8, 1, 6], [3, 5, 7], [4, 9, 2]];
        let rotations = Math.floor(Math.random() * 4);
        for (let r=0; r<rotations; r++) {
            sq = [
                [sq[2][0], sq[1][0], sq[0][0]],
                [sq[2][1], sq[1][1], sq[0][1]],
                [sq[2][2], sq[1][2], sq[0][2]]
            ];
        }
        if (Math.random() > 0.5) {
            sq = sq.map(row => row.reverse());
        }
        return sq.flat();
    },

    startNextQuestion() {
        this.wrongAttempts = 0;
        this.hintVisible = false;
        this.isLevel2 = adaptive.level('magic') >= 2; // 레벨 1은 빈칸 1개, 레벨 2는 빈칸 2개
        
        document.getElementById('magic-hint-section').classList.add('hidden');
        document.getElementById('btn-next-magic').classList.add('hidden');
        document.getElementById('magic-feedback').textContent = '';
        document.getElementById('magic-feedback').className = 'feedback-text';
        
        const btnHint = document.getElementById('btn-magic-hint');
        btnHint.textContent = '💡 힌트 보기';
        btnHint.classList.remove('btn-gray');
        btnHint.classList.add('btn-yellow');
        btnHint.classList.remove('hidden');

        this.currentGrid = this.generateMagicSquare();
        
        if (this.isLevel2) {
            let indices = shuffle([0,1,2,3,4,5,6,7,8]);
            this.idxA = indices[0];
            this.idxB = indices[1];
            this.valA = this.currentGrid[this.idxA];
            this.valB = this.currentGrid[this.idxB];
            document.querySelector('#magic-view .question-text').textContent = "빈칸 A, B에 들어갈 숫자는 무엇일까요? (레벨 2 🔥)";
        } else {
            this.idx = Math.floor(Math.random() * 9);
            this.val = this.currentGrid[this.idx];
            document.querySelector('#magic-view .question-text').textContent = "물음표(?)에 들어갈 숫자는 무엇일까요?";
        }

        const gridContainer = document.getElementById('magic-grid');
        gridContainer.innerHTML = '';
        for(let i=0; i<9; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            if (this.isLevel2) {
                if (i === this.idxA) {
                    cell.classList.add('missing-a');
                    cell.textContent = 'A';
                } else if (i === this.idxB) {
                    cell.classList.add('missing-b');
                    cell.textContent = 'B';
                } else {
                    cell.textContent = this.currentGrid[i];
                }
            } else {
                if (i === this.idx) {
                    cell.classList.add('missing-single');
                    cell.textContent = '?';
                } else {
                    cell.textContent = this.currentGrid[i];
                }
            }
            gridContainer.appendChild(cell);
        }

        // 힌트 내용 생성
        if (this.isLevel2) {
            document.getElementById('magic-hint-text').innerHTML = 
                `두 칸이 비어있어요!<br>` +
                `<span style="font-size:1.6rem; font-weight:normal; color:#4A4A4A;">가로, 세로, 대각선의 합이 항상 15가 된다는 점을 이용해서 한 칸씩 차근차근 구해보세요! 💪</span>`;
        } else {
            let rowStart = Math.floor(this.idx / 3) * 3;
            let otherVals = [];
            for(let i=0; i<3; i++) {
                if (rowStart + i !== this.idx) {
                    otherVals.push(this.currentGrid[rowStart + i]);
                }
            }
            let sumOther = otherVals[0] + otherVals[1];
            let apples1 = '🍎'.repeat(otherVals[0]);
            let apples2 = '🍎'.repeat(otherVals[1]);
            document.getElementById('magic-hint-text').innerHTML = 
                `${otherVals[0]} 더하기 ${otherVals[1]} 은 ${sumOther} 이에요.<br>` +
                `<span style="font-size:1.5rem">${apples1} + ${apples2}</span><br>` +
                `15가 되려면 🍎가 몇 개 더 필요할까요?`;
        }

        // 객관식 보기 생성
        const optionsContainer = document.getElementById('magic-options');
        optionsContainer.innerHTML = '';
        
        if (this.isLevel2) {
            let correctOpt = `A : ${this.valA}, B : ${this.valB}`;
            let options = [correctOpt];
            let fake1 = `A : ${this.valB}, B : ${this.valA}`;
            if(fake1 !== correctOpt) options.push(fake1);
            
            while(options.length < 4) {
                let rA = Math.floor(Math.random() * 9) + 1;
                let rB = Math.floor(Math.random() * 9) + 1;
                let opt = `A : ${rA}, B : ${rB}`;
                if(!options.includes(opt) && rA !== rB) { // 마방진은 중복 숫자가 없음
                    options.push(opt);
                }
            }
            shuffle(options);

            options.forEach(opt => {
                const btn = document.createElement('button');
                btn.className = 'btn-option';
                btn.dataset.val = opt;
                
                let matchA = opt.match(/A : (\d)/);
                let matchB = opt.match(/B : (\d)/);
                if (matchA && matchB) {
                    btn.innerHTML = `<div style="display:flex; justify-content:center; gap:30px; align-items:center;">` +
                                    `<span><span style="color:#E74C3C; background:#FFE4E1; border:2px solid #FFB7B2; padding:2px 10px; border-radius:8px;">A</span> : ${matchA[1]}</span>` + 
                                    `<span><span style="color:#2980B9; background:#E0F7FA; border:2px solid #A1C4FD; padding:2px 10px; border-radius:8px;">B</span> : ${matchB[1]}</span>` +
                                    `</div>`;
                } else {
                    btn.textContent = opt;
                }
                
                btn.onclick = () => this.checkAnswer(btn, opt, correctOpt);
                optionsContainer.appendChild(btn);
            });
        } else {
            let options = [this.val];
            while(options.length < 4) {
                let r = Math.floor(Math.random() * 9) + 1;
                if(!options.includes(r)) {
                    options.push(r);
                }
            }
            shuffle(options);

            options.forEach(opt => {
                const btn = document.createElement('button');
                btn.className = 'btn-option';
                btn.textContent = opt;
                btn.onclick = () => this.checkAnswer(btn, opt, this.val);
                optionsContainer.appendChild(btn);
            });
        }
    },

    toggleHint() {
        this.hintVisible = !this.hintVisible;
        const hintSec = document.getElementById('magic-hint-section');
        const btn = document.getElementById('btn-magic-hint');
        
        if (this.hintVisible) {
            hintSec.classList.remove('hidden');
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

    checkAnswer(btn, clickedOpt, correctOpt) {
        if (!document.getElementById('btn-next-magic').classList.contains('hidden')) return;
        const feedback = document.getElementById('magic-feedback');

        if (clickedOpt === correctOpt) {
            btn.classList.add('correct');
            feedback.textContent = '딩동댕! 정확해요! 참 잘했어요 🥳';
            feedback.className = 'feedback-text success';
            this.correctAnswers++;
            this.totalQuestions++;
            rewards.answer('magic', true, this.wrongAttempts === 0);
            this.updateScore();
            this.revealAnswers();
        } else {
            btn.classList.add('wrong');
            btn.style.pointerEvents = 'none';
            this.wrongAttempts++;
            
            if (this.wrongAttempts >= 2) {
                feedback.textContent = `아쉬워요! 정답은 '${correctOpt}' 이랍니다!`;
                feedback.className = 'feedback-text error';
                this.totalQuestions++;
                rewards.answer('magic', false, false);
                this.updateScore();
                this.revealAnswers();
            } else {
                feedback.textContent = '앗, 덧셈을 다시 한 번 해볼까? 🤔 (기회 1번 남음)';
                rewards.retry();
                feedback.className = 'feedback-text error';
            }
        }
    },

    revealAnswers() {
        const buttons = document.querySelectorAll('#magic-options .btn-option');
        buttons.forEach(btn => {
            if (this.isLevel2) {
                if (btn.dataset.val === `A : ${this.valA}, B : ${this.valB}`) {
                    btn.classList.add('correct');
                }
            } else {
                if (parseInt(btn.textContent) === this.val) {
                    btn.classList.add('correct');
                }
            }
            btn.style.pointerEvents = 'none';
        });
        
        const cells = document.querySelectorAll('#magic-grid .grid-cell');
        if (this.isLevel2) {
            if (cells[this.idxA]) {
                cells[this.idxA].textContent = this.valA;
                cells[this.idxA].classList.remove('missing-a');
                cells[this.idxA].style.background = '#A8E6CF';
                cells[this.idxA].style.borderColor = '#8FDFBE';
            }
            if (cells[this.idxB]) {
                cells[this.idxB].textContent = this.valB;
                cells[this.idxB].classList.remove('missing-b');
                cells[this.idxB].style.background = '#A8E6CF';
                cells[this.idxB].style.borderColor = '#8FDFBE';
            }
        } else {
            if (cells[this.idx]) {
                cells[this.idx].textContent = this.val;
                cells[this.idx].classList.remove('missing-single');
                cells[this.idx].style.background = '#A8E6CF';
                cells[this.idx].style.borderColor = '#8FDFBE';
            }
        }
        
        document.getElementById('btn-next-magic').classList.remove('hidden');
        document.getElementById('btn-magic-hint').classList.add('hidden');
    },

    nextQuestion() {
        this.startNextQuestion();
    }
};
