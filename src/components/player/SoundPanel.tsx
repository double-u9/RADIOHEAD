"use client";

import { usePlayerStore, type SleepOption } from "@/store/player-store";
import { FOCUS_RING, VolumeControl } from "./controls";
import EqualizerPanel from "./EqualizerPanel";

const CROSSFADES = [
  { value: 0, label: "Gapless" },
  { value: 3, label: "3 s" },
  { value: 6, label: "6 s" },
  { value: 12, label: "12 s" },
];

const SLEEP_OPTIONS: { value: SleepOption; label: string }[] = [
  { value: null, label: "Off" },
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 hour" },
  { value: "track", label: "End of track" },
];

function Choice<T>({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={title} className="flex flex-col gap-1.5">
      <p className="text-lg font-bold tracking-tight text-white">{title}</p>
      <div className="flex flex-wrap gap-x-4">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={`h-10 text-sm underline-offset-8 transition-colors ${FOCUS_RING} ${
              option.value === value ? "text-(--mood) underline" : "text-white/55 hover:text-white"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SoundPanel() {
  const crossfade = usePlayerStore((s) => s.crossfade);
  const setCrossfade = usePlayerStore((s) => s.setCrossfade);
  const sleep = usePlayerStore((s) => s.sleep);
  const setSleep = usePlayerStore((s) => s.setSleep);

  return (
    <div className="scrollbar-hide flex h-full flex-col gap-8 overflow-y-auto overscroll-contain px-2 pb-6">
      <div className="min-h-[340px] flex-1 short:min-h-[220px]">
        <EqualizerPanel />
      </div>
      <VolumeControl className="wide:hidden" />
      <div className="flex flex-wrap gap-x-14 gap-y-6">
        <Choice title="Between tracks" options={CROSSFADES} value={crossfade} onChange={setCrossfade} />
        <Choice title="Sleep timer" options={SLEEP_OPTIONS} value={sleep} onChange={setSleep} />
      </div>
    </div>
  );
}
