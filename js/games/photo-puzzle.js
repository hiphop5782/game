/**
 * [사진 퍼즐 게임 로직]
 */
const photoPuzzleGame = {
    imageUrl: '',
    sourceUrl: '',
    videoUrl: '',
    mediaType: '',
    rows: 3,
    cols: 3,
    draggedPiece: null,
    selectedPiece: null,
    startedAt: '',
    hintsUsed: 0,
    moves: 0,
    completed: false,
    initialized: false,

    init() {
        if (this.initialized) return;
        this.initialized = true;

        const fileInput = document.getElementById('photo-puzzle-file');
        fileInput.addEventListener('change', async (event) => {
            const file = event.target.files && event.target.files[0];
            if (!file) return;

            await this.loadMediaFile(file);
        });

        this.prepareDropZone(document.getElementById('photo-puzzle-tray'));
    },

    async loadMediaFile(file) {
        this.clearMediaUrls();
        this.hideVideoPlayer();
        this.mediaType = file.type.startsWith('video/') ? 'video' : 'image';
        this.sourceUrl = URL.createObjectURL(file);

        if (this.mediaType === 'video') {
            this.setFeedback('동영상 첫 장면으로 퍼즐을 준비하고 있어요.');
            try {
                this.imageUrl = await this.captureVideoFrame(this.sourceUrl);
                this.videoUrl = this.sourceUrl;
                this.setFeedback('동영상이 선택됐어요. 첫 장면으로 퍼즐을 만들 수 있어요.');
            } catch (error) {
                this.setFeedback('이 동영상은 첫 장면을 읽지 못했어요. 다른 영상을 골라주세요.');
            }
            return;
        }

        this.imageUrl = this.sourceUrl;
        this.setFeedback('사진이 선택됐어요. 줄과 칸을 정하고 퍼즐 만들기를 눌러주세요.');
    },

    captureVideoFrame(videoUrl) {
        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            const canvas = document.createElement('canvas');
            const timeout = window.setTimeout(() => reject(new Error('video load timeout')), 8000);

            video.muted = true;
            video.playsInline = true;
            video.preload = 'metadata';
            video.src = videoUrl;

            const finish = () => {
                window.clearTimeout(timeout);
                const width = video.videoWidth || 640;
                const height = video.videoHeight || 360;
                canvas.width = width;
                canvas.height = height;
                canvas.getContext('2d').drawImage(video, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', 0.9));
            };

            video.addEventListener('loadeddata', finish, { once: true });
            video.addEventListener('error', () => {
                window.clearTimeout(timeout);
                reject(new Error('video load error'));
            }, { once: true });
            video.load();
        });
    },

    clearMediaUrls() {
        if (this.mediaType === 'video') {
            this.imageUrl = '';
        }

        if (this.sourceUrl) {
            URL.revokeObjectURL(this.sourceUrl);
        }

        this.sourceUrl = '';
        this.videoUrl = '';
        this.mediaType = '';
    },

    createPuzzle() {
        if (!this.imageUrl) {
            this.setFeedback('먼저 사진이나 동영상을 골라주세요.');
            return;
        }

        this.rows = this.readGridValue('photo-puzzle-rows');
        this.cols = this.readGridValue('photo-puzzle-cols');
        this.draggedPiece = null;
        this.clearSelection();
        this.hideVideoPlayer();
        this.startedAt = new Date().toISOString();
        this.hintsUsed = 0;
        this.moves = 0;
        this.completed = false;

        const board = document.getElementById('photo-puzzle-board');
        const tray = document.getElementById('photo-puzzle-tray');
        board.innerHTML = '';
        tray.innerHTML = '';
        board.style.gridTemplateColumns = `repeat(${this.cols}, 1fr)`;
        board.style.gridTemplateRows = `repeat(${this.rows}, 1fr)`;
        tray.style.gridTemplateColumns = `repeat(${this.cols}, 1fr)`;

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const slot = document.createElement('div');
                slot.className = 'photo-puzzle-slot';
                slot.dataset.row = row;
                slot.dataset.col = col;
                this.prepareDropZone(slot);
                board.appendChild(slot);
            }
        }

        this.createShuffledPieces().forEach(piece => tray.appendChild(piece));
        this.updateScore();
        this.setFeedback('조각을 터치하거나 드래그해서 퍼즐판에 맞춰보세요.');
    },

    readGridValue(id) {
        const input = document.getElementById(id);
        const value = parseInt(input.value, 10);
        const safeValue = Number.isFinite(value) ? value : 3;
        const clamped = Math.max(2, Math.min(8, safeValue));
        input.value = clamped;
        return clamped;
    },

    createShuffledPieces() {
        const pieces = [];

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const piece = document.createElement('div');
                piece.className = 'photo-puzzle-piece';
                piece.draggable = true;
                piece.dataset.row = row;
                piece.dataset.col = col;
                piece.style.backgroundImage = `url("${this.imageUrl}")`;
                piece.style.backgroundSize = `${this.cols * 100}% ${this.rows * 100}%`;
                piece.style.backgroundPosition = `${this.cols === 1 ? 0 : (col / (this.cols - 1)) * 100}% ${this.rows === 1 ? 0 : (row / (this.rows - 1)) * 100}%`;
                piece.style.aspectRatio = `${this.rows} / ${this.cols}`;
                piece.addEventListener('dragstart', (event) => {
                    if (piece.classList.contains('locked')) {
                        event.preventDefault();
                        return;
                    }
                    this.draggedPiece = piece;
                });
                piece.addEventListener('click', (event) => {
                    event.stopPropagation();
                    this.selectPiece(piece);
                });
                pieces.push(piece);
            }
        }

        return shuffle(pieces);
    },

    prepareDropZone(zone) {
        zone.addEventListener('dragover', (event) => {
            event.preventDefault();
        });

        zone.addEventListener('drop', (event) => {
            event.preventDefault();
            if (!this.draggedPiece) return;
            this.placePiece(this.draggedPiece, zone);
        });

        zone.addEventListener('click', () => {
            if (!this.selectedPiece) return;
            this.placePiece(this.selectedPiece, zone);
        });
    },

    placePiece(piece, target) {
        if (piece.classList.contains('locked')) return;

        const source = piece.parentElement;
        const slot = target.classList.contains('photo-puzzle-piece') ? target.parentElement : target;
        if (!slot || slot === piece) return;

        if (slot.classList.contains('photo-puzzle-slot')) {
            const occupyingPiece = slot.querySelector('.photo-puzzle-piece');
            if (occupyingPiece && occupyingPiece.classList.contains('locked')) return;

            if (occupyingPiece && occupyingPiece !== piece && source) {
                source.appendChild(occupyingPiece);
            }
        }

        slot.appendChild(piece);
        this.draggedPiece = null;
        this.clearSelection();
        this.moves++;
        this.updateScore();
        this.checkComplete();
    },

    selectPiece(piece) {
        if (piece.classList.contains('locked')) return;

        if (this.selectedPiece === piece) {
            this.clearSelection();
            return;
        }

        this.clearSelection();
        this.selectedPiece = piece;
        piece.classList.add('selected');
        this.setFeedback('놓을 칸을 터치하면 조각이 이동해요.');
    },

    clearSelection() {
        if (this.selectedPiece) {
            this.selectedPiece.classList.remove('selected');
        }
        this.selectedPiece = null;
    },

    useHint() {
        const board = document.getElementById('photo-puzzle-board');
        const tray = document.getElementById('photo-puzzle-tray');
        const slots = Array.from(board.querySelectorAll('.photo-puzzle-slot'));

        const targetSlot = slots.find(slot => {
            const piece = slot.querySelector('.photo-puzzle-piece');
            return !piece || !this.isPieceCorrect(piece, slot);
        });

        if (!targetSlot) {
            this.setFeedback('이미 모든 조각이 맞았어요.');
            return;
        }

        const correctPiece = this.findPiece(targetSlot.dataset.row, targetSlot.dataset.col);
        if (!correctPiece) return;

        const currentPiece = targetSlot.querySelector('.photo-puzzle-piece');
        if (currentPiece && currentPiece !== correctPiece) {
            tray.appendChild(currentPiece);
        }

        targetSlot.appendChild(correctPiece);
        correctPiece.classList.add('locked');
        correctPiece.draggable = false;
        this.clearSelection();
        this.hintsUsed++;
        this.updateScore();
        this.checkComplete();

        if (!this.isComplete()) {
            this.setFeedback('힌트로 조각 하나를 맞췄어요.');
        }
    },

    findPiece(row, col) {
        return Array.from(document.querySelectorAll('.photo-puzzle-piece')).find(piece => (
            piece.dataset.row === String(row) && piece.dataset.col === String(col)
        ));
    },

    isPieceCorrect(piece, slot) {
        return piece.dataset.row === slot.dataset.row && piece.dataset.col === slot.dataset.col;
    },

    updateScore() {
        const correctCount = Array.from(document.querySelectorAll('#photo-puzzle-board .photo-puzzle-slot')).filter(slot => {
            const piece = slot.querySelector('.photo-puzzle-piece');
            return piece && this.isPieceCorrect(piece, slot);
        }).length;

        document.getElementById('photo-puzzle-score').textContent = `${correctCount} / ${this.rows * this.cols}`;
    },

    checkComplete() {
        if (this.isComplete() && !this.completed) {
            this.completed = true;
            gameRecords.recordGameResult({
                gameType: 'photoPuzzle',
                gameName: this.mediaType === 'video' ? '동영상 퍼즐' : '사진 퍼즐',
                difficulty: `${this.rows} x ${this.cols}`,
                startedAt: this.startedAt,
                success: true,
                score: Math.max(1, (this.rows * this.cols * 10) - (this.hintsUsed * 5)),
                hintsUsed: this.hintsUsed,
                stats: {
                    rows: this.rows,
                    cols: this.cols,
                    pieces: this.rows * this.cols,
                    moves: this.moves,
                    mediaType: this.mediaType || 'image'
                }
            });
            rewards.win('photoPuzzle');

            if (this.mediaType === 'video' && this.videoUrl) {
                this.setFeedback('완성! 이제 동영상을 볼 수 있어요.');
                this.showVideoPlayer();
            } else {
                this.setFeedback('완성! 사진 퍼즐을 다 맞췄어요.');
            }
        }
    },

    showVideoPlayer() {
        const wrap = document.getElementById('photo-puzzle-video-wrap');
        const video = document.getElementById('photo-puzzle-video');
        video.src = this.videoUrl;
        wrap.classList.remove('hidden');

        const playResult = video.play();
        if (playResult && typeof playResult.catch === 'function') {
            playResult.catch(() => {
                this.setFeedback('완성! 재생 버튼을 누르면 동영상이 시작돼요.');
            });
        }
    },

    hideVideoPlayer() {
        const wrap = document.getElementById('photo-puzzle-video-wrap');
        const video = document.getElementById('photo-puzzle-video');
        if (!wrap || !video) return;

        video.pause();
        video.removeAttribute('src');
        video.load();
        wrap.classList.add('hidden');
    },

    isComplete() {
        const slots = Array.from(document.querySelectorAll('#photo-puzzle-board .photo-puzzle-slot'));
        return slots.length > 0 && slots.every(slot => {
            const piece = slot.querySelector('.photo-puzzle-piece');
            return piece && this.isPieceCorrect(piece, slot);
        });
    },

    setFeedback(message) {
        document.getElementById('photo-puzzle-feedback').textContent = message;
    }
};
