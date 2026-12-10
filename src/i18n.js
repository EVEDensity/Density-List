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
    sceneUnavailableDetail: 'Your browser could not start this version’s realtime graphics.',
    scenePlayDemo: '[ PLAY THIS VERSION’S DEMO ]',
    sceneDemoFailed: 'The demo video could not load.',
    scenePlayOriginal: '[ OPEN ORIGINAL SCENE ]',
    sceneRetry: '[ RETRY THIS SCENE ]',
    sceneBack: '[ BACK TO ARCHIVE ]',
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
    sceneUnavailableDetail: '当前浏览器未能启动这个版本的实时渲染。',
    scenePlayDemo: '[ 播放本版演示 ]',
    sceneDemoFailed: '演示视频未能加载。',
    scenePlayOriginal: '[ 体验原版场景 ]',
    sceneRetry: '[ 重试本版场景 ]',
    sceneBack: '[ 返回档案 ]',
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
