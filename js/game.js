/**
 * Core game engine - manages state, 3D scene, tile placement
 */
const Game = (() => {
    // Three.js objects
    let scene, camera, renderer;
    let raycaster, mouse;

    // Game state
    let board = new Map();           // key -> tileData
    let boardMeshes = new Map();     // key -> THREE.Group
    let ghostMeshes = new Map();     // key -> THREE.Mesh
    let highlightMesh = null;
    let hoveredGhostKey = null;
    let previewMesh = null;

    let currentTile = null;
    let tileQueue = [];
    let undoStack = [];

    let currentLevel = null;
    let tilesRemaining = 0;
    let starsEarned = 0;
    let totalCoins = 0;
    let isPlaying = false;

    // Camera state
    let cameraTarget = new THREE.Vector3(0, 0, 0);
    let cameraDistance = 8;
    let cameraAngle = Math.PI / 4; // horizontal angle
    let cameraPitch = Math.PI / 3.5; // ~50 degrees from horizontal
    let isDragging = false;
    let isPinching = false;
    let lastPointer = { x: 0, y: 0 };
    let lastPinchDist = 0;

    // Animation
    let waterMeshes = [];
    let animTime = 0;

    function init() {
        const canvas = document.getElementById('game-canvas');

        // Scene
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x87CEEB); // Sky blue
        scene.fog = new THREE.Fog(0x87CEEB, 20, 50);

        // Camera
        camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        updateCameraPosition();

        // Renderer
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(5, 10, 5);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        dirLight.shadow.camera.near = 0.5;
        dirLight.shadow.camera.far = 50;
        dirLight.shadow.camera.left = -15;
        dirLight.shadow.camera.right = 15;
        dirLight.shadow.camera.top = 15;
        dirLight.shadow.camera.bottom = -15;
        scene.add(dirLight);

        const fillLight = new THREE.DirectionalLight(0x87CEEB, 0.3);
        fillLight.position.set(-3, 5, -3);
        scene.add(fillLight);

        // Ground plane (subtle)
        const groundGeo = new THREE.PlaneGeometry(100, 100);
        const groundMat = new THREE.MeshLambertMaterial({
            color: 0x6B8E5A,
            transparent: true,
            opacity: 0.3
        });
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.05;
        ground.receiveShadow = true;
        scene.add(ground);

        // Raycaster for mouse picking
        raycaster = new THREE.Raycaster();
        mouse = new THREE.Vector2();

        // Input handlers
        setupInputHandlers(canvas);

        // Window resize
        window.addEventListener('resize', onResize);

        // Start render loop
        animate();
    }

    function updateCameraPosition() {
        if (!camera) return;
        const x = cameraTarget.x + cameraDistance * Math.cos(cameraPitch) * Math.cos(cameraAngle);
        const y = cameraTarget.y + cameraDistance * Math.sin(cameraPitch);
        const z = cameraTarget.z + cameraDistance * Math.cos(cameraPitch) * Math.sin(cameraAngle);
        camera.position.set(x, y, z);
        camera.lookAt(cameraTarget);
    }

    function setupInputHandlers(canvas) {
        // Pointer events for unified mouse/touch
        let pointers = new Map();

        canvas.addEventListener('pointerdown', (e) => {
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (pointers.size === 1) {
                isDragging = false;
                lastPointer = { x: e.clientX, y: e.clientY };
            } else if (pointers.size === 2) {
                const pts = Array.from(pointers.values());
                lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                isPinching = true;
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (isPinching && pointers.size === 2) {
                const pts = Array.from(pointers.values());
                const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
                const delta = dist - lastPinchDist;
                cameraDistance = Math.max(3, Math.min(20, cameraDistance - delta * 0.02));
                lastPinchDist = dist;
                updateCameraPosition();
                return;
            }

            if (pointers.size === 1) {
                const dx = e.clientX - lastPointer.x;
                const dy = e.clientY - lastPointer.y;

                if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
                    isDragging = true;
                }

                if (isDragging) {
                    if (e.buttons === 2 || e.buttons === 4 || (e.buttons === 1 && e.shiftKey)) {
                        // Right-click or middle-click: rotate camera
                        cameraAngle -= dx * 0.005;
                        cameraPitch = Math.max(0.2, Math.min(Math.PI / 2.2, cameraPitch + dy * 0.005));
                    } else if (e.buttons === 1) {
                        // Left-click drag: pan
                        const panSpeed = cameraDistance * 0.002;
                        const right = new THREE.Vector3();
                        right.crossVectors(camera.getWorldDirection(new THREE.Vector3()), camera.up).normalize();
                        const forward = new THREE.Vector3();
                        forward.crossVectors(camera.up, right).normalize();

                        cameraTarget.add(right.multiplyScalar(-dx * panSpeed));
                        cameraTarget.add(forward.multiplyScalar(dy * panSpeed));
                    }
                    updateCameraPosition();
                }

                lastPointer = { x: e.clientX, y: e.clientY };
            }

            // Update hover
            if (!isDragging && isPlaying) {
                updateHover(e.clientX, e.clientY);
            }
        });

        canvas.addEventListener('pointerup', (e) => {
            const wasPointerCount = pointers.size;
            pointers.delete(e.pointerId);

            if (wasPointerCount >= 2) {
                isPinching = false;
                return;
            }

            if (!isDragging && isPlaying) {
                handleClick(e.clientX, e.clientY);
            }
            isDragging = false;
        });

        canvas.addEventListener('pointerleave', (e) => {
            pointers.delete(e.pointerId);
            isDragging = false;
            isPinching = false;
        });

        // Mouse wheel zoom
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            cameraDistance = Math.max(3, Math.min(20, cameraDistance + e.deltaY * 0.005));
            updateCameraPosition();
        }, { passive: false });

        // Prevent context menu
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    function updateHover(clientX, clientY) {
        mouse.x = (clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(clientY / window.innerHeight) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);

        // Check intersections with ghost hexes
        const ghostArray = Array.from(ghostMeshes.values());
        const intersects = raycaster.intersectObjects(ghostArray, true);

        // Clear previous highlight
        if (highlightMesh) {
            scene.remove(highlightMesh);
            highlightMesh = null;
        }
        hoveredGhostKey = null;

        if (intersects.length > 0) {
            // Find which ghost was hit - traverse up to find the ghost group
            const hitObj = intersects[0].object;
            for (const [key, group] of ghostMeshes) {
                let match = false;
                group.traverse(child => { if (child === hitObj) match = true; });
                if (match) {
                    hoveredGhostKey = key;

                    // Show highlight
                    highlightMesh = TerrainAssets.createHighlightHex();
                    const coords = HexGrid.keyToCoords(key);
                    const worldPos = HexGrid.cubeToWorld(coords.q, coords.r);
                    highlightMesh.position.set(worldPos.x, 0.02, worldPos.z);
                    scene.add(highlightMesh);

                    // Show tile preview at hover position
                    updateTilePreview(key);
                    break;
                }
            }
        } else {
            removeTilePreview();
        }
    }

    function updateTilePreview(key) {
        removeTilePreview();
        if (!currentTile || !key) return;

        const coords = HexGrid.keyToCoords(key);
        const worldPos = HexGrid.cubeToWorld(coords.q, coords.r);

        previewMesh = TerrainAssets.createTile3D(currentTile, 1);
        previewMesh.position.set(worldPos.x, 0, worldPos.z);
        previewMesh.traverse(child => {
            if (child.isMesh) {
                child.material = child.material.clone();
                child.material.transparent = true;
                child.material.opacity = 0.6;
            }
        });
        scene.add(previewMesh);
    }

    function removeTilePreview() {
        if (previewMesh) {
            scene.remove(previewMesh);
            previewMesh = null;
        }
    }

    function handleClick(clientX, clientY) {
        if (!hoveredGhostKey || !currentTile) return;
        placeTile(hoveredGhostKey);
    }

    function placeTile(key) {
        if (!currentTile) return;

        const coords = HexGrid.keyToCoords(key);

        // Save undo state
        undoStack.push({
            key: key,
            tile: { ...currentTile, edges: [...currentTile.edges] },
            stars: starsEarned
        });

        // Score the placement
        const result = Scoring.calculatePlacementScore(currentTile, coords.q, coords.r, board);
        starsEarned += result.stars;

        // Place tile on board
        board.set(key, { ...currentTile, edges: [...currentTile.edges] });

        // Create 3D mesh
        const urbanLevel = getUrbanLevelForTile(key);
        const tileMesh = TerrainAssets.createTile3D(currentTile, urbanLevel);
        const worldPos = HexGrid.cubeToWorld(coords.q, coords.r);
        tileMesh.position.set(worldPos.x, 0, worldPos.z);

        // Drop animation
        tileMesh.position.y = 2;
        tileMesh.userData.targetY = 0;
        tileMesh.userData.animating = true;

        scene.add(tileMesh);
        boardMeshes.set(key, tileMesh);

        // Track water for animation
        tileMesh.traverse(child => {
            if (child.isMesh && child.material.color &&
                child.material.color.getHex() === 0x42A5F5 && child.material.transparent) {
                waterMeshes.push(child);
            }
        });

        // Update ghosts
        updateGhostHexes();

        // Update urban clusters (auto-upgrade)
        updateUrbanClusters();

        // Remove tile preview
        removeTilePreview();
        hoveredGhostKey = null;

        // Show score notification
        if (result.stars > 0) {
            UI.showNotification(`+${result.stars} ★` + (result.matches >= 3 ? ' Combo!' : ''));
        }

        // Advance to next tile
        tilesRemaining--;
        if (tileQueue.length > 0) {
            currentTile = tileQueue.shift();
        } else {
            currentTile = null;
        }

        // Update UI
        UI.updateGameState({
            stars: starsEarned,
            starGoal: currentLevel ? currentLevel.starGoal : 20,
            tilesRemaining: tilesRemaining,
            currentTile: currentTile,
            queue: tileQueue,
            coins: totalCoins
        });

        // Check level completion
        if (tilesRemaining <= 0 && currentTile === null) {
            setTimeout(() => endLevel(), 500);
        }
    }

    function getUrbanLevelForTile(key) {
        // Temporarily add tile to check cluster
        const clusters = Scoring.findUrbanClusters(board);
        for (const cluster of clusters) {
            if (cluster.has(key)) {
                return Scoring.getUrbanLevel(cluster.size);
            }
        }
        return 1;
    }

    function updateUrbanClusters() {
        const clusters = Scoring.findUrbanClusters(board);

        for (const cluster of clusters) {
            const level = Scoring.getUrbanLevel(cluster.size);

            for (const key of cluster) {
                const existingMesh = boardMeshes.get(key);
                if (!existingMesh) continue;

                const tile = board.get(key);
                const dominant = Scoring.getDominantTerrain(tile);
                if (dominant !== TerrainAssets.TERRAIN.URBAN) continue;

                const currentLevel = existingMesh.userData.urbanLevel || 1;
                if (level > currentLevel) {
                    // Rebuild the tile with upgraded buildings
                    const worldPos = existingMesh.position.clone();
                    scene.remove(existingMesh);

                    const newMesh = TerrainAssets.createTile3D(tile, level);
                    newMesh.position.copy(worldPos);
                    newMesh.position.y = 0;
                    newMesh.userData.urbanLevel = level;
                    scene.add(newMesh);
                    boardMeshes.set(key, newMesh);
                }
            }
        }
    }

    function updateGhostHexes() {
        // Remove existing ghosts
        for (const [, mesh] of ghostMeshes) {
            scene.remove(mesh);
        }
        ghostMeshes.clear();

        if (!isPlaying || !currentTile) return;

        // Find all valid placement positions (adjacent to existing tiles, not occupied)
        const validPositions = new Set();

        for (const key of board.keys()) {
            const coords = HexGrid.keyToCoords(key);
            const neighbors = HexGrid.getNeighbors(coords.q, coords.r);
            for (const n of neighbors) {
                const nKey = HexGrid.cubeToKey(n.q, n.r);
                if (!board.has(nKey)) {
                    validPositions.add(nKey);
                }
            }
        }

        // If board is empty, show center position
        if (board.size === 0) {
            validPositions.add(HexGrid.cubeToKey(0, 0));
        }

        // Create ghost hexes
        for (const key of validPositions) {
            const coords = HexGrid.keyToCoords(key);
            const worldPos = HexGrid.cubeToWorld(coords.q, coords.r);
            const ghost = TerrainAssets.createGhostHex();
            ghost.position.set(worldPos.x, 0, worldPos.z);
            scene.add(ghost);
            ghostMeshes.set(key, ghost);
        }
    }

    function startLevel(levelId) {
        // Clear previous state
        clearBoard();

        currentLevel = Levels.getLevelData(levelId);
        tilesRemaining = currentLevel.tileCount;
        starsEarned = 0;
        undoStack = [];
        isPlaying = true;

        // Generate all tiles for the level
        const allTiles = [];
        for (let i = 0; i < currentLevel.tileCount; i++) {
            allTiles.push(TileGenerator.generateTile(
                currentLevel.availableTerrains,
                currentLevel.weights
            ));
        }

        // Current tile + full queue
        currentTile = allTiles.shift();
        tileQueue = allTiles;

        // Reset camera
        cameraTarget.set(0, 0, 0);
        cameraDistance = 8;
        cameraAngle = Math.PI / 4;
        cameraPitch = Math.PI / 3.5;
        updateCameraPosition();

        // Show ghosts
        updateGhostHexes();

        // Update UI
        UI.updateGameState({
            stars: starsEarned,
            starGoal: currentLevel.starGoal,
            tilesRemaining: tilesRemaining,
            currentTile: currentTile,
            queue: tileQueue,
            coins: totalCoins,
            levelId: levelId,
            levelName: currentLevel.name
        });

        UI.showGameUI();
    }

    function endLevel() {
        isPlaying = false;
        removeTilePreview();

        // Remove ghosts
        for (const [, mesh] of ghostMeshes) {
            scene.remove(mesh);
        }
        ghostMeshes.clear();

        // Camera zoom-out animation
        const targetDist = cameraDistance + 5;
        const startDist = cameraDistance;
        const duration = 1500;
        const startTime = Date.now();

        function zoomOut() {
            const elapsed = Date.now() - startTime;
            const t = Math.min(1, elapsed / duration);
            const eased = 1 - Math.pow(1 - t, 3); // ease out cubic
            cameraDistance = startDist + (targetDist - startDist) * eased;
            updateCameraPosition();
            if (t < 1) {
                requestAnimationFrame(zoomOut);
            } else {
                // Show results
                const rating = Levels.completeLevel(currentLevel.id, starsEarned);
                totalCoins = Levels.getProgress().coins;
                UI.showLevelComplete(starsEarned, currentLevel.starGoal, rating, currentLevel.id);
            }
        }
        zoomOut();
    }

    function clearBoard() {
        for (const [, mesh] of boardMeshes) {
            scene.remove(mesh);
        }
        boardMeshes.clear();
        board.clear();

        for (const [, mesh] of ghostMeshes) {
            scene.remove(mesh);
        }
        ghostMeshes.clear();

        removeTilePreview();
        waterMeshes = [];

        if (highlightMesh) {
            scene.remove(highlightMesh);
            highlightMesh = null;
        }
    }

    function undoLastMove() {
        if (undoStack.length === 0) return;

        const lastMove = undoStack.pop();

        // Remove tile from board
        board.delete(lastMove.key);

        // Remove 3D mesh
        const mesh = boardMeshes.get(lastMove.key);
        if (mesh) {
            scene.remove(mesh);
            boardMeshes.delete(lastMove.key);
        }

        // Restore stars
        starsEarned = lastMove.stars;

        // Put tile back
        if (currentTile) {
            tileQueue.unshift(currentTile);
        }
        currentTile = lastMove.tile;
        tilesRemaining++;

        // Update urban clusters
        updateUrbanClusters();

        // Update ghosts
        updateGhostHexes();

        // Update UI
        UI.updateGameState({
            stars: starsEarned,
            starGoal: currentLevel ? currentLevel.starGoal : 20,
            tilesRemaining: tilesRemaining,
            currentTile: currentTile,
            queue: tileQueue,
            coins: totalCoins
        });
    }

    function rotateTile(direction) {
        if (!currentTile) return;
        currentTile = TileGenerator.rotateTile(currentTile, direction);

        // Update preview if showing
        if (hoveredGhostKey) {
            updateTilePreview(hoveredGhostKey);
        }

        UI.updateGameState({
            stars: starsEarned,
            starGoal: currentLevel ? currentLevel.starGoal : 20,
            tilesRemaining: tilesRemaining,
            currentTile: currentTile,
            queue: tileQueue,
            coins: totalCoins
        });
    }

    function placeAtHover() {
        if (hoveredGhostKey && currentTile) {
            placeTile(hoveredGhostKey);
        }
    }

    function onResize() {
        if (!camera || !renderer) return;
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }

    function animate() {
        requestAnimationFrame(animate);
        animTime += 0.016;

        // Animate dropping tiles
        for (const [, mesh] of boardMeshes) {
            if (mesh.userData.animating) {
                const targetY = mesh.userData.targetY || 0;
                mesh.position.y += (targetY - mesh.position.y) * 0.15;
                if (Math.abs(mesh.position.y - targetY) < 0.005) {
                    mesh.position.y = targetY;
                    mesh.userData.animating = false;
                }
            }
        }

        // Animate water
        for (const water of waterMeshes) {
            if (water.parent) {
                water.position.y = HexGrid.HEX_HEIGHT + 0.01 + Math.sin(animTime * 2) * 0.005;
            }
        }

        // Ghost pulse animation
        const pulseOpacity = 0.12 + Math.sin(animTime * 3) * 0.06;
        for (const [, ghost] of ghostMeshes) {
            ghost.traverse(child => {
                if (child.isMesh && child.material) {
                    child.material.opacity = child.material.userData?.isRing
                        ? pulseOpacity * 3.5
                        : pulseOpacity;
                }
            });
        }

        if (renderer && scene && camera) {
            renderer.render(scene, camera);
        }
    }

    return {
        init,
        startLevel,
        undoLastMove,
        rotateTile,
        placeAtHover,
        getState: () => ({
            isPlaying,
            currentTile,
            starsEarned,
            tilesRemaining,
            currentLevel
        })
    };
})();
