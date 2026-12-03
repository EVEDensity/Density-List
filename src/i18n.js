import { zhCatalog } from './data/zhCatalog.js';

const dict = {
  en: {
    stamp: 'BROADCAST_ARCHIVE',
    docTitle: 'Broadcast Archive',
    soundOn: '[ SOUND: ON ]',
    soundOff: '[ SOUND: OFF ]',
    index: '[ INDEX ]',
    indexHead: 'INDEX',
    close: '[ CLOSE ]',
    fold: '[ FOLD ]',
    script: '[ SCRIPT ]',
    copy: '[ COPY PROMPT ]',
    copied: '[ COPIED ]',
    copyFailed: '[ COPY FAILED ]',
    eject: '[ EJECT / BACK ]',
    test: '[ + TEST LOCAL VIDEO ]',
    clear: '[ CLEAR ]',
    drop: 'DROP TO PREVIEW',
    rec: '[ REC • PLAY ]',
    procedural: 'PROCEDURAL SIGNAL',
    formationLabel: 'Rack formation',
    meta: 'META_SCRIPT',
    formations: { skewed: 'Skewed', wave: 'Wave', shelf: 'Shelf', arc: 'Wheel' },
    metaKeys: {
      lens: 'LENS',
      body: 'BODY',
      ratio: 'RATIO',
      fps: 'FPS',
      gate: 'GATE',
      process: 'PROCESS',
    },
  },
  zh: {
    stamp: '广播档案',
    docTitle: '广播档案',
    soundOn: '[ 声音: 开 ]',
    soundOff: '[ 声音: 关 ]',
    index: '[ 索引 ]',
    indexHead: '索引',
    close: '[ 关闭 ]',
    fold: '[ 折叠 ]',
    script: '[ 脚本 ]',
    copy: '[ 复制提示词 ]',
    copied: '[ 已复制 ]',
    copyFailed: '[ 复制失败 ]',
    eject: '[ 退带 / 返回 ]',
    test: '[ + 测试本地视频 ]',
    clear: '[ 清除 ]',
    drop: '松开以预览',
    rec: '[ 录制 • 播放 ]',
    procedural: '程序信号',
    formationLabel: '磁带队形',
    meta: '提示词脚本',
    formations: { skewed: '斜列', wave: '波形', shelf: '层架', arc: '轮圈' },
    metaKeys: {
      lens: '镜头',
      body: '机身',
      ratio: '画幅',
      fps: '帧率',
      gate: '片门',
      process: '工艺',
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
  local(name) {
    return this.lang === 'zh' ? `[ 本地: ${name} ]` : `[ LOCAL: ${name} ]`;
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
  if (i18n.lang === 'zh' && zhCatalog[entry.id]?.title) return zhCatalog[entry.id].title;
  return entry.title;
}

export function promptOf(entry, index, prompt) {
  const zh = i18n.lang === 'zh' ? zhCatalog[entry?.id]?.prompts?.[index] : null;
  return {
    slug: zh?.slug || prompt.slug,
    text: zh?.text || prompt.text,
  };
}

export function metaLabel(key) {
  return i18n.t('metaKeys')[key] || key;
}
