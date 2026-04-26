"use client";

import {
  useEffect, useRef, useCallback,
  MutableRefObject, forwardRef, useImperativeHandle,
} from "react";
import { useGameStore, DrawEvent } from "@/store/gameStore";
import { getSocket } from "@/lib/socket";

interface Props {
  isDrawer: boolean;
  colorRef?: MutableRefObject<string>;
  sizeRef?: MutableRefObject<number>;
  toolRef?: MutableRefObject<"pen" | "eraser" | "fill">;
  /** Exposed so Toolbar can clear the canvas directly */
  canvasElRef?: MutableRefObject<HTMLCanvasElement | null>;
}

export default function DrawingCanvas({
  isDrawer,
  colorRef,
  sizeRef,
  toolRef,
  canvasElRef,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef    = useRef<CanvasRenderingContext2D | null>(null);
  const isDrawingRef = useRef(false);
  const lastEvtRef   = useRef<DrawEvent | null>(null);

  const setDrawHistory = useGameStore((s) => s.setDrawHistory);
  const drawHistory    = useGameStore((s) => s.drawHistory);
  const socket = getSocket();

  // ── Expose canvas element via canvasElRef ────────
  useEffect(() => {
    if (canvasElRef) canvasElRef.current = canvasRef.current;
  }, [canvasElRef]);

  // ── Init & resize observer ───────────────────────
  useEffect(() => {
    const canvas = canvasRef.current!;
    const parent = canvas.parentElement!;

    function init() {
      const { width, height } = parent.getBoundingClientRect();
      // Capture existing pixels before resize
      const ctx = canvas.getContext("2d")!;
      const snapshot = ctx.getImageData(0, 0, canvas.width || 1, canvas.height || 1);
      canvas.width  = width  || 800;
      canvas.height = height || 600;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Only restore if we had real content (not blank 1×1)
      if (snapshot.width > 1) ctx.putImageData(snapshot, 0, 0);
      ctx.lineCap  = "round";
      ctx.lineJoin = "round";
      ctxRef.current = ctx;
    }

    init();
    const ro = new ResizeObserver(init);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  // ── Replay draw history for late joiners ─────────
  useEffect(() => {
    const ctx    = ctxRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas || !drawHistory.length) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let prev: DrawEvent | null = null;
    for (const evt of drawHistory) {
      applyEvent(ctx, canvas, evt, prev);
      prev = evt;
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Remote canvas events ─────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    let prevRemote: DrawEvent | null = null;

    const onDraw = (data: DrawEvent) => {
      if (!ctxRef.current || !canvas) return;
      applyEvent(ctxRef.current, canvas, data, prevRemote);
      prevRemote = data;
    };

    const onClear = () => {
      const ctx = ctxRef.current;
      if (!ctx || !canvas) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      setDrawHistory([]);
      prevRemote = null;
    };

    const onFill = (data: { fillColor: string }) => {
      const ctx = ctxRef.current;
      if (!ctx || !canvas) return;
      ctx.fillStyle = data.fillColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    socket.on("drawing_data", onDraw);
    socket.on("canvas_cleared", onClear);
    socket.on("canvas_filled", onFill);
    return () => {
      socket.off("drawing_data", onDraw);
      socket.off("canvas_cleared", onClear);
      socket.off("canvas_filled", onFill);
    };
  }, [socket, setDrawHistory]);

  // ── Draw event applier ───────────────────────────
  function applyEvent(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    evt: DrawEvent,
    prev: DrawEvent | null,
  ) {
    if (evt.type === "fill") {
      ctx.fillStyle = evt.fillColor || "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }
    if (evt.type === "clear") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const x = (evt.x ?? 0) * canvas.width;
    const y = (evt.y ?? 0) * canvas.height;

    if (evt.type === "start") {
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, (evt.size ?? 3) / 2), 0, Math.PI * 2);
      ctx.fillStyle = evt.color ?? "#111111";
      ctx.fill();
      return;
    }

    if (
      evt.type === "move" &&
      prev &&
      (prev.type === "move" || prev.type === "start")
    ) {
      const px = (prev.x ?? 0) * canvas.width;
      const py = (prev.y ?? 0) * canvas.height;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.strokeStyle = evt.color ?? "#111111";
      ctx.lineWidth   = evt.size  ?? 5;
      ctx.lineCap     = "round";
      ctx.lineJoin    = "round";
      ctx.stroke();
    }
  }

  // ── Helpers ──────────────────────────────────────
  function getNorm(e: React.PointerEvent) {
    const r = canvasRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top)  / r.height,
    };
  }

  function getProps() {
    const tool    = toolRef?.current ?? "pen";
    const isErase = tool === "eraser";
    return {
      color: isErase ? "#ffffff" : (colorRef?.current ?? "#111111"),
      size:  isErase ? (sizeRef?.current ?? 5) * 3 : (sizeRef?.current ?? 5),
      tool,
    };
  }

  // ── Pointer handlers ─────────────────────────────
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (!isDrawer) return;
    e.preventDefault();
    canvasRef.current!.setPointerCapture(e.pointerId);
    const pos = getNorm(e);
    const { color, size, tool } = getProps();

    if (tool === "fill") {
      // Fill entire canvas with active color
      const ctx = ctxRef.current!;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
      socket.emit("fill_canvas", { fillColor: color });
      return;
    }

    isDrawingRef.current = true;
    const evt: DrawEvent = { type: "start", ...pos, color, size };
    applyEvent(ctxRef.current!, canvasRef.current!, evt, null);
    lastEvtRef.current = evt;
    socket.emit("draw", evt);
  }, [isDrawer]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDrawer || !isDrawingRef.current) return;
    e.preventDefault();
    const pos = getNorm(e);
    const { color, size } = getProps();
    const evt: DrawEvent = { type: "move", ...pos, color, size };
    applyEvent(ctxRef.current!, canvasRef.current!, evt, lastEvtRef.current);
    lastEvtRef.current = evt;
    socket.emit("draw", evt);
  }, [isDrawer]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerUp = useCallback(() => {
    isDrawingRef.current = false;
    lastEvtRef.current   = null;
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        display:     "block",
        width:       "100%",
        height:      "100%",
        touchAction: "none",
        cursor:      isDrawer ? "crosshair" : "default",
        userSelect:  "none",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
}
