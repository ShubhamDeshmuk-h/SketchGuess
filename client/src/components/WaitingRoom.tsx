"use client";

import { useGameStore } from "@/store/gameStore";
import { getSocket } from "@/lib/socket";
import { IconCopy, IconPlay } from "@/components/Icons";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";

interface Props {
  roomId: string;
}

export default function WaitingRoom({ roomId }: Props) {
  const players = useGameStore((s) => s.players);
  const isHost = useGameStore((s) => s.isHost);
  const phase = useGameStore((s) => s.phase);
  const socket = getSocket();
  const { copy, copied } = useCopyToClipboard();

  const MIN = 2;
  const canStart = players.length >= MIN;

  function startGame() {
    socket.emit("start_game", { roomId });
  }

  function handleCopy() {
    copy(roomId);
  }

  if (phase === "starting") {
    return (
      <div className="overlay">
        <div className="overlay-card animate-bounce-in">
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
             <IconPlay size={48} color="var(--accent)" />
          </div>
          <h2>Game Starting!</h2>
          <p>Get ready to draw and guess!</p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16 }}>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  width: 10, height: 10,
                  borderRadius: "50%",
                  background: "var(--accent)",
                  animation: `pulse 1s ease ${i * 0.2}s infinite`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overlay">
      <div className="overlay-card animate-bounce-in" style={{ maxWidth: 480 }}>
        <h2 style={{ marginBottom: 4 }}>Waiting for players...</h2>
        <p style={{ marginBottom: 16, color: "var(--text2)" }}>Share the room code to invite friends!</p>

        {/* Room code */}
        <div className="room-id-display" style={{ justifyContent: "center", marginBottom: 20 }}>
          <span className="room-id-code">{roomId}</span>
          <button className="btn btn-sm btn-secondary" onClick={handleCopy} title="Copy link">
            <IconCopy size={16} />
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>

        {/* Players */}
        <div style={{ width: "100%", marginBottom: 24 }}>
          <p className="panel-title" style={{ textAlign: "left", marginBottom: 10 }}>
            Players ({players.length}/10)
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
            {players.map((p) => (
              <div
                key={p.id}
                className="badge badge-purple animate-fade"
                style={{ padding: "6px 14px", fontSize: 14 }}
              >
                {p.name}
              </div>
            ))}
          </div>
        </div>

        {/* Start / wait */}
        {isHost ? (
          <>
            <button
              id="start-game-btn"
              className="btn btn-primary btn-lg w-full"
              onClick={startGame}
              disabled={!canStart}
            >
              <IconPlay size={18} />
              Start Game
            </button>
            {!canStart && (
              <p style={{ color: "var(--text3)", fontSize: 13, marginTop: 10 }}>
                Need at least {MIN} players to start
              </p>
            )}
          </>
        ) : (
          <p style={{ color: "var(--text2)", fontSize: 14 }}>
            Waiting for the host to start the game...
          </p>
        )}
      </div>
    </div>
  );
}
