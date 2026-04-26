"use client";

import { useState, MutableRefObject, useRef } from "react";
import { getSocket } from "@/lib/socket";
import { useGameStore } from "@/store/gameStore";
import {
  IconPen, IconEraser, IconTrash, IconFill,
} from "@/components/Icons";

const COLORS = [
  "#111111", "#ffffff", "#ef4444", "#f97316", "#eab308",
  "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899",
  "#92400e", "#047857", "#1d4ed8", "#7c3aed", "#be185d",
];

const SIZES = [
  { label: "XS", size: 2 },
  { label: "S",  size: 5 },
  { label: "M",  size: 12 },
  { label: "L",  size: 22 },
];

interface Props {
  onColorChange: (c: string) => void;
  onSizeChange:  (s: number) => void;
  onToolChange:  (t: "pen" | "eraser" | "fill") => void;
  /** Direct ref to the canvas element so we can clear locally too */
  canvasRef: MutableRefObject<HTMLCanvasElement | null>;
}

export default function Toolbar({ onColorChange, onSizeChange, onToolChange, canvasRef }: Props) {
  const socket = getSocket();
  const [activeColor, setActiveColor] = useState(COLORS[0]);
  const [activeSize,  setActiveSize]  = useState(1);
  const [activeTool,  setActiveTool]  = useState<"pen" | "eraser" | "fill">("pen");
  const [cleared, setCleared] = useState(false);

  function pickColor(c: string) {
    setActiveColor(c);
    if (activeTool === "fill") {
      // update fill color but keep fill tool active
      onColorChange(c);
    } else {
      setActiveTool("pen");
      onColorChange(c);
      onToolChange("pen");
    }
  }

  function pickSize(i: number) {
    setActiveSize(i);
    onSizeChange(SIZES[i].size);
  }

  function pickTool(t: "pen" | "eraser" | "fill") {
    setActiveTool(t);
    onToolChange(t);
    if (t !== "eraser") onColorChange(activeColor);
  }

  function clearCanvas() {
    // 1. Clear locally so drawer sees it instantly
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
    useGameStore.getState().setDrawHistory([]);
    
    // 2. Tell server → broadcast to everyone else
    socket.emit("clear_canvas");

    // Brief visual feedback
    setCleared(true);
    setTimeout(() => setCleared(false), 800);
  }

  return (
    <div className="toolbar">
      {/* ── Color swatches ── */}
      {COLORS.map((c) => (
        <div
          key={c}
          className={`color-swatch${activeColor === c && activeTool !== "eraser" ? " active" : ""}`}
          style={{
            background: c,
            border: c === "#ffffff" ? "1.5px solid #cbd5e1" : "1.5px solid transparent",
          }}
          onClick={() => pickColor(c)}
          title={`Color ${c}`}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && pickColor(c)}
        />
      ))}

      <div className="toolbar-sep" />

      {/* ── Brush sizes ── */}
      {SIZES.map(({ size }, i) => (
        <div
          key={i}
          className={`size-btn${activeSize === i ? " active" : ""}`}
          onClick={() => pickSize(i)}
          title={`Size ${size}px`}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && pickSize(i)}
        >
          <div
            className="size-dot"
            style={{
              width:  Math.max(3, Math.min(size * 0.7, 18)),
              height: Math.max(3, Math.min(size * 0.7, 18)),
              background: "currentColor",
            }}
          />
        </div>
      ))}

      <div className="toolbar-sep" />

      {/* ── Tools ── */}
      <button
        className={`tool-btn${activeTool === "pen" ? " active" : ""}`}
        onClick={() => pickTool("pen")}
        title="Pen (draw)"
      >
        <IconPen size={15} />
        <span>Pen</span>
      </button>

      <button
        className={`tool-btn${activeTool === "eraser" ? " active" : ""}`}
        onClick={() => pickTool("eraser")}
        title="Eraser"
      >
        <IconEraser size={15} />
        <span>Erase</span>
      </button>

      <button
        className={`tool-btn${activeTool === "fill" ? " active" : ""}`}
        onClick={() => pickTool("fill")}
        title="Fill bucket"
      >
        <IconFill size={15} />
        <span>Fill</span>
      </button>

      <button
        className={`tool-btn danger${cleared ? " cleared" : ""}`}
        onClick={clearCanvas}
        title="Clear canvas"
      >
        <IconTrash size={15} />
        <span>{cleared ? "Cleared!" : "Clear"}</span>
      </button>
    </div>
  );
}
