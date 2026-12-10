import { createHash, randomBytes } from 'node:crypto';

async function requestProvider(url, { body, token, basic } = {}) {
  const headers = { Accept: 'application/json', 'User-Agent': 'Density-List' };
  if (basic) headers.Authorization = 'Basic ' + basic;
  if (token) headers.Authorization = 'Bearer ' + token;
  const form = body instanceof URLSearchParams;
  if (body) headers['Content-Type'] = form ? 'application/x-www-form-urlencoded' : 'application/json';
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    body: form ? body : body && JSON.stringify(body),
    headers,
    signal: AbortSignal.timeout(12000),
    redirect: 'manual',
  });
  if (!response.ok) throw Object.assign(new Error('OAuth provider request failed'), { status: response.status });
  return response.json();
}

const endpoints = {
  github: {
    authorization: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    profile: 'https://api.github.com/user',
  },
  x: {
    authorization: 'https://x.com/i/oauth2/authorize',
    token: 'https://api.x.com/2/oauth2/token',
    profile: 'https://api.x.com/2/users/me',
  },
};

export function createVoteOAuth(env, { save, take }, request = requestProvider) {
  const apps = {
    github: { clientId: env.GITHUB_VOTE_CLIENT_ID, secret: env.GITHUB_VOTE_CLIENT_SECRET },
    x: { clientId: env.X_VOTE_CLIENT_ID, secret: env.X_VOTE_CLIENT_SECRET },
  };
  const enabled = provider => provider === 'github'
    ? Boolean(apps.github.clientId && apps.github.secret)
    : provider === 'x' && Boolean(apps.x.clientId);

  function start(provider, url, handoff) {
    const reel = url.searchParams.get('reel') || '';
    const version = url.searchParams.get('version') || '';
    if (!enabled(provider) || !/^(0[1-9]|[1-9]\d+)$/.test(reel) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(version)) return;
    const state = randomBytes(24).toString('hex');
    const verifier = randomBytes(32).toString('base64url');
    const scene = url.searchParams.get('scene') === '1';
    const returnOrigin = handoff ? env.ARCHIVE_ORIGIN : url.origin;
    const returnTo = new URL(scene ? 'scene.html' : './', new URL(env.ARCHIVE_PATH, returnOrigin));
    if (scene) {
      returnTo.searchParams.set('reel', reel);
      returnTo.searchParams.set('version', version);
    }
    returnTo.searchParams.set('voteReel', reel);
    returnTo.searchParams.set('voteVersion', version);
    const redirectUri = url.origin + '/api/votes/callback/' + provider;
    save(state, { provider, verifier, handoff, returnTo: returnTo.href, redirectUri, expires: Date.now() + 600000 });
    const authorization = new URL(endpoints[provider].authorization);
    authorization.search = new URLSearchParams({
      response_type: 'code', client_id: apps[provider].clientId, redirect_uri: redirectUri,
      state, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
    });
    if (provider === 'x') authorization.searchParams.set('scope', 'tweet.read users.read');
    return { state, url: authorization.href };
  }

  async function finish(provider, url, cookieState) {
    const state = url.searchParams.get('state');
    if (!enabled(provider) || !state || state !== cookieState) return null;
    const attempt = take(state);
    if (attempt?.provider !== provider || attempt.expires <= Date.now() ||
        attempt.redirectUri !== url.origin + '/api/votes/callback/' + provider) return null;
    const { verifier, redirectUri } = attempt;
    const returnTo = new URL(attempt.returnTo);
    const code = url.searchParams.get('code');
    if (!code) {
      const canceled = url.searchParams.get('error') === 'access_denied';
      returnTo.searchParams.set('voteAuth', canceled ? 'cancel' : `error-${provider}-authorize`);
      return { returnTo };
    }
    let stage = 'token';
    try {
      const { clientId, secret } = apps[provider];
      const target = endpoints[provider];
      const fields = { grant_type: 'authorization_code', client_id: clientId, redirect_uri: redirectUri, code, code_verifier: verifier };
      const options = provider === 'github'
        ? { body: { ...fields, client_secret: secret } }
        : { body: new URLSearchParams(fields), basic: secret && Buffer.from(clientId + ':' + secret).toString('base64') };
      const token = await request(target.token, options);
      if (!token.access_token) throw new Error('Missing OAuth access token');
      stage = 'profile';
      const user = await request(target.profile, { token: token.access_token });
      const id = provider === 'github' ? user.id : user.data?.id;
      if (provider === 'github' ? !Number.isSafeInteger(id) : typeof id !== 'string' || !/^\d+$/.test(id)) {
        throw new Error('Missing account ID');
      }
      returnTo.searchParams.set('voteAuth', 'ok');
      return { account: (provider === 'github' ? 'gh:' : 'x:') + id, returnTo, handoff: attempt.handoff };
    } catch (error) {
      const http = /^[45][0-9]{2}$/.test(String(error?.status)) ? '-' + error.status : '';
      returnTo.searchParams.set('voteAuth', `error-${provider}-${stage}${http}`);
      return { returnTo };
    }
  }

  return { enabled, start, finish };
}
