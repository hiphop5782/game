/**
 * [동물 이름 맞추기 게임 로직]
 */
const animalGame = {
    totalQuestions: 0,
    correctAnswers: 0,
    currentAnimal: null,
    wrongAttempts: 0,
    hintLevel: 0, // 0: 숨김, 1: 글자수(자리수), 2: 일부 글자 보임
    revealIndices: [],

    init() {
        this.totalQuestions = 0;
        this.correctAnswers = 0;
        this.updateScore();
        this.startNextQuestion();
    },

    updateScore() {
        document.getElementById('animal-total').textContent = this.totalQuestions;
        document.getElementById('animal-score').textContent = this.correctAnswers;
    },

    startNextQuestion() {
        this.wrongAttempts = 0;
        this.hintLevel = 0;
        
        // UI 초기화
        document.getElementById('animal-hint-section').classList.add('hidden');
        document.getElementById('btn-next-animal').classList.add('hidden');
        document.getElementById('animal-feedback').textContent = '';
        document.getElementById('animal-feedback').className = 'feedback-text';
        
        const btnHint = document.getElementById('btn-animal-hint');
        btnHint.textContent = '💡 힌트 보기 (1단계)';
        btnHint.classList.remove('btn-gray');
        btnHint.classList.add('btn-yellow');
        btnHint.classList.remove('hidden');

        // 랜덤 동물 4개 추출
        // 레벨 1은 보기 3개, 레벨 2부터 보기 4개
        const optionCount = adaptive.level('animal') >= 2 ? 4 : 3;
        let animals = getMultipleRandomAnimals(optionCount);
        this.currentAnimal = animals[Math.floor(Math.random() * optionCount)];
        
        // 동물 사진 업데이트
        const animalImg = document.getElementById('animal-image');
        const animalEmoji = document.getElementById('animal-emoji');
        if (this.currentAnimal.noImage) {
            // 알맞은 그림이 없는 동물은 큰 이모지로 보여줍니다.
            animalImg.style.display = 'none';
            animalEmoji.textContent = this.currentAnimal.emoji;
            animalEmoji.style.display = 'block';
        } else {
            animalEmoji.style.display = 'none';
            animalImg.style.display = '';
            animalImg.src = `./images/animal_${this.currentAnimal.code}.jpg`;
        }
        
        // 힌트 2단계 적용을 위한 인덱스 계산 (단어 길이의 1/3을 올림하여 공개할 글자 수 결정)
        let wordLength = this.currentAnimal.name.length;
        let charsRevealCount = Math.max(1, Math.ceil(wordLength / 3));
        let indices = Array.from({length: wordLength}, (_, i) => i);
        shuffle(indices);
        this.revealIndices = indices.slice(0, charsRevealCount);

        // 보기 생성
        const optionsContainer = document.getElementById('animal-options');
        optionsContainer.innerHTML = '';
        
        animals.forEach(a => {
            const btn = document.createElement('button');
            btn.className = 'btn-option';
            btn.textContent = a.name;
            btn.onclick = () => this.checkAnswer(btn, a);
            optionsContainer.appendChild(btn);
        });
    },

    toggleHint() {
        this.hintLevel++;
        if (this.hintLevel > 2) {
            this.hintLevel = 0;
        }
        
        const hintSec = document.getElementById('animal-hint-section');
        const btn = document.getElementById('btn-animal-hint');
        const hintText = document.getElementById('animal-hint-text');
        
        if (this.hintLevel === 0) {
            // 힌트 끄기
            hintSec.classList.add('hidden');
            btn.textContent = '💡 힌트 보기 (1단계)';
            btn.classList.remove('btn-gray');
            btn.classList.add('btn-yellow');
        } else {
            // 힌트 켜기
            hintSec.classList.remove('hidden');
            
            let word = this.currentAnimal.name.toUpperCase();
            let displayArr = [];
            
            for(let i=0; i<word.length; i++) {
                if (this.hintLevel === 1) {
                    displayArr.push('_'); // 1단계: 모두 빈칸
                } else {
                    if (this.revealIndices.includes(i)) {
                        displayArr.push(word[i]); // 2단계: 일부 공개
                    } else {
                        displayArr.push('_');
                    }
                }
            }
            
            // 글자 폭이 넓은 (예: ELEPHANT) 경우 삐져나감을 방지하기 위해 font-size 줄이고 줄바꿈 허용 (word-break 적용)
            hintText.innerHTML = `한국어 뜻: <b>${this.currentAnimal.krName}</b><br><br>단어 힌트:<br><div style="font-size:2.8rem; letter-spacing:5px; font-weight:900; color:#555; word-wrap:break-word; word-break:break-all; line-height:1.4; padding-top:10px;">${displayArr.join('')}</div>`;
            
            if (this.hintLevel === 1) {
                btn.textContent = '💡 힌트 더 보기 (2단계)';
                btn.classList.remove('btn-gray');
                btn.classList.add('btn-yellow');
            } else if (this.hintLevel === 2) {
                btn.textContent = '❌ 힌트 숨기기';
                btn.classList.remove('btn-yellow');
                btn.classList.add('btn-gray');
            }
        }
    },

    checkAnswer(btn, clickedAnimal) {
        if (!document.getElementById('btn-next-animal').classList.contains('hidden')) return;

        const feedback = document.getElementById('animal-feedback');
        const hintSec = document.getElementById('animal-hint-section');
        const hintText = document.getElementById('animal-hint-text');
        const hintBtn = document.getElementById('btn-animal-hint');
        let word = this.currentAnimal.name.toUpperCase();

        if (clickedAnimal.code === this.currentAnimal.code) {
            btn.classList.add('correct');
            feedback.textContent = '정답이에요! 참 잘했어요!!';
            feedback.className = 'feedback-text success';
            this.correctAnswers++;
            this.totalQuestions++;
            rewards.answer('animal', true, this.wrongAttempts === 0);
            this.updateScore();
            this.revealAnswers();
            
            // 정답 공개 시 스펠링 완전 표시 (삐져나가지 않도록 스케일 조정 및 자동바꿈)
            hintSec.classList.remove('hidden');
            hintText.innerHTML = `한국어 뜻: <b>${this.currentAnimal.krName}</b><br><br>단어 정답:<br><div style="font-size:3rem; letter-spacing:5px; font-weight:900; color:#555; word-wrap:break-word; word-break:break-all; line-height:1.4; padding-top:10px;">${word}</div>`;
            hintBtn.classList.add('hidden');
        } else {
            btn.classList.add('wrong');
            btn.style.pointerEvents = 'none'; // 오답 비활성화
            this.wrongAttempts++;
            
            if (this.wrongAttempts >= 2) {
                feedback.textContent = `아쉬워요! 정답은 '${this.currentAnimal.name}' 이랍니다!`;
                feedback.className = 'feedback-text error';
                this.totalQuestions++;
                rewards.answer('animal', false, false);
                this.updateScore();
                this.revealAnswers();
                
                // 기회 2번 소진 시 정답 스펠링 완전 표시 (빨간색으로 강조, 삐져나가지 않게 제한)
                hintSec.classList.remove('hidden');
                hintText.innerHTML = `정답 스펠링:<br><div style="font-size:3rem; letter-spacing:5px; font-weight:900; color:#E74C3C; word-wrap:break-word; word-break:break-all; line-height:1.4; padding-top:10px;">${word}</div>`;
                hintBtn.classList.add('hidden');
            } else {
                feedback.textContent = '앗, 다시 한번 해볼까? 🤔 (기회 1번 남았어요!)';
                rewards.retry();
                feedback.className = 'feedback-text error';
            }
        }
    },

    revealAnswers() {
        const buttons = document.querySelectorAll('#animal-options .btn-option');
        buttons.forEach(btn => {
            if (btn.textContent === this.currentAnimal.name) {
                btn.classList.add('correct');
            }
            btn.style.pointerEvents = 'none';
        });
        
        document.getElementById('btn-next-animal').classList.remove('hidden');
        document.getElementById('btn-animal-hint').classList.add('hidden');
    },

    nextQuestion() {
        this.startNextQuestion();
    }
};
