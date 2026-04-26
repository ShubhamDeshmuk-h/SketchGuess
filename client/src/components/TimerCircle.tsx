"use client";

import { useGameStore } from "@/store/gameStore";

const CIRCUMFERENCE = 2 * Math.PI * 22; // r=22

export default function TimerCircle() {
  const timeLeft = useGameStore((s) => s.timeLeft);
  const phase = useGameStore((s) => s.phase);

  const maxTime = 80;
  const ratio = Math.max(0, Math.min(1, timeLeft / maxTime));
  const offset = CIRCUMFERENCE * (1 - ratio);
  const isWarn = timeLeft <= 15 && timeLeft > 0;

  if (phase !== "drawing") return null;

  return (
    <div className={`timer-circle${isWarn ? " warn" : ""}`}>
      <svg width="54" height="54" viewBox="0 0 54 54">
        <circle className="timer-track" cx="27" cy="27" r="22" />
        <circle
          className="timer-fill"
          cx="27" cy="27" r="22"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        className="timer-text"
        style={{ color: isWarn ? "var(--red)" : "var(--text)", animation: isWarn ? "timerWarn 0.8s ease infinite" : "none" }}
      >
        {timeLeft}
      </span>
    </div>
  );
}
