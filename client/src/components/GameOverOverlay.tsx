"use client";

import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/gameStore";
import { getSocket, disconnectSocket } from "@/lib/socket";
import {
  IconTrophy, IconRefresh, IconDoor,
  IconStar, IconCrown,
} from "@/components/Icons";

const RANK_ICONS = [
  <IconCrown key="1" size={20} color="#f59e0b" />,
  <IconStar  key="2" size={18} color="#94a3b8" />,
  <IconStar  key="3" size={16} color="#b45309" />,
];

export default function GameOverOverlay() {
  const players   = useGameStore((s) => s.players);
  const roomId    = useGameStore((s) => s.roomId);
  const isHost    = useGameStore((s) => s.isHost);
  const resetGame = useGameStore((s) => s.resetGame);
  const setPhase  = useGameStore((s) => s.setPhase);
  const setRoomId = useGameStore((s) => s.setRoomId);
  const socket    = getSocket();
  const router    = useRouter();

  const sorted = [...players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  function playAgain() {
    socket.emit("start_game", { roomId });
    setPhase("waiting");
    resetGame();
  }

  function leaveRoom() {
    disconnectSocket();
    setRoomId(null);
    resetGame();
    router.push("/");
  }

  return (
    <div className="overlay">
      <div className="overlay-card animate-bounce-in" style={{ maxWidth: 480 }}>

        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
          <IconTrophy size={52} color="var(--yellow)" />
        </div>

        <h2 style={{ fontSize: 30, marginBottom: 4 }}>Game Over!</h2>

        {winner && (
          <p style={{ color: "var(--yellow)", fontWeight: 700, fontSize: 17, marginBottom: 24 }}>
            {winner.name} wins with {winner.score} points!
          </p>
        )}

        {/* Scoreboard */}
        <div className="scoreboard" style={{ marginBottom: 28 }}>
          {sorted.map((p, i) => (
            <div key={p.id} className={`score-row rank-${i + 1}`}>
              <span className="score-rank">
                {RANK_ICONS[i] ?? <span style={{ color: "var(--text3)", fontSize: 14 }}>#{i + 1}</span>}
              </span>
              <span className="score-name">{p.name}</span>
              <span className="score-pts">{p.score} pts</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {isHost ? (
            <button className="btn btn-primary btn-lg w-full" onClick={playAgain}>
              <IconRefresh size={18} />
              Play Again
            </button>
          ) : (
            <p style={{ color: "var(--text3)", fontSize: 14, textAlign: "center" }}>
              Waiting for the host to start a new game...
            </p>
          )}

          <button
            className="btn btn-secondary w-full"
            onClick={leaveRoom}
            style={{ color: "var(--red)", borderColor: "var(--red-dim)" }}
          >
            <IconDoor size={16} />
            Leave Room
          </button>
        </div>
      </div>
    </div>
  );
}
