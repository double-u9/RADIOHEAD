"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowDownToLine, FolderOpen, X } from "lucide-react";
import { FOCUS_RING, IconButton } from "@/components/player/controls";
import PageHero from "@/components/tracks/PageHero";
import {
  APP_PATH,
  APP_VERSION,
  OWN_FILES_VERSION,
  chooseFiles,
  forgetFiles,
  formatBytes,
  refreshPhone,
  removeSongs,
  retrySongs,
  useInApp,
  usePhoneStore,
  type SavedSong,
} from "@/store/phone-store";
import { usePageWorld } from "@/store/world-store";

const PRIMARY = `flex h-12 w-fit shrink-0 items-center gap-2.5 rounded-full bg-white px-6 text-sm font-semibold text-black transition hover:bg-white/85 active:scale-95 ${FOCUS_RING}`;
const QUIET = `flex min-h-11 w-fit items-center text-sm font-semibold text-white hover:text-white/75 ${FOCUS_RING}`;
/** How often the page looks whether the computer is back */
const LOOK_MS = 5000;

const STEPS = [
  ["Download it", "Open the file when it is here. Android asks once whether your browser may install apps."],
  ["Add your own songs", "Choose the folder on your phone that has them, and the app finds the place of each one."],
  ["Or connect your computer", "If it runs this site, turn on Tailscale and type the address its setup shows at the end. The songs stay there."],
];

