/**
 * [공통 엔진] 효과음, 자동 난이도, 별 보상, 생각 나무, 오늘의 미션, 휴식 알림
 *
 * 설계 원칙 (아이용 건강한 몰입):
 * - 정답률이 70~85% 근처에 머물도록 난이도를 자동으로 조절합니다.
 * - 보상은 노력(정답, 레벨 업, 미션)에 주고, 연속 출석 압박이나 끝없는 보상은 두지 않습니다.
 * - 오늘의 미션은 3개뿐이고, 다 하면 "오늘은 충분해요"라고 마무리를 권합니다.
 * - 20분 동안 계속 하면 쉬어가자고 알려줍니다.
 *
 * 진행 데이터는 플레이어별로 gameRecords.data.progress[userId]에 저장됩니다.
 */

/* ---------- 효과음 (Web Audio로 직접 합성, 음원 파일 없음) ---------- */
const sound = {
    settingsKey: 'miniGameSettings.v1',
    ctx: null,
    muted: false,

    init() {
        try {
            const saved = JSON.parse(localStorage.getItem(this.settingsKey) || '{}');
            this.muted = Boolean(saved.muted);
        } catch (error) {
            this.muted = false;
        }
    },

    setMuted(muted) {
        this.muted = muted;
        try {
            localStorage.setItem(this.settingsKey, JSON.stringify({ muted }));
        } catch (error) { /* 저장 실패해도 동작에는 문제 없음 */ }
    },

    // 브라우저 정책상 오디오는 사용자가 화면을 누른 뒤에만 시작할 수 있습니다.
    ensureContext() {
        if (this.ctx) return this.ctx;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        return this.ctx;
    },

    tone(freq, start, duration, type = 'sine', volume = 0.18) {
        const ctx = this.ctx;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        const t = ctx.currentTime + start;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + duration + 0.05);
    },

    play(name) {
        if (this.muted) return;
        const ctx = this.ensureContext();
        if (!ctx) return;
        if (ctx.state === 'suspended') ctx.resume();
        const patterns = {
            correct: [[784, 0, 0.15], [1047, 0.1, 0.25]],
            wrong: [[330, 0, 0.18, 'triangle', 0.12], [262, 0.12, 0.25, 'triangle', 0.12]],
            star: [[1319, 0, 0.12, 'sine', 0.1]],
            levelUp: [[523, 0, 0.15], [659, 0.12, 0.15], [784, 0.24, 0.15], [1047, 0.36, 0.35]],
            mission: [[659, 0, 0.12], [784, 0.1, 0.12], [988, 0.2, 0.12], [1319, 0.3, 0.4]],
            win: [[523, 0, 0.12], [784, 0.1, 0.12], [1047, 0.2, 0.12], [784, 0.3, 0.12], [1047, 0.4, 0.4]]
        };
        (patterns[name] || []).forEach(([f, s, d, type, vol]) => this.tone(f, s, d, type, vol));
    }
};

/* ---------- 플레이어별 진행 데이터 ---------- */
const progress = {
    get() {
        const user = gameRecords.getActiveUser();
        if (!gameRecords.data.progress) gameRecords.data.progress = {};
        if (!gameRecords.data.progress[user.id]) {
            gameRecords.data.progress[user.id] = { stars: 0, levels: {}, daily: null };
        }
        return gameRecords.data.progress[user.id];
    },

    addStars(count) {
        const p = this.get();
        const before = treeStage(p.stars);
        p.stars += count;
        gameRecords.save();
        const after = treeStage(p.stars);
        if (after.index > before.index) {
            ui.toast(`${after.emoji} 생각 나무가 자랐어요! 이제 "${after.name}" 단계예요!`, 'big');
            sound.play('levelUp');
        }
        ui.renderHome();
    }
};

/* ---------- 생각 나무: 모은 별만큼 자랍니다 ---------- */
const TREE_STAGES = [
    { min: 0, emoji: '🌰', name: '씨앗' },
    { min: 10, emoji: '🌱', name: '새싹' },
    { min: 30, emoji: '🌿', name: '어린 줄기' },
    { min: 60, emoji: '🪴', name: '작은 나무' },
    { min: 100, emoji: '🌳', name: '큰 나무' },
    { min: 160, emoji: '🌸', name: '꽃 핀 나무' },
    { min: 250, emoji: '🍎', name: '열매 나무' }
];

