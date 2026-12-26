"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";
import TunedText from "@/components/text/TunedText";
import { audioEngine } from "@/lib/audio-engine";
import { anotherSong, makeGame, makeRound, MOST_POINTS, pointsAt, soundAt, worldAt, type Round, type Song } from "@/lib/guess";
import { getAlbumWorld, trackKey } from "@/lib/player-media";
import { tick } from "@/lib/tick";
import { canPlay, playable } from "@/store/phone-store";
import { usePlayerStore } from "@/store/player-store";
import { useWorldStore } from "@/store/world-store";

const LOOK_MS = 100;
/** A page in the background looks once a second */
const LONGEST_STEP = 1.5;
const BEST_KEY = "radiohead-signal-best";
const LIGHT = 0.85;

const same = (a: Song, b: Song) => trackKey(a.album, a.track) === trackKey(b.album, b.track);

function loadBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(points: number) {
  try {
    localStorage.setItem(BEST_KEY, String(points));
  } catch {
    // Private mode: the game works, it just will not remember
  }
}

const PRIMARY = `flex h-12 w-fit items-center gap-2.5 rounded-full bg-white px-5 text-sm font-semibold text-black transition-colors hover:bg-white/85 ${FOCUS_RING}`;
const SECOND = `flex h-12 w-fit items-center rounded-full px-4 text-sm font-semibold text-white underline decoration-white/40 underline-offset-8 hover:decoration-white ${FOCUS_RING}`;

