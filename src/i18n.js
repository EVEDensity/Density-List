const dict = {
  en: {
    workVersion: 'Version',
    originalVersion: 'Original',
    stamp: 'BROADCAST_ARCHIVE',
    docTitle: 'Broadcast Archive',
    soundOn: '[ SOUND: ON ]',
    soundOff: '[ SOUND: OFF ]',
    index: '[ INDEX ]',
    indexHead: 'INDEX',
    leaderboard: '[ LEADERBOARD ]',
    leaderboardHead: 'CHALLENGE LEADERBOARD',
    leaderboardEmpty: 'No tape champions yet.',
    leaderboardOneTape: '1 tape',
    leaderboardTapeCount: '{count} tapes',
    unreleasedReel: 'Unreleased tape',
    close: '[ CLOSE ]',
    fold: '[ FOLD ]',
    script: '[ PROMPTS ]',
    copy: '[ COPY PROMPT ]',
    copied: '[ COPIED ]',
    copyFailed: '[ COPY FAILED ]',
    copyDialogTitle: '{work} · Prompt copied',
    copyDialogDescription: 'Enjoying the archive? Give the project a star on GitHub.',
    copyDialogStar: '[ STAR ON GITHUB ]',
    copyDialogChallengeTeaser: 'Can one prompt beat the champ?',
    copyDialogRules: 'Challenge rules',
    copyDialogAttribution: 'When reposting, you must credit {author} and @mention the author’s account on the platform where you repost.',
    copyDialogSocials: 'Author profiles',
    copyDialogBilibili: 'Bilibili',
    copyDialogDouyin: 'Douyin',
    copyDialogXiaohongshu: 'Xiaohongshu',
    experience: '[ OPEN EXPERIENCE ]',
    sceneUnavailable: 'The interactive scene could not start',
    sceneUnavailableDetail: 'Your browser could not start WebGPU or WebGL 2 for this version.',
    sceneRetry: '[ RETRY THIS SCENE ]',
    sceneBack: '[ BACK TO ARCHIVE ]',
    sceneCompatTitle: 'Why this looks different from the video',
    sceneCompatLead: 'The demo video is usually recorded with WebGPU. When this page cannot start WebGPU, it keeps the same scene in WebGL 2, so the water, beam, and clouds are simpler than the video. A closer match needs WebGPU actually enabled in the browser.',
    sceneCompatView: 'Chrome / Edge',
    sceneCompatStep1: 'Turn on graphics acceleration, about 1 minute. Open chrome://settings/system (Edge: edge://settings/system). Turn on “Use graphics acceleration when available”, then restart the browser. Check: after restart, the switch is still on.',
    sceneCompatStep2: 'If it is still unavailable, force the WebGPU flag, about 1 minute. Open chrome://flags/#enable-unsafe-webgpu (Edge: edge://flags/#enable-unsafe-webgpu). Change the menu from Default to Enabled, then click Relaunch at the bottom. Check: after restart, that flag still says Enabled.',
    sceneCompatStep3: 'Confirm the hardware status, about 30 seconds. Open chrome://gpu (Edge: edge://gpu). In Graphics Feature Status, find WebGPU. Check: it shows Hardware accelerated in green.',
    sceneCompatFirefoxTitle: 'Firefox',
    sceneCompatFirefox: 'Open about:config, search for dom.webgpu.enabled, double-click it to true, then restart Firefox.',
    sceneCompatSafariTitle: 'Safari (macOS / iOS)',
    sceneCompatSafari: 'Open Settings → Advanced → Feature Flags, turn on WebGPU, then quit and reopen Safari.',
    sceneCompatContextTitle: 'Secure context',
    sceneCompatContext: 'WebGPU works only on https:// or http://localhost. A LAN address such as http://192.168.x.x hides the WebGPU interface.',
    sceneCompatBuild: 'Make a submission survive without WebGPU',
    sceneCompatBuildText: 'Follow “Real-time 3D compatibility” in the submission guide. Put that requirement in the first prompt you send the model: if WebGPU fails to start, continue the same scene in WebGL 2, sharing geometry, camera, and controls, and keeping the main light and materials. For reel 02, match the original WebGL 2 implementation.',
    sceneCompatGuide: 'Open the compatibility guide',
    sceneCompatReference: 'View the reel 02 WebGL 2 reference',
    sourcePrompt: 'Original prompt',
    sourceLoading: 'Loading prompt…',
    sourceFailed: 'Could not load the prompt. Close and reopen to retry.',
    timelineNotes: 'Timeline notes',
    eject: '[ EJECT / BACK ]',
    clear: '[ CLEAR LOCAL VIDEO ]',
    drop: 'DROP TO PREVIEW',
    rec: '[ REC • PLAY ]',
    videoLoading: '[ LOADING VIDEO ]',
    standby: 'STANDBY',
    introPlay: 'Click to play',
    introDrag: 'Hold and drag to turn',
    playback: 'Playback controls',
    position: 'Playback position in seconds',
    play: '[ Play ]',
    pause: '[ Pause ]',
    paused: '[ PAUSED ]',
    ejectShort: '[ Eject ]',
    procedural: 'PROCEDURAL SIGNAL',
    filmInfo: 'FILM DETAILS',
    filmTab: '[ DETAILS ]',
    meta: 'META_SCRIPT',
    metaKeys: {
      lens: 'LENS',
      body: 'BODY',
      ratio: 'RATIO',
      fps: 'FPS',
      gate: 'GATE',
      process: 'PROCESS',
      model: 'MODEL',
      author: 'CREDIT',
      promptIdea: 'Prompt idea',
    },
  },
  zh: {
    workVersion: '场景版本',
    originalVersion: '原版',
    stamp: '广播档案',
    docTitle: '广播档案',
    soundOn: '[ 声音: 开 ]',
    soundOff: '[ 声音: 关 ]',
    index: '[ 索引 ]',
    indexHead: '索引',
    leaderboard: '[ 排行榜 ]',
    leaderboardHead: '踢馆排行榜',
    leaderboardEmpty: '暂无擂主。',
    leaderboardOneTape: '1 卷',
    leaderboardTapeCount: '{count} 卷',
    unreleasedReel: '未公开磁带',
    close: '[ 关闭 ]',
    fold: '[ 折叠 ]',
    script: '[ 提示词 ]',
    copy: '[ 复制提示词 ]',
    copied: '[ 已复制 ]',
    copyFailed: '[ 复制失败 ]',
    copyDialogTitle: '《{work}》提示词已复制',
    copyDialogDescription: '如果你喜欢这个档案，欢迎到 GitHub 给项目点个 Star。',
    copyDialogStar: '[ 去 GitHub 点 Star ]',
    copyDialogChallengeTeaser: '一条提示词，你能超越擂主吗？',
    copyDialogRules: '踢馆规则',
    copyDialogAttribution: '转载必须署名「{author}」，并 @ 作者在转载平台的账号。',
    copyDialogSocials: '作者的社交账号',
    copyDialogBilibili: '哔哩哔哩',
    copyDialogDouyin: '抖音',
    copyDialogXiaohongshu: '小红书',
    experience: '[ 体验场景 ]',
    sceneUnavailable: '互动场景暂不可用',
    sceneUnavailableDetail: '当前浏览器未能为这个版本启动 WebGPU 或 WebGL 2。',
    sceneRetry: '[ 重试本版场景 ]',
    sceneBack: '[ 返回档案 ]',
    sceneCompatTitle: '为什么和视频不一样',
    sceneCompatLead: '演示视频通常是用 WebGPU 录的。这个页面如果没能启动 WebGPU，会改用 WebGL 2 继续画同一个场景，水面、灯束和云会比视频简单。要接近视频里的效果，需要浏览器真正启用 WebGPU。',
    sceneCompatView: 'Chrome / Edge',
    sceneCompatStep1: '检查并开启图形硬件加速，约 1 分钟。地址栏输入 chrome://settings/system（Edge 输入 edge://settings/system）。打开「使用图形加速功能（如果可用）」，然后重启浏览器。确认：重启后该开关仍为开启。',
    sceneCompatStep2: '若仍不支持，强制启用 WebGPU 实验标志，约 1 分钟。地址栏输入 chrome://flags/#enable-unsafe-webgpu（Edge 输入 edge://flags/#enable-unsafe-webgpu）。把下拉菜单从 Default 改为 Enabled，再点页面底部的 Relaunch。确认：重启后该选项仍显示 Enabled。',
    sceneCompatStep3: '验证 WebGPU 硬件状态，约 30 秒。地址栏输入 chrome://gpu（Edge 输入 edge://gpu）。在页面顶部 Graphics Feature Status 里找到 WebGPU。确认：状态为绿色的 Hardware accelerated。',
    sceneCompatFirefoxTitle: 'Firefox',
    sceneCompatFirefox: '地址栏输入 about:config，搜索 dom.webgpu.enabled，双击改为 true，然后重启浏览器。',
    sceneCompatSafariTitle: 'Safari（macOS / iOS）',
    sceneCompatSafari: '打开设置 → 高级 → 功能标志（Feature Flags），勾选 WebGPU，然后彻底重启浏览器。',
    sceneCompatContextTitle: '安全上下文',
    sceneCompatContext: 'WebGPU 只在 https:// 或 http://localhost 下可用。用局域网 IP（如 http://192.168.x.x）打开时，浏览器会隐藏 WebGPU。',
    sceneCompatBuild: '让投稿在没有 WebGPU 时仍然接近视频',
    sceneCompatBuildText: '按投稿指南里的「实时 3D 场景的兼容画质」做。把那段要求放进第一次发给模型的提示词：WebGPU 启动失败时，用 WebGL 2 继续同一场景，共用几何、相机和交互，并保留主要光影。02 号对照原版的 WebGL 2 实现。',
    sceneCompatGuide: '打开兼容教程',
    sceneCompatReference: '查看 02 号 WebGL 2 参考实现',
    sourcePrompt: '原始提示词',
    sourceLoading: '正在读取提示词…',
    sourceFailed: '提示词读取失败。收起后重新打开即可重试。',
    timelineNotes: '分段注记',
    eject: '[ 退带 / 返回 ]',
    clear: '[ 清除本地视频 ]',
    drop: '松开以预览',
    rec: '[ 录制 • 播放 ]',
    videoLoading: '[ 原片加载中 ]',
    standby: '待机',
    introPlay: '点击播放',
    introDrag: '按住拖动查看',
    playback: '播放控制',
    position: '播放进度（秒）',
    play: '[ 播放 ]',
    pause: '[ 暂停 ]',
    paused: '[ 已暂停 ]',
    ejectShort: '[ 退带 ]',
    procedural: '程序信号',
    filmInfo: '作品信息',
    filmTab: '[ 作品信息 ]',
    meta: '提示词脚本',
    metaKeys: {
      lens: '镜头',
      body: '机身',
      ratio: '画幅',
      fps: '帧率',
      gate: '片门',
      process: '工艺',
      model: '模型',
      author: '署名',
      promptIdea: '提示词思路',
    },
  },
};

function initialLang() {
  const saved = localStorage.getItem('broadcast-archive-lang');
  if (saved === 'en' || saved === 'zh') return saved;
  return navigator.language?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export const i18n = {
  lang: initialLang(),
  listeners: new Set(),
  t(key) {
    return dict[this.lang]?.[key] ?? dict.en[key] ?? key;
  },
  set(lang) {
    if (lang !== 'en' && lang !== 'zh') return;
    if (lang === this.lang) return;
    this.lang = lang;
    localStorage.setItem('broadcast-archive-lang', lang);
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    this.listeners.forEach((fn) => fn(lang));
  },
  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },
};

document.documentElement.lang = i18n.lang === 'zh' ? 'zh-CN' : 'en';

export function titleOf(entry) {
  if (!entry) return '';
  if (!entry.published) return '?';
  return localized(entry.title);
}

export function localized(value) {
  if (typeof value === 'string') return value;
  return value?.[i18n.lang] || value?.en || value?.zh || '';
}

export function metaLabel(key) {
  return i18n.t('metaKeys')[key] || key;
}
