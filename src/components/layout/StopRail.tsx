import { FOCUS_RING } from "@/components/player/controls";

interface Props {
  label: string;
  names: string[];
  index: number;
  onPick: (index: number) => void;
  /** How it is placed: absolute or fixed */
  className: string;
}

/** Where you are between the stops of useStops, at the right edge of the screen. */
export default function StopRail({ label, names, index, onPick, className }: Props) {
  return (
    <nav aria-label={label} className={`top-1/2 right-1 z-10 flex -translate-y-1/2 flex-col md:right-6 ${className}`}>
      {names.map((name, i) => (
        <button
          key={name}
          type="button"
          aria-label={name}
          aria-current={i === index}
          onClick={() => onPick(i)}
          className={`group flex w-11 items-center justify-end pr-3 ${names.length > 6 ? "h-8 short:h-6" : "h-11 short:h-9"} ${FOCUS_RING}`}
        >
          <span
            className={`h-0.5 transition-all duration-500 ${
              i === index ? "w-6 bg-(--mood)" : "w-3 bg-white/50 group-hover:w-5 group-hover:bg-white"
            }`}
          />
        </button>
      ))}
    </nav>
  );
}
