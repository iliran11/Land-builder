/**
 * Procedural low-poly 3D terrain asset generation using Three.js
 */
const TerrainAssets = (() => {
    const TERRAIN = {
        GRASS: 'grass',
        WATER: 'water',
        URBAN: 'urban',
        MOUNTAIN: 'mountain',
        FOREST: 'forest',
        FIELD: 'field'
    };

    // Color palettes
    const COLORS = {
        grass: [0x4CAF50, 0x66BB6A, 0x43A047],
        water: [0x42A5F5, 0x64B5F6, 0x2196F3],
        urban: [0xE07040, 0xD4A574, 0x8D6E63],
        mountain: [0x78909C, 0x90A4AE, 0x607D8B],
        forest: [0x2E7D32, 0x388E3C, 0x1B5E20],
        field: [0xFDD835, 0xC6A700, 0x8BC34A],
        urbanWall: [0xF5F0E8, 0xE8E0D0, 0xD5CFC0],
        urbanRoof: [0xE07040, 0xCC5533, 0xBF4040],
        skyscraper: [0x78909C, 0x607D8B, 0x90A4AE],
        snow: [0xECEFF1, 0xFFFFFF],
        trunk: [0x5D4037, 0x6D4C41],
        sand: [0xE8D5A3, 0xDBC89E]
    };

    function pickColor(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    // Create the base hex platform mesh
    function createHexBase(terrain) {
        const size = HexGrid.HEX_SIZE * 0.96; // slightly inset
        const height = HexGrid.HEX_HEIGHT;
        const shape = new THREE.Shape();

        for (let i = 0; i < 6; i++) {
            const angle = Math.PI / 180 * (60 * i);
            const x = size * Math.cos(angle);
            const y = size * Math.sin(angle);
            if (i === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
        }
        shape.closePath();

        const extrudeSettings = { depth: height, bevelEnabled: false };
        const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
        // Rotate so it lies flat (extrude goes along Z, we want Y)
        geometry.rotateX(-Math.PI / 2);

        let color;
        switch (terrain) {
            case TERRAIN.GRASS: color = pickColor(COLORS.grass); break;
            case TERRAIN.WATER: color = 0x42A5F5; break;
            case TERRAIN.URBAN: color = pickColor(COLORS.grass); break;
            case TERRAIN.MOUNTAIN: color = pickColor(COLORS.grass); break;
            case TERRAIN.FOREST: color = pickColor(COLORS.forest); break;
            case TERRAIN.FIELD: color = pickColor(COLORS.field); break;
            default: color = 0x4CAF50;
        }

        const material = new THREE.MeshLambertMaterial({
            color: color,
            flatShading: true
        });

        return new THREE.Mesh(geometry, material);
    }

    // Create a low-poly tree
    function createTree(x, z, scale) {
        const group = new THREE.Group();
        scale = scale || 0.15 + Math.random() * 0.1;

        // Trunk
        const trunkGeo = new THREE.CylinderGeometry(0.03 * scale * 5, 0.05 * scale * 5, 0.3 * scale * 5, 5);
        const trunkMat = new THREE.MeshLambertMaterial({ color: pickColor(COLORS.trunk), flatShading: true });
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.set(x, HexGrid.HEX_HEIGHT + 0.15 * scale * 5, z);
        group.add(trunk);

        // Foliage - cone or sphere
        const isConifer = Math.random() > 0.5;
        let foliageGeo;
        if (isConifer) {
            foliageGeo = new THREE.ConeGeometry(0.15 * scale * 5, 0.4 * scale * 5, 6);
        } else {
            foliageGeo = new THREE.SphereGeometry(0.15 * scale * 5, 5, 4);
        }
        const foliageMat = new THREE.MeshLambertMaterial({
            color: pickColor(COLORS.forest),
            flatShading: true
        });
        const foliage = new THREE.Mesh(foliageGeo, foliageMat);
        foliage.position.set(x, HexGrid.HEX_HEIGHT + 0.35 * scale * 5, z);
        group.add(foliage);

        return group;
    }

    // Create a small house
    function createHouse(x, z, level) {
        const group = new THREE.Group();
        level = level || 1;

        const baseHeight = 0.12 + (level - 1) * 0.08;
        const baseWidth = 0.12 + (level - 1) * 0.03;

        // Walls
        const wallGeo = new THREE.BoxGeometry(baseWidth, baseHeight, baseWidth * 0.8);
        const wallMat = new THREE.MeshLambertMaterial({
            color: pickColor(COLORS.urbanWall),
            flatShading: true
        });
        const walls = new THREE.Mesh(wallGeo, wallMat);
        walls.position.set(x, HexGrid.HEX_HEIGHT + baseHeight / 2, z);
        group.add(walls);

        if (level <= 2) {
            // Pitched roof for houses
            const roofGeo = new THREE.ConeGeometry(baseWidth * 0.7, baseHeight * 0.5, 4);
            const roofMat = new THREE.MeshLambertMaterial({
                color: pickColor(COLORS.urbanRoof),
                flatShading: true
            });
            const roof = new THREE.Mesh(roofGeo, roofMat);
            roof.position.set(x, HexGrid.HEX_HEIGHT + baseHeight + baseHeight * 0.2, z);
            roof.rotation.y = Math.PI / 4;
            group.add(roof);
        } else {
            // Flat roof for tall buildings
            const roofGeo = new THREE.BoxGeometry(baseWidth * 0.9, 0.02, baseWidth * 0.75);
            const roofMat = new THREE.MeshLambertMaterial({
                color: pickColor(COLORS.skyscraper),
                flatShading: true
            });
            const roof = new THREE.Mesh(roofGeo, roofMat);
            roof.position.set(x, HexGrid.HEX_HEIGHT + baseHeight + 0.01, z);
            group.add(roof);
        }

        return group;
    }

    // Create a skyscraper
    function createSkyscraper(x, z) {
        const group = new THREE.Group();
        const height = 0.5 + Math.random() * 0.3;
        const width = 0.1 + Math.random() * 0.05;

        const bodyGeo = new THREE.BoxGeometry(width, height, width * 0.8);
        const bodyMat = new THREE.MeshLambertMaterial({
            color: pickColor(COLORS.skyscraper),
            flatShading: true
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.set(x, HexGrid.HEX_HEIGHT + height / 2, z);
        group.add(body);

        // Antenna/spire on top
        if (Math.random() > 0.5) {
            const spireGeo = new THREE.CylinderGeometry(0.005, 0.01, 0.1, 4);
            const spireMat = new THREE.MeshLambertMaterial({ color: 0xBDBDBD });
            const spire = new THREE.Mesh(spireGeo, spireMat);
            spire.position.set(x, HexGrid.HEX_HEIGHT + height + 0.05, z);
            group.add(spire);
        }

        return group;
    }

    // Create mountain peak
    function createMountain(x, z, scale) {
        const group = new THREE.Group();
        scale = scale || 0.8 + Math.random() * 0.4;
        const height = 0.35 * scale;

        const peakGeo = new THREE.ConeGeometry(0.25 * scale, height, 6);
        const peakMat = new THREE.MeshLambertMaterial({
            color: pickColor(COLORS.mountain),
            flatShading: true
        });
        const peak = new THREE.Mesh(peakGeo, peakMat);
        peak.position.set(x, HexGrid.HEX_HEIGHT + height / 2, z);

        // Randomize vertices slightly for organic look
        const pos = peakGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const px = pos.getX(i);
            const py = pos.getY(i);
            const pz = pos.getZ(i);
            pos.setXYZ(i,
                px + (Math.random() - 0.5) * 0.04 * scale,
                py + (Math.random() - 0.5) * 0.02 * scale,
                pz + (Math.random() - 0.5) * 0.04 * scale
            );
        }
        pos.needsUpdate = true;
        peakGeo.computeVertexNormals();

        group.add(peak);

        // Snow cap
        if (scale > 0.8) {
            const snowGeo = new THREE.ConeGeometry(0.1 * scale, height * 0.3, 6);
            const snowMat = new THREE.MeshLambertMaterial({
                color: pickColor(COLORS.snow),
                flatShading: true
            });
            const snow = new THREE.Mesh(snowGeo, snowMat);
            snow.position.set(x, HexGrid.HEX_HEIGHT + height * 0.7, z);
            group.add(snow);
        }

        return group;
    }

    // Create water surface with subtle animation capability
    function createWater() {
        const size = HexGrid.HEX_SIZE * 0.90;
        const shape = new THREE.Shape();
        for (let i = 0; i < 6; i++) {
            const angle = Math.PI / 180 * (60 * i);
            const x = size * Math.cos(angle);
            const y = size * Math.sin(angle);
            if (i === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
        }
        shape.closePath();

        const geometry = new THREE.ShapeGeometry(shape);
        geometry.rotateX(-Math.PI / 2);

        const material = new THREE.MeshLambertMaterial({
            color: 0x42A5F5,
            transparent: true,
            opacity: 0.85,
            flatShading: true
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = HexGrid.HEX_HEIGHT + 0.01;
        return mesh;
    }

    // Create field/farmland rows
    function createFieldRows(dominantTerrain) {
        const group = new THREE.Group();
        const color = dominantTerrain === TERRAIN.FIELD ? pickColor(COLORS.field) : pickColor(COLORS.grass);

        // Create small row patches
        for (let i = 0; i < 4; i++) {
            const angle = Math.random() * Math.PI;
            const dist = Math.random() * 0.4;
            const rx = Math.cos(angle) * dist;
            const rz = Math.sin(angle) * dist;

            const rowGeo = new THREE.BoxGeometry(0.5, 0.02, 0.06);
            const rowMat = new THREE.MeshLambertMaterial({ color: color, flatShading: true });
            const row = new THREE.Mesh(rowGeo, rowMat);
            row.position.set(rx, HexGrid.HEX_HEIGHT + 0.01, rz);
            row.rotation.y = angle;
            group.add(row);
        }

        return group;
    }

    // Build full terrain decorations for a tile based on its dominant terrain
    function createTerrainDecorations(dominantTerrain, urbanLevel) {
        const group = new THREE.Group();

        switch (dominantTerrain) {
            case TERRAIN.FOREST: {
                const numTrees = 3 + Math.floor(Math.random() * 4);
                for (let i = 0; i < numTrees; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const dist = 0.15 + Math.random() * 0.45;
                    const tx = Math.cos(angle) * dist;
                    const tz = Math.sin(angle) * dist;
                    group.add(createTree(tx, tz));
                }
                break;
            }
            case TERRAIN.URBAN: {
                urbanLevel = urbanLevel || 1;
                if (urbanLevel >= 4) {
                    // Skyscrapers
                    const num = 2 + Math.floor(Math.random() * 2);
                    for (let i = 0; i < num; i++) {
                        const angle = Math.random() * Math.PI * 2;
                        const dist = Math.random() * 0.25;
                        group.add(createSkyscraper(
                            Math.cos(angle) * dist,
                            Math.sin(angle) * dist
                        ));
                    }
                } else {
                    // Houses
                    const numHouses = 1 + Math.min(urbanLevel, 3);
                    for (let i = 0; i < numHouses; i++) {
                        const angle = (Math.PI * 2 / numHouses) * i + Math.random() * 0.3;
                        const dist = 0.15 + Math.random() * 0.2;
                        group.add(createHouse(
                            Math.cos(angle) * dist,
                            Math.sin(angle) * dist,
                            urbanLevel
                        ));
                    }
                }
                break;
            }
            case TERRAIN.MOUNTAIN: {
                group.add(createMountain(0, 0, 1.0));
                if (Math.random() > 0.4) {
                    const angle = Math.random() * Math.PI * 2;
                    group.add(createMountain(
                        Math.cos(angle) * 0.3,
                        Math.sin(angle) * 0.3,
                        0.5 + Math.random() * 0.3
                    ));
                }
                break;
            }
            case TERRAIN.WATER: {
                group.add(createWater());
                break;
            }
            case TERRAIN.FIELD: {
                group.add(createFieldRows(TERRAIN.FIELD));
                // Occasional single tree at field edge
                if (Math.random() > 0.6) {
                    const angle = Math.random() * Math.PI * 2;
                    group.add(createTree(Math.cos(angle) * 0.5, Math.sin(angle) * 0.5, 0.1));
                }
                break;
            }
            case TERRAIN.GRASS: {
                // Sparse decorations
                if (Math.random() > 0.5) {
                    const angle = Math.random() * Math.PI * 2;
                    const dist = Math.random() * 0.4;
                    group.add(createTree(Math.cos(angle) * dist, Math.sin(angle) * dist, 0.08 + Math.random() * 0.05));
                }
                break;
            }
        }

        return group;
    }

    // Build a complete 3D hex tile
    function createTile3D(tileData, urbanLevel) {
        const group = new THREE.Group();

        // Determine dominant terrain (most common edge type)
        const counts = {};
        tileData.edges.forEach(e => { counts[e] = (counts[e] || 0) + 1; });
        let dominant = TERRAIN.GRASS;
        let maxCount = 0;
        for (const [terrain, count] of Object.entries(counts)) {
            if (count > maxCount) {
                maxCount = count;
                dominant = terrain;
            }
        }

        // Base hex platform
        const base = createHexBase(dominant);
        group.add(base);

        // Edge coloring - create colored wedges for each edge
        for (let i = 0; i < 6; i++) {
            const edgeTerrain = tileData.edges[i];
            if (edgeTerrain !== dominant) {
                const wedge = createEdgeWedge(i, edgeTerrain);
                group.add(wedge);
            }
        }

        // Terrain decorations
        const decorations = createTerrainDecorations(dominant, urbanLevel);
        group.add(decorations);

        group.userData = { tileData: tileData, dominant: dominant };
        return group;
    }

    // Create a colored wedge for an edge that differs from dominant terrain
    function createEdgeWedge(edgeIndex, terrain) {
        const size = HexGrid.HEX_SIZE * 0.96;
        const innerSize = size * 0.45;
        const angle1 = Math.PI / 180 * (60 * edgeIndex);
        const angle2 = Math.PI / 180 * (60 * ((edgeIndex + 1) % 6));

        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(Math.cos(angle1) * size, Math.sin(angle1) * size);
        shape.lineTo(
            (Math.cos(angle1) + Math.cos(angle2)) * size * 0.5,
            (Math.sin(angle1) + Math.sin(angle2)) * size * 0.5
        );
        shape.lineTo(Math.cos(angle2) * size, Math.sin(angle2) * size);
        shape.lineTo(0, 0);

        const geometry = new THREE.ShapeGeometry(shape);
        geometry.rotateX(-Math.PI / 2);

        let color;
        switch (terrain) {
            case TERRAIN.GRASS: color = pickColor(COLORS.grass); break;
            case TERRAIN.WATER: color = 0x42A5F5; break;
            case TERRAIN.URBAN: color = 0xA1887F; break;
            case TERRAIN.MOUNTAIN: color = pickColor(COLORS.mountain); break;
            case TERRAIN.FOREST: color = pickColor(COLORS.forest); break;
            case TERRAIN.FIELD: color = pickColor(COLORS.field); break;
            default: color = 0x4CAF50;
        }

        const material = new THREE.MeshLambertMaterial({
            color: color,
            flatShading: true
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = HexGrid.HEX_HEIGHT + 0.005;
        return mesh;
    }

    // Create ghost hex (translucent outline for valid placement)
    function createGhostHex() {
        const size = HexGrid.HEX_SIZE * 0.92;

        // Solid fill for raycasting (very transparent)
        const fillShape = new THREE.Shape();
        for (let i = 0; i < 6; i++) {
            const angle = Math.PI / 180 * (60 * i);
            const x = size * Math.cos(angle);
            const y = size * Math.sin(angle);
            if (i === 0) fillShape.moveTo(x, y);
            else fillShape.lineTo(x, y);
        }
        fillShape.closePath();
        const fillGeo = new THREE.ShapeGeometry(fillShape);
        fillGeo.rotateX(-Math.PI / 2);
        const fillMat = new THREE.MeshBasicMaterial({
            color: 0x7ecfff,
            transparent: true,
            opacity: 0.12,
            side: THREE.DoubleSide
        });
        const fill = new THREE.Mesh(fillGeo, fillMat);

        // Border ring on top
        const ringShape = new THREE.Shape();
        for (let i = 0; i < 6; i++) {
            const angle = Math.PI / 180 * (60 * i);
            const x = size * Math.cos(angle);
            const y = size * Math.sin(angle);
            if (i === 0) ringShape.moveTo(x, y);
            else ringShape.lineTo(x, y);
        }
        ringShape.closePath();
        const innerSize = size * 0.88;
        const hole = new THREE.Path();
        for (let i = 0; i < 6; i++) {
            const angle = Math.PI / 180 * (60 * i);
            const x = innerSize * Math.cos(angle);
            const y = innerSize * Math.sin(angle);
            if (i === 0) hole.moveTo(x, y);
            else hole.lineTo(x, y);
        }
        hole.closePath();
        ringShape.holes.push(hole);
        const ringGeo = new THREE.ShapeGeometry(ringShape);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0x7ecfff,
            transparent: true,
            opacity: 0.5,
            side: THREE.DoubleSide
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 0.003;

        const group = new THREE.Group();
        group.add(fill);
        group.add(ring);
        group.position.y = 0.02;
        return group;
    }

    // Create highlighted ghost (when hovered)
    function createHighlightHex() {
        const size = HexGrid.HEX_SIZE * 0.95;
        const shape = new THREE.Shape();
        for (let i = 0; i < 6; i++) {
            const angle = Math.PI / 180 * (60 * i);
            const x = size * Math.cos(angle);
            const y = size * Math.sin(angle);
            if (i === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
        }
        shape.closePath();

        const geometry = new THREE.ShapeGeometry(shape);
        geometry.rotateX(-Math.PI / 2);

        const material = new THREE.MeshBasicMaterial({
            color: 0x7ecfff,
            transparent: true,
            opacity: 0.25,
            side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = 0.015;
        return mesh;
    }

    return {
        TERRAIN,
        COLORS,
        createTile3D,
        createGhostHex,
        createHighlightHex,
        createTerrainDecorations,
        createHexBase
    };
})();
