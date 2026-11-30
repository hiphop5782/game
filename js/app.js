/**
 * [전체 앱 라우팅 로직 (SPA)]
 * 새 게임을 추가할 때는 games 표에 한 줄을 넣고, index.html에 화면(section)과 홈 카드를 추가합니다.
 */
const app = {
    games: {
        flag: { view: 'flag-view', get: () => flagGame },
        animal: { view: 'animal-view', get: () => animalGame },
        clock: { view: 'clock-view', get: () => clockGame },
        sequence: { view: 'sequence-view', get: () => sequenceGame },
        sudoku: { view: 'sudoku-view', get: () => sudokuGame },
        magic: { view: 'magic-view', get: () => magicGame },
        maze: { view: 'maze-view', get: () => mazeGame },
        photoPuzzle: { view: 'photo-puzzle-view', get: () => photoPuzzleGame },
        numberLine: { view: 'numline-view', get: () => numberLineGame },
        hangul: { view: 'hangul-view', get: () => hangulGame },
        rotate: { view: 'rotate-view', get: () => rotateGame },
        opposite: { view: 'opposite-view', get: () => oppositeGame }
    },
    currentType: null,

    get views() {
        return ['home-view', 'records-view', ...Object.values(this.games).map(g => g.view)];
    },

    startGame(type) {
        const entry = this.games[type];
        if (!entry) return;
        sound.ensureContext(); // 사용자가 누른 순간에 오디오를 깨워 둡니다.
        this.stopCurrent();
        this.currentType = type;
        quizRecorder.start(type);
        this.showView(entry.view);
        ui.updateLevelBadge(type);
        entry.get().init();
    },

    // 타이머를 쓰는 게임(반대로 눌러요)은 화면을 떠날 때 stop()으로 멈춥니다.
    stopCurrent() {
        const entry = this.games[this.currentType];
        const game = entry && entry.get();
        if (game && typeof game.stop === 'function') game.stop();
        this.currentType = null;
    },

    goHome() {
        this.stopCurrent();
        quizRecorder.finish();
        this.showView('home-view');
        gameRecords.renderUserControls();
    },

    showRecords() {
        this.showView('records-view');
        gameRecords.renderRecords();
    },

    // 모든 뷰를 가리고 해당 뷰만 active를 주어 표시
    showView(viewId) {
        this.views.forEach(id => {
            document.getElementById(id).classList.remove('active');
        });
        document.getElementById(viewId).classList.add('active');
        window.scrollTo(0, 0);
    }
};

window.addEventListener('DOMContentLoaded', () => {
    sound.init();
    gameRecords.init();
    quizRecorder.init();
    breakReminder.init();
});
