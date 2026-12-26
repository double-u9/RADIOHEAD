"use client";

import { useEffect, useRef } from "react";
import { audioEngine } from "@/lib/audio-engine";
import { liveCanvas } from "@/lib/live-canvas";

const STEPS = 120;

/** The sound that is playing right now, as the line under its song, in the colour of the album. */
export default function LiveWave({ isPlaying }: { isPlaying: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const live = liveCanvas(ref.current, (ctx, { width, height, color }) => {
      const samples = isPlaying ? audioEngine.readWave() : null;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const share = i / STEPS;
        const sample = samples ? samples[Math.floor(share * (samples.length - 1) * 0.6)] / 128 - 1 : 0;
        ctx.lineTo(share * width, height / 2 + sample * Math.sin(share * Math.PI) * height * 0.95);
      }
      ctx.stroke();
      return isPlaying;
    });
    return live.stop;
  }, [isPlaying]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-7 h-14 w-full text-(--mood)" />;
}