function GetTheApp() {
  return (
    <>
      <PageHero
        title="On your phone"
        intro="The whole site as an Android app. It plays your own songs, from this phone or from your computer, also with the screen off."
      >
        <a href={APP_PATH} download className={PRIMARY}>
          <ArrowDownToLine size={17} strokeWidth={2.25} /> Download the app
        </a>
      </PageHero>
      <section aria-label="How to install it" className="px-6 pt-6 pb-24 md:px-12">
        <ol>
          {STEPS.map(([title, text]) => (
            <li key={title} className="border-t border-white/15 py-6 last:border-b">
              <p className="text-2xl font-black tracking-[-0.035em] text-white md:text-4xl">{title}</p>
              <p className="mt-2 max-w-[56ch] text-base text-white/80">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function status({ state, problem, size, have }: SavedSong) {
  if (state === "failed") return problem;
  if (state === "saved") return formatBytes(size);
  return have ? `${formatBytes(have)} of ${formatBytes(size)}` : "Waiting";
}

/** Song files of the phone itself, for who has no computer with them or wants them here too. */
function OwnSongs() {
  const { own, reading } = usePhoneStore();
  if ((window.RadioheadApp?.version ?? 0) < OWN_FILES_VERSION) return null;
  const isMatching = own.version !== own.matched;
  const found = own.songs.length;
  return (
    <section aria-label="Your own files" className="px-6 pt-6 pb-12 md:px-12">
      <h2 className="text-3xl leading-none font-black tracking-[-0.045em] text-white md:text-5xl">Your own files</h2>
      <p className="mt-3 max-w-[56ch] text-base text-white/80" role="status">
        {reading
          ? `Reading your files, ${reading.done} of ${reading.of}.`
          : isMatching
            ? "Finding out which song is which."
            : own.files && !found
              ? "None of these files looks like a song on the site. The title has to be in the file's name or its tags."
              : own.files
                ? `${own.files} ${own.files === 1 ? "file" : "files"}, and ${found} ${found === 1 ? "song" : "songs"} on the site play from them.`
                : "Choose the folder with your Radiohead songs, and the app finds the place of each one. The files stay where they are and never leave the phone."}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="button" disabled={!!reading} onClick={() => chooseFiles(true)} className={`${PRIMARY} disabled:opacity-40`}>
          <FolderOpen size={17} strokeWidth={2.25} /> {own.files ? "Add a folder" : "Choose a folder"}
        </button>
        <button type="button" disabled={!!reading} onClick={() => chooseFiles(false)} className={`${QUIET} disabled:opacity-40`}>
          Choose single files
        </button>
        {own.files > 0 && !reading && (
          <button type="button" onClick={forgetFiles} className={QUIET}>
            Forget them
          </button>
        )}
      </div>
    </section>
  );
}

function Saved() {
  const { address, isHere, isReady, free, songs, isAlone, own } = usePhoneStore();
  useEffect(() => {
    void refreshPhone();
    const timer = setInterval(() => document.visibilityState === "visible" && refreshPhone(), LOOK_MS);
    return () => clearInterval(timer);
  }, []);

  const list = Object.values(songs);
  const albums = Map.groupBy(list, (song) => song.href);
  const isWaiting = list.some((song) => song.state === "waiting");
  const saved = list.filter((song) => song.state === "saved").length;
  const bytes = list.reduce((sum, song) => sum + song.have, 0);
  const isOld = (window.RadioheadApp?.version ?? 0) < APP_VERSION;

  return (
    <>
      <PageHero
        title={isAlone ? "Your songs" : "Saved"}
        intro={
          isAlone && !list.length
            ? own.songs.length
              ? "They play right from this phone. Every other song opens where the band has it."
              : "The app has no songs in it. Add your own files, or connect a computer that has them."
            : list.length
            ? `${saved} ${saved === 1 ? "song" : "songs"}, ${formatBytes(bytes)}. ${formatBytes(free)} left on the phone.`
            : "Nothing yet. Every album and every song has a Save button, and what you save plays with your computer off."
        }
      >
        {isOld && !isAlone && address && (
          // From the computer itself, so it opens in the phone's browser, which can install it
          <a href={`${address}${APP_PATH}`} className={PRIMARY}>
            <ArrowDownToLine size={17} strokeWidth={2.25} /> Update the app
          </a>
        )}
      </PageHero>

      <OwnSongs />

      <section aria-label="Your computer" className="flex flex-col gap-1 px-6 pt-6 pb-12 md:px-12">
        <p className="text-lg font-bold text-white" role="status">
          {isAlone ? "No computer is connected" : isHere ? "Your computer is on the air" : "No signal from your computer"}
        </p>
        <p className="text-sm break-all text-white/75">
          {isAlone ? "A computer that runs this site can play its songs here too." : address}
        </p>
        {isHere && !isReady && <p className="text-sm text-white/75">The site itself is still being saved on the phone.</p>}
        {!isHere && !isAlone && isWaiting && <p className="text-sm text-white/75">The songs on their way carry on when it is back.</p>}
        <div className="flex gap-6">
          {!isHere && !isAlone && (
            <button type="button" onClick={retrySongs} className={QUIET}>
              Try now
            </button>
          )}
          {/* A page of the app itself, not of the site */}
          {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
          <button type="button" onClick={() => window.location.assign("/__app/connect")} className={QUIET}>
            {isAlone ? "Connect a computer" : "Change the address"}
          </button>
        </div>
      </section>

      {[...albums].map(([href, tracks]) => (
        <section key={href} aria-label={tracks[0].album} className="px-6 pb-12 md:px-12">
          <div className="flex items-end justify-between gap-6 pb-3">
            <Link href={href} className={`text-3xl leading-none font-black tracking-[-0.045em] text-white md:text-5xl ${FOCUS_RING}`}>
              {tracks[0].album}
            </Link>
            <button type="button" onClick={() => removeSongs(tracks.map((song) => song.path))} className={`${QUIET} shrink-0`}>
              Remove all
            </button>
          </div>
          <ul>
            {tracks.map((song) => (
              <li key={song.path} className="flex min-h-14 items-center gap-3 border-t border-white/15 last:border-b">
                <span className="min-w-0 flex-1 text-base font-semibold text-white">{song.title}</span>
                <span className={`max-w-[45%] text-right text-sm tabular-nums ${song.state === "failed" ? "text-[#ff9d8a]" : "text-white/70"}`}>
                  {status(song)}
                </span>
                <IconButton label={`Remove ${song.title} from the phone`} onClick={() => removeSongs([song.path])}>
                  <X size={18} />
                </IconButton>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

/** In a browser, the way to the app. In the app, what is saved on the phone. */
export default function PhonePage() {
  usePageWorld("static");
  const inApp = useInApp();
  return <div className="has-player">{inApp ? <Saved /> : <GetTheApp />}</div>;
}
