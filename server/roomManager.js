/**
 * In-memory Room Manager
 * Handles all room state without Redis for MVP.
 * Designed so Redis can be dropped in later by replacing these methods.
 */

const { v4: uuidv4 } = require("uuid");
const { getRandomWords } = require("./words");

const MAX_PLAYERS = 10;
const MIN_PLAYERS = 2;
const ROUND_DURATION = 80; // seconds
const WORD_CHOICE_TIME = 15; // seconds
const ROUNDS_PER_GAME = 3;

/** @type {Map<string, Room>} */
const rooms = new Map();

/** @type {Map<string, string>} socketId → roomId */
const playerRoom = new Map();

// ─────────────────────────────────────────────
// Room Factory
// ─────────────────────────────────────────────
function createRoom(roomId) {
  return {
    id: roomId,
    players: [], // ordered list
    hostId: null,
    phase: "waiting", // waiting | word_select | drawing | round_end | game_over
    currentDrawerIndex: -1,
    currentWord: null,
    wordHint: null,        // masked word, e.g. "_ _ _ _ _"
    wordChoices: [],
    roundNumber: 0,
    totalRounds: ROUNDS_PER_GAME,
    timeLeft: 0,
    timerRef: null,        // clearInterval handle
    drawHistory: [],       // stroke history for late joiners
    guessedPlayers: new Set(), // socket IDs that guessed correctly this round
    chatHistory: [],
  };
}

// ─────────────────────────────────────────────
// Player helpers
// ─────────────────────────────────────────────
function createPlayer(socketId, name) {
  return {
    id: socketId,
    name: name.trim().slice(0, 20) || `Player_${socketId.slice(0, 4)}`,
    score: 0,
    isDrawer: false,
    hasGuessedCorrectly: false,
    isConnected: true,
  };
}

// ─────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────

function getRoomSafe(roomId) {
  const room = rooms.get(roomId);
  if (!room) return null;
  return {
    ...room,
    guessedPlayers: [...room.guessedPlayers],
    players: room.players.map((p) => ({ ...p })),
    currentWord: undefined, // don't leak word in broadcasts
  };
}

function joinRoom(roomId, socketId, playerName) {
  if (!rooms.has(roomId)) {
    const room = createRoom(roomId);
    rooms.set(roomId, room);
  }

  const room = rooms.get(roomId);

  if (room.players.length >= MAX_PLAYERS) {
    return { error: "Room is full (max 10 players)" };
  }

  // Prevent duplicate socket
  if (room.players.find((p) => p.id === socketId)) {
    return { room };
  }

  const player = createPlayer(socketId, playerName);
  room.players.push(player);
  playerRoom.set(socketId, roomId);

  if (room.players.length === 1) {
    room.hostId = socketId;
  }

  return { room, player };
}

function leaveRoom(socketId) {
  const roomId = playerRoom.get(socketId);
  if (!roomId) return null;

  const room = rooms.get(roomId);
  if (!room) return null;

  room.players = room.players.filter((p) => p.id !== socketId);
  room.guessedPlayers.delete(socketId);
  playerRoom.delete(socketId);

  // Reassign host
  if (room.hostId === socketId && room.players.length > 0) {
    room.hostId = room.players[0].id;
  }

  // Clean up empty rooms
  if (room.players.length === 0) {
    clearInterval(room.timerRef);
    rooms.delete(roomId);
    return { roomId, room: null, wasEmpty: true };
  }

  return { roomId, room };
}

function startGame(roomId) {
  const room = rooms.get(roomId);
  if (!room) return { error: "Room not found" };
  if (room.players.length < MIN_PLAYERS)
    return { error: `Need at least ${MIN_PLAYERS} players to start` };
  if (room.phase !== "waiting" && room.phase !== "game_over")
    return { error: "Game already in progress" };

  room.roundNumber = 0;
  room.phase = "starting";
  room.players.forEach((p) => {
    p.score = 0;
    p.isDrawer = false;
    p.hasGuessedCorrectly = false;
  });

  // Shuffle drawer order
  room.currentDrawerIndex = -1;
  return { room };
}

function nextRound(roomId, io) {
  const room = rooms.get(roomId);
  if (!room) return;

  clearInterval(room.timerRef);
  room.guessedPlayers.clear();
  room.drawHistory = [];
  room.currentWord = null;
  room.wordHint = null;

  room.players.forEach((p) => {
    p.isDrawer = false;
    p.hasGuessedCorrectly = false;
  });

  room.currentDrawerIndex =
    (room.currentDrawerIndex + 1) % room.players.length;

  // Check if we completed a full rotation (one round)
  if (room.currentDrawerIndex === 0) {
    room.roundNumber += 1;
  } else if (room.roundNumber === 0) {
    room.roundNumber = 1;
  }

  if (room.roundNumber > room.totalRounds) {
    endGame(roomId, io);
    return;
  }

  const drawer = room.players[room.currentDrawerIndex];
  drawer.isDrawer = true;
  room.phase = "word_select";
  room.wordChoices = getRandomWords(3);

  // Send word choices to drawer
  io.to(drawer.id).emit("word_choices", {
    words: room.wordChoices,
    timeToChoose: WORD_CHOICE_TIME,
  });

  // Broadcast new round start
  io.to(roomId).emit("round_start", {
    drawerId: drawer.id,
    drawerName: drawer.name,
    roundNumber: room.roundNumber,
    totalRounds: room.totalRounds,
    phase: "word_select",
  });

  // Auto-pick if drawer doesn't choose in time
  room.timerRef = setTimeout(() => {
    if (room.phase === "word_select") {
      const autoWord =
        room.wordChoices[Math.floor(Math.random() * room.wordChoices.length)];
      wordChosen(roomId, drawer.id, autoWord, io);
    }
  }, WORD_CHOICE_TIME * 1000);
}

