export interface LyricLine {
  /** Seconds from the start of the track. Null when the lyrics are not timed. */
  time: number | null;
  text: string;
}

export interface Lyrics {
  synced: boolean;
  lines: LyricLine[];
}

/** Lines light up slightly early, so their letters have come in when they are sung. */
export const LYRIC_LEAD = 0.45;

const TIMESTAMP = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

/** Lines that share one timestamp are spread evenly until the next one. */
function spreadClumpedLines(lines: { time: number; text: string }[]) {
  for (let i = 0; i < lines.length; ) {
    const start = lines[i].time;
    let end = i;
    while (end < lines.length && lines[end].time === start) end++;
    const count = end - i;
    const nextTime = lines[end]?.time ?? start + 2;
    for (let k = 0; k < count; k++) {
      lines[i + k].time = start + (k * (nextTime - start)) / count;
    }
    i = end;
  }
}

export function parseLyrics(raw: string | null | undefined): Lyrics | null {
  if (!raw?.trim()) return null;
  const timed: { time: number; text: string }[] = [];
  const plain: LyricLine[] = [];

  for (const line of raw.split("\n")) {
    const text = line.replace(TIMESTAMP, "").trim();
    // Skip LRC headers such as [ar:Radiohead]
    if (/^\[[a-z]+:.*\]$/i.test(text)) continue;
    plain.push({ time: null, text });
    for (const [, minutes, seconds, fraction = "0"] of line.matchAll(TIMESTAMP)) {
      timed.push({ time: Number(minutes) * 60 + Number(seconds) + Number(`0.${fraction}`), text });
    }
  }

  if (timed.length) {
    timed.sort((a, b) => a.time - b.time);
    spreadClumpedLines(timed);
    return { synced: true, lines: timed };
  }
  return plain.some((l) => l.text) ? { synced: false, lines: plain } : null;
}

/**
 * Index of the line being sung at `time`, or -1 before the first one. With a `lead`, a line
 * counts from that much earlier, but it never takes more than half of the line before it.
 */
export function activeLineIndex(lyrics: Lyrics, time: number, lead = 0): number {
  if (!lyrics.synced) return -1;
  let active = -1;
  let previous = -Infinity;
  for (let i = 0; i < lyrics.lines.length; i++) {
    const start = lyrics.lines[i].time ?? Infinity;
    if (start - Math.min(lead, (start - previous) / 2) > time) break;
    active = i;
    previous = start;
  }
  return active;
}
