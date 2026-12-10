![录像带旁的 CRT 监视器掠过一道扫描光](docs/images/archive-cover.gif)

<h1 align="center"><a href="https://github.com/EVEDensity/Density-List">Density-List</a></h1>

<p align="center">
  <a href="https://evedensity.github.io/Density-List/">打开网页档案</a> ·
  <a href="https://evedensity.github.io/Density-List/challenge-rules.html">踢馆规则</a> ·
  <a href="#已发布作品">作品演示</a> ·
  <a href="README.en.md">English</a>
</p>

**Density-List** 是一个用 3D 磁带收藏 AI 作品的互动档案，也是一个 One-Shot 提示词擂台。插入已发布的磁带，就能看原片、阅读和复制原始提示词，或按时间码跳到对应片段。放映面板会显示作品配置的作者和模型，也可以打开配套的互动场景。想挑战擂主，可以用一条提示词生成单文件 HTML 参赛。

<p><img src="docs/images/leaderboard-head.svg" width="100%" alt="踢馆排行榜，按当前票数" align="top"><a href="https://github.com/auraunii"><img src="docs/images/leaderboard-row-auraunii.svg" width="100%" alt="auraunii，1 卷，02 黑玻璃湾" align="top"></a><a href="https://github.com/EVEDensity"><img src="docs/images/leaderboard-row-density.svg" width="100%" alt="Density，1 卷，01 无尽泳池" align="top"></a></p>

档案页上的排行随投票变化。上面这张图是当前默认擂主，换擂主后需要重新生成。

## 踢馆投稿

把下面整段复制给能改你的 Fork、并能打开 Pull Request 的 AI。连同你的网页和视频一起发，并说明要挑战哪一卷。文件夹和 JSON 不用自己填。

```text
请帮我向 Density-List 提交踢馆，并直接在我的 Fork 上改文件、打开 Pull Request。不要只给我步骤。

先看我给你的 HTML、视频，以及我要挑战的作品。对照仓库 reels/ 里的磁带，选定编号，把这一版放到 challenges/<编号>/<我的 GitHub ID>-v1/。这个目录已经有投稿时，版本号往后加。

下面这些由你写好，不要把模板留给我填：
- experience.html · 单文件作品，CSS 和 JS 内联，浏览器直接打开即可运行。
- prompt.txt · 完整保存我用来生成这个作品的提示词。
- entry.json · 按我的名字、署名、模型和 GitHub 主页填写。
如果附带 video.mp4 或 video.webm，entry.json 必须写 notes。每段包含 t（秒）、slug 和 text，slug 与 text 都写中英文，时间对着成片切点。没有 notes，这一版的放映面板不会显示分段注记。
实时 3D 直接用 WebGL 2 即可。如选用 WebGPU，启动失败时自动切到同一场景的 WebGL 2，保留主要画面和交互。
本次改动限定在这个新版本目录内。

写 entry.json 之前先问我：除了 GitHub，要不要加上 X、哔哩哔哩、抖音或小红书。我说没有，就只保留 GitHub 地址。

完成后打开 PR，告诉我链接，以及文件放在了哪个文件夹。
```

提交后，PR 里附上单轮生成凭证和演示。实时 3D 作品再附 WebGL 2 实测。合并后作品会被收录，默认展示由投票和维护者设置决定。 [完整投稿指南](challenges/README.md) · [真实投稿示例](https://github.com/EVEDensity/Density-List/pull/5)

## 已发布作品

<!-- champions -->
<table>
<tr>
<td width="50%" valign="top">

### 01 · 无尽泳池

32 秒 · 1080p / 30 fps · GPT 6.2 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/2d1dbc3c-cc43-4450-aaa2-07243abfeb97

[原片 MP4](reels/01/video.mp4) · [原始提示词](reels/01/prompt.txt)

</td>
<td width="50%" valign="top">

### 02 · 风暴灯塔 · 一镜到底

20 秒 · 1080p / 60 fps · Claude Opus 5.5 · [auraunii](https://github.com/auraunii)

https://github.com/user-attachments/assets/a26ef24b-8932-40c5-b0d6-eeaa6fffc668

[演示 MP4](challenges/02/auraunii-v1/video.mp4) · [提示词](challenges/02/auraunii-v1/prompt.txt)

</td>
</tr>
</table>
<!-- /champions -->

## 本地运行

```sh
npm install
npm run dev
```

Vite 启动后会显示本地地址，通常为 `http://localhost:5173/`。运行 `npm run build` 构建网站，运行 `npm run preview` 检查构建结果。线上站点由 `main` 分支部署到 GitHub Pages。

## 作品目录

`reels/` 下每个编号目录对应一部作品。`reel.json` 管理发布状态、标题、作者、模型和分段注记，`video.mp4` 或 `video.webm` 是片源，`prompt.txt` 保存原始提示词，可选的 `experience.html` 提供互动场景。[查看 01 号作品目录](reels/01/)

## 建模、署名与许可

档案的监视器和磁带模型由 Hi3D 制作。作品可转载，转载时须注明对应磁带的署名，并在转载平台 @ 作者的账号。01 号和 02 号作品的转载署名为 **Density | AI魔法师**。

源代码采用 [Apache License 2.0](LICENSE)。
