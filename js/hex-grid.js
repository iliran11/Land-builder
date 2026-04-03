/**
 * Hex Grid Engine using cube coordinates (q, r, s where q + r + s = 0)
 * Flat-top hexagons
 */
const HexGrid = (() => {
    // Hex size (outer radius)
    const HEX_SIZE = 1.0;
    const HEX_HEIGHT = 0.3;

    // Flat-top hex: width = 2*size, height = sqrt(3)*size
    const HEX_WIDTH = HEX_SIZE * 2;
    const HEX_VERT = HEX_SIZE * Math.sqrt(3);

    // Six directions in cube coordinates (flat-top)
    // Edge 0 = East, going counter-clockwise
    const DIRECTIONS = [
        { q: 1, r: 0, s: -1 },  // 0: East
        { q: 0, r: 1, s: -1 },  // 1: SE
        { q: -1, r: 1, s: 0 },  // 2: SW
        { q: -1, r: 0, s: 1 },  // 3: West
        { q: 0, r: -1, s: 1 },  // 4: NW
        { q: 1, r: -1, s: 0 },  // 5: NE
    ];

    // Map from edge index to the opposite edge on the neighbor
    const OPPOSITE_EDGE = [3, 4, 5, 0, 1, 2];

    function cubeToKey(q, r) {
        return `${q},${r}`;
    }

    function keyToCoords(key) {
        const [q, r] = key.split(',').map(Number);
        return { q, r, s: -q - r };
    }

    // Convert cube coords to world position (flat-top)
    function cubeToWorld(q, r) {
        const x = HEX_SIZE * (3 / 2 * q);
        const z = HEX_SIZE * (Math.sqrt(3) / 2 * q + Math.sqrt(3) * r);
        return { x, y: 0, z };
    }

    // Convert world position to nearest cube coords
    function worldToCube(x, z) {
        const q = (2 / 3 * x) / HEX_SIZE;
        const r = (-1 / 3 * x + Math.sqrt(3) / 3 * z) / HEX_SIZE;
        const s = -q - r;
        return cubeRound(q, r, s);
    }

    function cubeRound(q, r, s) {
        let rq = Math.round(q);
        let rr = Math.round(r);
        let rs = Math.round(s);
        const dq = Math.abs(rq - q);
        const dr = Math.abs(rr - r);
        const ds = Math.abs(rs - s);
        if (dq > dr && dq > ds) {
            rq = -rr - rs;
        } else if (dr > ds) {
            rr = -rq - rs;
        } else {
            rs = -rq - rr;
        }
        return { q: rq, r: rr, s: rs };
    }

    // Get neighbor in given direction
    function getNeighbor(q, r, direction) {
        const d = DIRECTIONS[direction];
        return { q: q + d.q, r: r + d.r, s: -((q + d.q) + (r + d.r)) };
    }

    // Get all 6 neighbors
    function getNeighbors(q, r) {
        return DIRECTIONS.map((d, i) => ({
            q: q + d.q,
            r: r + d.r,
            s: -((q + d.q) + (r + d.r)),
            direction: i
        }));
    }

    // Get flat-top hex corner positions (for mesh generation)
    function getHexCorners(centerX, centerZ, size) {
        const corners = [];
        for (let i = 0; i < 6; i++) {
            const angle = Math.PI / 180 * (60 * i);
            corners.push({
                x: centerX + size * Math.cos(angle),
                z: centerZ + size * Math.sin(angle)
            });
        }
        return corners;
    }

    // Get the corner indices for a given edge (flat-top)
    // Edge i connects corner i and corner (i+1)%6
    function getEdgeCorners(edgeIndex) {
        return [edgeIndex, (edgeIndex + 1) % 6];
    }

    return {
        HEX_SIZE,
        HEX_HEIGHT,
        HEX_WIDTH,
        HEX_VERT,
        DIRECTIONS,
        OPPOSITE_EDGE,
        cubeToKey,
        keyToCoords,
        cubeToWorld,
        worldToCube,
        cubeRound,
        getNeighbor,
        getNeighbors,
        getHexCorners,
        getEdgeCorners
    };
})();
