/**
 * [미로찾기 게임 로직]
 */
const mazeGame = {
    size: 15,
    difficulty: 'normal',
    difficulties: {
        easy: { label: '쉬움', size: 11, hints: 4, randomPickRate: 0.25 },
        normal: { label: '보통', size: 15, hints: 3, randomPickRate: 0.45 },
        hard: { label: '어려움', size: 21, hints: 2, randomPickRate: 0.65 },
        extreme: { label: '매우 어려움', size: 31, hints: 1, randomPickRate: 0.8 }
    },
    grid: [],
    player: { x: 0, y: 1 },
    exit: { x: 14, y: 13 },
    steps: 0,
    wins: 0,
    hintsLeft: 3,
    hintsUsed: 0,
    startedAt: '',
    hintCells: new Set(),
    visited: new Set(),
    isFinished: false,
    keyHandlerReady: false,

    init() {
        this.wins = 0;
        this.bindKeyboard();
        this.updateScore();
        this.newMaze();
    },

    setDifficulty(level) {
        if (!this.difficulties[level]) return;

        this.difficulty = level;
        this.newMaze();
    },

    bindKeyboard() {
        if (this.keyHandlerReady) return;
        this.keyHandlerReady = true;

        document.addEventListener('keydown', (event) => {
            const mazeView = document.getElementById('maze-view');
            if (!mazeView || !mazeView.classList.contains('active')) return;

            const moves = {
                ArrowUp: [0, -1],
                ArrowDown: [0, 1],
                ArrowLeft: [-1, 0],
                ArrowRight: [1, 0]
            };

            if (moves[event.key]) {
                event.preventDefault();
                this.move(moves[event.key][0], moves[event.key][1]);
            }
        });
    },

    newMaze() {
        const config = this.difficulties[this.difficulty];
        this.size = config.size;
        this.exit = { x: this.size - 1, y: this.size - 2 };
        this.player = { x: 0, y: 1 };
        this.steps = 0;
        this.hintsLeft = config.hints;
        this.hintsUsed = 0;
        this.startedAt = new Date().toISOString();
        this.hintCells = new Set();
        this.visited = new Set([this.key(this.player.x, this.player.y)]);
        this.isFinished = false;
        this.generateMaze();
        this.render();
        this.updateStats();
        this.setFeedback('초록 칸에서 시작해서 노란 출구까지 가면 성공이에요.');
    },

    generateMaze() {
        const config = this.difficulties[this.difficulty];
        this.grid = Array.from({ length: this.size }, () => Array(this.size).fill(1));
        const activeCells = [{ x: 1, y: 1 }];
        this.grid[1][1] = 0;

        while (activeCells.length) {
            const index = Math.random() < config.randomPickRate
                ? Math.floor(Math.random() * activeCells.length)
                : activeCells.length - 1;
            const current = activeCells[index];
            const neighbors = this.getCarveNeighbors(current.x, current.y);

            if (!neighbors.length) {
                activeCells.splice(index, 1);
                continue;
            }

            const next = neighbors[Math.floor(Math.random() * neighbors.length)];
            this.grid[current.y + next.dy / 2][current.x + next.dx / 2] = 0;
            this.grid[next.y][next.x] = 0;
            activeCells.push({ x: next.x, y: next.y });
        }

        this.placeExitAtFarthestEdge();
        this.grid[1][0] = 0;
        this.grid[1][1] = 0;
        this.openExitGate();
    },

    openExitGate() {
        this.grid[this.exit.y][this.exit.x] = 0;

        if (this.exit.x === 0) {
            this.grid[this.exit.y][1] = 0;
        } else if (this.exit.x === this.size - 1) {
            this.grid[this.exit.y][this.size - 2] = 0;
        } else if (this.exit.y === 0) {
            this.grid[1][this.exit.x] = 0;
        } else if (this.exit.y === this.size - 1) {
            this.grid[this.size - 2][this.exit.x] = 0;
        }
    },

    placeExitAtFarthestEdge() {
        const start = { x: 1, y: 1 };
        const distances = this.getDistancesFrom(start);
        let best = { x: this.size - 2, y: this.size - 2, distance: -1 };

        distances.forEach((distance, key) => {
            const [x, y] = key.split(',').map(Number);
            const isEdgePath = x === 1 || y === 1 || x === this.size - 2 || y === this.size - 2;
            const isStart = x === start.x && y === start.y;

            if (isEdgePath && !isStart && distance > best.distance) {
                best = { x, y, distance };
            }
        });

        if (best.x === 1) {
            this.exit = { x: 0, y: best.y };
        } else if (best.x === this.size - 2) {
            this.exit = { x: this.size - 1, y: best.y };
        } else if (best.y === 1) {
            this.exit = { x: best.x, y: 0 };
        } else {
            this.exit = { x: best.x, y: this.size - 1 };
        }
    },

    getDistancesFrom(start) {
        const queue = [start];
        const distances = new Map([[this.key(start.x, start.y), 0]]);
        const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];

        while (queue.length) {
            const current = queue.shift();
            const currentDistance = distances.get(this.key(current.x, current.y));

            directions.forEach(([dx, dy]) => {
                const next = { x: current.x + dx, y: current.y + dy };
                const nextKey = this.key(next.x, next.y);

                if (this.canMove(next.x, next.y) && !distances.has(nextKey)) {
                    distances.set(nextKey, currentDistance + 1);
                    queue.push(next);
                }
            });
        }

        return distances;
    },

    getCarveNeighbors(x, y) {
        const directions = shuffle([
            { dx: 0, dy: -2 },
            { dx: 0, dy: 2 },
            { dx: -2, dy: 0 },
            { dx: 2, dy: 0 }
        ]);

        return directions
            .map(dir => ({ ...dir, x: x + dir.dx, y: y + dir.dy }))
            .filter(next => (
                next.x > 0 &&
                next.y > 0 &&
                next.x < this.size - 1 &&
                next.y < this.size - 1 &&
                this.grid[next.y][next.x] === 1
            ));
    },

    render() {
        const board = document.getElementById('maze-board');
        board.innerHTML = '';
        board.style.gridTemplateColumns = `repeat(${this.size}, 1fr)`;

        for (let y = 0; y < this.size; y++) {
            for (let x = 0; x < this.size; x++) {
                const cell = document.createElement('div');
                cell.className = 'maze-cell';
                const cellKey = this.key(x, y);

                if (this.grid[y][x] === 1) cell.classList.add('wall');
                if (x === 0 && y === 1) cell.classList.add('start', 'entrance');
                if (x === this.exit.x && y === this.exit.y) cell.classList.add('exit', 'exit-gate');
                if (this.visited.has(cellKey)) cell.classList.add('visited');
                if (this.hintCells.has(cellKey)) cell.classList.add('hint');
                if (x === this.player.x && y === this.player.y) {
                    cell.classList.add('player');
                    cell.innerHTML = '<span class="maze-player-character"><span class="maze-player-number">1</span></span>';
                }

                board.appendChild(cell);
            }
        }
    },

    move(dx, dy) {
        if (this.isFinished) return;

        const nextX = this.player.x + dx;
        const nextY = this.player.y + dy;

        if (!this.canMove(nextX, nextY)) {
            this.setFeedback('벽이에요. 다른 길로 가볼까요?');
            return;
        }

        this.player = { x: nextX, y: nextY };
        this.steps++;
        this.hintCells.delete(this.key(nextX, nextY));
        this.visited.add(this.key(nextX, nextY));

        if (nextX === this.exit.x && nextY === this.exit.y) {
            const config = this.difficulties[this.difficulty];
            this.isFinished = true;
            this.wins++;
            this.updateScore();
            gameRecords.recordGameResult({
                gameType: 'maze',
                gameName: '미로찾기',
                difficulty: config.label,
                startedAt: this.startedAt,
                success: true,
                score: Math.max(1, (this.size * this.size) - this.steps - (this.hintsUsed * 10)),
                hintsUsed: this.hintsUsed,
                stats: {
                    steps: this.steps,
                    mazeSize: this.size,
                    exitX: this.exit.x,
                    exitY: this.exit.y
                }
            });
            rewards.win('maze');
            this.setFeedback(`탈출 성공! ${this.steps}걸음 만에 나왔어요.`);
        } else {
            this.setFeedback('');
        }

        this.updateStats();
        this.render();
    },

    canMove(x, y) {
        return (
            x >= 0 &&
            y >= 0 &&
            x < this.size &&
            y < this.size &&
            this.grid[y][x] === 0
        );
    },

    showHint() {
        if (this.isFinished) return;

        if (this.hintsLeft <= 0) {
            this.setFeedback('이번 미로에서 쓸 수 있는 힌트를 모두 사용했어요.');
            return;
        }

        const path = this.findPath();
        if (!path.length) {
            this.setFeedback('길을 다시 찾고 있어요. 새 미로를 눌러 다시 시작해보세요.');
            return;
        }

        this.hintsLeft--;
        this.hintsUsed++;
        this.hintCells = new Set(path.slice(1, 7).map(pos => this.key(pos.x, pos.y)));
        this.setFeedback('노란 길을 따라가면 출구에 가까워져요.');
        this.updateStats();
        this.render();
    },

    findPath() {
        const startKey = this.key(this.player.x, this.player.y);
        const exitKey = this.key(this.exit.x, this.exit.y);
        const queue = [{ ...this.player }];
        const cameFrom = new Map([[startKey, null]]);
        const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];

        while (queue.length) {
            const current = queue.shift();
            const currentKey = this.key(current.x, current.y);

            if (currentKey === exitKey) break;

            directions.forEach(([dx, dy]) => {
                const next = { x: current.x + dx, y: current.y + dy };
                const nextKey = this.key(next.x, next.y);

                if (this.canMove(next.x, next.y) && !cameFrom.has(nextKey)) {
                    cameFrom.set(nextKey, currentKey);
                    queue.push(next);
                }
            });
        }

        if (!cameFrom.has(exitKey)) return [];

        const path = [];
        let currentKey = exitKey;
        while (currentKey) {
            const [x, y] = currentKey.split(',').map(Number);
            path.unshift({ x, y });
            currentKey = cameFrom.get(currentKey);
        }

        return path;
    },

    key(x, y) {
        return `${x},${y}`;
    },

    updateStats() {
        const config = this.difficulties[this.difficulty];
        document.getElementById('maze-difficulty-label').textContent = config.label;
        document.getElementById('maze-steps').textContent = this.steps;
        document.getElementById('maze-hints').textContent = this.hintsLeft;

        Object.keys(this.difficulties).forEach(level => {
            const btn = document.getElementById(`maze-difficulty-${level}`);
            if (btn) btn.classList.toggle('active', level === this.difficulty);
        });
    },

    updateScore() {
        document.getElementById('maze-score').textContent = this.wins;
    },

    setFeedback(message) {
        document.getElementById('maze-feedback').textContent = message;
    }
};
