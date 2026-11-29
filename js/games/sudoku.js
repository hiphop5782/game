/**
 * [미니 스도쿠 게임 로직]
 */
const sudokuGame = {
    totalQuestions: 0,
    correctAnswers: 0,
    currentGrid: [],
    idxA: 0,
    idxB: 0,
    valA: 0,
    valB: 0,
    wrongAttempts: 0,
    hintVisible: false,

    init() {
        this.totalQuestions = 0;
        this.correctAnswers = 0;
        this.updateScore();
        this.startNextQuestion();
    },

    updateScore() {
        document.getElementById('sudoku-total').textContent = this.totalQuestions;
        document.getElementById('sudoku-score').textContent = this.correctAnswers;
    },

    generateLatinSquare() {
        let base = [[1, 2, 3], [2, 3, 1], [3, 1, 2]];
        let vals = shuffle([1, 2, 3]);
        let sq = base.map(row => row.map(v => vals[v-1]));
        shuffle(sq); // 행 섞기
        let cols = shuffle([0, 1, 2]);
        sq = sq.map(row => [row[cols[0]], row[cols[1]], row[cols[2]]]);
        return sq.flat();
    },

    startNextQuestion() {
        this.wrongAttempts = 0;
        this.hintVisible = false;
        
        document.getElementById('sudoku-hint-section').classList.add('hidden');
        document.getElementById('btn-next-sudoku').classList.add('hidden');
        document.getElementById('sudoku-feedback').textContent = '';
        document.getElementById('sudoku-feedback').className = 'feedback-text';
        
        const btnHint = document.getElementById('btn-sudoku-hint');
        btnHint.textContent = '💡 힌트 보기';
        btnHint.classList.remove('btn-gray');
        btnHint.classList.add('btn-yellow');
        btnHint.classList.remove('hidden');

        const fruits = ['🍎', '🍌', '🍇'];
        let gridNums = this.generateLatinSquare();
        this.currentGrid = gridNums.map(n => fruits[n-1]);
        
        // 2개의 빈칸 선택
        let indices = shuffle([0,1,2,3,4,5,6,7,8]);
        this.idxA = indices[0];
        this.idxB = indices[1];
        this.valA = this.currentGrid[this.idxA];
        this.valB = this.currentGrid[this.idxB];

        // 그리드 렌더링
        const gridContainer = document.getElementById('sudoku-grid');
        gridContainer.innerHTML = '';
        for(let i=0; i<9; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            if (i === this.idxA) {
                cell.classList.add('missing-a');
                cell.textContent = 'A';
            } else if (i === this.idxB) {
                cell.classList.add('missing-b');
                cell.textContent = 'B';
            } else {
                cell.textContent = this.currentGrid[i];
                cell.style.fontSize = '3.5rem'; // 과일 이모지 확대
            }
            gridContainer.appendChild(cell);
        }

        // 객관식 보기 생성
        let correctOpt = `A : ${this.valA}, B : ${this.valB}`;
        let options = [correctOpt];
        
        let fake1 = `A : ${this.valB}, B : ${this.valA}`;
        if(fake1 !== correctOpt) options.push(fake1);
        
        while(options.length < 4) {
            let rA = fruits[Math.floor(Math.random() * 3)];
            let rB = fruits[Math.floor(Math.random() * 3)];
            let opt = `A : ${rA}, B : ${rB}`;
            if(!options.includes(opt)) {
                options.push(opt);
            }
        }
        shuffle(options);

        const optionsContainer = document.getElementById('sudoku-options');
        optionsContainer.innerHTML = '';
        options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'btn-option';
            btn.dataset.val = opt;
            
            // 문자열 기반 추출 (과일 이모지 등 지원)
            let parts = opt.split(', B : ');
            if (parts.length === 2) {
                let fruitA = parts[0].replace('A : ', '');
                let fruitB = parts[1];
                // 콤마를 제거하고 flex gap으로 간격을 넓게 띄워 가독성을 높임
                btn.innerHTML = `<div style="display:flex; justify-content:center; gap:30px; align-items:center;">` +
                                `<span><span style="color:#E74C3C; background:#FFE4E1; border:2px solid #FFB7B2; padding:2px 10px; border-radius:8px;">A</span> : <span style="font-size:2.5rem">${fruitA}</span></span>` + 
                                `<span><span style="color:#2980B9; background:#E0F7FA; border:2px solid #A1C4FD; padding:2px 10px; border-radius:8px;">B</span> : <span style="font-size:2.5rem">${fruitB}</span></span>` +
                                `</div>`;
            } else {
                btn.textContent = opt; // Fallback
            }
            
            btn.onclick = () => this.checkAnswer(btn, opt, correctOpt);
            optionsContainer.appendChild(btn);
        });
    },

    toggleHint() {
        this.hintVisible = !this.hintVisible;
        const hintSec = document.getElementById('sudoku-hint-section');
        const btn = document.getElementById('btn-sudoku-hint');
        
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
        if (!document.getElementById('btn-next-sudoku').classList.contains('hidden')) return;
        const feedback = document.getElementById('sudoku-feedback');

        if (clickedOpt === correctOpt) {
            btn.classList.add('correct');
            feedback.textContent = '딩동댕! 정확해요! 참 잘했어요 🥳';
            feedback.className = 'feedback-text success';
            this.correctAnswers++;
            this.totalQuestions++;
            rewards.answer('sudoku', true, this.wrongAttempts === 0);
            this.updateScore();
            this.revealAnswers();
        } else {
            btn.classList.add('wrong');
            btn.style.pointerEvents = 'none';
            this.wrongAttempts++;
            
            if (this.wrongAttempts >= 2) {
                feedback.textContent = `아쉬워요! 정답은 '${correctOpt}' 랍니다!`;
                feedback.className = 'feedback-text error';
                this.totalQuestions++;
                rewards.answer('sudoku', false, false);
                this.updateScore();
                this.revealAnswers();
            } else {
                feedback.textContent = '앗, 가로/세로를 다시 잘 살펴보자! 🤔 (기회 1번 남음)';
                rewards.retry();
                feedback.className = 'feedback-text error';
            }
        }
    },

    revealAnswers() {
        const buttons = document.querySelectorAll('#sudoku-options .btn-option');
        buttons.forEach(btn => {
            if (btn.dataset.val === `A : ${this.valA}, B : ${this.valB}`) {
                btn.classList.add('correct');
            }
            btn.style.pointerEvents = 'none';
        });
        
        const cells = document.querySelectorAll('#sudoku-grid .grid-cell');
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
        
        document.getElementById('btn-next-sudoku').classList.remove('hidden');
        document.getElementById('btn-sudoku-hint').classList.add('hidden');
    },

    nextQuestion() {
        this.startNextQuestion();
    }
};
