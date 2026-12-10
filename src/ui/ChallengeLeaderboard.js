import { i18n } from '../i18n.js';
import { publicUrl } from '../publicUrl.js';
import { votingAvailable } from './voteApi.js';
import { championFor, readReelVotes, voteChanges } from './reelVotes.js';

const GITHUB_PROFILE = /^https:\/\/github\.com\/([a-z\d][a-z\d-]{0,38})\/?$/i;

function rankChampions(archive) {
  const champions = new Map();
  for (const { published, experienceUrl, author } of archive) {
    if (!published || !experienceUrl || !author?.name) continue;
    const profile = GITHUB_PROFILE.exec(author.profiles?.github ?? '')
      ?? GITHUB_PROFILE.exec(author.url ?? '');
    if (!profile) continue;

    const handle = profile[1].toLowerCase();
    const champion = champions.get(handle);
    if (champion) {
      champion.count += 1;
    } else {
      champions.set(handle, {
        name: author.name,
        url: `https://github.com/${profile[1]}`,
        avatar: author.avatar,
        count: 1,
      });
    }
  }

  return [...champions.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function championRow({ name, url, avatar, count }) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'leaderboard-row';
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const portrait = document.createElement('span');
  portrait.className = 'leaderboard-avatar';
  portrait.setAttribute('aria-hidden', 'true');
  portrait.textContent = Array.from(name.trim())[0]?.toUpperCase() ?? '';
  const image = document.createElement('img');
  image.alt = '';
  image.width = 36;
  image.height = 36;
  image.addEventListener('error', () => image.remove(), { once: true });
  image.src = avatar ? publicUrl(avatar) : `${url}.png?size=80`;
  portrait.append(image);

  const label = document.createElement('span');
  label.textContent = name;
  const total = document.createElement('span');
  total.className = 'leaderboard-count';
  total.textContent = i18n.t(count === 1 ? 'leaderboardOneTape' : 'leaderboardTapeCount')
    .replace('{count}', String(count));

  link.append(portrait, label, total);
  item.append(link);
  return item;
}

export function bindLeaderboard({ archive, onOpen }) {
  const toggle = document.getElementById('leaderboard-btn');
  const panel = document.getElementById('leaderboard-panel');
  const title = document.getElementById('leaderboard-label');
  const dismiss = document.getElementById('leaderboard-close');
  const list = document.getElementById('leaderboard-list');
  const empty = document.getElementById('leaderboard-empty');
  const reels = new Map(archive.filter(reel => reel.published).map(reel => [reel.id, reel]));
  const winners = new Map(reels);
  const pending = new Map();
  const supportsPopover = typeof panel.showPopover === 'function';
  toggle.hidden = !supportsPopover;

  function renderRanks() {
    const champions = rankChampions(winners.values());
    empty.hidden = champions.length > 0;
    list.hidden = champions.length === 0;
    list.replaceChildren(...champions.map(championRow));
  }

  function updateWinner(reel, counts) {
    const champion = championFor(reel, counts);
    if (winners.get(reel.id).version === champion.version) return;
    winners.set(reel.id, champion);
    renderRanks();
  }

  async function refreshReel(reel) {
    const request = readReelVotes(reel);
    pending.set(reel.id, request);
    try {
      const { counts } = await request;
      if (pending.get(reel.id) === request) updateWinner(reel, counts);
    } catch {
      // Keep the last known winner if voting is unavailable.
    } finally {
      if (pending.get(reel.id) === request) pending.delete(reel.id);
    }
  }

  voteChanges.addEventListener('change', ({ detail: { id, counts } }) => {
    const reel = reels.get(id);
    if (!reel) return;
    pending.delete(id);
    updateWinner(reel, counts);
  });

  panel.addEventListener('beforetoggle', (event) => {
    if (event.newState !== 'open') return;
    onOpen();
    if (votingAvailable) {
      for (const reel of reels.values()) {
        if (reel.versions.length > 1) refreshReel(reel);
      }
    }
  });

  return {
    get isOpen() {
      return supportsPopover && panel.matches(':popover-open');
    },
    close() {
      if (this.isOpen) panel.hidePopover();
    },
    refresh() {
      toggle.textContent = i18n.t('leaderboard');
      title.textContent = i18n.t('leaderboardHead');
      dismiss.textContent = i18n.t('close');
      empty.textContent = i18n.t('leaderboardEmpty');
      renderRanks();
    },
  };
}