/** A song comes out of the static, and the sooner it is named, the more it is worth. */
export default function SignalGame() {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Song | null>(null);
  /** Points of every finished round */
  const [won, setWon] = useState<number[]>([]);
  const [best, setBest] = useState(0);
  /** No computer to play from, and no song on the phone */
  const [isSilent, setIsSilent] = useState(false);
  const heard = useRef(0);
  const numberRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasError = usePlayerStore((s) => s.hasError);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const round = rounds[index] as Round | undefined;
  const isOver = rounds.length > 0 && index >= rounds.length;
  const isGuessing = !!round && !picked;
  const total = won.reduce((sum, points) => sum + points, 0);

  // Before and after a game there is only static. Nothing may stay buried in it on the way out.
  useEffect(() => {
    useWorldStore.getState().show("signal", { signal: 0.35, light: LIGHT, aside: true });
    return () => {
      useWorldStore.setState({ guessing: false });
      audioEngine.setReception(1);
    };
  }, []);

  // The player knows the name of the song, so it waits outside
  useEffect(() => useWorldStore.setState({ guessing: isGuessing }), [isGuessing]);

  useEffect(() => {
    if (!round || picked) return;
    let last = audioEngine.currentTime;
    const timer = setInterval(() => {
      // Only music that was heard counts, not the time it takes to load or a jump
      const step = audioEngine.currentTime - last;
      last += step;
      if (step > 0 && step < LONGEST_STEP) heard.current += step;
      const points = pointsAt(heard.current);
      audioEngine.setReception(soundAt(heard.current));
      useWorldStore.getState().setSignal(worldAt(heard.current));
      if (numberRef.current) numberRef.current.textContent = String(points);
      if (barRef.current) barRef.current.style.transform = `scaleX(${points / MOST_POINTS})`;
    }, LOOK_MS);
    return () => clearInterval(timer);
  }, [round, picked]);

  const tuneTo = useCallback((next: Round) => {
    heard.current = 0;
    // Hidden before the player hears of the song, or its name would be there for a moment
    useWorldStore.setState({ guessing: true });
    audioEngine.setReception(soundAt(0));
    const player = usePlayerStore.getState();
    player.playTrack(next.album, next.track);
    player.seek(next.startAt);
    useWorldStore.getState().show(getAlbumWorld(next.album), { signal: 0, light: LIGHT, aside: true });
  }, []);

  const start = () => {
    const game = makeGame((album) => (canPlay(album) ? playable(album) : []));
    if (!game.length) return setIsSilent(true);
    setIsSilent(false);
    setRounds(game);
    setIndex(0);
    setWon([]);
    setPicked(null);
    setBest(loadBest());
    tuneTo(game[0]);
  };

  const guess = (song: Song) => {
    if (!round || picked) return;
    tick();
    setPicked(song);
    setWon([...won, same(song, round) ? pointsAt(heard.current) : 0]);
    audioEngine.setReception(1);
    useWorldStore.getState().setSignal(1);
  };

  const goOn = () => {
    const next = rounds[index + 1];
    setPicked(null);
    setIndex(index + 1);
    if (next) tuneTo(next);
    else {
      useWorldStore.setState({ light: 0.3 }); // the score is a list to read
      if (total > best) saveBest(total);
    }
  };

  /** The song is not on this computer, so the round gets another one. */
  const replace = () => {
    const next = makeRound(anotherSong(round!));
    setRounds(rounds.map((old, i) => (i === index ? next : old)));
    tuneTo(next);
  };

  // The button that was pressed is gone, so the focus moves on with the page
  const step = isOver ? "over" : `${index}-${!!picked}`;
  const firstStep = useRef(step);
  useEffect(() => {
    if (step === firstStep.current && !rounds.length) return;
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step, rounds.length]);

  const isRight = !!picked && !!round && same(picked, round);
  const heading = "text-[clamp(2.4rem,11vw,6rem)] leading-[0.92] font-black tracking-[-0.05em] text-balance text-white outline-none short:text-4xl";

  return (
    <section className="has-player relative isolate flex min-h-svh flex-col justify-end px-6 pt-24 pb-28 md:px-12 short:pt-16 short:pb-20">
      <div aria-hidden className="fixed inset-x-0 bottom-0 -z-10 h-3/4 bg-gradient-to-t from-black via-black/75 to-transparent" />

      {!rounds.length && (
        <>
          <h1 ref={headingRef} className={heading}>
            <TunedText text="Name the song" />
          </h1>
          <p className="mt-5 max-w-[42ch] text-base leading-relaxed text-white/85 md:text-lg short:mt-3">
            Five songs come out of the static. Name each one before the station is clear. The sooner you know it, the more it is
            worth.
          </p>
          <button type="button" onClick={start} className={`${PRIMARY} mt-7 short:mt-4`}>
            Start listening
            <ArrowRight aria-hidden size={17} strokeWidth={2.5} />
          </button>
          {isSilent && (
            <p role="alert" className="mt-4 max-w-[42ch] text-base text-white/85">
              No song can be played right now. Turn the computer on, or save an album on the phone first.
            </p>
          )}
        </>
      )}

      {isGuessing && (
        <>
          <div className="flex items-end justify-between gap-6">
            <h1 ref={headingRef} tabIndex={-1} className="text-xl font-bold tracking-[-0.02em] text-white outline-none md:text-2xl">
              Song {index + 1} of {rounds.length}
            </h1>
            <p className="text-[clamp(4.5rem,23vw,10rem)] leading-[0.8] font-black tracking-[-0.06em] text-white tabular-nums short:text-5xl">
              <span ref={numberRef}>{MOST_POINTS}</span>
              <span className="sr-only"> points left</span>
            </p>
          </div>
          <div aria-hidden className="mt-5 h-0.5 bg-white/20 short:mt-3">
            <span ref={barRef} className="block h-full origin-left bg-white transition-transform duration-100 ease-linear" />
          </div>
          {/* A phone call or a headset can stop the song, and the player is not here to go on */}
          {!isPlaying && !hasError && (
            <button type="button" onClick={() => usePlayerStore.getState().resume()} className={`${PRIMARY} mt-5 short:mt-3`}>
              Go on listening
            </button>
          )}
          {hasError ? (
            <div role="alert" className="mt-6">
              <p className="max-w-[42ch] text-base leading-relaxed text-white/85">This station does not answer. Its song could not be played here.</p>
              <button type="button" onClick={replace} className={`${PRIMARY} mt-5`}>
                Try another song
              </button>
            </div>
          ) : (
            <ul className="mt-6 grid gap-2.5 md:grid-cols-2 short:mt-3 short:grid-cols-2 short:gap-2">
              {round.choices.map((song) => (
                <li key={trackKey(song.album, song.track)}>
                  <button
                    type="button"
                    onClick={() => guess(song)}
                    className={`flex min-h-14 w-full items-center rounded-2xl bg-white/12 px-5 py-3 text-left text-lg leading-tight font-bold tracking-[-0.02em] text-white transition-colors hover:bg-white/22 active:bg-white active:text-black short:min-h-11 short:py-2 short:text-base ${FOCUS_RING}`}
                  >
                    {song.track.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {picked && round && (
        <>
          <p className="flex items-center gap-2 text-lg font-bold text-white">
            {isRight ? <Check aria-hidden size={22} strokeWidth={3} /> : <X aria-hidden size={22} strokeWidth={3} />}
            {isRight ? `${won[index]} points` : `Not ${picked.track.title}`}
          </p>
          <h1 ref={headingRef} tabIndex={-1} className={`${heading} mt-3`}>
            <TunedText text={round.track.title} />
          </h1>
          <Link href={`/albums/${round.album.id}`} className={`${SECOND} -ml-4 mt-3`}>
            {round.album.title}, {round.album.year}
          </Link>
          <button type="button" onClick={goOn} className={`${PRIMARY} mt-4 short:mt-2`}>
            {index + 1 < rounds.length ? "Next song" : "See the score"}
            <ArrowRight aria-hidden size={17} strokeWidth={2.5} />
          </button>
        </>
      )}

      {isOver && (
        <>
          <h1 ref={headingRef} tabIndex={-1} className={heading}>
            {total}{" "}
            <span className="ml-1 text-base font-medium tracking-normal text-white/75">of {rounds.length * MOST_POINTS} points</span>
          </h1>
          <p className="mt-3 text-base text-white/85">
            {total > best ? (best ? `Your best so far. It was ${best} before.` : "Your first score to beat.") : best ? `Your best is ${best}.` : "The static won this time."}
          </p>
          <ol className="mt-6 max-w-xl short:mt-3">
            {rounds.map((song, i) => (
              <li key={trackKey(song.album, song.track)} className="border-t border-white/20">
                <button
                  type="button"
                  aria-label={`Play ${song.track.title}`}
                  onClick={() => usePlayerStore.getState().playTrack(song.album, song.track)}
                  className={`flex min-h-14 w-full items-center gap-4 py-2 text-left text-white ${FOCUS_RING}`}
                >
                  <Image src={song.album.coverPath} alt="" width={40} height={40} className="h-10 w-10 object-cover" />
                  <span className="min-w-0 flex-1 truncate text-base font-semibold">{song.track.title}</span>
                  <span className={`text-lg font-black tabular-nums ${won[i] ? "" : "text-white/60"}`}>{won[i]}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3 short:mt-3">
            <button type="button" onClick={start} className={PRIMARY}>
              Play again
            </button>
            <Link href="/#dial" className={SECOND}>
              Back to the dial
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
