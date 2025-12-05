"use strict";
// Duck Duck Jeep - Racing Minigame Routes
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const index_js_1 = require("../db/index.js");
const router = (0, express_1.Router)();
// Active races (in-memory for speed, could be Redis in production)
const activeRaces = new Map();
// Track configs
const TRACKS = {
    moab: { name: 'Moab Desert', duration: 30000, difficulty: 1, reward: 500 },
    desert: { name: 'Sahara Dunes', duration: 35000, difficulty: 2, reward: 750 },
    mountain: { name: 'Rocky Mountains', duration: 40000, difficulty: 3, reward: 1000 },
    jungle: { name: 'Amazon Jungle', duration: 45000, difficulty: 4, reward: 1500 },
    arctic: { name: 'Arctic Tundra', duration: 50000, difficulty: 5, reward: 2000 },
};
// GET /api/racing/active - Get active races to join
router.get('/active', async (req, res) => {
    try {
        const waitingRaces = Array.from(activeRaces.values())
            .filter(r => r.status === 'waiting' && r.players.length < 4)
            .map(r => ({
            id: r.id,
            trackId: r.trackId,
            trackName: TRACKS[r.trackId]?.name || r.trackId,
            players: r.players.length,
            maxPlayers: 4,
            reward: TRACKS[r.trackId]?.reward || 500
        }));
        res.json({ success: true, races: waitingRaces });
    }
    catch (error) {
        console.error('Get active races error:', error);
        res.status(500).json({ error: 'Failed to get races' });
    }
});
// POST /api/racing/create - Create a new race
router.post('/create', async (req, res) => {
    try {
        const { telegramId, username, duck, trackId } = req.body;
        if (!telegramId || !trackId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const track = TRACKS[trackId];
        if (!track) {
            return res.status(400).json({ error: 'Invalid track' });
        }
        const raceId = `race_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const race = {
            id: raceId,
            trackId,
            players: [{
                    telegramId,
                    username: username || 'Player',
                    duck: duck || 'snowbird',
                    taps: 0,
                    progress: 0,
                    finishTime: null,
                    position: null
                }],
            status: 'waiting',
            startTime: null,
            endTime: null,
            duration: track.duration,
            createdAt: Date.now()
        };
        activeRaces.set(raceId, race);
        // Auto-cleanup old races after 5 minutes
        setTimeout(() => {
            if (activeRaces.get(raceId)?.status === 'waiting') {
                activeRaces.delete(raceId);
            }
        }, 300000);
        res.json({ success: true, race: { id: raceId, trackId, status: 'waiting' } });
    }
    catch (error) {
        console.error('Create race error:', error);
        res.status(500).json({ error: 'Failed to create race' });
    }
});
// POST /api/racing/:raceId/join - Join an existing race
router.post('/:raceId/join', async (req, res) => {
    try {
        const { raceId } = req.params;
        const { telegramId, username, duck } = req.body;
        const race = activeRaces.get(raceId);
        if (!race) {
            return res.status(404).json({ error: 'Race not found' });
        }
        if (race.status !== 'waiting') {
            return res.status(400).json({ error: 'Race already started' });
        }
        if (race.players.length >= 4) {
            return res.status(400).json({ error: 'Race is full' });
        }
        if (race.players.some(p => p.telegramId === telegramId)) {
            return res.status(400).json({ error: 'Already in this race' });
        }
        race.players.push({
            telegramId,
            username: username || 'Player',
            duck: duck || 'snowbird',
            taps: 0,
            progress: 0,
            finishTime: null,
            position: null
        });
        // Auto-start when 2+ players
        if (race.players.length >= 2) {
            startRaceCountdown(raceId);
        }
        res.json({ success: true, players: race.players.length });
    }
    catch (error) {
        console.error('Join race error:', error);
        res.status(500).json({ error: 'Failed to join race' });
    }
});
// POST /api/racing/:raceId/tap - Register a tap during race
router.post('/:raceId/tap', async (req, res) => {
    try {
        const { raceId } = req.params;
        const { telegramId, tapCount = 1 } = req.body;
        const race = activeRaces.get(raceId);
        if (!race) {
            return res.status(404).json({ error: 'Race not found' });
        }
        if (race.status !== 'racing') {
            return res.status(400).json({ error: 'Race not in progress' });
        }
        const player = race.players.find(p => p.telegramId === telegramId);
        if (!player) {
            return res.status(400).json({ error: 'Not in this race' });
        }
        if (player.finishTime) {
            return res.json({ success: true, finished: true, position: player.position });
        }
        // Update taps and progress
        player.taps += tapCount;
        // Progress based on taps (100 taps = 100% for easy tracks)
        const track = TRACKS[race.trackId];
        const tapsNeeded = 50 + (track?.difficulty || 1) * 25; // 75-175 taps based on difficulty
        player.progress = Math.min(100, (player.taps / tapsNeeded) * 100);
        // Check if finished
        if (player.progress >= 100) {
            player.finishTime = Date.now();
            const finishedCount = race.players.filter(p => p.finishTime).length;
            player.position = finishedCount;
            // Check if all finished
            if (finishedCount === race.players.length) {
                await endRace(raceId);
            }
        }
        res.json({
            success: true,
            taps: player.taps,
            progress: player.progress,
            finished: player.progress >= 100,
            position: player.position,
            standings: race.players.map(p => ({
                telegramId: p.telegramId,
                username: p.username,
                progress: p.progress,
                position: p.position
            }))
        });
    }
    catch (error) {
        console.error('Race tap error:', error);
        res.status(500).json({ error: 'Failed to process tap' });
    }
});
// GET /api/racing/:raceId - Get race status
router.get('/:raceId', async (req, res) => {
    try {
        const { raceId } = req.params;
        const race = activeRaces.get(raceId);
        if (!race) {
            return res.status(404).json({ error: 'Race not found' });
        }
        const track = TRACKS[race.trackId];
        res.json({
            success: true,
            race: {
                id: race.id,
                trackId: race.trackId,
                trackName: track?.name || race.trackId,
                status: race.status,
                players: race.players.map(p => ({
                    telegramId: p.telegramId,
                    username: p.username,
                    duck: p.duck,
                    progress: p.progress,
                    position: p.position,
                    finished: !!p.finishTime
                })),
                startTime: race.startTime,
                endTime: race.endTime,
                timeRemaining: race.startTime ? Math.max(0, race.duration - (Date.now() - race.startTime)) : null
            }
        });
    }
    catch (error) {
        console.error('Get race error:', error);
        res.status(500).json({ error: 'Failed to get race' });
    }
});
function startRaceCountdown(raceId) {
    const race = activeRaces.get(raceId);
    if (!race)
        return;
    race.status = 'countdown';
    // 3 second countdown then start
    setTimeout(() => {
        const r = activeRaces.get(raceId);
        if (r && r.status === 'countdown') {
            r.status = 'racing';
            r.startTime = Date.now();
            r.endTime = Date.now() + r.duration;
            // End race after duration
            setTimeout(() => endRace(raceId), r.duration);
        }
    }, 3000);
}
async function endRace(raceId) {
    const race = activeRaces.get(raceId);
    if (!race || race.status === 'finished')
        return;
    race.status = 'finished';
    race.endTime = Date.now();
    // Sort by progress (descending) then by finish time (ascending)
    const sorted = [...race.players].sort((a, b) => {
        if (b.progress !== a.progress)
            return b.progress - a.progress;
        if (a.finishTime && b.finishTime)
            return a.finishTime - b.finishTime;
        return 0;
    });
    // Assign positions
    sorted.forEach((p, i) => {
        const player = race.players.find(rp => rp.telegramId === p.telegramId);
        if (player && !player.position) {
            player.position = i + 1;
        }
    });
    // Award prizes
    const track = TRACKS[race.trackId];
    const baseReward = track?.reward || 500;
    for (const player of race.players) {
        let reward = 0;
        switch (player.position) {
            case 1:
                reward = baseReward;
                break;
            case 2:
                reward = Math.floor(baseReward * 0.6);
                break;
            case 3:
                reward = Math.floor(baseReward * 0.3);
                break;
            case 4:
                reward = Math.floor(baseReward * 0.1);
                break;
        }
        if (reward > 0) {
            await (0, index_js_1.query)(`
        UPDATE players 
        SET quack_balance = quack_balance + $1, total_earned = total_earned + $1
        WHERE telegram_id = $2
      `, [reward, player.telegramId]);
        }
    }
    // Record race results
    for (const player of race.players) {
        await (0, index_js_1.query)(`
      INSERT INTO race_results (telegram_id, race_id, track_id, position, taps, finish_time, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [player.telegramId, race.id, race.trackId, player.position, player.taps, player.finishTime, Date.now()]);
    }
    // Cleanup after 1 minute
    setTimeout(() => activeRaces.delete(raceId), 60000);
}
exports.default = router;
//# sourceMappingURL=racing.js.map