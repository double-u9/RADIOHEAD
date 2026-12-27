import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { audioEngine, type EngineHandlers } from "@/lib/audio-engine";
import { usePhoneStore } from "@/store/phone-store";
import { usePlayerStore } from "@/store/player-store";
import type { Album, Track } from "@/types";

const makeAlbum = (id: string, size: number): Album => ({
  id,
  title: id,
  year: 2000,
  folderName: id,
  trackCount: size,
  coverPath: "",
  accentColor: "",
  accentColorRGB: "0, 0, 0",
  description: "",
  producer: "",
  label: "",
  recordedAt: "",
  tracks: Array.from({ length: size }, (_, i) => ({
    number: i + 1,
    title: `${id} ${i + 1}`,
    fileName: `${i + 1}.flac`,
    duration: "1:40",
    durationSeconds: 100,
  })) as Track[],
});
const album = makeAlbum("album", 6);
const other = makeAlbum("other", 2);

// The store talks to an engine that makes no sound and writes down what it is asked for
let engine: EngineHandlers;
let loaded: string[] = [];
const storage = new Map<string, string>();
Object.assign(globalThis, {
  window: new EventTarget(),
  localStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) },
});
audioEngine.init = (handlers) => void (engine = handlers);
audioEngine.load = (url) => void loaded.push(url);
usePlayerStore.getState().init();

const player = () => usePlayerStore.getState();
const titles = () => player().queue.map((item) => item.track.number);
const playing = () => player().currentTrack?.number;

beforeEach(() => {
  loaded = [];
  usePlayerStore.setState({ ...usePlayerStore.getInitialState() });
});

test("playing a song queues its album from there", () => {
  player().playTrack(album, album.tracks[2]);
  assert.deepEqual(titles(), [1, 2, 3, 4, 5, 6]);
  assert.equal(playing(), 3);
  assert.equal(player().isPlaying, true);
  assert.deepEqual(loaded, ["/api/music/album/3.flac"]);
});

test("next, previous and the end of the queue for each repeat mode", () => {
  player().playAlbum(album, 4);
  player().next();
  assert.equal(playing(), 6);
  player().next();
  assert.equal(playing(), 1, "repeat all starts over");
  player().previous();
  assert.equal(playing(), 1, "nothing before the first song");

  usePlayerStore.setState({ repeatMode: "off" });
  player().playAlbum(album, 5);
  player().next();
  assert.equal(playing(), 6);
  assert.equal(player().isPlaying, false, "repeat off stops");

  player().playAlbum(album, 3);
  usePlayerStore.setState({ progress: 10 });
  player().previous();
  assert.equal(playing(), 4, "ten seconds in, previous restarts the song");
  assert.equal(player().progress, 0);
});

test("the engine is told what follows by itself", () => {
  player().playAlbum(album, 5);
  assert.equal(engine.getNextUrl(), "/api/music/album/1.flac");
  player().toggleRepeat();
  assert.equal(player().repeatMode, "one");
  assert.equal(engine.getNextUrl(), "/api/music/album/6.flac");
  player().toggleRepeat();
  assert.equal(engine.getNextUrl(), null);
  player().toggleRepeat();
  player().setSleep("track");
  assert.equal(engine.getNextUrl(), null, "sleeping at the end of the song");
  player().setSleep(null);
  engine.onAdvance();
  assert.equal(playing(), 1);
});

test("shuffle keeps the current song and every other one, and can be undone", () => {
  player().playAlbum(album, 3);
  player().toggleShuffle();
  assert.equal(playing(), 4);
  assert.equal(player().queueIndex, 0);
  assert.equal(titles()[0], 4);
  assert.deepEqual([...titles()].sort(), [1, 2, 3, 4, 5, 6]);
  player().toggleShuffle();
  assert.deepEqual(titles(), [1, 2, 3, 4, 5, 6]);
  assert.equal(player().queueIndex, 3);
});

test("changing the queue does not change the song", () => {
  player().playAlbum(album, 2);
  player().addToQueue(other, other.tracks[1]);
  assert.equal(player().queue.at(-1)!.album.id, "other");
  assert.equal(new Set(player().queue.map((item) => item.uid)).size, 7);

  player().removeFromQueue(player().queue[0].uid);
  assert.equal(player().queue[player().queueIndex].track.number, 3);
  player().removeFromQueue(player().queue[player().queueIndex].uid);
  assert.equal(player().queue.length, 6, "the current song stays");
  player().reorderQueue([...player().queue].reverse());
  assert.equal(player().queue[player().queueIndex].track.number, 3);
});

test("favourites are added, played and removed", () => {
  player().toggleFavourite(album, album.tracks[0]);
  player().toggleFavourite(other, other.tracks[1]);
  player().playFavourite(1);
  assert.equal(player().currentAlbum?.id, "album");
  assert.equal(player().queue.length, 2);
  player().toggleFavourite(album, album.tracks[0]);
  assert.deepEqual(player().favourites.map((f) => f.album.id), ["other"]);
});

test("a song that failed is loaded again on play", () => {
  player().playAlbum(album);
  engine.onError();
  assert.equal(player().hasError, true);
  player().resume();
  assert.equal(player().hasError, false);
  assert.equal(loaded.length, 2);
});

test("the player is saved with each album stored once", async () => {
  const { loadPlayer } = await import("@/lib/player-storage");
  player().playAlbum(album, 1);
  player().addToQueue(other, other.tracks[0]);
  const raw = JSON.parse(storage.get("radiohead-player")!);
  assert.deepEqual(Object.keys(raw.albums), ["album", "other"]);
  const saved = loadPlayer()!;
  assert.equal(saved.queue.length, 7);
  assert.equal(saved.queue[saved.queueIndex].track.number, 2);
});

test("without a computer, only what is on the phone plays", () => {
  const { playTrack, playAlbum } = usePlayerStore.getState();
  playTrack(other, other.tracks[0]);
  usePhoneStore.setState({
    isAlone: true,
    own: { version: 1, matched: 1, files: 1, songs: [`/api/music/album/${album.tracks[3].fileName}`] },
  });
  try {
    playTrack(album, album.tracks[1]);
    assert.equal(usePlayerStore.getState().currentAlbum?.id, "other");
    assert.equal(usePhoneStore.getState().missing?.track, album.tracks[1]);
    playAlbum(album);
    assert.equal(usePlayerStore.getState().currentTrack, album.tracks[3]);
  } finally {
    usePhoneStore.setState({ isAlone: false, missing: null });
  }
});

test("songs of different albums play in the order they are given, and can be lined up again", () => {
  const songs = [
    { album, track: album.tracks[4] },
    { album: other, track: other.tracks[0] },
    { album, track: album.tracks[1] },
  ];
  usePlayerStore.setState({ shuffle: true });
  player().playInOrder(songs, 1);
  assert.deepEqual(titles(), [5, 1, 2]);
  assert.equal(player().currentAlbum?.id, "other");

  const count = loaded.length;
  player().lineUp([songs[1], songs[0]]);
  assert.deepEqual(titles(), [1, 5]);
  assert.equal(player().queueIndex, 0);
  player().lineUp([songs[0]]);
  assert.deepEqual(titles(), [1, 5], "the song that plays is never dropped");
  assert.equal(loaded.length, count, "the music does not start again");
});
