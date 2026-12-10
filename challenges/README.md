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

### 维护者切换展示版本

投稿合并并部署后，访客可以在对应磁带的放映面板或体验场景顶部点击版本名，自行查看原版和已收录版本。放映面板同步显示所选版本的作者、模型和提示词。下面的维护命令决定默认打开哪个版本，以及排行榜的擂主归属。

在 GitHub 打开[切换磁带展示版本](https://github.com/EVEDensity/Density-List/actions/workflows/switch-reel.yml)，点击 **Run workflow**，选择 `main`，填写磁带编号和已合并的版本目录名，再运行。工作流会校验文件、保存选择并触发网站部署。填 `original` 即可恢复原版。

合并投稿后，在仓库根目录运行一条命令即可选择 02 号的展示版本。

```sh
npm run reel:switch -- 02 octocat-v1
```

回到同一卷的原版时运行

```sh
npm run reel:switch -- 02 original
```

命令检查投稿文件，再写入该卷的 `reels/02/featured.json`。体验场景、复制的提示词、模型和署名一起切换，排行榜按当前展示作者统计。放映视频和分段注记沿用该卷原片。用 `npm run dev` 预览，提交并推送选择文件后，GitHub Pages 自动上线。首次选择之前默认展示原版。
