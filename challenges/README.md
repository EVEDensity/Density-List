# 踢馆投稿指南

每份踢馆 PR 对应一卷磁带的一个新版本。先在[作品列表](../README.md#已发布作品)确认编号，再把以下三个文件放进同一个新目录。投稿者和协助投稿的 AI 都按这个结构保存文件。

以挑战 **02 号《黑玻璃湾》** 为例，GitHub 用户 `octocat` 第一次投稿的目录为

```text
challenges/02/octocat-v1/
├── experience.html   # 浏览器可直接打开的单文件场景
├── prompt.txt        # 实际用于生成该版本的完整提示词
└── entry.json        # 展示署名与模型
```

挑战 01 号《无尽泳池》就把编号换成 `01`。版本名使用小写英文字母、数字和短横线，再次投稿可用 `octocat-v2`。`original` 保留给本卷原版。PR 的文件改动放在自己的版本目录中，保留原作品和其他投稿。按[踢馆规则](https://evedensity.github.io/Density-List/challenge-rules.html)在 PR 正文附上演示与单轮生成凭证。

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

作品带独立演示时，可以把 `video.mp4` 或 `video.webm` 也放进版本目录，放映面板会随版本切换片源。可在 `entry.json` 填写 `displayName`、`metadata` 和 `notes` 提供对应的显示名称、视频参数和分段注记。

### 实时 3D 场景的兼容画质

作品可以直接用 WebGL 2 渲染。使用 WebGPU 的作品须在 GPU 适配器、设备、画布或渲染初始化失败时，自动用 WebGL 2 继续运行同一份投稿。体验页在两种渲染器都无法启动时提供重试和返回档案。

把兼容要求放进第一次发给模型的提示词。两条渲染路径应共用场景几何、相机、动画和交互状态。WebGL 2 下应保留决定作品观感的光照、阴影、材质和主要效果。性能调节优先降低分辨率、采样数和粒子数量。02 号可参考[原版的 WebGL 2 实现](../reels/02/experience.html)达到的水面、岸边浪花、灯束和材质细节。

提交前用正常环境和禁用 WebGPU 的环境分别打开作品。比较同一机位与同一场景状态下的画面，并操作主要交互。请在 PR 中注明浏览器与测试方式，附 WebGL 2 的截图或短录屏。有视频的版本仍可在放映面板提供演示。

### 维护者切换展示版本

投稿合并并部署后，访客可以在对应磁带的放映面板或体验场景顶部点击版本名，自行查看原版和已收录版本。每卷默认展示票数领先的版本，排行榜统计各作者当前领先的卷数。投票改变擂主时，当前卷的片源、提示词、体验场景、模型和署名会一起更新。

在 GitHub 打开[切换磁带展示版本](https://github.com/EVEDensity/Density-List/actions/workflows/switch-reel.yml)，点击 **Run workflow**，选择 `main`，填写磁带编号和已合并的版本目录名，再运行。工作流会校验文件、保存选择并触发网站部署。填 `original` 即可恢复原版。

合并投稿后，在仓库根目录运行一条命令即可选择 02 号的展示版本。

```sh
npm run reel:switch -- 02 octocat-v1
```

回到同一卷的原版时运行

```sh
npm run reel:switch -- 02 original
```

命令检查投稿文件，再写入该卷的 `reels/02/featured.json`。体验场景、提示词、模型和署名一起切换。提交并推送选择文件后，GitHub Pages 自动上线。投票站按总票数选择默认版本，无票或票数相同时优先保留维护者选定的版本。未选定时以原版为初始默认版本。
