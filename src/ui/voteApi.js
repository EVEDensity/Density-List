import { i18n } from '../i18n.js';

const archiveHost = 'evedensity.github.io';
const onArchive = location.hostname === archiveHost;
const votingUrl = import.meta.env.VITE_VOTING_URL;
const apiRoot = onArchive && votingUrl ? new URL('/api/votes/', votingUrl) :
  !onArchive ? new URL('/api/votes/', location.origin) : null;
const sessionKey = 'density-vote-session';
const verifierKey = 'density-vote-verifier';
let exchange;

export const votingAvailable = Boolean(apiRoot);

async function request(path, options) {
  const response = await fetch(new URL(path, apiRoot), {
    cache: 'no-store',
    signal: AbortSignal.timeout(17000),
    credentials: onArchive ? 'omit' : 'same-origin',
    ...options,
  });
  if (!response.headers.get('Content-Type')?.includes('application/json')) {
    throw new Error(i18n.lang === 'zh' ? '当前站点未开启投票' : 'Voting is unavailable');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

export async function voteApi(path, method = 'GET') {
  const resumed = await exchange;
  const token = onArchive && sessionStorage.getItem(sessionKey);
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  const data = await request(path, { method, headers });
  if (token && method === 'GET' && data.authenticated === false) sessionStorage.removeItem(sessionKey);
  return { ...data, exchangeFailed: resumed === false };
}

const hex = bytes => Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');

export async function openAuthorization(provider, reel, version) {
  const params = new URLSearchParams({
    reel, version, scene: location.pathname.endsWith('/scene.html') ? '1' : '0',
  });
  const route = 'authorize/' + provider;
  if (!onArchive) {
    const target = await voteApi(route + '?' + params, 'POST');
    location.assign(target.url);
    return;
  }
  const verifier = hex(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  sessionStorage.setItem(verifierKey, verifier);
  params.set('challenge', hex(new Uint8Array(hash)));
  location.assign(new URL(route + '?' + params, apiRoot));
}

export function takeVoteReturn() {
  const url = new URL(location.href);
  if (!url.searchParams.has('voteAuth')) return;
  const vote = {
    reel: url.searchParams.get('voteReel'),
    version: url.searchParams.get('voteVersion'),
    status: url.searchParams.get('voteAuth'),
  };
  const ticket = new URLSearchParams(url.hash.slice(1)).get('voteTicket');
  if (ticket) url.hash = '';
  for (const key of ['voteReel', 'voteVersion', 'voteAuth']) url.searchParams.delete(key);
  history.replaceState(history.state, '', url);
  if (onArchive) {
    const verifier = sessionStorage.getItem(verifierKey);
    sessionStorage.removeItem(verifierKey);
    if (vote.status === 'ok' && apiRoot && ticket && verifier) {
      exchange = request('exchange', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket, verifier }),
      }).then(({ token }) => {
        sessionStorage.setItem(sessionKey, token);
        return true;
      }).catch(() => false);
    } else if (vote.status === 'ok') vote.status = 'error';
  }
  return vote;
}
