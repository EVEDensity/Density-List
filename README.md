![录像带旁的 CRT 监视器掠过一道扫描光](docs/images/archive-cover.gif)

<h1 align="center"><a href="https://github.com/EVEDensity/Density-List">Density-List</a></h1>

<p align="center">
  <a href="https://evedensity.github.io/Density-List/">打开网页档案</a> ·
  <a href="https://evedensity.github.io/Density-List/challenge-rules.html">踢馆规则</a> ·
  <a href="#已发布作品">作品演示</a> ·
  <a href="README.en.md">English</a>
</p>

**Density-List** 是一个用 3D 磁带收藏 AI 作品的互动档案，也是一个 One-Shot 提示词擂台。插入已发布的磁带，就能看原片、阅读和复制原始提示词，或按时间码跳到对应片段。放映面板会显示作品配置的作者和模型，也可以打开配套的互动场景。想挑战擂主，可以用一条提示词生成单文件 HTML 参赛。

<!-- leaderboard -->
<p><img src="docs/images/boards/leaderboard-head-zh.svg" width="100%" alt="踢馆排行榜，按当前票数" align="top"><a href="https://github.com/EVEDensity"><img src="docs/images/boards/leaderboard-zh-evedensity-3d5b1d7e.svg" width="100%" alt="Density，24 卷，01 · 无尽泳池，03 · 海镜车站，04 · 折叠城市，05 · 千本鸟居，06 · 无限卡出，07 · 孤桥守岁，08 · 稻香 · 纸飞机的归途，09 · 侧坠之城，10 · 最后的轨道中继站，11 · 落日星海 · 万株蒲公英，12 · 立体水墨长卷，13 · 折叠巴黎，14 · 视差自画像，15 · 在液态颜料星海里划桨，16 · 平安夜 · 树上的十颗心愿，17 · 守铃人的松树，18 · 巨构大坝：2099，19 · PHOSPHOR-XY · 声控三维矢量示波器，20 · 雨夜拉面摊：会呼吸的汤圆精，21 · TERRA · 地球的十二个年代，22 · 白瓷机械兰：微距绽放，23 · 零重力金缮：碎瓷重圆，24 · 奥德赛 · 爱琴海风暴，25 · 创世星环 · 实时行星雕刻与宇宙生态" align="top"></a><a href="https://github.com/auraunii"><img src="docs/images/boards/leaderboard-zh-auraunii-8ed00d17.svg" width="100%" alt="auraunii，1 卷，02 · 黑玻璃湾" align="top"></a></p>
<!-- /leaderboard -->

## 踢馆投稿

把下面整段复制给能改仓库、能开 Pull Request 的 AI。请附上完整生成提示词。踢馆再附 HTML 和磁带编号，新的一卷再附视频。

