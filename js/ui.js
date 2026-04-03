/**
 * UI Manager - handles all DOM interactions and overlays
 */
const UI = (() => {
    // DOM elements cached on init
    let els = {};
    let queueCanvases = [];

    function init() {
        els = {
            levelDisplay: document.getElementById('level-number'),
            levelLabel: document.getElementById('level-label'),
            starCount: document.getElementById('star-count'),
            starGoal: document.getElementById('star-goal'),
            coinCount: document.getElementById('coin-count'),
            tilesCount: document.getElementById('tiles-count'),
            tilesRemaining: document.getElementById('tiles-remaining'),
            tilePreview: document.getElementById('current-tile-preview'),
            btnUndo: document.getElementById('btn-undo'),
            btnRotateLeft: document.getElementById('btn-rotate-left'),
            btnRotateRight: document.getElementById('btn-rotate-right'),
            btnPlace: document.getElementById('btn-place'),
            bottomControls: document.getElementById('bottom-controls'),
            topHud: document.getElementById('top-hud'),
            tileQueue: document.getElementById('tile-queue'),
            // Overlays
            mainMenu: document.getElementById('main-menu'),
            levelComplete: document.getElementById('level-complete'),
            levelSelect: document.getElementById('level-select'),
            levelGrid: document.getElementById('level-grid'),
            // Level complete
            resultStars: document.getElementById('result-stars'),
            finalStars: document.getElementById('final-stars'),
            btnNextLevel: document.getElementById('btn-next-level'),
            // Menu buttons
            btnPlay: document.getElementById('btn-play'),
            btnLevelSelect: document.getElementById('btn-level-select'),
            btnBackMenu: document.getElementById('btn-back-menu'),
        };

        // Setup tile preview canvases for queue
        for (let i = 1; i <= 3; i++) {
            const slot = document.getElementById(`queue-${i}`);
            const canvas = document.createElement('canvas');
            canvas.width = 48;
            canvas.height = 48;
            slot.appendChild(canvas);
            queueCanvases.push(canvas);
        }

        // Setup current tile preview
        const previewCanvas = document.createElement('canvas');
        previewCanvas.width = 64;
        previewCanvas.height = 64;
        els.tilePreview.appendChild(previewCanvas);

        setupEventListeners();
    }

    function setupEventListeners() {
        els.btnUndo.addEventListener('click', (e) => {
            e.stopPropagation();
            Game.undoLastMove();
        });

        els.btnRotateLeft.addEventListener('click', (e) => {
            e.stopPropagation();
            Game.rotateTile(-1);
        });

        els.btnRotateRight.addEventListener('click', (e) => {
            e.stopPropagation();
            Game.rotateTile(1);
        });

        els.btnPlace.addEventListener('click', (e) => {
            e.stopPropagation();
            Game.placeAtHover();
        });

        els.btnPlay.addEventListener('click', () => {
            const progress = Levels.getProgress();
            els.mainMenu.classList.add('hidden');
            Game.startLevel(progress.currentLevel);
        });

        els.btnLevelSelect.addEventListener('click', () => {
            els.mainMenu.classList.add('hidden');
            showLevelSelect();
        });

        els.btnBackMenu.addEventListener('click', () => {
            els.levelSelect.classList.add('hidden');
            els.mainMenu.classList.remove('hidden');
        });

        els.btnNextLevel.addEventListener('click', () => {
            els.levelComplete.classList.add('hidden');
            const progress = Levels.getProgress();
            if (progress.currentLevel <= Levels.getTotalLevels()) {
                Game.startLevel(progress.currentLevel);
            } else {
                els.mainMenu.classList.remove('hidden');
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            switch (e.key) {
                case 'q':
                case 'Q':
                    Game.rotateTile(-1);
                    break;
                case 'e':
                case 'E':
                    Game.rotateTile(1);
                    break;
                case 'z':
                case 'Z':
                    if (e.ctrlKey || e.metaKey) {
                        Game.undoLastMove();
                    }
                    break;
                case 'u':
                case 'U':
                    Game.undoLastMove();
                    break;
            }
        });
    }

    function showGameUI() {
        els.topHud.style.display = 'flex';
        els.bottomControls.style.display = 'flex';
        els.tileQueue.style.display = 'flex';
        els.tilesRemaining.style.display = 'block';
    }

    function hideGameUI() {
        els.topHud.style.display = 'none';
        els.bottomControls.style.display = 'none';
        els.tileQueue.style.display = 'none';
        els.tilesRemaining.style.display = 'none';
    }

    const TERRAIN_COLORS = {
        grass: '#4CAF50',
        water: '#42A5F5',
        urban: '#E07040',
        mountain: '#78909C',
        forest: '#2E7D32',
        field: '#FDD835'
    };

    function drawTilePreview(canvas, tile) {
        if (!tile) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
        }

        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const size = Math.min(w, h) * 0.4;

        ctx.clearRect(0, 0, w, h);

        // Draw hex with colored edges
        for (let i = 0; i < 6; i++) {
            const angle1 = Math.PI / 180 * (60 * i - 30);
            const angle2 = Math.PI / 180 * (60 * ((i + 1) % 6) - 30);
            const midAngle = (angle1 + angle2) / 2;

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(angle1) * size, cy + Math.sin(angle1) * size);
            ctx.lineTo(cx + Math.cos(angle2) * size, cy + Math.sin(angle2) * size);
            ctx.closePath();
            ctx.fillStyle = TERRAIN_COLORS[tile.edges[i]] || '#666';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.3)';
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }

        // Draw outline
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = Math.PI / 180 * (60 * i - 30);
            const x = cx + Math.cos(angle) * size;
            const y = cy + Math.sin(angle) * size;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    function updateGameState(state) {
        els.starCount.textContent = state.stars;
        els.starGoal.textContent = state.starGoal;
        els.tilesCount.textContent = state.tilesRemaining;
        els.coinCount.textContent = state.coins || 0;

        if (state.levelId) {
            els.levelDisplay.textContent = state.levelId;
        }

        // Draw current tile preview
        const previewCanvas = els.tilePreview.querySelector('canvas');
        if (previewCanvas) {
            drawTilePreview(previewCanvas, state.currentTile);
        }

        // Draw queue previews
        for (let i = 0; i < queueCanvases.length; i++) {
            drawTilePreview(queueCanvases[i], state.queue[i] || null);
        }
    }

    function showNotification(text) {
        const notif = document.createElement('div');
        notif.className = 'notification';
        notif.textContent = text;
        document.getElementById('game-container').appendChild(notif);
        setTimeout(() => notif.remove(), 1300);
    }

    function showLevelComplete(starsEarned, starGoal, rating, levelId) {
        els.finalStars.textContent = starsEarned;

        // Animate stars
        const starEls = els.resultStars.querySelectorAll('.result-star');
        starEls.forEach((el, i) => {
            el.classList.remove('earned');
            if (i < rating) {
                setTimeout(() => el.classList.add('earned'), 300 * (i + 1));
            }
        });

        els.levelComplete.classList.remove('hidden');
    }

    function showLevelSelect() {
        const progress = Levels.getProgress();
        const total = Levels.getTotalLevels();

        els.levelGrid.innerHTML = '';

        for (let i = 1; i <= total; i++) {
            const btn = document.createElement('button');
            btn.className = 'level-btn';
            btn.textContent = i;

            const isUnlocked = Levels.isLevelUnlocked(i);
            const completion = progress.completedLevels[i];

            if (!isUnlocked) {
                btn.classList.add('locked');
                btn.textContent = '🔒';
            } else if (completion) {
                btn.classList.add('completed');
            }

            if (i === progress.currentLevel) {
                btn.classList.add('current');
            }

            if (isUnlocked) {
                btn.addEventListener('click', () => {
                    els.levelSelect.classList.add('hidden');
                    Game.startLevel(i);
                });
            }

            els.levelGrid.appendChild(btn);
        }

        els.levelSelect.classList.remove('hidden');
    }

    return {
        init,
        showGameUI,
        hideGameUI,
        updateGameState,
        showNotification,
        showLevelComplete,
        showLevelSelect,
        drawTilePreview
    };
})();
