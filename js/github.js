/** Minimal GitHub REST API client built on fetch (Contents API). */
(function (app) {
  'use strict';

  const API = 'https://api.github.com';

  class GitHubError extends Error {
    constructor(message, status) {
      super(message);
      this.name = 'GitHubError';
      this.status = status;
    }
  }

  function explain(status, detail, headers) {
    if (status === 401) return 'GitHub rejected the token. It may be mistyped or expired.';
    if ((status === 403 || status === 429) && headers.get('x-ratelimit-remaining') === '0') {
      return 'GitHub rate limit reached. Add a token or try again later.';
    }
    if (status === 403) return 'The token is not allowed to do this. It needs Contents: read and write on this repository.';
    if (status === 404) return 'Not found. Check the owner, repository and branch, and that the token can access them.';
    return `GitHub returned an error (${status}). ${detail}`.trim();
  }

  async function request(path, { token, method = 'GET', body } = {}) {
    const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (token) headers.Authorization = `Bearer ${token}`;
    let response;
    try {
      // no-store: a cached response would carry an outdated file SHA.
      response = await fetch(API + path, { method, headers, body: body && JSON.stringify(body), cache: 'no-store' });
    } catch {
      throw new GitHubError('Could not reach GitHub. Check your connection.', 0);
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new GitHubError(explain(response.status, data.message || '', response.headers), response.status);
    }
    return data;
  }

  const repoPath = ({ owner, repo }) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const filePath = (target) => `${repoPath(target)}/contents/${target.path.split('/').map(encodeURIComponent).join('/')}`;

  /* The API transports file content as base64; these keep non-English text intact. */
  function encode(text) {
    let binary = '';
    for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
    return btoa(binary);
  }

  function decode(base64) {
    const binary = atob(base64.replace(/\s/g, ''));
    return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
  }

  /** Confirms the repository and branch exist and reports write access. */
  async function check(target, token) {
    const repo = await request(repoPath(target), { token });
    await request(`${repoPath(target)}/branches/${encodeURIComponent(target.branch)}`, { token });
    return { canWrite: Boolean(token && repo.permissions && repo.permissions.push) };
  }

  /** Returns { tasks, sha }. A missing file is an empty list with no SHA. */
  async function read(target, token) {
    let file;
    try {
      file = await request(`${filePath(target)}?ref=${encodeURIComponent(target.branch)}`, { token });
    } catch (error) {
      if (error.status === 404) return { tasks: [], sha: null };
      throw error;
    }
    // Files over 1 MB come back without content; fetch the blob instead.
    const content = file.encoding === 'base64'
      ? file.content
      : (await request(`${repoPath(target)}/git/blobs/${file.sha}`, { token })).content;

    let json;
    try {
      json = JSON.parse(decode(content) || '{"tasks":[]}');
    } catch {
      throw new GitHubError(`${target.path} is not valid JSON. Fix the file on GitHub; it has not been changed.`, 0);
    }
    const list = Array.isArray(json) ? json : json && json.tasks;
    if (!Array.isArray(list)) {
      throw new GitHubError(`${target.path} has no "tasks" list. It has not been changed.`, 0);
    }
    return { tasks: app.tasks.normalize(list), sha: file.sha };
  }

  /** Creates or updates the file. GitHub rejects the write if `sha` is stale. */
  async function write(target, token, tasks, sha, message) {
    const text = `${JSON.stringify({ version: 1, tasks }, null, 2)}\n`;
    const body = { message, content: encode(text), branch: target.branch };
    if (sha) body.sha = sha;
    const result = await request(filePath(target), { token, method: 'PUT', body });
    return result.content.sha;
  }

  app.github = { GitHubError, check, read, write };
})(window.TodoApp);
