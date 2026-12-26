import assert from "node:assert/strict";
import test from "node:test";
import { albums } from "@/data/albums";
import { MINI_DISCS } from "@/data/collections";
import { matchSongs, type SongFile } from "@/lib/match-songs";
import type { Album, Track } from "@/types";

const seconds = (album: string, title: string) =>
  albums.find(({ id }) => id === album)!.tracks.find((track) => track.title === title)!.durationSeconds;
const matched = (file: Partial<SongFile>, among: Album[] = albums) =>
  matchSongs(among, [{ id: "file", name: "", ...file }]).map(({ album, track }) => `${album.id}: ${track.title}`);

test("every album of the site is found again from its own file names", () => {
  const files = albums.flatMap((album) =>
    album.tracks.map((track) => ({
      id: `${album.id}/${track.fileName}`,
      name: track.fileName,
      folder: album.folderName,
      duration: track.durationSeconds,
    }))
  );
  const wrong = matchSongs(albums, files).filter(({ album, track, file }) => file.id !== `${album.id}/${track.fileName}`);
  assert.deepEqual(wrong.map(({ track, file }) => `${track.title} is not ${file.id}`), []);
  assert.equal(matchSongs(albums, files).length, files.length);
});

test("a file name is enough, however it is written", () => {
  for (const name of ["Creep.mp3", "02 Creep.mp3", "Radiohead - Creep.mp3", "Radiohead - Pablo Honey - 02 - Creep.m4a", "02. creep (Official Video).opus", "Radiohead_-_Creep.mp3"]) {
    assert.deepEqual(matched({ name }), ["pablo-honey: Creep"], name);
  }
  assert.deepEqual(matched({ name: "15 Step.mp3" }), ["in-rainbows: 15 Step"]);
  assert.deepEqual(matched({ name: "01 - 2 + 2 = 5 (The Lukewarm.).mp3" }), ["hail-to-the-thief: 2 + 2 = 5"]);
  assert.deepEqual(matched({ name: "[Nice Dream].mp3" }), ["the-bends: (Nice Dream)"]);
});

test("tags say more than a file name", () => {
  const title = "Weird Fishes / Arpeggi (Remastered 2016)";
  assert.deepEqual(matched({ name: "track07.mp3", title, artist: "Radiohead" }), ["in-rainbows: Weird Fishes/Arpeggi"]);
});

test("a typing mistake needs the right length", () => {
  const duration = seconds("amnesiac", "Packt Like Sardines in a Crushd Tin Box");
  const name = "Packt Like Sardines in a Crushed Tin Box.mp3";
  assert.deepEqual(matched({ name, duration }), ["amnesiac: Packt Like Sardines in a Crushd Tin Box"]);
  assert.deepEqual(matched({ name, duration: duration + 12 }), []);
});

test("another recording, or another band, is not the song", () => {
  assert.deepEqual(matched({ name: "Creep (Acoustic).mp3" }), []);
  assert.deepEqual(matched({ name: "Creep (Live).mp3" }), []);
  assert.deepEqual(matched({ name: "05 Creep.mp3", album: "Live at the Astoria" }), []);
  assert.deepEqual(matched({ name: "Creep.mp3", artist: "Stone Temple Pilots" }), []);
  assert.deepEqual(matched({ name: "Creep.mp3", duration: seconds("pablo-honey", "Creep") + 60 }), []);
  assert.deepEqual(matched({ name: "MK 2.mp3" }), ["in-rainbows: MK 2"]);
  assert.deepEqual(matched({ name: "Pyramid Song (live).flac" }), ["amnesiac: Pyramid Song (live)"]);
});

test("the album decides between two files of a song", () => {
  const files = [
    { id: "best-of", name: "Lucky.mp3", album: "The Best Of" },
    { id: "album", name: "Lucky.mp3", album: "OK Computer" },
  ];
  assert.deepEqual(matchSongs(albums, files).map(({ file }) => file.id), ["album"]);
});

test("a mini disc is known by its number", () => {
  const track = { number: 1, title: "MD111", fileName: "x.mp3", duration: "", durationSeconds: 0 } as Track;
  const disc: Album = { ...MINI_DISCS, tracks: [track], trackCount: 1 };
  assert.deepEqual(matched({ name: "Radiohead - MINIDISCS - 01 MD111.mp3" }, [disc]), ["minidiscs: MD111"]);
  assert.deepEqual(matched({ name: "MD112.mp3" }, [disc]), []);
});
