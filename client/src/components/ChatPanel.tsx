"use client";

import { useEffect, useRef } from "react";
import { useGameStore } from "@/store/gameStore";
import { getSocket } from "@/lib/socket";
import { IconSend, IconChat } from "@/components/Icons";

export default function ChatPanel({ isDrawer }: { isDrawer: boolean }) {
  const messages = useGameStore((s) => s.messages);
  const playerId = useGameStore((s) => s.playerId);
  const phase    = useGameStore((s) => s.phase);
  const players  = useGameStore((s) => s.players);

  const inputRef  = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const socket    = getSocket();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function sendGuess(e: React.FormEvent) {
    e.preventDefault();
    const text = inputRef.current?.value.trim();
    if (!text) return;

    if (phase === "drawing" && !isDrawer) {
      socket.emit("guess", { text });
    } else {
      socket.emit("chat", { text });
    }
    inputRef.current!.value = "";
  }

  const me         = players.find((p) => p.id === playerId);
  const hasGuessed = me?.hasGuessedCorrectly ?? false;
  const canGuess   = phase === "drawing" && !isDrawer && !hasGuessed;
  const inputDisabled = hasGuessed && phase === "drawing";

  return (
    <div className="chat-panel">
      <p className="panel-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <IconChat size={13} color="var(--text3)" />
        {canGuess ? "Type your guess!" : "Chat"}
      </p>

      <div className="chat-messages">
        {messages.length === 0 && (
          <p style={{ color: "var(--text3)", fontSize: 12, textAlign: "center", marginTop: 20 }}>
            Messages will appear here...
          </p>
        )}

        {messages.map((msg, i) => {
          if (msg.type === "system") {
            return (
              <div key={i} className="chat-msg system">
                {msg.text}
              </div>
            );
          }

          const isMe = msg.playerId === playerId;
          return (
            <div
              key={i}
              className={[
                "chat-msg",
                isMe    ? "is-me"  : "",
                msg.isClose ? "close" : "",
              ].filter(Boolean).join(" ")}
            >
              <span className="msg-name">{msg.playerName}:</span>
              {msg.text}
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      <form className="chat-input-row" onSubmit={sendGuess}>
        <input
          ref={inputRef}
          className="input"
          placeholder={
            isDrawer       ? "Chat with players..."
            : hasGuessed   ? "You guessed it! Great job!"
            : phase === "drawing" ? "Type your guess..."
            : "Say something..."
          }
          disabled={inputDisabled}
          maxLength={200}
          autoComplete="off"
        />
        <button
          type="submit"
          className="chat-send-btn"
          disabled={inputDisabled}
          title="Send"
        >
          <IconSend size={16} />
        </button>
      </form>
    </div>
  );
}
