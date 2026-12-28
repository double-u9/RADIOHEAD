# Radiohead Interactive Discography

> A cinematic, fan-made web app for exploring the music and history of Radiohead.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)

![Home page](docs/screenshots/home.jpg)

This is an unofficial fan project. It is not affiliated with or endorsed by Radiohead or their labels. See [Music and copyright](#music-and-copyright).

## Screenshots

| Band members | Studio albums |
|---|---|
| ![Thom Yorke section on the home page](docs/screenshots/band.jpg) | ![Kid A as a range of mountains made of particles](docs/screenshots/albums.jpg) |

| The radio dial | An album's page |
|---|---|
| ![The dial on 107.0 MHz with the world of In Rainbows](docs/screenshots/radio.jpg) | ![The King of Limbs as a tree](docs/screenshots/album.jpg) |

| B-sides with the mini player | MiniDiscs |
|---|---|
| ![B-sides list with a track playing](docs/screenshots/b-sides-player.jpg) | ![MiniDiscs archive page](docs/screenshots/minidiscs.jpg) |

| Full-screen player | Lyrics |
|---|---|
| ![Full-screen player with the glass cover breaking around the pointer](docs/screenshots/player-cover.jpg) | ![Lyrics that follow the song](docs/screenshots/player-lyrics.jpg) |

| Full-screen player and equalizer |
|---|
| ![Full-screen player with the equalizer open](docs/screenshots/player-equalizer.jpg) |

## Features

- **A world for every album:** one cloud of particles lives behind the whole site and flies into a new shape for each album: a flower, a rib cage that breathes, a motorway junction, mountains, a labyrinth, a city, a rainbow, a tree and a moon over water. Its colours come from the album's cover, and it moves with the music.
- **The player in the mood of its album:** the sound bends into a ring around the play button, and when you leave the player alone the line being sung takes the whole screen. On a phone, slide the bar at the bottom sideways to change the song, or up to open the player.
- **The opening screen is a radio:** tap to come in, or slide a thumb across the static, find an album and let go to land in its world.
- **A wall of covers:** slide over the nine covers to light them one by one, each with its world, and let go to open one.
- **A sky of songs:** every song is a star, every album a constellation, and longer songs stand higher. Slide over the sky to read the names, let go to play, and the album that is on moves with its sound.
- **Titles that dance:** the letters of what is playing stand on their line like an equalizer.
- **Stories:** the book next to a song opens its story in front of its world, one thought to a screen. Tap or swipe to go on, and the next song follows.
- **Letters for long lists:** slide along the right edge of the B-sides to fly through them, with the letter as big as the screen.
- **An album under your thumb:** slide along the skyline of its songs to read their names, and let go to play one.
- **The way out is four doors:** at the end of the home page every archive is a word as wide as the screen, with its world behind it.
- **Albums without an end:** scroll past the last line of an album and the next one comes out of the static. Tap, and you are already in its world.
- **One mood at a time:** the world that is on gives the whole interface its colour and its kind of static. The menu shows the world of each place while your thumb slides over it, and the search brings in the world of what it finds.
- **The radio:** every album broadcasts on its year, so *OK Computer* (1997) is on 97.0 MHz. Turn the dial and the world and the music sink into static until the next station comes in. Let it drift, and the needle leaves for another station by itself every 45 seconds.
- **In the hand:** the worlds and the cover lean with the phone. Browsers only allow it on a safe address, so it works in the app and over https.
- **Your tape:** record songs on a tape with two half-hour sides, at `/tape`. Turn a reel with a finger to wind it, swipe the tape to turn it over, and give it to somebody as a link. The link holds the whole tape, so nothing is stored on a server.
- **Name the song:** five songs come out of the static, and the sooner you name one, the more it is worth. The world of its album shows up half way as a hint. It is on the dial, at `/signal`.
- **Worlds that follow the song:** a quiet verse gathers the world and a loud chorus opens it. The flower of *Pablo Honey* closes into a bud, the peaks of *Kid A* freeze and crack, and the tide of *A Moon Shaped Pool* rises to the moon.
- **Search:** finds any song on the site by its title, album or a line of its lyrics, and a timed line starts the song right there. Press `/`, or the button by your thumb on a phone.
- **Disappear completely:** hides the page and leaves only the world and the lyrics. Then the world is an instrument: slide a finger over it and it plays notes in the mood of its album, and the phrase comes back from further and further away while you play the next one. The hand at the top of the full-screen player leads there too. With a song on, the same finger bends the song: sideways goes from deep to high, and up catches the last moment in an echo while the world comes apart. A tap brings the page back.
- **Home page:** an opening screen of static, the band's history, the band members and the radio.
- **The story:** one swipe for each part of the band's history. The particles write its big words, and the words become type with the world they belong to moving through the letters.
- **The band:** one short swipe, wheel push or arrow key brings the next member, who gathers from particles into a figure of light and then into their photo. Hold the picture to turn it back into light. A button opens a performance from the band's or From The Basement's own YouTube channel; nothing loads from YouTube before that.
- **Studio albums:** all nine albums from *Pablo Honey* to *A Moon Shaped Pool*, as worlds, one swipe each, as a wall of covers or as a sky of songs, with descriptions, fun facts and production notes for tracks.
- **B-sides and rarities:** built from the MP3 files in `songs/B-side`, with artwork read from the files and a search.
- **MiniDiscs:** the 18 *OK Computer* era discs.
- **Towering Above the Rest:** a browser for the 24-CD fan compilation, if you have your own copy.
- **Player:** keeps playing while you move between pages, with:
  - a full-screen view where the cover is a sheet of 3D glass: it breaks around the pointer, moves with the beat, and holding it sinks the music under water
  - gapless playback, or a crossfade of 3 to 12 seconds
  - a queue you can reorder, shuffle, repeat, favourites and a sleep timer
  - lyrics that follow the song when an `.lrc` file is available; click a line to jump to it. They wait in pencil, and a pen writes each line while it is sung, in a hand and a colour of its own for every album
  - a 10-band equalizer with presets and a live spectrum
  - keyboard shortcuts and system media controls
  - your queue, position and settings kept in the browser between visits
- **Android app:** the same site as an app. It plays with the screen off, and saves songs and whole albums for when the computer is off. See [Android app](#android-app).
- **Look and feel:** dark theme, custom cursor, film grain and Framer Motion animations. Slow devices get fewer particles, and people who prefer less motion get still pictures.

### Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Play or pause |
| `←` / `→` | Back or forward 10 seconds |
| `↑` / `↓` | Volume |
| `M` | Mute |
| `N` / `P` | Next or previous track |
| `L` / `Q` / `E` | Lyrics, queue, or sound and equalizer |
| `S` / `R` | Shuffle, repeat |
| `F` | Add to favourites |
| Hold `D` | Sink the music under water |
| `H` | Hide everything but the world |
| `/` | Search every song |
| `?` | Show all shortcuts |
| `Esc` | Close the full-screen player |

## Getting started

### Requirements

- Node.js 20.9 or newer, and npm
- Internet access for `npm run build`, which downloads a font from Google Fonts

### Install and run

The repository comes without music. `--depth 1` leaves out its large history:

```bash
git clone --depth 1 https://github.com/double-u9/radiohead.git
cd radiohead
npm install
npm run dev
```

Open http://localhost:3000. The pages, artwork and album notes work without any album audio. A track plays only if its audio file is present.

For a production build:

```bash
npm run build
npm run start
```

### Add your own music

Use copies that you own, such as files you bought or ripped from your own CDs. This project does not provide them.

Keep them in a folder outside the project, laid out like `songs/`, and put its path in `.env.local` as [`SONGS_PATH`](#configuration). They also work inside `songs/`, where Git ignores them.

| Collection | Folder | Format | How files are found |
|---|---|---|---|
| Studio albums | `songs/MAIN ALBUMS/<album folder>/` | FLAC | Folder and file names must match `folderName` and `fileName` in `src/data/albums.ts` |
| Studio album lyrics | Next to each FLAC file | `.lrc` | Same name as the FLAC file. A file in `lyrics/`, which comes with the site, goes first |
| B-sides | `songs/B-side/` | MP3 | Any `.mp3` file |
| MiniDiscs | `songs/MINI DISKS/` | MP3 | Any `.mp3` file, with covers in `covers/<disc id>.jpg` |
| Towering Above the Rest | `songs/TOWERING ABOVE THE REST/<CD folder>/` | FLAC or MP3 | One folder per CD, with an optional `cover.jpg` |
| Clips of the band (optional) | `songs/BAND/` | MP4 or WebM | A short clip that plays once in place of a member's photo and stops on its last picture. Name it `thom-yorke`, `jonny-greenwood`, `ed-obrien`, `colin-greenwood` or `philip-selway` |

After changing files:

- **With `SONGS_PATH` set:** delete the `.cache` folder, then restart.
- **B-sides:** restart the server.
- **MiniDiscs:** delete `songs/MINI DISKS/minidiscs-cache.json`, then restart.
- **Towering:** delete `cd-cache.json` in that CD's folder, then restart.

### Android app

The same site as an app, for Android 10 and newer. It plays with the screen off, has controls on the lock screen, and saves songs and whole albums for when the computer is off.

**Install:** download `radiohead.apk` from [Releases](https://github.com/double-u9/radiohead/releases/latest), or from **Get the Android app** in the site's menu. Open it on the phone, and allow your browser to install apps when Android asks.

**Connect:** the app needs a computer that runs this site and holds [your own copies of the songs](#add-your-own-music). The songs stay there.

1. Set the site up on the computer. On Windows, `scripts/windows/setup.ps1` puts it at a private [Tailscale](https://tailscale.com) address and prints that address.
2. Turn Tailscale on, on the phone, with the same account.
3. Open the app, type the address and press **Connect**. To change it later: menu, *Saved on this phone*, **Change the address**.

**Save:** press **Save** on an album, or the arrow next to a song. *Saved on this phone* in the menu lists what is there and removes it.

**Update:** the app shows the site from the computer, so a new version of the site appears in it by itself. When the app itself has a new version, *Saved on this phone* shows **Update the app**. Install it over the old one: saved songs, favourites and the address stay.

The APK holds no songs and no address.

#### How it is built

The app is a small server on the phone with the site in front of it. It passes requests on to the computer, keeps the site itself on the phone, and answers from the phone what was saved there. The code is in `android/`:

- `core/` has no Android in it. `npm run build`, then `JSON_JAR=<path to the org.json jar> npm run test:app`, tests it in a browser.
- `gradle assembleRelease` in `android/` builds an unsigned APK. It needs the Android SDK and Gradle 8.14.
- The release key is kept outside this repository. The signed app goes to `public/radiohead.apk`, where the site offers it.
- `.github/workflows/release.yml` publishes that file, for the version named in `APPROVED`.

### Configuration

No configuration is required. There are two optional settings, which you can put in `.env.local`:

| Variable | Purpose |
|---|---|
| `SONGS_PATH` | Absolute path to a folder laid out like `songs/`, if you keep your music somewhere else, such as another drive. The app only reads that folder and keeps its caches in `.cache/songs` |
| `MUSIC_BASE_PATH` | Absolute path to the studio albums, if you keep them outside `songs/MAIN ALBUMS` |

## How it works

| Technology | Used for |
|---|---|
| Next.js 16 (App Router) and React 19 | Pages and API routes |
| Zustand | Player state, in `src/store/player-store.ts` |
| Web Audio API | Gapless playback, crossfade, equalizer, spectrum and the radio's static |
| WebGL 2 | The worlds, in `src/lib/world/`, and the 3D cover, in `src/lib/cover-scene/`, without extra libraries |
| Framer Motion | Animations |
| music-metadata | Reading titles, durations and artwork from audio files |
| Tailwind CSS 4 | Styling |

There is no database. Studio album details are in `src/data/albums.ts`; the other collections are read from the `songs/` folder. The player is mounted once in `src/app/layout.tsx`, so audio continues when the page changes.

### API routes

| Route | Returns |
|---|---|
| `GET /api/music/[...path]` | An audio or `.lrc` file, with range requests for seeking |
| `GET /api/bsides` | B-side tracks. Cached in memory until the server restarts |
| `GET /api/bsides/artwork?file=` | Artwork embedded in a B-side MP3 |
| `GET /api/minidiscs` | MiniDisc tracks. Cached in `minidiscs-cache.json` |
| `GET /api/minidiscs/artwork?id=` | A MiniDisc cover |
| `GET /api/towering` | The list of CD folders |
| `GET /api/towering/[cd]` | Tracks on one CD. Cached in `cd-cache.json` |
| `GET /api/towering/artwork?cd=` | A CD cover |
| `GET /api/lyrics/albums` | The `.lrc` files of the studio albums, for the search |
| `GET /api/lyrics?artist=&title=&duration=` | Lyrics looked up online when there is no timed file. Timed when a recording of that length has them |

### Project structure

```text
├── docs/screenshots/     # Images used in this README
├── public/               # Covers, band photos, ambient audio, B-side lyrics
├── lyrics/               # Lyrics timed to the recordings: `<album folder>/` and `B-side/`
├── scripts/              # Lyrics scripts, and windows/ for running the site at startup
├── tests/                # Unit and browser tests
├── songs/                # Audio collections (see "Add your own music")
└── src/
    ├── app/              # Pages and API routes
    ├── components/       # albums, home, layout, player, tracks and world components
    ├── data/             # Album and B-side details
    ├── lib/              # Audio engine, radio, worlds and 3D cover
    ├── store/            # Player and world state
    └── types/            # Shared TypeScript types
```

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check the types |
| `npm test` | Run the unit tests (Node.js 22.18 or newer) |
| `npm run test:browser` | Open the built site in Chrome and try the main features. Run `npm run build` first |

The tests need none of the music. GitHub runs all of these on every pull request.

## Hosting

The app is designed to run on your own computer. It has no sign-in, so anyone who can reach the server can stream the files in `songs/`. Do not put it on the public internet with music you do not have the right to share.

### Listen from your phone

[`scripts/windows/setup.ps1`](scripts/windows/setup.ps1) sets this up once on a Windows PC. After that the site comes back by itself whenever the PC starts, before anyone signs in, and you open it from your own devices through [Tailscale](https://tailscale.com). It is not reachable from the internet or from other devices on your Wi-Fi.

Run it in PowerShell opened as administrator:

```powershell
powershell -ExecutionPolicy Bypass -File setup.ps1 -SongsPath "D:\Music\songs"
```

It installs Node.js, Git and Tailscale if they are missing, downloads the site without the audio, and reads your music where it is. Run it again to update the site, or with `-Uninstall` to turn it off. If the PC is busy, `-BuildLater` does only the light steps; finish later with `npm ci` and `npm run build` in the install folder. Your music is never changed. Nothing plays while the PC is off or asleep.

To put the site on an Android home screen, open it in Chrome and choose **Add to Home screen** in the menu. Over a plain `http://` address this makes a shortcut that opens in Chrome. Chrome only installs it as an app, without the address bar, when the address starts with `https://`.

Tailscale signs a device out after 180 days by default. To avoid that, open the [Machines page](https://login.tailscale.com/admin/machines) and choose **Disable key expiry** for the PC.

It also needs a normal Node.js server with access to the `songs/` folder, so serverless hosts such as Vercel or Netlify are not a good fit.

## Troubleshooting

- **A track does not play:** check that its audio file exists and its name matches.
- **New files do not appear:** see the cache notes in [Add your own music](#add-your-own-music).
- **No sound or a still spectrum:** browsers block audio until you click. Click the enter screen or a play button.

## Report an issue

Press the bug at the top of any page, or [open an issue](https://github.com/double-u9/radiohead/issues/new). The button fills in the page and the browser for you.

## Music and copyright

The [GNU Affero General Public License v3.0](LICENSE) covers this project's source code only. It does not cover music, lyrics, album artwork, band photos or the Radiohead name, which belong to Radiohead, their labels and other rights holders.

To support the band, buy or stream their music through official channels at [radiohead.com](https://www.radiohead.com).