```text
请帮我向 Density-List 提交踢馆。材料齐了之后，直接在我的 Fork 上改文件并打开 Pull Request。不要只给我步骤。

先检查材料。踢馆需要作品 HTML 和完整生成提示词。新的一卷需要视频和完整生成提示词，HTML 可选。缺哪样就一次问齐，材料齐了再改仓库。不要编造场景，也不要把投稿说明写进 prompt.txt。

如果消息写明要挑战已有磁带，就走踢馆。如果这是新的一卷，而不是挑战已有作品，不要追问“挑战哪一卷”，用 reels/ 里的下一个编号新建目录。

材料齐了以后，一次问完这些，再开始写文件：
- GitHub ID、展示名、署名、所用模型
- 除了 GitHub，要不要加上 X、哔哩哔哩、抖音或小红书。我说没有，就只保留 GitHub 地址。

当前不在 EVEDensity/Density-List 的 Fork 里时，先 Fork、克隆到新分支再改。

踢馆：对照仓库 reels/ 选定已发布的磁带编号。文件放到 challenges/<编号>/<我的 GitHub ID 小写>-v1/。这个目录已经有投稿时，版本号往后加。改动只放在这个新目录里。写 experience.html、prompt.txt 和 entry.json。entry.json 用我刚回答的名字、署名、模型和主页。
头像默认用 GitHub 头像。只有我提供头像时才把它保存为 avatar.png、avatar.jpg 或 avatar.webp，并在 entry.json 的 author.avatar 中填写对应文件名。

新的一卷：在 reels/<下一个编号>/ 放入 prompt.txt、video.mp4 或 video.webm 和 reel.json。提供了互动场景才加 experience.html。reel.json 里 published 为 true，填写 title.zh、title.en、author.name、author.credit、author.profiles.github 和 metadata.model。

踢馆用我提供的单文件 HTML，CSS 和 JS 内联。有作品名时填 displayName.zh、displayName.en。独立视频可选，有就加 video.mp4 或 video.webm，没有就沿用原片和原片注记。prompt.txt 完整保存生成该作品的提示词。
有视频时，先看视频里的真实切点再写 notes，不要编时间。notes 写在 entry.json 或 reel.json 里。每段包含 t（秒）、slug 和 text，slug 与 text 都写中英文。没有 notes，放映面板不会显示分段注记。
实时 3D 直接用 WebGL 2 即可。如选用 WebGPU，启动失败时自动切到同一场景的 WebGL 2，保留主要画面和交互。

在仓库根目录运行 npm run archive:check。提交到投稿分支后，再以 PR 的基准分支运行 npm run challenge:check -- origin/main。检查失败就先改，通过后再打开 PR。PR 正文写上版本目录，完成后告诉我链接和目录。
```

