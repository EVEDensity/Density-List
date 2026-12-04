# Broadcast Archive

[简体中文](README.md) · [Open the archive](https://evedensity.github.io/Density-List/)

Broadcast Archive presents work on interactive 3D tapes. Insert a tape to play its video, read the original prompt and timeline notes, or open the interactive scene.

## Video demos

### 01 · Infinite Poolrooms

https://github.com/user-attachments/assets/badbfa09-89f7-4455-8060-1bf3b8f14345

32 seconds · GPT 6.2 Astra

[View original MP4](reels/01/video.mp4) · [Read the original prompt](reels/01/prompt.txt)

## Run locally

```sh
npm install
npm run dev
```

Vite prints the local URL when it starts. The default is `http://localhost:5173/`. Run `npm run build` to generate `dist/` and `npm run preview` to check the production build.

## Add a reel

Each reel has a numbered directory. Use `reels/01/` as a reference when adding reel 02.

```text
reels/
  02/
    reel.json       # Title, publication status, and optional camera metadata and timeline notes
    video.mp4       # video.webm is also supported
    prompt.txt      # UTF-8 original prompt, readable and copyable on the site
    experience.html # Standalone interactive web page
```

A minimal `reel.json` looks like this. Setting `published` to `true` makes the reel playable and lists it on the wheel and in the index. Unpublished slots display question marks.

```json
{
  "published": true,
  "title": { "zh": "第二卷", "en": "Reel Two" }
}
```

- The directory name determines the reel number. Use names such as `01`, `02`, or `100`. The archive reserves the first 24 positions and adds later reels in numerical order.
- `title` can also be a plain string. See the [reel 01 configuration](reels/01/reel.json) for a complete example. Each note's `t` is measured in seconds. Select its timecode to seek to that point. `slug` and `text` accept plain strings or objects with Chinese and English values.
- Set `metadata.model` to show which model made the reel. The screening panel omits the field when it is empty.
- `prompt.txt` contains the full prompt, while timeline notes live in `reel.json`. If the TXT file is missing, the page can copy the available timeline notes.
- Name the standalone interactive page `experience.html` and place it in the same numbered directory. The screening panel automatically adds an **Open Experience** link that opens the page in a new tab.
- Add a demo entry to both language versions of the README. Put the GitHub video attachment URL on its own line to display a player.
- The static build includes recognized assets under `reels/`. Keep local drafts outside that directory. The previous demo catalog is saved in [examples/demo-reels.json](examples/demo-reels.json).

## Project structure

| Directory | Purpose |
| --- | --- |
| `reels/` | Reel configuration, video, original prompt, and interactive page |
| `src/data/` | Reel discovery, archive index, placeholder reels, and timecodes |
| `src/scene/` | Tape wheel, insert and eject animations, camera movement, 3D models, and lighting |
| `src/scene/crt/` | CRT projection, media loading, playback controls, and fallback picture |
| `src/ui/` | Index, screening panel, prompt controls, and local video preview |
| `src/styles/` | Base, archive, and screening styles |

`src/main.js` connects the interface to the scene. To add a work, edit `reels/`.

## 3D modeling and attribution

Hi3D created the website's 3D models.

All project content may be shared as open source and republished. If you republish any part of this project, you must prominently include the following credit.

> Density | AI魔法师

The source code is licensed under the [Apache License 2.0](LICENSE).
