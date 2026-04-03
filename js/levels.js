/**
 * Level definitions and progression system
 */
const Levels = (() => {
    const T = TerrainAssets.TERRAIN;

    // Level definitions
    const LEVEL_DATA = [
        // Level 1: Tutorial - just grass and forest
        {
            id: 1,
            name: "Green Valley",
            tileCount: 10,
            starGoal: 8,
            availableTerrains: [T.GRASS, T.FOREST],
            weights: { [T.GRASS]: 50, [T.FOREST]: 50 },
            unlocks: []
        },
        // Level 2: Introduce water
        {
            id: 2,
            name: "Lakeside",
            tileCount: 12,
            starGoal: 10,
            availableTerrains: [T.GRASS, T.FOREST, T.WATER],
            weights: { [T.GRASS]: 30, [T.FOREST]: 30, [T.WATER]: 40 },
            unlocks: [T.WATER]
        },
        // Level 3: Introduce fields
        {
            id: 3,
            name: "Farmlands",
            tileCount: 14,
            starGoal: 12,
            availableTerrains: [T.GRASS, T.FOREST, T.FIELD],
            weights: { [T.GRASS]: 25, [T.FOREST]: 25, [T.FIELD]: 50 },
            unlocks: [T.FIELD]
        },
        // Level 4: Introduce urban
        {
            id: 4,
            name: "First Town",
            tileCount: 15,
            starGoal: 14,
            availableTerrains: [T.GRASS, T.FOREST, T.URBAN],
            weights: { [T.GRASS]: 30, [T.FOREST]: 20, [T.URBAN]: 50 },
            unlocks: [T.URBAN]
        },
        // Level 5: Introduce mountains
        {
            id: 5,
            name: "Mountain Pass",
            tileCount: 15,
            starGoal: 14,
            availableTerrains: [T.GRASS, T.FOREST, T.MOUNTAIN],
            weights: { [T.GRASS]: 25, [T.FOREST]: 25, [T.MOUNTAIN]: 50 },
            unlocks: [T.MOUNTAIN]
        },
        // Level 6-10: Mix everything
        {
            id: 6,
            name: "River Delta",
            tileCount: 18,
            starGoal: 16,
            availableTerrains: [T.GRASS, T.WATER, T.FIELD, T.FOREST],
            weights: { [T.GRASS]: 20, [T.WATER]: 30, [T.FIELD]: 30, [T.FOREST]: 20 },
            unlocks: []
        },
        {
            id: 7,
            name: "Growing City",
            tileCount: 18,
            starGoal: 18,
            availableTerrains: [T.GRASS, T.URBAN, T.FOREST, T.FIELD],
            weights: { [T.GRASS]: 20, [T.URBAN]: 40, [T.FOREST]: 20, [T.FIELD]: 20 },
            unlocks: []
        },
        {
            id: 8,
            name: "Highland Lake",
            tileCount: 20,
            starGoal: 18,
            availableTerrains: [T.GRASS, T.MOUNTAIN, T.WATER, T.FOREST],
            weights: { [T.GRASS]: 20, [T.MOUNTAIN]: 30, [T.WATER]: 30, [T.FOREST]: 20 },
            unlocks: []
        },
        {
            id: 9,
            name: "Sprawl",
            tileCount: 22,
            starGoal: 20,
            availableTerrains: [T.GRASS, T.URBAN, T.WATER, T.FIELD, T.FOREST],
            weights: { [T.GRASS]: 15, [T.URBAN]: 35, [T.WATER]: 15, [T.FIELD]: 20, [T.FOREST]: 15 },
            unlocks: []
        },
        {
            id: 10,
            name: "The Continent",
            tileCount: 25,
            starGoal: 22,
            availableTerrains: [T.GRASS, T.URBAN, T.WATER, T.MOUNTAIN, T.FIELD, T.FOREST],
            weights: null, // default weights
            unlocks: []
        },
        // Levels 11-20: Increasing difficulty
        {
            id: 11,
            name: "Island Chain",
            tileCount: 20,
            starGoal: 20,
            availableTerrains: [T.WATER, T.GRASS, T.FOREST],
            weights: { [T.WATER]: 50, [T.GRASS]: 30, [T.FOREST]: 20 },
            unlocks: []
        },
        {
            id: 12,
            name: "Metropolis",
            tileCount: 25,
            starGoal: 24,
            availableTerrains: [T.URBAN, T.GRASS, T.WATER],
            weights: { [T.URBAN]: 55, [T.GRASS]: 25, [T.WATER]: 20 },
            unlocks: []
        },
        {
            id: 13,
            name: "Alpine Meadow",
            tileCount: 22,
            starGoal: 22,
            availableTerrains: [T.MOUNTAIN, T.GRASS, T.FOREST, T.FIELD],
            weights: { [T.MOUNTAIN]: 35, [T.GRASS]: 25, [T.FOREST]: 25, [T.FIELD]: 15 },
            unlocks: []
        },
        {
            id: 14,
            name: "Harvest Valley",
            tileCount: 25,
            starGoal: 24,
            availableTerrains: [T.FIELD, T.GRASS, T.WATER, T.FOREST],
            weights: { [T.FIELD]: 40, [T.GRASS]: 25, [T.WATER]: 15, [T.FOREST]: 20 },
            unlocks: []
        },
        {
            id: 15,
            name: "Coastal City",
            tileCount: 28,
            starGoal: 26,
            availableTerrains: [T.URBAN, T.WATER, T.GRASS, T.FIELD],
            weights: { [T.URBAN]: 35, [T.WATER]: 30, [T.GRASS]: 20, [T.FIELD]: 15 },
            unlocks: []
        },
        {
            id: 16,
            name: "Dark Forest",
            tileCount: 22,
            starGoal: 22,
            availableTerrains: [T.FOREST, T.GRASS, T.MOUNTAIN, T.WATER],
            weights: { [T.FOREST]: 50, [T.GRASS]: 20, [T.MOUNTAIN]: 15, [T.WATER]: 15 },
            unlocks: []
        },
        {
            id: 17,
            name: "Grand Kingdom",
            tileCount: 30,
            starGoal: 28,
            availableTerrains: [T.GRASS, T.URBAN, T.WATER, T.MOUNTAIN, T.FIELD, T.FOREST],
            weights: null,
            unlocks: []
        },
        {
            id: 18,
            name: "Frozen Peaks",
            tileCount: 25,
            starGoal: 26,
            availableTerrains: [T.MOUNTAIN, T.WATER, T.FOREST, T.GRASS],
            weights: { [T.MOUNTAIN]: 45, [T.WATER]: 20, [T.FOREST]: 20, [T.GRASS]: 15 },
            unlocks: []
        },
        {
            id: 19,
            name: "Megacity",
            tileCount: 30,
            starGoal: 30,
            availableTerrains: [T.URBAN, T.GRASS, T.WATER, T.FIELD],
            weights: { [T.URBAN]: 50, [T.GRASS]: 20, [T.WATER]: 15, [T.FIELD]: 15 },
            unlocks: []
        },
        {
            id: 20,
            name: "World Builder",
            tileCount: 35,
            starGoal: 32,
            availableTerrains: [T.GRASS, T.URBAN, T.WATER, T.MOUNTAIN, T.FIELD, T.FOREST],
            weights: null,
            unlocks: []
        }
    ];

    // Player progress tracking
    let progress = {
        currentLevel: 1,
        completedLevels: {},  // levelId -> { stars, rating }
        coins: 0,
        totalStars: 0
    };

    function loadProgress() {
        try {
            const saved = localStorage.getItem('landbuilder_progress');
            if (saved) {
                progress = JSON.parse(saved);
            }
        } catch (e) {
            console.warn('Could not load progress:', e);
        }
    }

    function saveProgress() {
        try {
            localStorage.setItem('landbuilder_progress', JSON.stringify(progress));
        } catch (e) {
            console.warn('Could not save progress:', e);
        }
    }

    function getLevelData(levelId) {
        return LEVEL_DATA.find(l => l.id === levelId) || LEVEL_DATA[0];
    }

    function completeLevel(levelId, starsEarned) {
        const level = getLevelData(levelId);
        const rating = Scoring.getStarRating(starsEarned, level.starGoal);

        const existing = progress.completedLevels[levelId];
        if (!existing || starsEarned > existing.stars) {
            progress.completedLevels[levelId] = { stars: starsEarned, rating };
        }

        progress.totalStars += starsEarned;
        progress.coins += starsEarned * 10;

        if (levelId >= progress.currentLevel) {
            progress.currentLevel = Math.min(levelId + 1, LEVEL_DATA.length);
        }

        saveProgress();
        return rating;
    }

    function isLevelUnlocked(levelId) {
        return levelId <= progress.currentLevel;
    }

    function getProgress() {
        return { ...progress };
    }

    function getTotalLevels() {
        return LEVEL_DATA.length;
    }

    // Initialize
    loadProgress();

    return {
        LEVEL_DATA,
        getLevelData,
        completeLevel,
        isLevelUnlocked,
        getProgress,
        saveProgress,
        getTotalLevels
    };
})();
