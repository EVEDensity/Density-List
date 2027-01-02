![A CRT scan sweeps across a monitor beside a stack of tapes](docs/images/archive-cover.gif)

<h1 align="center"><a href="https://github.com/EVEDensity/Density-List">Density-List</a></h1>

<p align="center">
  <a href="https://evedensity.github.io/Density-List/">Open the archive</a> ·
  <a href="https://evedensity.github.io/Density-List/challenge-rules.en.html">Challenge rules</a> ·
  <a href="#published-reels">Video demos</a> ·
  <a href="README.md">简体中文</a>
</p>

**Density-List** is a 3D tape archive for AI-generated work and a one-shot prompt challenge. Insert a published tape to watch its video, read or copy the original prompt, and jump to a timecode. The screening panel shows the author and model when provided, and lets you open the companion scene where available. To challenge the current version, use one prompt to generate a single-file HTML entry.

<!-- leaderboard -->
<p><img src="docs/images/boards/leaderboard-head-en.svg" width="100%" alt="CHALLENGE BOARD, From current votes" align="top"><a href="https://github.com/EVEDensity"><img src="docs/images/boards/leaderboard-en-evedensity-ba6ffd51.svg" width="100%" alt="Density, 24 reels, 01 · Infinite Poolrooms, 03 · Sea-Mirror Station, 04 · Folding City, 05 · Senbon Torii, 06 · The Backrooms: Endless Noclip, 07 · The Stone Bridge &amp; The Paper Boat, 08 · Rice Fragrance · A Paper Plane’s Journey Home, 09 · Sideways Gravity, 10 · The Last Relay, 11 · Golden Dusk · Dandelion Sea, 12 · Living Ink-Wash Scroll, 13 · Folded Paris, 14 · The Parallax Self-Portrait, 15 · Rowing Through Liquid Starlight, 16 · Christmas Eve · Ten Wishes on the Tree, 17 · The Bell-Keeper’s Pine, 18 · The Megastructure Dam: 2099, 19 · PHOSPHOR-XY · Audio-Driven 3D Vector Oscilloscope, 20 · Mochi Spirits at the Ramen Stall, 21 · TERRA · 12 Worlds of One Planet, 22 · The Porcelain Automaton, 23 · Kintsugi in Zero-G: Shatters to Gold, 24 · The Odyssey · Aegean Storm Simulator, 25 · Terra Genesis · Planetary Sculpting &amp; Cosmic Ecosystem" align="top"></a><a href="https://github.com/auraunii"><img src="docs/images/boards/leaderboard-en-auraunii-61ef06be.svg" width="100%" alt="auraunii, 1 reel, 02 · Blackglass Sound" align="top"></a></p>
<!-- /leaderboard -->

## Submit a challenge entry

Copy the block below into an AI that can edit a repository and open a pull request. Attach the full generation prompt and either the HTML for a challenge or the video for a new tape.

```text
Submit a challenge to Density-List for me. Once the materials are complete, edit my fork and open the pull request yourself. Do not stop at instructions.

Check which files are attached. A challenge needs the HTML and the complete generation prompt. A new tape needs a video and the complete prompt, with HTML optional. Ask for missing material before editing. Never invent a scene or put submission instructions into prompt.txt.

If the message names an existing tape to challenge, submit a challenge. If it is a new tape, do not ask which tape to challenge. Use the next number under reels/.

When those are present, ask once for my GitHub ID, display name, credit, and model, and whether to add X, Bilibili, Douyin, or Xiaohongshu besides GitHub. If I say no, keep only the GitHub URL. Then write the files.

If you are not already in a fork of EVEDensity/Density-List, fork it, clone it, and work on a new branch.

Challenge: match a published tape under reels/ and put this version in challenges/<reel>/<my GitHub ID in lowercase>-v1/. If that folder already exists, use the next version number. Keep every change inside the new folder. Write experience.html, prompt.txt, and entry.json. entry.json uses the name, credit, model, and profiles I just gave you.
Use my GitHub avatar by default. Only if I supply a portrait, save it as avatar.png, avatar.jpg or avatar.webp and set author.avatar in entry.json to that filename.

New tape: use reels/<next number>/. Include prompt.txt, video.mp4 or video.webm, and reel.json. Include experience.html only when provided. Set published to true, supply title.zh, title.en, author.name, author.credit, author.profiles.github and metadata.model.

For a challenge, use the supplied single-file HTML with inline CSS and JS. Add displayName.zh and displayName.en when the work has a title. Only add video.mp4 or video.webm if supplied. Otherwise the player uses the original video and its notes. Save the full generation prompt in prompt.txt.
If there is a video, watch it and set note times from the real cuts. Do not invent them. Put notes in entry.json or reel.json. Each note has t in seconds, plus slug and text in both Chinese and English. Without notes, the screening panel shows no timeline.
For real-time 3D, WebGL 2 is enough. If you use WebGPU, fall back to WebGL 2 for the same scene when startup fails.

Run npm run archive:check. Commit the submission on your branch, then run npm run challenge:check -- origin/main against the PR base. Fix failures before opening the PR. Include the folder in the PR body and report its link and path.
```