function treeStage(stars) {
    let index = 0;
    TREE_STAGES.forEach((stage, i) => { if (stars >= stage.min) index = i; });
    const next = TREE_STAGES[index + 1] || null;
    return { ...TREE_STAGES[index], index, next };
}

/* ---------- 자동 난이도 ---------- */
const adaptive = {
    // 게임별 최고 레벨과 레벨 이름. 레벨의 실제 의미는 각 게임 파일에서 adaptive.level()로 읽어 사용합니다.
    games: {
        flag: { max: 3, names: ['유명한 나라', '여러 나라', '세계 모든 나라'] },
        animal: { max: 2, names: ['보기 3개', '보기 4개'] },
        clock: { max: 4, names: ['정각·30분', '15분 단위', '10분 단위', '5분 단위'] },
        sequence: { max: 3, names: ['쉬운 규칙', '뛰어 세기', '어려운 규칙'] },
        sudoku: { max: 1, names: ['기본'] },
        magic: { max: 2, names: ['빈칸 1개', '빈칸 2개'] },
        numberLine: { max: 3, names: ['0부터 10까지', '0부터 20까지', '0부터 100까지'] },
        hangul: { max: 3, names: ['소리 합치기', '받침 붙이기', '글자 나누기'] },
        rotate: { max: 3, names: ['4칸 블록', '5칸 블록', '거울 모양 구별'] },
        opposite: { max: 3, names: ['천천히 반대로', '빠르게 반대로', '규칙이 바뀌어요'] }
    },
    windowSize: 5,

    state(type) {
        const p = progress.get();
        if (!p.levels[type]) p.levels[type] = { level: 1, recent: [] };
        return p.levels[type];
    },

    level(type) {
        if (!this.games[type]) return 1;
        return Math.min(this.state(type).level, this.games[type].max);
    },

    levelName(type) {
        const config = this.games[type];
        return config ? config.names[this.level(type) - 1] : '';
    },

    /**
     * 한 문제의 결과를 반영합니다. 한 번에 맞힌 것만 "맞힘"으로 봅니다.
     * 최근 5문제 중 5개를 한 번에 맞히면 레벨 업, 2개 이하면 조용히 레벨 다운합니다.
     * 돌아오는 값: 'up' | 'down' | null
     */
    report(type, firstTry) {
        const config = this.games[type];
        if (!config) return null;
        const s = this.state(type);
        s.recent.push(firstTry ? 1 : 0);
        if (s.recent.length > this.windowSize) s.recent.shift();
        if (s.recent.length < this.windowSize) return null;

        const hits = s.recent.reduce((a, b) => a + b, 0);
        if (hits >= 5 && s.level < config.max) {
            s.level++;
            s.recent = [];
            return 'up';
        }
        if (hits <= 2 && s.level > 1) {
            s.level--;
            s.recent = [];
            return 'down';
        }
        return null;
    }
};

