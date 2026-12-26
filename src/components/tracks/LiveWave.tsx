"use client";

import { useEffect, useRef } from "react";
import { audioEngine } from "@/lib/audio-engine";

/** The sound that is playing right now, as the line under its song, in the colour of the album. */
export default function LiveWave({ isPlaying }: { isPlaying: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frame = 0;
    let isVisible = true;
    let samples: Uint8Array<ArrayBuffer> | null = null;
    const observer = new IntersectionObserver(([entry]) => (isVisible = entry.isIntersecting));
    observer.observe(canvas);
    const draw = () => {
      frame = isPlaying ? requestAnimationFrame(draw) : 0;
      if (!isVisible) return;
      const { clientWidth: width, clientHeight: height } = canvas;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(width * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = getComputedStyle(canvas).color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const { analyser } = audioEngine;
      if (analyser && isPlaying) {
        if (samples?.length !== analyser.fftSize) samples = new Uint8Array(analyser.fftSize);
        analyser.getByteTimeDomainData(samples);
      }
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const share = i / steps;
        const sample = samples ? samples[Math.floor(share * (samples.length - 1) * 0.6)] / 128 - 1 : 0;
        ctx.lineTo(share * width, height / 2 + sample * Math.sin(share * Math.PI) * height * 0.95);
      }
      ctx.stroke();
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [isPlaying]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-7 h-14 w-full text-(--mood)" />;
}
