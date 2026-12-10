![A CRT scan sweeps across a monitor beside a stack of tapes](docs/images/archive-cover.gif)

<h1 align="center"><a href="https://github.com/EVEDensity/Density-List">Density-List</a></h1>

<p align="center">
  <a href="https://evedensity.github.io/Density-List/">Open the archive</a> ·
  <a href="https://evedensity.github.io/Density-List/challenge-rules.en.html">Challenge rules</a> ·
  <a href="#published-reels">Video demos</a> ·
  <a href="README.md">简体中文</a>
</p>

**Density-List** is a 3D tape archive for AI-generated work and a one-shot prompt challenge. Insert a published tape to watch its video, read or copy the original prompt, and jump to a timecode. The screening panel shows the author and model when provided, and lets you open the companion scene where available. To challenge the current version, use one prompt to generate a single-file HTML entry.

## Published reels

<table>
<tr>
<td width="50%" valign="top">

### 01 · Infinite Poolrooms

32 seconds · 1080p at 30 fps · GPT 6.2 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/2d1dbc3c-cc43-4450-aaa2-07243abfeb97

[Original MP4](reels/01/video.mp4) · [Original prompt](reels/01/prompt.txt)

</td>
<td width="50%" valign="top">

### 02 · Blackglass Sound

37 seconds · 1080p at 30 fps · GPT 6.2 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/260f1a04-5d6e-45e8-8ab6-959e3144811a

[Original MP4](reels/02/video.mp4) · [Original prompt](reels/02/prompt.txt)

</td>
</tr>
</table>

## The one-shot challenge

[Submission folders, author metadata, and how to switch the featured version](challenges/README.md)

Think you can make a better HTML experience for a reel? Use the original prompt or rewrite it, choose any model, and generate your single-file HTML entry in one shot. Post a demo, then open a pull request with your entry, prompt, model, proof of the single turn, and profile link. Accepted entries become the featured experience for that reel and retain author credit. [Read the full challenge rules](https://evedensity.github.io/Density-List/challenge-rules.en.html)

## Run locally

```sh
npm install
npm run dev
```

Vite prints the local URL when it starts, usually `http://localhost:5173/`. Run `npm run build` to build the site and `npm run preview` to check the production output. GitHub Pages serves the site from `main`.

## Reel files

Each numbered directory under `reels/` holds a work. Its `reel.json` controls publication, title, author, model, and timeline notes. `video.mp4` or `video.webm` supplies the film, `prompt.txt` holds the original prompt, and `experience.html` adds an interactive scene when available. [See reel 01](reels/01/)

## Credits and license

Hi3D modeled the archive's monitor and tapes. Works can be reposted with the credit listed for the reel and an @mention of the author on the platform where you repost. The repost credit for reel 01 and reel 02 is **Density | AI魔法师**.

The source code is licensed under the [Apache License 2.0](LICENSE).
