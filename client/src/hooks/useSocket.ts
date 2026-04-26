"use client";

import { useEffect } from "react";
import { getSocket } from "@/lib/socket";
import { useGameStore } from "@/store/gameStore";

/**
 * Sets up all Socket.IO event listeners and returns the socket instance.
 * Call this once from the root game layout/page.
 */
export function useSocket() {
  const {
    setConnected,
    setPlayerId,
    setIsHost,
    setPlayers,
    setPhase,
    setRoundInfo,
    setTimeLeft,
    setIsDrawer,
    setCurrentWord,
    setWordHint,
    setWordChoices,
    setDrawHistory,
    addMessage,
    addSystemMessage,
    updatePlayer,
    playerId,
    players,
  } = useGameStore();

  useEffect(() => {
    const socket = getSocket();

    if (!socket.connected) {
      socket.connect();
    }

    // ── Connection events ───────────────────────
    socket.on("connect", () => {
      setConnected(true);
      setPlayerId(socket.id!);
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    // ── Room events ─────────────────────────────
    socket.on("room_state", (data) => {
      const { room, isHost, drawHistory, wordHint, currentWord } = data;
      setIsHost(isHost);
      setPlayers(room.players);
      setPhase(room.phase);
      setRoundInfo(room.roundNumber, room.totalRounds);
      setDrawHistory(drawHistory || []);
      if (wordHint) setWordHint(wordHint);
      if (currentWord) {
        setCurrentWord(currentWord);
        setIsDrawer(true);
      }

      // Figure out if we're the drawer
      const me = room.players.find((p: any) => p.id === socket.id);
      if (me) setIsDrawer(me.isDrawer);
    });

    socket.on("player_joined", ({ player, playerCount }) => {
      addSystemMessage(`${player.name} joined the room`);
      // Fetch latest players from next room_state or update manually
      setPlayers([...useGameStore.getState().players, player]);
    });

    socket.on("player_left", ({ playerId: leftId, players: updatedPlayers, newHostId }) => {
      const left = useGameStore.getState().players.find((p) => p.id === leftId);
      addSystemMessage(`${left?.name || "A player"} left the room`);
      setPlayers(updatedPlayers);
      if (socket.id === newHostId) {
        setIsHost(true);
      }
    });

    // ── Game events ─────────────────────────────
    socket.on("game_starting", ({ message }) => {
      addSystemMessage(message);
      setPhase("starting");
    });

    socket.on("round_start", ({ drawerId, drawerName, roundNumber, totalRounds, phase }) => {
      setRoundInfo(roundNumber, totalRounds);
      setPhase(phase);
      setCurrentWord(null);
      setWordHint(null);
      setIsDrawer(socket.id === drawerId);

      if (socket.id !== drawerId) {
        addSystemMessage(`${drawerName} is choosing a word...`);
      } else {
        addSystemMessage(`It's your turn to draw! Pick a word.`);
      }
    });

    socket.on("word_choices", ({ words, timeToChoose }) => {
      setWordChoices(words);
      setPhase("word_select");
    });

    socket.on("word_to_draw", ({ word, hint }) => {
      setCurrentWord(word);
      setWordHint(hint);
      setIsDrawer(true);
    });

    socket.on("word_hint", ({ hint, length }) => {
      setWordHint(hint);
    });

    socket.on("hint_update", ({ hint }) => {
      setWordHint(hint);
    });

    socket.on("phase_change", ({ phase, timeLeft, drawerId }) => {
      setPhase(phase);
      setTimeLeft(timeLeft);
    });

    socket.on("timer_tick", ({ timeLeft }) => {
      setTimeLeft(timeLeft);
    });

    socket.on("correct_guess", ({ playerId: pid, playerName, score, players: updatedPlayers }) => {
      addSystemMessage(`${playerName} guessed correctly!`);
      setPlayers(updatedPlayers);
    });

    socket.on("you_guessed", ({ word, score }) => {
      addSystemMessage(`You guessed it! The word was "${word}"`);
    });

    socket.on("close_guess", ({ hint }) => {
      addSystemMessage(`${hint} (Very close!)`);
    });

    socket.on("round_end", ({ word, players: updatedPlayers, roundNumber, totalRounds }) => {
      setPhase("round_end");
      setPlayers(updatedPlayers);
      setCurrentWord(null);
      addSystemMessage(`Round over! The word was "${word}"`);
    });

    socket.on("game_over", ({ players: finalPlayers, winner }) => {
      setPhase("game_over");
      setPlayers(finalPlayers);
      if (winner) {
        addSystemMessage(`Game over! ${winner.name} wins with ${winner.score} points!`);
      }
    });

    // ── Canvas events ───────────────────────────
    socket.on("canvas_cleared", () => {
      setDrawHistory([]);
    });

    // ── Chat events ─────────────────────────────
    socket.on("chat_message", (msg) => {
      addMessage(msg);
    });

    socket.on("error", ({ message }) => {
      addSystemMessage(`Error: ${message}`);
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("room_state");
      socket.off("player_joined");
      socket.off("player_left");
      socket.off("game_starting");
      socket.off("round_start");
      socket.off("word_choices");
      socket.off("word_to_draw");
      socket.off("word_hint");
      socket.off("hint_update");
      socket.off("phase_change");
      socket.off("timer_tick");
      socket.off("correct_guess");
      socket.off("you_guessed");
      socket.off("close_guess");
      socket.off("round_end");
      socket.off("game_over");
      socket.off("canvas_cleared");
      socket.off("chat_message");
      socket.off("error");
    };
  }, []);

  return getSocket();
}
