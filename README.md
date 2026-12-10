![录像带旁的 CRT 监视器掠过一道扫描光](docs/images/archive-cover.gif)

<h1 align="center"><a href="https://github.com/EVEDensity/Density-List">Density-List</a></h1>

<p align="center">
  <a href="https://evedensity.github.io/Density-List/">打开网页档案</a> ·
  <a href="https://evedensity.github.io/Density-List/challenge-rules.html">踢馆规则</a> ·
  <a href="#已发布作品">作品演示</a> ·
  <a href="README.en.md">English</a>
</p>

**Density-List** 是一个用 3D 磁带收藏 AI 作品的互动档案，也是一个 One-Shot 提示词擂台。插入已发布的磁带，就能看原片、阅读和复制原始提示词，或按时间码跳到对应片段。放映面板会显示作品配置的作者和模型，也可以打开配套的互动场景。想挑战擂主，可以用一条提示词生成单文件 HTML 参赛。

## 已发布作品

<table>
<tr>
<td width="50%" valign="top">

### 01 · 无尽泳池

32 秒 · 1080p / 30 fps · GPT 6.2 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/2d1dbc3c-cc43-4450-aaa2-07243abfeb97

[原片 MP4](reels/01/video.mp4) · [原始提示词](reels/01/prompt.txt)

</td>
<td width="50%" valign="top">

### 02 · 黑玻璃湾

37 秒 · 1080p / 30 fps · GPT 6.2 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/260f1a04-5d6e-45e8-8ab6-959e3144811a

[原片 MP4](reels/02/video.mp4) · [原始提示词](reels/02/prompt.txt)

</td>
</tr>
</table>

## 提示词擂台赛

[投稿文件放哪里？查看目录示例与版本切换命令](challenges/README.md)

觉得能为某一号磁带做出更好的 HTML 场景？可以沿用或魔改原提示词，任选模型，用一条提示词生成单文件 HTML。先按规则发布演示，再通过 Pull Request 提交作品、提示词、模型、单轮直出的凭证和个人主页。入选作品会成为该号磁带的展示擂主，并保留作者署名。[查看完整踢馆规则](https://evedensity.github.io/Density-List/challenge-rules.html)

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