Open a pull request with your single-turn proof and a demo. For real-time 3D, include a WebGL 2 test as well. Merging adds the entry to the archive. Votes and the maintainer’s selection determine the default version. [Archive checks](docs/archive-checks.md) · [Full submission guide](challenges/README.md) · [Example pull request](https://github.com/EVEDensity/Density-List/pull/5)

## Published reels

<!-- champions -->
<table>
<tr>
<td width="50%" valign="top">

### 01 · Infinite Poolrooms

32 seconds · 1080p at 30 fps · GPT 6.2 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/2d1dbc3c-cc43-4450-aaa2-07243abfeb97

[Original MP4](reels/01/video.mp4) · [Original prompt](reels/01/prompt.txt)

</td>
<td width="50%" valign="top">

### 02 · Storm Lighthouse · One Take

20 seconds · 1080p at 60 fps · Claude Opus 5.5 · [auraunii](https://github.com/auraunii)

https://github.com/user-attachments/assets/a26ef24b-8932-40c5-b0d6-eeaa6fffc668

[Demo MP4](challenges/02/auraunii-v1/video.mp4) · [Prompt](challenges/02/auraunii-v1/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 03 · Sea-Mirror Station

36 seconds · 1080p at 30 fps · MiniMax M4 · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/e0514b38-22df-4134-9ded-f73bc285426a

[Original MP4](reels/03/video.mp4) · [Original prompt](reels/03/prompt.txt)

</td>
<td width="50%" valign="top">

### 04 · Folding City

50 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

Prompt idea by [@VeknQAQ](https://x.com/VeknQAQ).

https://github.com/user-attachments/assets/c1003218-36e1-4517-b35e-8bce29a70697

[Original MP4](reels/04/video.mp4) · [Original prompt](reels/04/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 05 · Senbon Torii

42 seconds · 1080p at 60 fps · Claude Opus 5.5 · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/37c5ded9-5829-420b-96aa-70cf6b486a90

[Original MP4](reels/05/video.mp4) · [Original prompt](reels/05/prompt.txt)

</td>
<td width="50%" valign="top">

### 06 · The Backrooms: Endless Noclip

60 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/0f0ffd82-afab-469b-932e-35bbb993f3e3

[Original MP4](reels/06/video.mp4) · [Original prompt](reels/06/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 07 · The Stone Bridge & The Paper Boat

30 seconds · 1080p at 24 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/e54b2fb9-82be-46ed-bf7b-f4cda75cbe26

[Original MP4](reels/07/video.mp4) · [Original prompt](reels/07/prompt.txt)

</td>
<td width="50%" valign="top">

### 08 · Rice Fragrance · A Paper Plane’s Journey Home

223 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/fa3ee5ea-639a-48a8-9ccc-60308adee2e9

[Original MP4](reels/08/video.mp4) · [Original prompt](reels/08/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 09 · Sideways Gravity

90 seconds · 816p at 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/e798c46a-807a-42ed-8f1b-13d7d6d6a5f2

[Original MP4](reels/09/video.mp4) · [Original prompt](reels/09/prompt.txt)

</td>
<td width="50%" valign="top">

### 10 · The Last Relay

90 seconds · 816p at 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/011fa975-128d-483e-bb27-b3ea6ea0747a

[Original MP4](reels/10/video.mp4) · [Original prompt](reels/10/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 11 · Golden Dusk · Dandelion Sea

24 seconds · 1080p at 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/af616764-21d9-4c92-b850-ac7d309c6067

[Original MP4](reels/11/video.mp4) · [Original prompt](reels/11/prompt.txt)

</td>
<td width="50%" valign="top">

### 12 · Living Ink-Wash Scroll

24 seconds · 1080p at 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/1eb18ebf-d1bb-42ff-87fb-436c7ec3be23

[Music credit and license](docs/music/12.md)

[Original MP4](reels/12/video.mp4) · [Original prompt](reels/12/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 13 · Folded Paris

26 seconds · 1080p at 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/416d12f7-6373-4aad-b07c-49ab0f65a47a

[Original MP4](reels/13/video.mp4) · [Original prompt](reels/13/prompt.txt)

</td>
<td width="50%" valign="top">

### 14 · The Parallax Self-Portrait

24 seconds · 1080p at 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/bc0cdc1b-c428-469f-8c3a-defdfcefc975

[Original MP4](reels/14/video.mp4) · [Original prompt](reels/14/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 15 · Rowing Through Liquid Starlight

30 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/33b37a2e-f7ed-4127-9c3d-9ca1b80a4587

[Original MP4](reels/15/video.mp4) · [Original prompt](reels/15/prompt.txt)

</td>
<td width="50%" valign="top">

### 16 · Christmas Eve · Ten Wishes on the Tree

21 seconds · 1080p at 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/8707c458-db62-4f1f-9eec-6d4823de2bbc

[Original MP4](reels/16/video.mp4)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 17 · The Bell-Keeper’s Pine

28 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/cfa24d64-4fe4-4f7d-9adb-42676494ce5f

[Original MP4](reels/17/video.mp4) · [Original prompt](reels/17/prompt.txt)

</td>
<td width="50%" valign="top">

### 18 · The Megastructure Dam: 2099

28 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/7978f9ef-4ab3-4e1a-a54c-78947dabbebe

[Original MP4](https://github.com/EVEDensity/Density-List/releases/download/archive-media-v1/29a016a3257075fe92674a58f5545d9e81697366da43a49623d3d7de3f6e4474.mp4) · [Original prompt](reels/18/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 19 · PHOSPHOR-XY · Audio-Driven 3D Vector Oscilloscope

24 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/35a9ba03-2f56-4eb3-af60-7c9065f8ed01

[Original MP4](reels/19/video.mp4) · [Original prompt](reels/19/prompt.txt)

</td>
<td width="50%" valign="top">

### 20 · Mochi Spirits at the Ramen Stall

30 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/eca1dca3-dd61-4325-b3da-9718c91fd3e4

[Original MP4](https://github.com/EVEDensity/Density-List/releases/download/archive-media-v1/0a6961890ba9d9e50605c496175565b1f1dc9b3072e5129e623cbb5a988c8d17.mp4) · [Original prompt](reels/20/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 21 · TERRA · 12 Worlds of One Planet

24 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/2cf47fb6-6a6e-4c9d-8ecd-143eaea5b61c

[Original MP4](reels/21/video.mp4) · [Original prompt](reels/21/prompt.txt)

</td>
<td width="50%" valign="top">

### 22 · The Porcelain Automaton

20 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/6259b76a-70ae-4606-99c2-877beed2cd3f

[Original MP4](reels/22/video.mp4) · [Original prompt](reels/22/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 23 · Kintsugi in Zero-G: Shatters to Gold

20 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/6e82cc4b-e87b-4cc8-8ffc-d617aabfd1f1

[Original MP4](reels/23/video.mp4) · [Original prompt](reels/23/prompt.txt)

</td>
<td width="50%" valign="top">

### 24 · The Odyssey · Aegean Storm Simulator

15 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/b4a1fe2e-881e-4cd7-ae71-8e7408ac0595

[Original MP4](reels/24/video.mp4) · [Original prompt](reels/24/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 25 · Terra Genesis · Planetary Sculpting & Cosmic Ecosystem

46 seconds · 1080p at 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/a6607f6a-b232-4022-8d2e-d7a8403e0447

[Original MP4](reels/25/video.mp4) · [Original prompt](reels/25/prompt.txt)

</td>
</tr>
</table>
<!-- /champions -->

## Run locally

```sh
npm install
npm run dev
```

Vite prints the local URL when it starts, usually `http://localhost:5173/`. Run `npm run build` to build the site and `npm run preview` to check the production output. GitHub Pages serves the site from `main`.

## Reel files

Each numbered directory under `reels/` holds a work. Its `reel.json` controls publication, title, author, model, and timeline notes. `video.mp4` or `video.webm` supplies the film, `prompt.txt` holds the original prompt, and `experience.html` adds an interactive scene when available. [See reel 01](reels/01/)

## Credits and license

Hi3D modeled the archive's monitor and tapes. Works can be reposted with the credit listed for the reel and an @mention of the author on the platform where you repost.

The source code is licensed under the [Apache License 2.0](LICENSE).

## Thanks

Thank you to the authors who put their work in this archive.

<!-- thanks -->
<p><img src="docs/images/boards/thanks-head-en-9a068792.svg" width="99%" alt="THANK YOU, By works shared" align="top"><a href="https://github.com/EVEDensity"><img src="docs/images/boards/thanks-en-evedensity-id-a3a43a56.svg" width="30%" alt="Density" align="top"></a><a href="https://github.com/EVEDensity"><img src="docs/images/boards/thanks-icon-github-86442443.svg" width="5%" alt="GitHub" align="top"></a><a href="https://x.com/Densitylucky"><img src="docs/images/boards/thanks-icon-x-b21ff254.svg" width="5%" alt="X" align="top"></a><a href="https://space.bilibili.com/511755561"><img src="docs/images/boards/thanks-icon-bilibili-16281a41.svg" width="5%" alt="Bilibili" align="top"></a><a href="https://v.douyin.com/PNGIXYbcZZ8/"><img src="docs/images/boards/thanks-icon-douyin-35636a8a.svg" width="5%" alt="Douyin" align="top"></a><a href="https://www.xiaohongshu.com/user/profile/61279004000000000100465d"><img src="docs/images/boards/thanks-icon-xiaohongshu-91d40cb8.svg" width="5%" alt="Xiaohongshu" align="top"></a><img src="docs/images/boards/thanks-gap-22-6af2fe64.svg" width="22%" alt="" align="top"><img src="docs/images/boards/thanks-en-evedensity-count-348ecb8b.svg" width="22%" alt="25 works" align="top"><a href="https://github.com/auraunii"><img src="docs/images/boards/thanks-en-auraunii-id-aa829b3d.svg" width="30%" alt="auraunii" align="top"></a><a href="https://github.com/auraunii"><img src="docs/images/boards/thanks-icon-github-86442443.svg" width="5%" alt="GitHub" align="top"></a><a href="https://x.com/aura_uniiiii"><img src="docs/images/boards/thanks-icon-x-b21ff254.svg" width="5%" alt="X" align="top"></a><img src="docs/images/boards/thanks-gap-37-b70e0fa7.svg" width="37%" alt="" align="top"><img src="docs/images/boards/thanks-en-auraunii-count-c6868962.svg" width="22%" alt="1 work" align="top"><a href="https://github.com/cyw-one14"><img src="docs/images/boards/thanks-en-cyw-one14-id-399a8acd.svg" width="30%" alt="eVi" align="top"></a><a href="https://github.com/cyw-one14"><img src="docs/images/boards/thanks-icon-github-86442443.svg" width="5%" alt="GitHub" align="top"></a><a href="https://x.com/Q1n9H"><img src="docs/images/boards/thanks-icon-x-b21ff254.svg" width="5%" alt="X" align="top"></a><img src="docs/images/boards/thanks-gap-37-6be745f3.svg" width="37%" alt="" align="top"><img src="docs/images/boards/thanks-en-cyw-one14-count-c6868962.svg" width="22%" alt="1 work" align="top"><a href="https://github.com/rqwj"><img src="docs/images/boards/thanks-en-rqwj-id-f786e6c9.svg" width="30%" alt="qwjcool" align="top"></a><a href="https://github.com/rqwj"><img src="docs/images/boards/thanks-icon-github-86442443.svg" width="5%" alt="GitHub" align="top"></a><a href="https://x.com/qwjcool"><img src="docs/images/boards/thanks-icon-x-b21ff254.svg" width="5%" alt="X" align="top"></a><img src="docs/images/boards/thanks-gap-37-b968c8a6.svg" width="37%" alt="" align="top"><img src="docs/images/boards/thanks-en-rqwj-count-cd422300.svg" width="22%" alt="1 work" align="top"></p>
<!-- /thanks -->
