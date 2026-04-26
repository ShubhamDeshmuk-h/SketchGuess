"use client";

import { useGameStore } from "@/store/gameStore";
import { getSocket } from "@/lib/socket";
import { IconPaint } from "@/components/Icons";

export default function WordChoiceOverlay() {
  const wordChoices = useGameStore((s) => s.wordChoices);
  const socket = getSocket();

  function choose(word: string) {
    socket.emit("choose_word", { word });
  }

  return (
    <div className="overlay">
      <div className="overlay-card animate-bounce-in">
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <IconPaint size={48} color="var(--accent)" />
        </div>
        <h2 style={{ marginBottom: 8 }}>Choose a word to draw!</h2>
        <p>Pick one of the words below. Others will try to guess it.</p>
        <div className="word-choices">
          {wordChoices.map((w) => (
            <button key={w} className="word-choice-btn" onClick={() => choose(w)}>
              {w}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
