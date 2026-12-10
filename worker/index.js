import { createHash, randomBytes } from 'node:crypto';
import { createVoteOAuth } from '../scripts/vote-oauth.js';
import catalog from './.generated/catalog.js';

const apiPath = '/api/votes';
const week = 7 * 24 * 60 * 60;
const hour = 60 * 60;
const hexSecret = /^[a-f0-9]{64}$/;
const isSecret = value => typeof value === 'string' && hexSecret.test(value);
const json = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});
const error = (message, status) => json({ error: message }, status);
const cookie = (name, value, path, maxAge) =>
  `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
const digest = token => createHash('sha256').update(token).digest('hex');

export class VoteStore {
  constructor(state, env) {
    this.env = env;
    this.sql = state.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS oauth_attempts (state TEXT PRIMARY KEY, data TEXT NOT NULL, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, account TEXT NOT NULL, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS vote_handoffs (ticket TEXT PRIMARY KEY, challenge TEXT NOT NULL, account TEXT NOT NULL, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS votes (account TEXT NOT NULL, reel TEXT NOT NULL, version TEXT NOT NULL, PRIMARY KEY(account,reel));
      CREATE INDEX IF NOT EXISTS votes_by_reel ON votes(reel,version);
    `);
    const save = (state, attempt) => {
      this.sql.exec('DELETE FROM oauth_attempts WHERE expires <= ?', Date.now());
      this.sql.exec('INSERT INTO oauth_attempts VALUES (?,?,?)', state, JSON.stringify(attempt), attempt.expires);
    };
    const take = state => {
      const [row] = this.sql.exec('DELETE FROM oauth_attempts WHERE state = ? RETURNING data', state);
      return row && JSON.parse(row.data);
    };
    this.oauth = createVoteOAuth(env, { save, take });
  }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname.slice(apiPath.length);
    const post = request.method === 'POST';
    if (!post && request.method !== 'GET') return error('Method not allowed',405);
    const origin = request.headers.get('Origin');
    const fromArchive = origin === this.env.ARCHIVE_ORIGIN;
    if (post && origin !== url.origin && !fromArchive) return error('Invalid origin',403);
    const cookies = new Map((request.headers.get('Cookie') || '').split('; ').map(pair => pair.split('=')));
    const reel = url.searchParams.get('reel');
    const version = url.searchParams.get('version');
    const versions = Object.hasOwn(catalog, reel) ? catalog[reel] : undefined;
    const bearer = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('Authorization') || '')?.[1];
    const session = fromArchive ? bearer : cookies.get('density_session');

    const authorize = /^\/authorize\/(github|x)$/.exec(path)?.[1];
    if (authorize) {
      const challenge = !post && url.searchParams.get('challenge');
      if (post ? origin !== url.origin : !isSecret(challenge)) return error('Invalid sign-in request',403);
      if (!versions?.includes(version)) return error('作品版本不存在',404);
      const attempt = this.oauth.start(authorize, url, challenge || undefined);
      if (!attempt) return error('该登录方式尚未配置',503);
      const response = post ? json({ url: attempt.url }) : new Response(null, {
        status: 303,
        headers: { Location: attempt.url, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
      });
      response.headers.set('Set-Cookie', cookie('density_state', attempt.state, apiPath + '/callback', 600));
      return response;
    }

    const callback = /^\/callback\/(github|x)$/.exec(path)?.[1];
    if (!post && callback) {
      const result = await this.oauth.finish(callback, url, cookies.get('density_state'));
      if (!result) return error('授权已失效，请重新登录',400);
      const headers = new Headers({
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'no-store',
      });
      headers.append('Set-Cookie', cookie('density_state', '', apiPath + '/callback', 0));
      if (result.account && result.handoff) {
        const ticket = randomBytes(32).toString('hex');
        this.sql.exec('DELETE FROM vote_handoffs WHERE expires <= ?', Date.now());
        this.sql.exec('INSERT INTO vote_handoffs VALUES (?,?,?,?)',
          digest(ticket), result.handoff, result.account, Date.now() + 120000);
        result.returnTo.hash = new URLSearchParams({ voteTicket: ticket }).toString();
      } else if (result.account) {
        if (session) this.sql.exec('DELETE FROM sessions WHERE token = ?', digest(session));
        const token = this.createSession(result.account, week);
        headers.append('Set-Cookie', cookie('density_session', token, apiPath, week));
      }
      headers.set('Location', result.returnTo.href);
      return new Response(null,{ status:303, headers });
    }

    if (post && path === '/exchange') {
      if (!fromArchive) return error('Invalid origin',403);
      const input = await request.json().catch(() => null);
      if (!isSecret(input?.ticket) || !isSecret(input?.verifier)) return error('授权凭证无效',400);
      const [row] = this.sql.exec(
        'DELETE FROM vote_handoffs WHERE ticket = ? AND challenge = ? AND expires > ? RETURNING account',
        digest(input.ticket), digest(input.verifier), Date.now(),
      );
      if (!row) return error('授权已失效，请重新登录',401);
      return json({ token: this.createSession(row.account, hour) });
    }

    if (path !== '/' && path !== '') return error('Not found',404);
    if (!versions) return error('该磁带未开启版本投票',404);
    const account = session && [...this.sql.exec(
      'SELECT account FROM sessions WHERE token = ? AND expires > ?', digest(session), Date.now(),
    )][0]?.account;
    if (post) {
      if (!account) return error('请先登录再投票',401);
      if (!versions.includes(version)) return error('作品版本不存在',404);
      this.sql.exec(`
        INSERT INTO votes VALUES (?,?,?)
        ON CONFLICT(account,reel) DO UPDATE SET version=excluded.version
      `, account, reel, version);
    }

    const counts = Object.fromEntries(versions.map(version => [version, 0]));
    for (const row of this.sql.exec('SELECT version, COUNT(*) AS total FROM votes WHERE reel = ? GROUP BY version', reel)) {
      if (versions.includes(row.version)) counts[row.version] = row.total;
    }
    const mine = account && [...this.sql.exec('SELECT version FROM votes WHERE account = ? AND reel = ?', account, reel)][0]?.version;
    return json({ counts, mine: versions.includes(mine) ? mine : null, authenticated: Boolean(account),
      providers: ['github','x'].filter(this.oauth.enabled) });
  }

  createSession(account, seconds) {
    const token = randomBytes(32).toString('hex');
    this.sql.exec('DELETE FROM sessions WHERE expires <= ?', Date.now());
    this.sql.exec('INSERT INTO sessions VALUES (?,?,?)', digest(token), account, Date.now() + seconds * 1000);
    return token;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === apiPath || url.pathname.startsWith(apiPath + '/')) {
      const origin = request.headers.get('Origin');
      const fromArchive = origin === env.ARCHIVE_ORIGIN;
      if (request.method === 'OPTIONS') {
        if (!fromArchive) return error('Invalid origin',403);
        return new Response(null, { status: 204, headers: {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'GET, POST',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '600',
          'Vary': 'Origin',
        } });
      }
      const response = await env.VOTES.get(env.VOTES.idFromName('archive')).fetch(request);
      if (!fromArchive) return response;
      const allowed = new Response(response.body, response);
      allowed.headers.set('Access-Control-Allow-Origin', origin);
      allowed.headers.append('Vary', 'Origin');
      return allowed;
    }
    const path = env.ARCHIVE_PATH;
    if (url.pathname === '/') return Response.redirect(new URL(path + url.search, url.origin), 302);
    if (!url.pathname.startsWith(path)) return new Response('Not found', { status:404 });
    if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed', { status:405 });
    const upstream = new URL(env.ARCHIVE_ORIGIN);
    upstream.pathname = url.pathname;
    upstream.search = url.search;
    const headers = new Headers();
    for (const name of ['Range','If-Range','If-None-Match','If-Modified-Since']) {
      if (request.headers.has(name)) headers.set(name, request.headers.get(name));
    }
    const response = await fetch(upstream, { method:request.method, headers, redirect:'manual' });
    if (!/\/assets\/experience-[\w-]+\.html$/.test(url.pathname)) return response;
    const protectedResponse = new Response(response.body,response);
    protectedResponse.headers.set('Content-Security-Policy','sandbox allow-scripts allow-pointer-lock');
    return protectedResponse;
  },
};
