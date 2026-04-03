/**
 * Tile generation system - creates randomized hex tiles with weighted terrain edges
 */
const TileGenerator = (() => {
    const T = TerrainAssets.TERRAIN;

    // Terrain weights for random generation (can be modified per level)
    const DEFAULT_WEIGHTS = {
        [T.GRASS]: 25,
        [T.FOREST]: 20,
        [T.WATER]: 15,
        [T.URBAN]: 15,
        [T.MOUNTAIN]: 10,
        [T.FIELD]: 15
    };

    // Tile templates - predefined common patterns
    const TEMPLATES = [
        // All same
        (t) => [t, t, t, t, t, t],
        // Half and half
        (t1, t2) => [t1, t1, t1, t2, t2, t2],
        // One different
        (t1, t2) => [t1, t1, t1, t1, t1, t2],
        // Two opposite
        (t1, t2) => [t1, t2, t1, t1, t2, t1],
        // Alternating pairs
        (t1, t2) => [t1, t1, t2, t2, t1, t2],
        // Three types
        (t1, t2, t3) => [t1, t1, t2, t2, t3, t3],
        // Mostly one with two accents
        (t1, t2, t3) => [t1, t1, t1, t1, t2, t3],
    ];

    function weightedRandomTerrain(weights) {
        const entries = Object.entries(weights);
        const total = entries.reduce((sum, [, w]) => sum + w, 0);
        let r = Math.random() * total;
        for (const [terrain, weight] of entries) {
            r -= weight;
            if (r <= 0) return terrain;
        }
        return entries[entries.length - 1][0];
    }

    function generateTile(availableTerrains, weights) {
        weights = weights || DEFAULT_WEIGHTS;

        // Filter weights to available terrains
        const filtered = {};
        for (const t of availableTerrains) {
            if (weights[t]) filtered[t] = weights[t];
        }

        // Pick a template
        const templateIndex = Math.floor(Math.random() * TEMPLATES.length);
        const template = TEMPLATES[templateIndex];

        // Get terrains needed for template
        const t1 = weightedRandomTerrain(filtered);
        let t2 = weightedRandomTerrain(filtered);
        let t3 = weightedRandomTerrain(filtered);

        // Avoid all-same for multi-terrain templates occasionally
        if (Math.random() > 0.3 && t2 === t1) {
            t2 = weightedRandomTerrain(filtered);
        }
        if (Math.random() > 0.3 && t3 === t1) {
            t3 = weightedRandomTerrain(filtered);
        }

        let edges = template(t1, t2, t3);

        // Random rotation offset
        const rotOffset = Math.floor(Math.random() * 6);
        if (rotOffset > 0) {
            edges = [...edges.slice(rotOffset), ...edges.slice(0, rotOffset)];
        }

        return {
            edges: edges,
            rotation: 0,
            id: Date.now() + Math.random()
        };
    }

    function rotateTile(tile, direction) {
        // direction: 1 = clockwise, -1 = counter-clockwise
        const edges = [...tile.edges];
        if (direction === 1) {
            // Clockwise: last element moves to front
            edges.unshift(edges.pop());
        } else {
            // Counter-clockwise: first element moves to end
            edges.push(edges.shift());
        }
        return {
            ...tile,
            edges: edges,
            rotation: (tile.rotation + direction + 6) % 6
        };
    }

    function getEdgeAfterRotation(tile, edgeIndex) {
        return tile.edges[edgeIndex];
    }

    // Generate a queue of tiles
    function generateQueue(count, availableTerrains, weights) {
        const queue = [];
        for (let i = 0; i < count; i++) {
            queue.push(generateTile(availableTerrains, weights));
        }
        return queue;
    }

    return {
        DEFAULT_WEIGHTS,
        generateTile,
        rotateTile,
        getEdgeAfterRotation,
        generateQueue
    };
})();
