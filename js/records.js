/**
 * [로컬 프로필/플레이 기록 저장소]
 */
const gameRecords = {
    storageKey: 'miniGamePlayRecords.v1',
    data: {
        users: [],
        activeUserId: '',
        records: []
    },

    storageProtected: false,

    init() {
        this.load();
        this.ensureDefaultUser();
        this.renderUserControls();
        this.requestPersistentStorage();
    },

    /**
     * 브라우저에 "이 사이트 데이터는 함부로 지우지 말아 달라"고 요청합니다.
     * 브라우저가 거절할 수도 있으므로, 확실한 보관은 백업 파일로 합니다.
     */
    async requestPersistentStorage() {
        try {
            if (!navigator.storage || !navigator.storage.persist) return;
            this.storageProtected = await navigator.storage.persisted() || await navigator.storage.persist();
        } catch (error) {
            this.storageProtected = false;
        }
    },

    // 백업 파일로 내려받기
    exportBackup() {
        const payload = {
            app: 'mini-game-playground',
            version: 1,
            exportedAt: new Date().toISOString(),
            data: this.data
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `minigame-backup-${missions.todayKey()}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        ui.toast('💾 기록 백업 파일을 저장했어요.');
    },

    /**
     * 백업 파일 불러오기: 지금 기록을 지우지 않고 합칩니다.
     * 같은 id의 기록은 한 번만 남기고, 플레이어 진행(별, 레벨)은 별이 더 많은 쪽을 남깁니다.
     */
    importBackup(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(reader.result);
                const incoming = parsed && parsed.data;
                if (!incoming || !Array.isArray(incoming.users) || !Array.isArray(incoming.records)) {
                    throw new Error('형식이 맞지 않음');
                }
                const userIds = new Set(this.data.users.map(u => u.id));
                incoming.users.forEach(u => {
                    if (u && typeof u.id === 'string' && typeof u.name === 'string' && !userIds.has(u.id)) {
                        this.data.users.push({ id: u.id, name: u.name.slice(0, 12), createdAt: u.createdAt });
                        userIds.add(u.id);
                    }
                });
                const recordIds = new Set(this.data.records.map(r => r.id));
                let added = 0;
                incoming.records.forEach(r => {
                    if (r && typeof r.id === 'string' && !recordIds.has(r.id) && userIds.has(r.userId)) {
                        this.data.records.push(r);
                        recordIds.add(r.id);
                        added++;
                    }
                });
                this.data.records.sort((a, b) => String(b.endedAt).localeCompare(String(a.endedAt)));
                if (!this.data.progress) this.data.progress = {};
                Object.entries(incoming.progress || {}).forEach(([userId, p]) => {
                    if (!userIds.has(userId) || !p || typeof p.stars !== 'number') return;
                    const current = this.data.progress[userId];
                    if (!current || p.stars > current.stars) this.data.progress[userId] = p;
                });
                this.save();
                this.renderUserControls();
                this.renderRecords();
                ui.toast(`📂 백업을 불러왔어요. 새 기록 ${added}개를 합쳤어요.`);
            } catch (error) {
                ui.toast('이 파일은 미니게임 백업 파일이 아니에요.');
            }
        };
        reader.readAsText(file);
    },

    escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    },

    load() {
        try {
            const saved = JSON.parse(localStorage.getItem(this.storageKey));
            if (saved && Array.isArray(saved.users) && Array.isArray(saved.records)) {
                this.data = saved;
            }
        } catch (error) {
            this.data = { users: [], activeUserId: '', records: [] };
        }
    },

    save() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.data));
        } catch (error) {
            // 저장 공간이 가득 찼거나 막힌 경우: 게임은 계속하되 알려줍니다.
            console.warn('기록 저장 실패', error);
            if (typeof ui !== 'undefined') ui.toast('기록을 저장하지 못했어요. 기록 화면에서 백업해 두세요.');
        }
    },

    ensureDefaultUser() {
        if (!this.data.users.length) {
            const guest = this.createUser('게스트');
            this.data.users.push(guest);
            this.data.activeUserId = guest.id;
            this.save();
        }

        if (!this.data.users.some(user => user.id === this.data.activeUserId)) {
            this.data.activeUserId = this.data.users[0].id;
            this.save();
        }
    },

    createUser(name) {
        return {
            id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            name,
            createdAt: new Date().toISOString()
        };
    },

    getActiveUser() {
        return this.data.users.find(user => user.id === this.data.activeUserId) || this.data.users[0];
    },

    addUserFromInput() {
        const input = document.getElementById('new-user-name');
        const name = input.value.trim();

        if (!name) return;

        const user = this.createUser(name);
        this.data.users.push(user);
        this.data.activeUserId = user.id;
        input.value = '';
        this.save();
        this.renderUserControls();
    },

    setActiveUser(userId) {
        if (!this.data.users.some(user => user.id === userId)) return;

        this.data.activeUserId = userId;
        this.save();
        this.renderUserControls();
        this.renderRecords();
    },

    recordGameResult(record) {
        const activeUser = this.getActiveUser();
        const endedAt = record.endedAt || new Date().toISOString();
        const startedAt = record.startedAt || endedAt;
        const durationSec = Math.max(0, Math.round((new Date(endedAt) - new Date(startedAt)) / 1000));

        this.data.records.unshift({
            id: `record_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            userId: activeUser.id,
            gameType: record.gameType,
            gameName: record.gameName,
            difficulty: record.difficulty || '기본',
            startedAt,
            endedAt,
            durationSec,
            success: Boolean(record.success),
            score: record.score || 0,
            hintsUsed: record.hintsUsed || 0,
            stats: record.stats || {}
        });

        this.save();
    },

    renderUserControls() {
        const activeUser = this.getActiveUser();
        const activeName = document.getElementById('active-user-name');
        const select = document.getElementById('user-select');

        if (activeName) activeName.textContent = activeUser.name;
        if (!select) return;

        select.innerHTML = '';
        this.data.users.forEach(user => {
            const option = document.createElement('option');
            option.value = user.id;
            option.textContent = user.name;
            option.selected = user.id === activeUser.id;
            select.appendChild(option);
        });

        ui.renderHome();
    },

    renderRecords() {
        const activeUser = this.getActiveUser();
        const records = this.data.records.filter(record => record.userId === activeUser.id);
        const userName = document.getElementById('records-user-name');
        const summary = document.getElementById('record-summary');
        const list = document.getElementById('record-list');

        if (userName) userName.textContent = activeUser.name;
        if (!summary || !list) return;

        const completed = records.filter(record => record.success).length;
        const totalHints = records.reduce((sum, record) => sum + (record.hintsUsed || 0), 0);
        const bestMaze = records
            .filter(record => record.gameType === 'maze' && record.success)
            .sort((a, b) => (a.stats.steps || 9999) - (b.stats.steps || 9999))[0];

        const p = progress.get();
        const stage = treeStage(p.stars);

        summary.innerHTML = `
            <div class="record-summary-card">모은 별<strong>⭐ ${p.stars}</strong></div>
            <div class="record-summary-card">생각 나무<strong>${stage.emoji} ${stage.name}</strong></div>
            <div class="record-summary-card">전체 플레이<strong>${records.length}</strong></div>
            <div class="record-summary-card">성공 기록<strong>${completed}</strong></div>
            <div class="record-summary-card">힌트 사용<strong>${totalHints}</strong></div>
            <div class="record-summary-card">미로 최고<strong>${bestMaze ? `${bestMaze.stats.steps}걸음` : '-'}</strong></div>
        `;

        const levels = document.getElementById('record-levels');
        if (levels) {
            levels.innerHTML = Object.entries(adaptive.games)
                .filter(([, config]) => config.max > 1)
                .map(([type, config]) => {
                    const level = adaptive.level(type);
                    const name = quizRecorder.games[type] ? quizRecorder.games[type].name : type;
                    return `<div class="record-level"><span>${name}</span><span>레벨 ${level}/${config.max} · ${config.names[level - 1]}</span></div>`;
                }).join('');
        }

        const storageNote = document.getElementById('storage-note');
        if (storageNote) {
            storageNote.textContent = this.storageProtected
                ? '🔒 이 브라우저가 기록을 보호하고 있어요. 그래도 가끔 백업 파일을 받아 두면 안전해요.'
                : '⚠️ 브라우저 데이터를 지우면 기록도 사라져요. 백업 파일을 받아 두세요.';
        }

        if (!records.length) {
            list.innerHTML = '<div class="record-empty">아직 기록이 없어요. 게임을 하나 완료해볼까요?</div>';
            return;
        }

        const esc = (v) => this.escapeHtml(v);
        list.innerHTML = records.slice(0, 30).map(record => `
            <div class="record-item">
                <span>${esc(record.gameName || record.gameType)}</span>
                <span>${esc(record.difficulty)}</span>
                <span>${record.success ? '성공' : '진행 종료'}</span>
                <span>${esc(record.durationSec)}초</span>
                <span>힌트 ${esc(record.hintsUsed)}</span>
                <span>${esc(this.formatDate(record.endedAt))}</span>
            </div>
        `).join('');
    },

    formatDate(value) {
        const date = new Date(value);
        return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    }
};