/* ---------- 오늘의 미션 ---------- */
const missions = {
    pool: [
        { type: 'flag', kind: 'correct', count: 5, text: '국기 5개 맞히기' },
        { type: 'animal', kind: 'correct', count: 5, text: '동물 이름 5개 맞히기' },
        { type: 'clock', kind: 'correct', count: 4, text: '시계 4번 읽기' },
        { type: 'sequence', kind: 'correct', count: 4, text: '숫자 패턴 4개 찾기' },
        { type: 'sudoku', kind: 'correct', count: 3, text: '스도쿠 3번 풀기' },
        { type: 'magic', kind: 'correct', count: 3, text: '마법의 숫자 3번 찾기' },
        { type: 'maze', kind: 'win', count: 1, text: '미로 1번 탈출하기' },
        { type: 'photoPuzzle', kind: 'win', count: 1, text: '사진 퍼즐 1번 완성하기' },
        { type: 'numberLine', kind: 'correct', count: 5, text: '수직선에서 숫자 5개 찾기' },
        { type: 'hangul', kind: 'correct', count: 5, text: '한글 소리 블록 5개 맞히기' },
        { type: 'rotate', kind: 'correct', count: 4, text: '도형 4개 돌려 맞히기' },
        { type: 'opposite', kind: 'correct', count: 2, text: '반대로 눌러요 2판 통과하기' }
    ],

    todayKey() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },

    // 날짜와 플레이어로 정해지는 의사 난수: 같은 날에는 같은 미션이 나옵니다.
    seededPick(seedText, count) {
        let seed = 0;
        for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
        const rand = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        const items = this.pool.slice();
        for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            [items[i], items[j]] = [items[j], items[i]];
        }
        return items.slice(0, count);
    },

    today() {
        const p = progress.get();
        const key = this.todayKey();
        if (!p.daily || p.daily.date !== key) {
            const user = gameRecords.getActiveUser();
            p.daily = {
                date: key,
                missions: this.seededPick(key + user.id, 3).map(m => ({ ...m, done: 0 })),
                allDone: false
            };
            gameRecords.save();
        }
        return p.daily;
    },

    advance(type, kind) {
        const daily = this.today();
        let changed = false;
        daily.missions.forEach(m => {
            if (m.type !== type || m.kind !== kind || m.done >= m.count) return;
            m.done++;
            changed = true;
            if (m.done === m.count) {
                ui.toast(`🎯 미션 완료: ${m.text}! 별 3개`, 'big');
                sound.play('mission');
                progress.addStars(3);
            }
        });
        if (changed && !daily.allDone && daily.missions.every(m => m.done >= m.count)) {
            daily.allDone = true;
            progress.addStars(5);
            setTimeout(() => ui.toast('🏆 오늘의 미션을 모두 끝냈어요! 별 5개 보너스. 오늘은 충분히 잘했어요, 내일 또 만나요!', 'big'), 1600);
        }
        if (changed) gameRecords.save();
    }
};

/* ---------- 보상 흐름: 게임에서 부르는 진입점 ---------- */
const rewards = {
    /**
     * 퀴즈 게임에서 한 문제가 끝났을 때 부릅니다.
     * correct: 결국 맞혔는지, firstTry: 한 번에 맞혔는지
     */
    answer(type, correct, firstTry) {
        if (correct) {
            sound.play('correct');
            progress.addStars(1);
            ui.floatStar(type);
            missions.advance(type, 'correct');
        } else {
            sound.play('wrong');
        }
        const change = adaptive.report(type, correct && firstTry);
        if (change === 'up') {
            setTimeout(() => {
                sound.play('levelUp');
                ui.toast(`🚀 레벨 업! 이제 "${adaptive.levelName(type)}" 문제에 도전해요!`, 'big');
                progress.addStars(3);
            }, 500);
        }
        gameRecords.save();
        ui.updateLevelBadge(type);
    },

    // 틀렸지만 다시 기회가 있을 때
    retry() {
        sound.play('wrong');
    },

    // 미로, 사진 퍼즐처럼 "완성"이 있는 게임
    win(type) {
        sound.play('win');
        progress.addStars(3);
        missions.advance(type, 'win');
    }
};

