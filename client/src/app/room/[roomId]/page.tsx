"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { useSocket } from "@/hooks/useSocket";
import { useGameStore } from "@/store/gameStore";
import { getSocket } from "@/lib/socket";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";

import DrawingCanvas from "@/components/DrawingCanvas";
import Toolbar from "@/components/Toolbar";
import ChatPanel from "@/components/ChatPanel";
import PlayersPanel from "@/components/PlayersPanel";
import TimerCircle from "@/components/TimerCircle";
import WordChoiceOverlay from "@/components/WordChoiceOverlay";
import RoundEndOverlay from "@/components/RoundEndOverlay";
import GameOverOverlay from "@/components/GameOverOverlay";
import WaitingRoom from "@/components/WaitingRoom";
import { IconCopy, IconPaint } from "@/components/Icons";

export default function RoomPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const roomId = (params.roomId as string).toUpperCase();
  const playerName = searchParams.get("name") || "Anonymous";

  // Init socket listeners
  useSocket();

  const socket = getSocket();
  const {
    phase, isDrawer, currentWord, wordHint,
    setRoomId, setPlayerName, roundNumber, totalRounds,
    connected, players, playerId, isHost,
    wordChoices,
  } = useGameStore();

  const { copy, copied } = useCopyToClipboard();

  // Tool state (passed down to canvas)
  const colorRef = useRef("#1a1a1a");
  const sizeRef = useRef(6);
  const toolRef = useRef<"pen" | "eraser" | "fill">("pen");
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  // Join room on mount
  useEffect(() => {
    if (!roomId || !playerName) { router.push("/"); return; }
    setRoomId(roomId);
    setPlayerName(playerName);

    // Wait briefly for socket connect
    const attempt = () => {
      if (socket.connected) {
        socket.emit("join_room", { roomId, playerName });
      } else {
        socket.once("connect", () => {
          socket.emit("join_room", { roomId, playerName });
        });
        socket.connect();
      }
    };
    attempt();
  }, []); // eslint-disable-line

  const copyRoomLink = () => {
    copy(roomId);
  };

  // Overlay decision
  const showWordChoice = phase === "word_select" && isDrawer && wordChoices.length > 0;
  const showRoundEnd = phase === "round_end";
  const showGameOver = phase === "game_over";
  const showWaiting = phase === "waiting" || phase === "idle" || phase === "starting";

  return (
    <div className="game-layout">
      {/* ── Header ── */}
      <header className="game-header">
        <div className="header-logo">
          Sketch<span>Guess</span>
        </div>

        {/* Word hint in center */}
        <div className="header-word-area">
          {phase === "drawing" && (
            <>
              <div className="header-hint-label">
                {isDrawer ? "Your word" : "Guess the word"}
              </div>
              <div className="header-hint">
                {isDrawer ? currentWord?.toUpperCase() : wordHint}
              </div>
            </>
          )}
          {phase === "word_select" && !isDrawer && (
            <div style={{ color: "var(--text2)", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <IconPaint size={16} /> Drawer is choosing a word...
            </div>
          )}
          
          {/* Always show room code so late joiners can be invited */}
          {phase !== "drawing" && phase !== "word_select" && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text2)" }}>
              <span style={{ fontWeight: 700, letterSpacing: 3, color: "var(--accent2)" }}>
                {roomId}
              </span>
              <button className="btn btn-sm btn-secondary" onClick={copyRoomLink} title="Copy invite link">
                <IconCopy size={14} /> {copied ? "Copied!" : "Copy Link"}
              </button>
            </div>
          )}
        </div>

        {/* Round + Timer + Persistent Room Code (for when drawing) */}
        <div className="header-meta">
          {(phase === "drawing" || phase === "word_select") && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginRight: 12, borderRight: "1px solid var(--border)", paddingRight: 12 }}>
               <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2, color: "var(--text2)" }}>{roomId}</span>
               <button onClick={copyRoomLink} title="Copy Code" style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--text3)", display: "flex" }}>
                 <IconCopy size={14} />
               </button>
            </div>
          )}
          {roundNumber > 0 && (
            <span style={{ fontSize: 13, color: "var(--text2)" }}>
              Round <b style={{ color: "var(--text)" }}>{roundNumber}</b>/{totalRounds}
            </span>
          )}
          <TimerCircle />
          <span
            style={{
              width: 8, height: 8, borderRadius: "50%",
              background: connected ? "var(--green)" : "var(--red)",
              display: "inline-block",
            }}
            title={connected ? "Connected" : "Disconnected"}
          />
        </div>
      </header>

      {/* ── Canvas area ── */}
      <main className="canvas-area">
        <div className="canvas-wrapper">
          <DrawingCanvas
            isDrawer={isDrawer}
            colorRef={colorRef}
            sizeRef={sizeRef}
            toolRef={toolRef}
            canvasElRef={canvasElRef}
          />
        </div>

        {isDrawer && phase === "drawing" && (
          <Toolbar
            onColorChange={(c) => { colorRef.current = c; }}
            onSizeChange={(s) => { sizeRef.current = s; }}
            onToolChange={(t) => { toolRef.current = t; }}
            canvasRef={canvasElRef}
          />
        )}
      </main>

      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <PlayersPanel />
        <ChatPanel isDrawer={isDrawer} />
      </aside>

      {/* ── Overlays ── */}
      {showWaiting && <WaitingRoom roomId={roomId} />}
      {showWordChoice && <WordChoiceOverlay />}
      {showRoundEnd && <RoundEndOverlay />}
      {showGameOver && <GameOverOverlay />}
    </div>
  );
}
