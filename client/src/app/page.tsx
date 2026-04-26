"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { IconPaint, IconGrid, IconDoor, IconWifi, IconUsers, IconPlay, IconArrowRight } from "@/components/Icons";

export default function LandingPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [tab, setTab] = useState<"create" | "join">("create");
  const [error, setError] = useState("");

  function validate() {
    if (!name.trim()) { setError("Please enter your name"); return false; }
    if (name.trim().length < 2) { setError("Name must be at least 2 characters"); return false; }
    return true;
  }

  function createRoom() {
    if (!validate()) return;
    const id = nanoid(6).toUpperCase();
    router.push(`/room/${id}?name=${encodeURIComponent(name.trim())}`);
  }

  function joinRoom() {
    if (!validate()) return;
    if (!roomCode.trim()) { setError("Please enter a room code"); return; }
    router.push(`/room/${roomCode.trim().toUpperCase()}?name=${encodeURIComponent(name.trim())}`);
  }

  return (
    <div className="landing-bg">
      <div className="card landing-card">
        {/* Logo */}
        <div className="logo-area">
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 20px var(--accent-glow))" }}>
              <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
              <path d="m15 5 4 4"/>
              <path d="M22 13a9 9 0 0 1-13.5 7.8L2 22l1.2-6.5A9 9 0 0 1 11 2"/>
              <circle cx="8" cy="9" r="1.5" fill="var(--accent)" stroke="none"/>
              <circle cx="14" cy="15" r="1.5" fill="var(--accent)" stroke="none"/>
            </svg>
          </div>
          <h1 className="logo-title">SketchGuess</h1>
          <p className="logo-sub">Draw, guess, and have fun with friends!</p>
        </div>

        {/* Name */}
        <div className="form-group">
          <label className="form-label" htmlFor="player-name">Your Name</label>
          <input
            id="player-name"
            className="input"
            placeholder="Enter your name..."
            value={name}
            onChange={(e) => { setName(e.target.value); setError(""); }}
            maxLength={20}
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && (tab === "create" ? createRoom() : joinRoom())}
          />
        </div>

        {/* Tab switcher */}
        <div className="tab-group">
          <button className={`tab-btn${tab === "create" ? " active" : ""}`} onClick={() => setTab("create")} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <IconGrid size={16} /> Create Room
          </button>
          <button className={`tab-btn${tab === "join" ? " active" : ""}`} onClick={() => setTab("join")} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <IconDoor size={16} /> Join Room
          </button>
        </div>

        {tab === "create" ? (
          <button id="create-room-btn" className="btn btn-primary w-full btn-lg" onClick={createRoom}>
            <IconPlay size={18} /> Create New Room
          </button>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="room-code">Room Code</label>
              <input
                id="room-code"
                className="input"
                placeholder="e.g. AB12CD"
                value={roomCode}
                onChange={(e) => { setRoomCode(e.target.value.toUpperCase()); setError(""); }}
                maxLength={10}
                style={{ textTransform: "uppercase", letterSpacing: "0.15em", fontWeight: 700 }}
                onKeyDown={(e) => e.key === "Enter" && joinRoom()}
              />
            </div>
            <button id="join-room-btn" className="btn btn-green w-full btn-lg" onClick={joinRoom}>
              <IconArrowRight size={18} /> Join Room
            </button>
          </div>
        )}

        {error && (
          <p style={{ color: "var(--red)", fontSize: 13, marginTop: 12, textAlign: "center" }}>
            {error}
          </p>
        )}

        {/* Footer features */}
        <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: 32, color: "var(--text3)", fontSize: 13 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><IconWifi size={14} /> Real-time</span>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><IconUsers size={14} /> Up to 10 players</span>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><IconPaint size={14} /> Live drawing</span>
        </div>
      </div>
    </div>
  );
}
