/**
 * Scoring engine - edge matching and urban cluster detection
 */
const Scoring = (() => {
    const T = TerrainAssets.TERRAIN;

    // Calculate stars earned from placing a tile
    function calculatePlacementScore(placedTile, q, r, board) {
        let stars = 0;
        let matches = 0;

        const neighbors = HexGrid.getNeighbors(q, r);

        for (let i = 0; i < 6; i++) {
            const neighbor = neighbors[i];
            const neighborKey = HexGrid.cubeToKey(neighbor.q, neighbor.r);
            const neighborTile = board.get(neighborKey);

            if (neighborTile) {
                const myEdge = placedTile.edges[i];
                const theirEdge = neighborTile.edges[HexGrid.OPPOSITE_EDGE[i]];

                if (myEdge === theirEdge) {
                    matches++;
                    stars += 1;
                }
            }
        }

        // Bonus for multiple matches
        if (matches >= 3) stars += 1;
        if (matches >= 5) stars += 2;
        if (matches === 6) stars += 3; // Perfect placement

        return { stars, matches };
    }

    // Detect contiguous urban clusters using flood fill
    function findUrbanClusters(board) {
        const visited = new Set();
        const clusters = [];

        for (const [key, tile] of board) {
            if (visited.has(key)) continue;

            // Check if this tile has urban as dominant terrain
            const dominant = getDominantTerrain(tile);
            if (dominant !== T.URBAN) continue;

            // Flood fill to find cluster
            const cluster = new Set();
            const stack = [key];

            while (stack.length > 0) {
                const current = stack.pop();
                if (visited.has(current) || cluster.has(current)) continue;

                const currentTile = board.get(current);
                if (!currentTile) continue;

                const currentDominant = getDominantTerrain(currentTile);
                if (currentDominant !== T.URBAN) continue;

                cluster.add(current);
                visited.add(current);

                const coords = HexGrid.keyToCoords(current);
                const neighbors = HexGrid.getNeighbors(coords.q, coords.r);
                for (const n of neighbors) {
                    const nKey = HexGrid.cubeToKey(n.q, n.r);
                    if (!visited.has(nKey) && board.has(nKey)) {
                        stack.push(nKey);
                    }
                }
            }

            if (cluster.size > 0) {
                clusters.push(cluster);
            }
        }

        return clusters;
    }

    // Determine urban building level based on cluster size
    function getUrbanLevel(clusterSize) {
        if (clusterSize >= 8) return 4; // Skyscrapers
        if (clusterSize >= 4) return 3; // Tall buildings
        if (clusterSize >= 2) return 2; // Bigger houses
        return 1; // Small houses
    }

    // Get dominant terrain of a tile
    function getDominantTerrain(tile) {
        const counts = {};
        tile.edges.forEach(e => { counts[e] = (counts[e] || 0) + 1; });
        let dominant = tile.edges[0];
        let maxCount = 0;
        for (const [terrain, count] of Object.entries(counts)) {
            if (count > maxCount) {
                maxCount = count;
                dominant = terrain;
            }
        }
        return dominant;
    }

    // Calculate star thresholds for level goals
    function getStarRating(starsEarned, levelGoal) {
        const ratio = starsEarned / levelGoal;
        if (ratio >= 1.5) return 3;
        if (ratio >= 1.0) return 2;
        if (ratio >= 0.6) return 1;
        return 0;
    }

    return {
        calculatePlacementScore,
        findUrbanClusters,
        getUrbanLevel,
        getDominantTerrain,
        getStarRating
    };
})();