/* ---------- 화면 요소 ---------- */
const ui = {
    viewIds: {
        flag: 'flag-view', animal: 'animal-view', clock: 'clock-view', sequence: 'sequence-view',
        sudoku: 'sudoku-view', magic: 'magic-view', maze: 'maze-view', photoPuzzle: 'photo-puzzle-view',
        numberLine: 'numline-view', hangul: 'hangul-view', rotate: 'rotate-view', opposite: 'opposite-view'
    },

    toast(message, size = 'normal') {
        let box = document.getElementById('toast-box');
        if (!box) {
            box = document.createElement('div');
            box.id = 'toast-box';
            box.setAttribute('role', 'status');
            box.setAttribute('aria-live', 'polite');
            document.body.appendChild(box);
        }
        const item = document.createElement('div');
        item.className = `toast toast-${size}`;
        item.textContent = message;
        box.appendChild(item);
        setTimeout(() => item.classList.add('toast-out'), size === 'big' ? 3200 : 2000);
        setTimeout(() => item.remove(), size === 'big' ? 3700 : 2500);
    },

    floatStar(type) {
        const view = document.getElementById(this.viewIds[type]);
        const anchor = view && view.querySelector('.score-board');
        if (!anchor) return;
        const star = document.createElement('span');
        star.className = 'float-star';
        star.textContent = '+1 ⭐';
        anchor.appendChild(star);
        setTimeout(() => star.remove(), 1100);
    },

    // 작은 화면에서 힌트가 화면 밖에 열리면 힌트가 보이도록 본문을 스크롤합니다.
    revealHint(type) {
        const view = document.getElementById(this.viewIds[type]);
        const hint = view && view.querySelector('.hint-section:not(.hidden)');
        if (hint) hint.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },

    updateLevelBadge(type) {
        if (!adaptive.games[type]) return;
        const view = document.getElementById(this.viewIds[type]);
        const header = view && view.querySelector('.game-header');
        if (!header) return;
        let badge = header.querySelector('.level-badge');
        if (!badge) {
            badge = document.createElement('div');
            badge.className = 'level-badge';
            header.insertBefore(badge, header.querySelector('.score-board'));
        }
        // 좁은 화면에서는 CSS가 .lv-name을 숨기고 "레벨 N"만 보여 줍니다.
        const max = adaptive.games[type].max;
        badge.innerHTML = '';
        const num = document.createElement('span');
        num.className = 'lv-num';
        num.textContent = max > 1 ? `레벨 ${adaptive.level(type)}` : adaptive.levelName(type);
        badge.appendChild(num);
        if (max > 1) {
            const name = document.createElement('span');
            name.className = 'lv-name';
            name.textContent = ` · ${adaptive.levelName(type)}`;
            badge.appendChild(name);
        }
    },

    renderHome() {
        const panel = document.getElementById('growth-panel');
        if (!panel) return;
        const p = progress.get();
        const stage = treeStage(p.stars);
        const daily = missions.today();

        let percent = 100;
        let nextText = '가장 큰 나무가 되었어요!';
        if (stage.next) {
            percent = Math.round(((p.stars - stage.min) / (stage.next.min - stage.min)) * 100);
            nextText = `${stage.next.emoji} ${stage.next.name}까지 별 ${stage.next.min - p.stars}개`;
        }

        panel.querySelector('.tree-emoji').textContent = stage.emoji;
        panel.querySelector('.tree-name').textContent = `생각 나무: ${stage.name}`;
        panel.querySelector('.tree-stars').textContent = `⭐ ${p.stars}`;
        panel.querySelector('.tree-bar-fill').style.width = `${percent}%`;
        panel.querySelector('.tree-next').textContent = nextText;

        const list = panel.querySelector('.mission-list');
        list.innerHTML = '';
        daily.missions.forEach(m => {
            const li = document.createElement('li');
            const done = m.done >= m.count;
            li.className = done ? 'mission done' : 'mission';
            const label = document.createElement('span');
            label.textContent = `${done ? '✅' : '⬜'} ${m.text}`;
            const count = document.createElement('span');
            count.className = 'mission-count';
            count.textContent = `${Math.min(m.done, m.count)}/${m.count}`;
            li.append(label, count);
            li.onclick = () => app.startGame(m.type);
            list.appendChild(li);
        });
        panel.querySelector('.mission-done-note').classList.toggle('hidden', !daily.allDone);

        const soundBtn = document.getElementById('btn-sound');
        if (soundBtn) soundBtn.textContent = sound.muted ? '🔇 소리 꺼짐' : '🔊 소리 켜짐';
    },

    toggleSound() {
        sound.setMuted(!sound.muted);
        if (!sound.muted) sound.play('star');
        this.renderHome();
    }
};

/* ---------- 휴식 알림: 20분마다 한 번 ---------- */
const breakReminder = {
    limitMs: 20 * 60 * 1000,
    playedMs: 0,
    lastTick: Date.now(),

    init() {
        setInterval(() => this.tick(), 15000);
    },

    tick() {
        const now = Date.now();
        const elapsed = now - this.lastTick;
        this.lastTick = now;
        const home = document.getElementById('home-view');
        const playing = document.visibilityState === 'visible' && home && !home.classList.contains('active');
        if (!playing) return;
        this.playedMs += Math.min(elapsed, 30000);
        if (this.playedMs >= this.limitMs) {
            this.playedMs = 0;
            ui.toast('👀 20분 동안 열심히 했어요! 먼 곳을 보면서 눈을 잠깐 쉬어 줄까요?', 'big');
        }
    }
};
