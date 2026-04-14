const express = require('express');
const { WebcastPushConnection } = require('tiktok-live-connector');
const WebSocket = require('ws');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const server = app.listen(PORT, () => {
  console.log(`🎁 TikTok Gift Panel server running on port ${PORT}`);
});

// WebSocket server (piggyback on same HTTP server)
const wss = new WebSocket.Server({ server });

let tiktokConnection = null;
let currentUser = null;
let isConnected = false;

// Stats
const stats = {
  totalGifts: 0,
  totalDiamonds: 0,
  topGifters: {},   // { uniqueId: { nickname, diamonds, gifts, avatar } }
  recentGifts: [],  // last 50 gifts
};

// Broadcast to all WebSocket clients
function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

// Update leaderboard
function addGiftToStats(giftData) {
  const uid = giftData.uniqueId || giftData.userId || 'unknown';
  const diamonds = (giftData.diamondCount || 0) * (giftData.repeatCount || 1);

  stats.totalGifts++;
  stats.totalDiamonds += diamonds;

  if (!stats.topGifters[uid]) {
    stats.topGifters[uid] = {
      uniqueId: uid,
      nickname: giftData.nickname || uid,
      diamonds: 0,
      gifts: 0,
      avatar: giftData.profilePictureUrl || null,
    };
  }
  stats.topGifters[uid].diamonds += diamonds;
  stats.topGifters[uid].gifts++;
  stats.topGifters[uid].nickname = giftData.nickname || uid;
  if (giftData.profilePictureUrl) {
    stats.topGifters[uid].avatar = giftData.profilePictureUrl;
  }

  // Add to recent gifts (keep last 50)
  const recent = {
    id: Date.now() + Math.random(),
    uniqueId: uid,
    nickname: giftData.nickname || uid,
    avatar: giftData.profilePictureUrl || null,
    giftName: giftData.giftName || 'Gift',
    giftId: giftData.giftId,
    diamondCount: giftData.diamondCount || 0,
    repeatCount: giftData.repeatCount || 1,
    totalDiamonds: diamonds,
    ts: Date.now(),
  };
  stats.recentGifts.unshift(recent);
  if (stats.recentGifts.length > 50) stats.recentGifts.pop();

  return recent;
}

// Sort leaderboard helper
function getLeaderboard() {
  return Object.values(stats.topGifters)
    .sort((a, b) => b.diamonds - a.diamonds)
    .slice(0, 20);
}

// ─── TikTok Connect ────────────────────────────────────────────────────
app.post('/api/connect', async (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'Username required' });

  // Disconnect existing
  if (tiktokConnection) {
    try { tiktokConnection.disconnect(); } catch (_) {}
    tiktokConnection = null;
  }

  // Reset stats
  Object.assign(stats, {
    totalGifts: 0,
    totalDiamonds: 0,
    topGifters: {},
    recentGifts: [],
  });

  try {
    tiktokConnection = new WebcastPushConnection(username, {
      processInitialData: true,
      enableExtendedGiftInfo: true,
      enableWebsocketUpgrade: true,
      requestPollingIntervalMs: 2000,
    });

    // ── Gift event ──
    tiktokConnection.on('gift', (data) => {
      // Only process when streak ends (repeatEnd) or non-streakable gifts
      if (data.giftType === 1 && !data.repeatEnd) return;

      const recent = addGiftToStats(data);
      broadcast({
        type: 'gift',
        gift: recent,
        stats: {
          totalGifts: stats.totalGifts,
          totalDiamonds: stats.totalDiamonds,
        },
        leaderboard: getLeaderboard(),
      });
    });

    // ── Like event ──
    tiktokConnection.on('like', (data) => {
      broadcast({
        type: 'like',
        nickname: data.nickname,
        totalLikeCount: data.totalLikeCount,
      });
    });

    // ── Chat event ──
    tiktokConnection.on('chat', (data) => {
      broadcast({
        type: 'chat',
        nickname: data.nickname,
        comment: data.comment,
      });
    });

    // ── Viewer count ──
    tiktokConnection.on('roomUser', (data) => {
      broadcast({ type: 'viewers', count: data.viewerCount });
    });

    // ── Connected ──
    tiktokConnection.on('connected', (state) => {
      console.log(`✅ Connected to @${username}`);
      isConnected = true;
      broadcast({ type: 'connected', username });
    });

    // ── Disconnected ──
    tiktokConnection.on('disconnected', () => {
      console.log(`❌ Disconnected from @${username}`);
      isConnected = false;
      broadcast({ type: 'disconnected' });
    });

    // ── Error ──
    tiktokConnection.on('error', (err) => {
      console.error('TikTok error:', err);
      broadcast({ type: 'error', message: err.message || 'Connection error' });
    });

    await tiktokConnection.connect();
    currentUser = username;
    isConnected = true;
    res.json({ success: true, username });

  } catch (err) {
    console.error('Connect error:', err.message);
    tiktokConnection = null;
    res.status(500).json({ error: err.message || 'Failed to connect. Make sure the user is live.' });
  }
});

// ─── Disconnect ────────────────────────────────────────────────────────
app.post('/api/disconnect', (req, res) => {
  if (tiktokConnection) {
    try { tiktokConnection.disconnect(); } catch (_) {}
    tiktokConnection = null;
    isConnected = false;
    currentUser = null;
  }
  broadcast({ type: 'disconnected' });
  res.json({ success: true });
});

// ─── Status ───────────────────────────────────────────────────────────
app.get('/api/status', (req, res) => {
  res.json({
    connected: isConnected,
    username: currentUser,
    stats: {
      totalGifts: stats.totalGifts,
      totalDiamonds: stats.totalDiamonds,
    },
    leaderboard: getLeaderboard(),
    recentGifts: stats.recentGifts,
  });
});

// ─── WebSocket on new client: send current state ──────────────────────
wss.on('connection', (ws) => {
  ws.send(JSON.stringify({
    type: 'init',
    connected: isConnected,
    username: currentUser,
    stats: {
      totalGifts: stats.totalGifts,
      totalDiamonds: stats.totalDiamonds,
    },
    leaderboard: getLeaderboard(),
    recentGifts: stats.recentGifts,
  }));
});
