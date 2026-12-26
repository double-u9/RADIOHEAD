"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { audioEngine } from "@/lib/audio-engine";

const POINTS = 96;
/** The ring starts just outside the button. The canvas is twice as wide as the button. */
const RADIUS = 0.29;

/** The sound bent into a ring around the play button. It hides behind the button when paused. */
export default function PulseRing({ isPlaying }: { isPlaying: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const size = useRef(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || reducedMotion) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = canvas.clientWidth;
    canvas.width = canvas.height = Math.round(width * dpr);
    let samples: Uint8Array<ArrayBuffer> | null = null;
    let frame = 0;

    const draw = () => {
      const { analyser } = audioEngine;
      if (analyser && isPlaying) {
        if (samples?.length !== analyser.fftSize) samples = new Uint8Array(analyser.fftSize);
        analyser.getByteTimeDomainData(samples);
      }
      size.current += ((isPlaying ? 1 : 0) - size.current) * 0.12;
      ctx.setTransform(dpr, 0, 0, dpr, (width * dpr) / 2, (width * dpr) / 2);
      ctx.clearRect(-width / 2, -width / 2, width, width);
      ctx.strokeStyle = getComputedStyle(canvas).color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < POINTS; i++) {
        const share = i / POINTS;
        // Read there and back, so that the two ends of the ring meet
        const at = 1 - Math.abs(share * 2 - 1);
        const sample = samples ? samples[Math.floor(at * (samples.length - 1) * 0.5)] / 128 - 1 : 0;
        const radius = width * (RADIUS * (0.8 + 0.2 * size.current) + Math.tanh(sample * 2) * 0.17 * size.current);
        const angle = (share - 0.25) * Math.PI * 2;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
      ctx.stroke();
      if (isPlaying || size.current > 0.01) frame = requestAnimationFrame(draw);
      else ctx.clearRect(-width / 2, -width / 2, width, width);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, reducedMotion]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[200%] max-w-none -translate-1/2 text-(--mood)"
    />
  );
}
