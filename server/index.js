require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const {
  joinRoom,
  leaveRoom,
  startGame,
  nextRound,
  wordChosen,
  handleGuess,
  getRoomSafe,
  rooms,
  playerRoom,
  MIN_PLAYERS,
} = require("./roomManager");

const PORT = process.env.PORT || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";

// ─────────────────────────────────────────────
// Express + HTTP + Socket.IO setup
// ─────────────────────────────────────────────
const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  pingTimeout: 20000,
  pingInterval: 10000,
});

// ─────────────────────────────────────────────
// REST endpoints (lightweight)
// ─────────────────────────────────────────────
app.get("/health", (_req, res) => res.json({ status: "ok", rooms: rooms.size }));

app.get("/room/:roomId", (req, res) => {
  const room = getRoomSafe(req.params.roomId);
  if (!room) return res.status(404).json({ error: "Room not found" });
  res.json(room);
});

// ─────────────────────────────────────────────
// Socket.IO events
// ─────────────────────────────────────────────
io.on("connection", (socket) => {
  console.log(`[+] Connected: ${socket.id}`);

  // ── JOIN ROOM ──────────────────────────────
  socket.on("join_room", ({ roomId, playerName }) => {
    if (!roomId || !playerName) {
      return socket.emit("error", { message: "roomId and playerName are required" });
    }

    const result = joinRoom(roomId, socket.id, playerName);
    if (result.error) {
      return socket.emit("error", { message: result.error });
    }

    socket.join(roomId);
    const room = rooms.get(roomId);

    // Send current room state to the joiner (include draw history)
    socket.emit("room_state", {
      room: getRoomSafe(roomId),
      playerId: socket.id,
      isHost: room.hostId === socket.id,
      drawHistory: room.drawHistory,
      // If drawing phase, send hint
      ...(room.phase === "drawing" && { wordHint: room.wordHint }),
      // If drawer, send actual word
      ...(room.players.find((p) => p.id === socket.id)?.isDrawer && {
        currentWord: room.currentWord,
      }),
    });

    // Notify others
    socket.to(roomId).emit("player_joined", {
      player: result.player,
      playerCount: room.players.length,
    });

    console.log(`[room:${roomId}] ${playerName} joined (${room.players.length} players)`);
  });

  // ── START GAME ─────────────────────────────
  socket.on("start_game", ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room) return socket.emit("error", { message: "Room not found" });
    if (room.hostId !== socket.id) return socket.emit("error", { message: "Only the host can start" });

    const result = startGame(roomId);
    if (result.error) return socket.emit("error", { message: result.error });

    io.to(roomId).emit("game_starting", { message: "Game is starting!" });
    setTimeout(() => nextRound(roomId, io), 1500);
  });

  // ── DRAW EVENT ─────────────────────────────
  socket.on("draw", (data) => {
    const roomId = playerRoom.get(socket.id);
    if (!roomId) return;

    const room = rooms.get(roomId);
    if (!room || room.phase !== "drawing") return;

    const drawer = room.players[room.currentDrawerIndex];
    if (!drawer || drawer.id !== socket.id) return;

    // Store in draw history (for late joiners)
    room.drawHistory.push(data);

    // Broadcast to everyone else in room
    socket.to(roomId).emit("drawing_data", data);
  });

  // ── CLEAR CANVAS ───────────────────────────
  socket.on("clear_canvas", () => {
    const roomId = playerRoom.get(socket.id);
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    const drawer = room.players[room.currentDrawerIndex];
    if (!drawer || drawer.id !== socket.id) return;

    room.drawHistory = [];
    socket.to(roomId).emit("canvas_cleared");
  });

  // ── FILL CANVAS ────────────────────────────
  socket.on("fill_canvas", (data) => {
    const roomId = playerRoom.get(socket.id);
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    const drawer = room.players[room.currentDrawerIndex];
    if (!drawer || drawer.id !== socket.id) return;

    room.drawHistory.push({ type: "fill", ...data });
    socket.to(roomId).emit("canvas_filled", data);
  });

  // ── WORD CHOSEN ────────────────────────────
  socket.on("choose_word", ({ word }) => {
    const roomId = playerRoom.get(socket.id);
    if (!roomId) return;
    wordChosen(roomId, socket.id, word, io);
  });

  // ── GUESS / CHAT ───────────────────────────
  socket.on("guess", ({ text }) => {
    const roomId = playerRoom.get(socket.id);
    if (!roomId || !text) return;

    const room = rooms.get(roomId);
    if (!room) return;

    const result = handleGuess(roomId, socket.id, text, io);

    if (result.type === "correct") {
      // Broadcast masked "correct" message to all
      io.to(roomId).emit("correct_guess", {
        playerId: socket.id,
        playerName: result.player.name,
        score: result.player.score,
        players: room.players.map((p) => ({ ...p })),
      });

      // Tell the guesser privately
      socket.emit("you_guessed", {
        word: room.currentWord,
        score: result.player.score,
      });
    } else {
      // Broadcast chat message
      const isClose = result.type === "close";
      io.to(roomId).emit("chat_message", {
        ...result.chatMsg,
        isClose,
      });

      if (isClose) {
        socket.emit("close_guess", { hint: "You're very close! 🔥" });
      }
    }
  });

  // ── CHAT (non-guess) ───────────────────────
  socket.on("chat", ({ text }) => {
    const roomId = playerRoom.get(socket.id);
    if (!roomId || !text) return;

    const room = rooms.get(roomId);
    if (!room) return;

    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return;

    const chatMsg = {
      playerId: socket.id,
      playerName: player.name,
      text: text.trim().slice(0, 200),
      timestamp: Date.now(),
      type: "chat",
    };

    room.chatHistory.push(chatMsg);
    io.to(roomId).emit("chat_message", chatMsg);
  });

  // ── DISCONNECT ─────────────────────────────
  socket.on("disconnect", () => {
    console.log(`[-] Disconnected: ${socket.id}`);
    const result = leaveRoom(socket.id);
    if (!result) return;

    const { roomId, room } = result;
    if (!room) return;

    io.to(roomId).emit("player_left", {
      playerId: socket.id,
      playerCount: room.players.length,
      players: room.players.map((p) => ({ ...p })),
      newHostId: room.hostId,
    });
  });
});

// ─────────────────────────────────────────────
// Start
// ─────────────────────────────────────────────
httpServer.listen(PORT, () => {
  console.log(`🎨 SketchGuess server running on port ${PORT}`);
  console.log(`   Accepting connections from: ${CLIENT_ORIGIN}`);
});
