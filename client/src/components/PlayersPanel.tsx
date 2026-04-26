"use client";

import { useGameStore, Player } from "@/store/gameStore";
import { IconPaint, IconCheck, IconCrown, IconUsers } from "@/components/Icons";

const AVATAR_COLORS = [
  "#7c6ff7", "#22d3a5", "#f97316", "#ec4899",
  "#06b6d4", "#eab308", "#8b5cf6", "#ef4444",
];

function colorFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = id.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

export default function PlayersPanel() {
  const players  = useGameStore((s) => s.players);
  const playerId = useGameStore((s) => s.playerId);
  const phase    = useGameStore((s) => s.phase);
  const isHost   = useGameStore((s) => s.isHost);

  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="players-panel">
      <p className="panel-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <IconUsers size={13} color="var(--text3)" />
        Players ({players.length}/10)
      </p>
      {sorted.map((p) => (
        <PlayerRow
          key={p.id}
          player={p}
          isMe={p.id === playerId}
          phase={phase}
        />
      ))}
    </div>
  );
}

function PlayerRow({
  player, isMe, phase,
}: { player: Player; isMe: boolean; phase: string }) {
  const color   = colorFor(player.id);
  const initial = player.name.charAt(0).toUpperCase();

  return (
    <div className={`player-row${isMe ? " is-me" : ""}`}>
      <div
        className="player-avatar"
        style={{ background: `${color}22`, color }}
      >
        {initial}
      </div>

      <div className="player-info">
        <div className="player-name">
          {player.name}
          {isMe && (
            <span style={{ color: "var(--text3)", fontWeight: 400, fontSize: 11, marginLeft: 4 }}>
              (you)
            </span>
          )}
        </div>
        <div className="player-score">
          <b>{player.score}</b> pts
        </div>
      </div>

      {/* Right badge: drawer / guessed / host */}
      <div className="player-badge">
        {player.isDrawer ? (
          <IconPaint size={16} color="var(--accent2)" />
        ) : player.hasGuessedCorrectly && phase === "drawing" ? (
          <IconCheck size={16} color="var(--green)" />
        ) : null}
      </div>
    </div>
  );
}
