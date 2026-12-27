# The website

The site that presents the Radiohead fan player on GitHub Pages:
https://double-u9.github.io/RADIOHEAD/

It is separate from the player. The player needs a server and your own songs, so it cannot run on Pages.

## Change it

    npm install
    node build.mjs

`build.mjs` writes `docs/`, which is the folder GitHub Pages shows. Commit it with your change.

| To change | Edit |
| --- | --- |
| Words on a page | `src/pages/*.html` |
| The look | `src/site.css` |
| What the pages do | `src/site.ts` |
| The huge words behind a page | `data-wall` on that page's section, drawn by `src/wall.ts` |
| The test signal | `src/sound.ts` |
| The worlds | `engine/`, taken from the player's own code, with fixed colours of their own |
| The app version, its size, date and checksum | `release.json` |

`node build.mjs --one-file preview.html` puts the whole site in one file, for a preview.

After a new app release, change `release.json` and build again. The download button points straight at that release's APK.

## Rules it keeps

- No songs, lyrics, covers, band photos or logo. The art is drawn in the browser.
- No trackers, cookies or requests to other sites.
- Every page says that it is unofficial.

The code is under the GNU AGPL v3.0 (`LICENSE`). The Inter typeface is under the SIL Open Font License (`assets/inter-license.txt`).
