"use client";

import { useGameStore } from "@/store/gameStore";
import { IconCrown, IconStar } from "@/components/Icons";

const RANK_ICONS = [
  <IconCrown key="1" size={20} color="#f59e0b" />,
  <IconStar  key="2" size={18} color="#94a3b8" />,
  <IconStar  key="3" size={16} color="#b45309" />,
];

export default function RoundEndOverlay() {
  const players = useGameStore((s) => s.players);
  const roundNumber = useGameStore((s) => s.roundNumber);
  const totalRounds = useGameStore((s) => s.totalRounds);

  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="overlay">
      <div className="overlay-card animate-bounce-in" style={{ maxWidth: 440 }}>
        {/* Placeholder for timer/stopwatch icon if needed, omitted emoji for now or we could add an SVG */}
        <h2 style={{ marginBottom: 4 }}>Round {roundNumber} of {totalRounds} done!</h2>
        <p style={{ marginBottom: 20 }}>Next round starting soon...</p>
        <div className="scoreboard">
          {sorted.map((p, i) => (
            <div key={p.id} className={`score-row rank-${i + 1}`}>
              <span className="score-rank">
                 {RANK_ICONS[i] ?? <span style={{ color: "var(--text3)", fontSize: 14 }}>#{i + 1}</span>}
              </span>
              <span className="score-name">{p.name}</span>
              <span className="score-pts">{p.score}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
