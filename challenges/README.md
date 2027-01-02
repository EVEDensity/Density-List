# 踢馆投稿指南

每份踢馆 PR 对应一卷已发布磁带的一个新版本。先在[作品列表](../README.zh.md#已发布作品)确认编号，再把以下三个文件放进同一个新目录。可以从[首页提示词示例](../README.zh.md#踢馆投稿)开始。

新的一卷放在 `reels/<下一个编号>/`。必交 `prompt.txt`、`video.mp4` 或 `video.webm` 和 `reel.json`。有互动场景再加 `experience.html`。纯视频可参考 [04 号](../reels/04/)。`reel.json` 的 `published` 为 true，填写双语标题、作者（同下方示例）、`metadata.model` 和双语分段注记。

以挑战 **02 号《黑玻璃湾》** 为例，GitHub 用户 `octocat` 第一次投稿的目录为

```text
challenges/02/octocat-v1/
├── experience.html   # 浏览器可直接打开的单文件场景
├── prompt.txt        # 实际用于生成该版本的完整提示词
└── entry.json        # 展示署名与模型
```

挑战 01 号《无尽泳池》就把编号换成 `01`。版本名使用小写英文字母、数字和单个短横线分隔，再次投稿可用 `octocat-v2`。`original` 保留给本卷原版。PR 的文件改动放在自己的版本目录中，保留原作品和其他投稿。

### entry.json 示例

```json
{
  "author": {
    "name": "Octocat",
    "credit": "Octocat",
    "profiles": { "github": "https://github.com/octocat" }
  },
  "model": "填写实际使用的模型"
}
```

`profiles.github` 必填。写 `entry.json` 前先问作者要不要再加上 X、哔哩哔哩、抖音或小红书，没有就只留 GitHub 地址。

头像可选，默认使用 GitHub 头像。想固定头像时，把 `avatar.png`、`avatar.jpg` 或 `avatar.webp` 放在版本目录里，`author.avatar` 填对应文件名。版本选票、擂主榜和复制提示词弹窗优先显示这个文件，加载失败时依次尝试 GitHub 头像和作者名首字。README 感谢榜按收录作品统计，使用作者的 GitHub 头像。

独立演示视频可选。上传 `video.mp4` 或 `video.webm` 后，放映面板会随版本切换片源。没有独立视频时，放映面板使用该卷原片和原片的分段注记，仍可打开你提交的互动场景。`displayName` 和 `metadata` 可选，用来填写双语作品名（zh 和 en）和视频参数。未填作品名时选票显示版本目录名。

带了演示视频，`entry.json` 必须写 `notes`。放映面板的分段注记只读这个数组；留空或不写，这一版就不会出现分段。时间须非负、严格递增、小于片长。每一段都要对着成片的实际切点，包含 `t`（秒）、`slug`（短标题）和 `text`（一句说明）。`slug` 和 `text` 都写中英文。

```json
"notes": [
  {
    "t": 0,
    "slug": { "zh": "浪尖", "en": "Impact" },
    "text": {
      "zh": "贴着浪尖仰拍灯塔。",
      "en": "Low on the swell, looking up at the tower."
    }
  }
]
```

### 在 PR 提交凭证

在 PR 正文填写版本目录，附单轮生成对话截图或分享链接，再放一张效果截图、一段录屏或社媒演示链接。实时 3D 须提供下文的 WebGL 2 实测。模型、完整提示词和署名直接使用投稿文件中的内容。

投稿 PR 检查变动目录，PR 和 Pages 发布前还会执行[全库检查](../docs/archive-checks.md)。提交到本地分支后，用下面的命令自查。将 `origin/main` 替换为实际的 PR 基准分支或提交。

```sh
npm run archive:check
npm run challenge:check -- origin/main
```

这个检查验证文件结构。画面、交互和兼容性仍需浏览器实测。

### 实时 3D 场景的兼容画质

作品可以直接用 WebGL 2 渲染。使用 WebGPU 的作品须在 GPU 适配器、设备、画布或渲染初始化失败时，自动用 WebGL 2 继续运行同一份投稿。投稿应在两种渲染器都无法启动时提供重试和返回档案的入口。检查脚本不会自动移植渲染器或判定画质。

把兼容要求放进第一次发给模型的提示词。两条渲染路径应共用场景几何、相机、动画和交互状态。WebGL 2 下应保留决定作品观感的光照、阴影、材质和主要效果。性能调节优先降低分辨率、采样数和粒子数量。02 号可参考[原版的 WebGL 2 实现](../reels/02/experience.html)达到的水面、岸边浪花、灯束和材质细节。

直接使用 WebGL 2 的作品附正常运行的截图或短录屏即可。使用 WebGPU 的作品需分别在正常环境和禁用 WebGPU 的环境中打开，比较同一机位、同一场景状态下的画面，并操作主要交互。在 PR 中注明浏览器和测试方式，附兼容路径的截图或短录屏。

### 维护者切换展示版本

合并表示收录。部署后，访客可以在对应磁带的放映面板或体验场景顶部点击版本名，自行查看原版和已收录版本。最高票版本超过维护者所选版本时，成为默认展示。无票或与所选版本同票时沿用维护者设置。维护者未指定版本时，以原版为基准。投票改变擂主时，片源、提示词、体验场景、模型和署名会一起更新。

在 GitHub 打开[切换磁带展示版本](https://github.com/EVEDensity/Density-List/actions/workflows/switch-reel.yml)，点击 **Run workflow**，选择 `main`，填写磁带编号和已合并的版本目录名，再运行。工作流会校验文件、保存选择并触发网站部署。填 `original` 即可恢复原版。

合并投稿后，在仓库根目录运行一条命令即可选择 02 号的展示版本。

```sh
npm run reel:switch -- 02 octocat-v1
```

回到同一卷的原版时运行

```sh
npm run reel:switch -- 02 original
```

命令检查投稿文件，再写入该卷的 `reels/02/featured.json`。提交并推送选择文件后，GitHub Pages 自动上线。