/**
 * [퀴즈형 게임 기록]
 * 문제를 계속 이어서 푸는 퀴즈 게임은 "한 판"의 끝이 따로 없으므로,
 * 게임 화면에 들어온 순간부터 나갈 때(홈 이동, 다른 게임 시작, 창 닫기)까지를 한 판으로 저장합니다.
 * 한 문제도 풀지 않았다면 기록하지 않습니다.
 */
const quizRecorder = {
    games: {
        flag: { name: '국기 맞추기', get: () => flagGame },
        animal: { name: '동물 이름 맞추기', get: () => animalGame },
        clock: { name: '시계 읽기', get: () => clockGame },
        sequence: { name: '숫자 패턴 맞추기', get: () => sequenceGame },
        sudoku: { name: '미니 스도쿠', get: () => sudokuGame },
        magic: { name: '마법의 숫자', get: () => magicGame },
        numberLine: { name: '수직선 점프', get: () => numberLineGame },
        hangul: { name: '한글 소리 블록', get: () => hangulGame },
        rotate: { name: '도형 돌리기', get: () => rotateGame },
        opposite: { name: '반대로 눌러요', get: () => oppositeGame }
    },
    session: null,

    init() {
        // 각 게임의 toggleHint를 감싸서, 한 문제에서 힌트를 처음 열 때만 1회로 셉니다.
        Object.keys(this.games).forEach(type => {
            const game = this.games[type].get();
            const originalToggle = game.toggleHint;
            game.toggleHint = function (...args) {
                const result = originalToggle.apply(this, args);
                const hintOpen = this.hintVisible || this.hintLevel > 0;
                if (hintOpen) {
                    quizRecorder.noteHint(type, this.totalQuestions);
                    ui.revealHint(type);
                }
                return result;
            };
        });
        window.addEventListener('pagehide', () => this.finish());
    },

    isQuiz(type) {
        return Object.prototype.hasOwnProperty.call(this.games, type);
    },

    start(type) {
        this.finish();
        if (!this.isQuiz(type)) return;
        this.session = {
            type,
            startedAt: new Date().toISOString(),
            hintsUsed: 0,
            lastHintQuestion: -1
        };
    },

    noteHint(type, questionIndex) {
        if (!this.session || this.session.type !== type) return;
        if (this.session.lastHintQuestion === questionIndex) return;
        this.session.lastHintQuestion = questionIndex;
        this.session.hintsUsed++;
    },

    finish() {
        const session = this.session;
        this.session = null;
        if (!session) return;

        const info = this.games[session.type];
        const game = info.get();
        const total = game.totalQuestions || 0;
        const correct = game.correctAnswers || 0;
        if (total === 0) return;

        const accuracy = Math.round((correct / total) * 100);
        gameRecords.recordGameResult({
            gameType: session.type,
            gameName: info.name,
            difficulty: `${correct}/${total} 정답`,
            startedAt: session.startedAt,
            // 절반 이상 맞히면 성공으로 칩니다.
            success: accuracy >= 50,
            score: correct,
            hintsUsed: session.hintsUsed,
            stats: { totalQuestions: total, correctAnswers: correct, accuracy }
        });
    }
};