function wordChosen(roomId, socketId, word, io) {
  const room = rooms.get(roomId);
  if (!room) return;
  if (room.phase !== "word_select") return;

  const drawer = room.players[room.currentDrawerIndex];
  if (!drawer || drawer.id !== socketId) return;

  clearTimeout(room.timerRef);

  room.currentWord = word.toLowerCase();
  room.wordHint = buildHint(word);
  room.phase = "drawing";
  room.timeLeft = ROUND_DURATION;

  // Tell drawer the actual word
  io.to(drawer.id).emit("word_to_draw", {
    word: room.currentWord,
    hint: room.wordHint,
  });

  // Tell everyone else the hint
  io.to(roomId).except(drawer.id).emit("word_hint", {
    hint: room.wordHint,
    length: room.currentWord.length,
  });

  // Broadcast drawing phase start
  io.to(roomId).emit("phase_change", {
    phase: "drawing",
    timeLeft: ROUND_DURATION,
    drawerId: drawer.id,
  });

  // Start countdown
  startTimer(roomId, io);
}

function startTimer(roomId, io) {
  const room = rooms.get(roomId);
  clearInterval(room.timerRef);

  room.timerRef = setInterval(() => {
    room.timeLeft -= 1;

    // Progressive hint reveal at 50% and 75% of time elapsed
    const elapsed = ROUND_DURATION - room.timeLeft;
    if (elapsed === Math.floor(ROUND_DURATION * 0.5)) {
      room.wordHint = revealLetter(room.currentWord, room.wordHint);
      io.to(roomId).emit("hint_update", { hint: room.wordHint });
    }
    if (elapsed === Math.floor(ROUND_DURATION * 0.75)) {
      room.wordHint = revealLetter(room.currentWord, room.wordHint);
      io.to(roomId).emit("hint_update", { hint: room.wordHint });
    }

    io.to(roomId).emit("timer_tick", { timeLeft: room.timeLeft });

    if (room.timeLeft <= 0) {
      clearInterval(room.timerRef);
      endRound(roomId, io);
    }
  }, 1000);
}

function handleGuess(roomId, socketId, guessText, io) {
  const room = rooms.get(roomId);
  if (!room || room.phase !== "drawing") return { type: "invalid" };

  const player = room.players.find((p) => p.id === socketId);
  if (!player || player.isDrawer) return { type: "invalid" };
  if (player.hasGuessedCorrectly) return { type: "already_guessed" };

  const guess = guessText.trim().toLowerCase();

  // Add to chat
  const chatMsg = {
    playerId: socketId,
    playerName: player.name,
    text: guessText.trim(),
    timestamp: Date.now(),
    type: "guess",
  };
  room.chatHistory.push(chatMsg);

  if (guess === room.currentWord) {
    player.hasGuessedCorrectly = true;
    room.guessedPlayers.add(socketId);

    // Scoring: faster = more points
    const timeBonus = Math.ceil((room.timeLeft / ROUND_DURATION) * 800);
    const baseScore = 200;
    player.score += baseScore + timeBonus;

    // Drawer also gets points per correct guesser
    const drawerPlayer = room.players[room.currentDrawerIndex];
    if (drawerPlayer) drawerPlayer.score += 50;

    // Check if everyone guessed
    const nonDrawers = room.players.filter((p) => !p.isDrawer);
    const allGuessed = nonDrawers.every((p) => p.hasGuessedCorrectly);
    if (allGuessed) {
      clearInterval(room.timerRef);
      endRound(roomId, io);
    }

    return { type: "correct", player, chatMsg };
  }

  // Close guess feedback
  const isClose = levenshtein(guess, room.currentWord) <= 2;
  return { type: isClose ? "close" : "wrong", player, chatMsg };
}

function endRound(roomId, io) {
  const room = rooms.get(roomId);
  if (!room) return;

  clearInterval(room.timerRef);
  room.phase = "round_end";

  io.to(roomId).emit("round_end", {
    word: room.currentWord,
    players: room.players.map((p) => ({ ...p })),
    roundNumber: room.roundNumber,
    totalRounds: room.totalRounds,
  });

  // Auto-advance after 5s
  room.timerRef = setTimeout(() => {
    nextRound(roomId, io);
  }, 5000);
}

function endGame(roomId, io) {
  const room = rooms.get(roomId);
  if (!room) return;

  clearInterval(room.timerRef);
  room.phase = "game_over";

  const sorted = [...room.players].sort((a, b) => b.score - a.score);

  io.to(roomId).emit("game_over", {
    players: sorted,
    winner: sorted[0] || null,
  });
}

// ─────────────────────────────────────────────
// Utilities
// ─────────────────────────────────────────────
function buildHint(word) {
  return word
    .split("")
    .map((c) => (c === " " ? " " : "_"))
    .join(" ");
}

function revealLetter(word, hint) {
  const hintChars = hint.split(" ");
  const indices = [];
  for (let i = 0; i < word.length; i++) {
    if (hintChars[i] === "_") indices.push(i);
  }
  if (indices.length === 0) return hint;
  const reveal = indices[Math.floor(Math.random() * indices.length)];
  hintChars[reveal] = word[reveal];
  return hintChars.join(" ");
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

module.exports = {
  rooms,
  playerRoom,
  joinRoom,
  leaveRoom,
  startGame,
  nextRound,
  wordChosen,
  handleGuess,
  endRound,
  endGame,
  getRoomSafe,
  MIN_PLAYERS,
};
