# 广播档案

[English](README.en.md) · [打开网页档案](https://evedensity.github.io/Density-List/)

「广播档案」是一个用 3D 磁带展示作品的网站。插入磁带即可播放视频、查看原始提示词和分段注记，或进入互动场景。

## 作品演示

### 01 · 无尽泳池

https://github.com/user-attachments/assets/badbfa09-89f7-4455-8060-1bf3b8f14345

32 秒 · GPT 6.2 Astra

[查看原片 MP4](reels/01/video.mp4) · [查看原始提示词](reels/01/prompt.txt)

## 本地运行

```sh
npm install
npm run dev
```

本地地址由 Vite 启动后显示，默认是 `http://localhost:5173/`。使用 `npm run build` 生成 `dist/`，使用 `npm run preview` 检查构建结果。

## 添加作品

每卷有一个编号目录。新增第 02 卷时，可以参考 `reels/01/` 建立如下目录。

```text
reels/
  02/
    reel.json   # 标题、发布状态、可选的拍摄参数和分段注记
    video.mp4   # 也可使用 video.webm
    prompt.txt       # UTF-8 原始提示词，可在页面中阅读和复制
    experience.html # 可独立运行的互动网页
```

`reel.json` 的最简写法如下。设为 `published: true` 后，这卷就会出现在轮圈和索引中，并开放播放。未公开的卷以问号占位。

```json
{
  "published": true,
  "title": { "zh": "第二卷", "en": "Reel Two" }
}
```

- 编号取自目录名，使用 `01`、`02`、…、`100` 这种格式。前 24 个位置预留，后续编号会按数字顺序加入轮圈。
- `title` 也可以是一个普通字符串。完整配置参见 [第 01 卷配置](reels/01/reel.json)。`notes` 里每条的 `t` 以秒为单位，点击对应时间码会跳转。`slug` 和 `text` 可以使用字符串或中英文对象。
- 可以在 `metadata.model` 填写制作模型。留空时放映页会省略这一项。
- `prompt.txt` 是一卷的完整提示词，分段注记单独写在 `reel.json`。没有 TXT 时，页面可以复制已有的分段注记。
- 将可独立运行的互动网页命名为 `experience.html`，放进同一个编号目录。放映面板会自动显示「体验场景」，在新标签页打开对应作品。
- 在中英文 README 的演示区各加一个作品条目。把 GitHub 视频附件链接单独放一行，即可在 README 中显示播放器。
- `reels/` 下识别到的素材会进入静态构建。只在本机保存的草稿素材可放在 `reels/` 之外。旧演示目录保存在 [examples/demo-reels.json](examples/demo-reels.json)。

## 项目目录

| 目录 | 职责 |
| --- | --- |
| `reels/` | 每卷的配置、视频、原始提示词与互动网页 |
| `src/data/` | 发现作品目录，生成档案索引、占位卷和时间码 |
| `src/scene/` | 轮圈、插退带、运镜、3D 模型和布光 |
| `src/scene/crt/` | CRT 画面投影、媒体加载、播放控制和备用画面 |
| `src/ui/` | 索引、放映面板、提示词和本地视频预览 |
| `src/styles/` | 基础、档案首页和放映样式 |

`src/main.js` 负责把页面控件和场景连接起来。新增作品时只需要编辑 `reels/`。

## 建模与转载署名

「广播档案」网站的 3D 建模由 Hi3D 制作。

本项目的全部内容均允许开源和转载。转载全部或部分内容时，必须明确注明署名：

> Density | AI魔法师

源代码采用 [Apache License 2.0](LICENSE)。