提交后，PR 里附上单轮生成凭证和演示。实时 3D 作品再附 WebGL 2 实测。合并后作品会被收录，默认展示由投票和维护者设置决定。 [全库检查](docs/archive-checks.md) · [完整投稿指南](challenges/README.md) · [真实投稿示例](https://github.com/EVEDensity/Density-List/pull/5)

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
<tr>
<td width="50%" valign="top">

### 03 · 海镜车站

36 秒 · 1080p / 30 fps · MiniMax M4 · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/e0514b38-22df-4134-9ded-f73bc285426a

[原片 MP4](reels/03/video.mp4) · [原始提示词](reels/03/prompt.txt)

</td>
<td width="50%" valign="top">

### 04 · 折叠城市

50 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

提示词思路由 [@VeknQAQ](https://x.com/VeknQAQ) 老师提供。

https://github.com/user-attachments/assets/c1003218-36e1-4517-b35e-8bce29a70697

[原片 MP4](reels/04/video.mp4) · [原始提示词](reels/04/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 05 · 千本鸟居

42 秒 · 1080p / 60 fps · Claude Opus 5.5 · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/37c5ded9-5829-420b-96aa-70cf6b486a90

[原片 MP4](reels/05/video.mp4) · [原始提示词](reels/05/prompt.txt)

</td>
<td width="50%" valign="top">

### 06 · 无限卡出

60 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/0f0ffd82-afab-469b-932e-35bbb993f3e3

[原片 MP4](reels/06/video.mp4) · [原始提示词](reels/06/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 07 · 孤桥守岁

30 秒 · 1080p / 24 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/e54b2fb9-82be-46ed-bf7b-f4cda75cbe26

[原片 MP4](reels/07/video.mp4) · [原始提示词](reels/07/prompt.txt)

</td>
<td width="50%" valign="top">

### 08 · 稻香 · 纸飞机的归途

223 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/fa3ee5ea-639a-48a8-9ccc-60308adee2e9

[原片 MP4](reels/08/video.mp4) · [原始提示词](reels/08/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 09 · 侧坠之城

90 秒 · 816p / 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/e798c46a-807a-42ed-8f1b-13d7d6d6a5f2

[原片 MP4](reels/09/video.mp4) · [原始提示词](reels/09/prompt.txt)

</td>
<td width="50%" valign="top">

### 10 · 最后的轨道中继站

90 秒 · 816p / 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/011fa975-128d-483e-bb27-b3ea6ea0747a

[原片 MP4](reels/10/video.mp4) · [原始提示词](reels/10/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 11 · 落日星海 · 万株蒲公英

24 秒 · 1080p / 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/af616764-21d9-4c92-b850-ac7d309c6067

[原片 MP4](reels/11/video.mp4) · [原始提示词](reels/11/prompt.txt)

</td>
<td width="50%" valign="top">

### 12 · 立体水墨长卷

24 秒 · 1080p / 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/1eb18ebf-d1bb-42ff-87fb-436c7ec3be23

[配乐署名与许可](docs/music/12.md)

[原片 MP4](reels/12/video.mp4) · [原始提示词](reels/12/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 13 · 折叠巴黎

26 秒 · 1080p / 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/416d12f7-6373-4aad-b07c-49ab0f65a47a

[原片 MP4](reels/13/video.mp4) · [原始提示词](reels/13/prompt.txt)

</td>
<td width="50%" valign="top">

### 14 · 视差自画像

24 秒 · 1080p / 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/bc0cdc1b-c428-469f-8c3a-defdfcefc975

[原片 MP4](reels/14/video.mp4) · [原始提示词](reels/14/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 15 · 在液态颜料星海里划桨

30 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/33b37a2e-f7ed-4127-9c3d-9ca1b80a4587

[原片 MP4](reels/15/video.mp4) · [原始提示词](reels/15/prompt.txt)

</td>
<td width="50%" valign="top">

### 16 · 平安夜 · 树上的十颗心愿

21 秒 · 1080p / 30 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/8707c458-db62-4f1f-9eec-6d4823de2bbc

[原片 MP4](reels/16/video.mp4)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 17 · 守铃人的松树

28 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/cfa24d64-4fe4-4f7d-9adb-42676494ce5f

[原片 MP4](reels/17/video.mp4) · [原始提示词](reels/17/prompt.txt)

</td>
<td width="50%" valign="top">

### 18 · 巨构大坝：2099

28 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/7978f9ef-4ab3-4e1a-a54c-78947dabbebe

[原片 MP4](https://github.com/EVEDensity/Density-List/releases/download/archive-media-v1/29a016a3257075fe92674a58f5545d9e81697366da43a49623d3d7de3f6e4474.mp4) · [原始提示词](reels/18/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 19 · PHOSPHOR-XY · 声控三维矢量示波器

24 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/35a9ba03-2f56-4eb3-af60-7c9065f8ed01

[原片 MP4](reels/19/video.mp4) · [原始提示词](reels/19/prompt.txt)

</td>
<td width="50%" valign="top">

### 20 · 雨夜拉面摊：会呼吸的汤圆精

30 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/eca1dca3-dd61-4325-b3da-9718c91fd3e4

[原片 MP4](https://github.com/EVEDensity/Density-List/releases/download/archive-media-v1/0a6961890ba9d9e50605c496175565b1f1dc9b3072e5129e623cbb5a988c8d17.mp4) · [原始提示词](reels/20/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 21 · TERRA · 地球的十二个年代

24 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/2cf47fb6-6a6e-4c9d-8ecd-143eaea5b61c

[原片 MP4](reels/21/video.mp4) · [原始提示词](reels/21/prompt.txt)

</td>
<td width="50%" valign="top">

### 22 · 白瓷机械兰：微距绽放

20 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/6259b76a-70ae-4606-99c2-877beed2cd3f

[原片 MP4](reels/22/video.mp4) · [原始提示词](reels/22/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 23 · 零重力金缮：碎瓷重圆

20 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/6e82cc4b-e87b-4cc8-8ffc-d617aabfd1f1

[原片 MP4](reels/23/video.mp4) · [原始提示词](reels/23/prompt.txt)

</td>
<td width="50%" valign="top">

### 24 · 奥德赛 · 爱琴海风暴

15 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/b4a1fe2e-881e-4cd7-ae71-8e7408ac0595

[原片 MP4](reels/24/video.mp4) · [原始提示词](reels/24/prompt.txt)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 25 · 创世星环 · 实时行星雕刻与宇宙生态

46 秒 · 1080p / 60 fps · GPT 6.3 Astra · [Density](https://github.com/EVEDensity)

https://github.com/user-attachments/assets/a6607f6a-b232-4022-8d2e-d7a8403e0447

[原片 MP4](reels/25/video.mp4) · [原始提示词](reels/25/prompt.txt)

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

档案的监视器和磁带模型由 Hi3D 制作。作品可转载，转载时须注明对应磁带的署名，并在转载平台 @ 作者的账号。

源代码采用 [Apache License 2.0](LICENSE)。

## 感谢

谢谢把作品放进这卷档案的作者。

<!-- thanks -->
<p><img src="docs/images/boards/thanks-head-zh-ab41131a.svg" width="99%" alt="感谢作者，按提交作品" align="top"><a href="https://github.com/EVEDensity"><img src="docs/images/boards/thanks-zh-evedensity-id-a3a43a56.svg" width="30%" alt="Density" align="top"></a><a href="https://github.com/EVEDensity"><img src="docs/images/boards/thanks-icon-github-86442443.svg" width="5%" alt="GitHub" align="top"></a><a href="https://x.com/Densitylucky"><img src="docs/images/boards/thanks-icon-x-b21ff254.svg" width="5%" alt="X" align="top"></a><a href="https://space.bilibili.com/511755561"><img src="docs/images/boards/thanks-icon-bilibili-16281a41.svg" width="5%" alt="哔哩哔哩" align="top"></a><a href="https://v.douyin.com/PNGIXYbcZZ8/"><img src="docs/images/boards/thanks-icon-douyin-35636a8a.svg" width="5%" alt="抖音" align="top"></a><a href="https://www.xiaohongshu.com/user/profile/61279004000000000100465d"><img src="docs/images/boards/thanks-icon-xiaohongshu-91d40cb8.svg" width="5%" alt="小红书" align="top"></a><img src="docs/images/boards/thanks-gap-22-6af2fe64.svg" width="22%" alt="" align="top"><img src="docs/images/boards/thanks-zh-evedensity-count-3d8b1d4b.svg" width="22%" alt="25 份" align="top"><a href="https://github.com/auraunii"><img src="docs/images/boards/thanks-zh-auraunii-id-aa829b3d.svg" width="30%" alt="auraunii" align="top"></a><a href="https://github.com/auraunii"><img src="docs/images/boards/thanks-icon-github-86442443.svg" width="5%" alt="GitHub" align="top"></a><a href="https://x.com/aura_uniiiii"><img src="docs/images/boards/thanks-icon-x-b21ff254.svg" width="5%" alt="X" align="top"></a><img src="docs/images/boards/thanks-gap-37-b70e0fa7.svg" width="37%" alt="" align="top"><img src="docs/images/boards/thanks-zh-auraunii-count-76826cd8.svg" width="22%" alt="1 份" align="top"><a href="https://github.com/cyw-one14"><img src="docs/images/boards/thanks-zh-cyw-one14-id-399a8acd.svg" width="30%" alt="eVi" align="top"></a><a href="https://github.com/cyw-one14"><img src="docs/images/boards/thanks-icon-github-86442443.svg" width="5%" alt="GitHub" align="top"></a><a href="https://x.com/Q1n9H"><img src="docs/images/boards/thanks-icon-x-b21ff254.svg" width="5%" alt="X" align="top"></a><img src="docs/images/boards/thanks-gap-37-6be745f3.svg" width="37%" alt="" align="top"><img src="docs/images/boards/thanks-zh-cyw-one14-count-76826cd8.svg" width="22%" alt="1 份" align="top"><a href="https://github.com/rqwj"><img src="docs/images/boards/thanks-zh-rqwj-id-f786e6c9.svg" width="30%" alt="qwjcool" align="top"></a><a href="https://github.com/rqwj"><img src="docs/images/boards/thanks-icon-github-86442443.svg" width="5%" alt="GitHub" align="top"></a><a href="https://x.com/qwjcool"><img src="docs/images/boards/thanks-icon-x-b21ff254.svg" width="5%" alt="X" align="top"></a><img src="docs/images/boards/thanks-gap-37-b968c8a6.svg" width="37%" alt="" align="top"><img src="docs/images/boards/thanks-zh-rqwj-count-a9714de2.svg" width="22%" alt="1 份" align="top"></p>
<!-- /thanks -->
