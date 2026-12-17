(function (app) {
  'use strict';

  const { config, storage, sync, github, ui } = app;
  const { $ } = ui;
  const dialog = $('#github-dialog');
  const form = $('#github-form');
  const error = $('#github-error');
  const field = (name) => form.elements.namedItem(name);
  const LOGIN_KEY = 'todo-application:logged-in-user';

  const SETTINGS_KEY = 'todo-application:github:shared:settings';
  const TOKEN_KEY = 'todo-application:github:shared:token';
  let username = '';
  let baseTarget = null;
  let target = null;
  let connectionVersion = 0;

  const currentUser = () => (sessionStorage.getItem(LOGIN_KEY) || '').trim();
  const savedTarget = () => {
    try {
      const value = JSON.parse(storage.get('localStorage', SETTINGS_KEY) || 'null');
      return value && value.owner && value.repo && value.branch && value.path ? value : null;
    } catch { return null; }
  };
  const savedToken = () => storage.get('localStorage', TOKEN_KEY) || '';

  function targetForUser(user) {
    const safeUser = encodeURIComponent(String(user).trim().toLowerCase());
    const folder = baseTarget.path.replace(/\/+$/, '');
    return { ...baseTarget, path: `${folder}/${safeUser}/tasks.json` };
  }

  function showConnected(connected) {
    $('#connect-btn').textContent = connected ? 'GitHub settings' : 'Connect GitHub repository';
    $('#sync-btn').hidden = !connected;
    $('#disconnect-btn').hidden = !connected;
  }

  function status(state, message, sha) {
    const node = $('#sync-status');
    node.dataset.state = state;
    node.textContent = message;
    $('#sync-btn').disabled = state === 'syncing';
    if (sha !== undefined && target) {
      $('#sync-file').hidden = false;
      $('#sync-file').textContent = `${target.owner}/${target.repo} · ${target.path}${sha ? ` · ${sha.slice(0, 7)}` : ''}`;
    } else if (!target) {
      $('#sync-file').hidden = true;
      $('#sync-file').textContent = '';
    }
  }

  sync.onStatus(({ state, message, sha }) => status(state, message, sha));

  async function connect(next, token, user, version) {
    const result = await github.check(next, token);
    if (version !== connectionVersion || user !== username) return;
    target = next;
    sync.connect({ target, token, canWrite: result.canWrite });
    showConnected(true);
  }

  function openSettings() {
    const current = baseTarget || savedTarget() || { owner: '', repo: config.repo, branch: config.branch, path: 'data/users' };
    for (const name of ['owner', 'repo', 'branch', 'path']) field(name).value = current[name];
    field('token').value = savedToken();
    field('remember').checked = Boolean(savedToken());
    error.hidden = true;
    dialog.showModal();
  }

  $('#connect-btn').addEventListener('click', openSettings);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const next = {};
    for (const name of ['owner', 'repo', 'branch', 'path']) {
      next[name] = field(name).value.trim().replace(/^\/+|\/+$/g, '');
      if (!next[name]) {
        error.textContent = 'Fill in owner, repository, branch and base folder path.';
        error.hidden = false;
        return field(name).focus();
      }
    }
    const token = field('token').value.trim();
    const button = $('#save-btn');
    const version = connectionVersion;
    button.disabled = true;
    error.hidden = true;
    try {
      await github.check({ ...next, path: `${next.path}/connection-check.json` }, token);
      if (version !== connectionVersion) return;
      baseTarget = next;
      storage.set('localStorage', SETTINGS_KEY, JSON.stringify(next));
      storage.set('localStorage', TOKEN_KEY, token);
      if (username) {
        const userTarget = targetForUser(username);
        const result = await github.check(userTarget, token);
        target = userTarget;
        sync.connect({ target, token, canWrite: result.canWrite });
        showConnected(true);
      }
      dialog.close();
    } catch (failure) {
      error.textContent = failure.message;
      error.hidden = false;
    } finally {
      button.disabled = false;
    }
  });

  $('#cancel-btn').addEventListener('click', () => dialog.close());
  $('#disconnect-btn').addEventListener('click', () => {
    sync.disconnect();
    storage.remove('localStorage', SETTINGS_KEY);
    storage.remove('localStorage', TOKEN_KEY);
    baseTarget = null;
    target = null;
    showConnected(false);
    status('local', 'GitHub disconnected. Each user’s tasks remain saved in this browser.');
    dialog.close();
  });
  $('#sync-btn').addEventListener('click', () => { if (target) sync.run(); });

  async function activateUser(user) {
    connectionVersion++;
    const version = connectionVersion;
    sync.disconnect();
    username = user;
    target = null;
    showConnected(false);
    if (!user) {
      status('local', 'Log in to sync this user’s tasks with GitHub.');
      return;
    }
    baseTarget = savedTarget();
    if (!baseTarget) {
      status('local', 'Connect the application to its shared GitHub repository once. Each user will have a separate task file.');
      return;
    }
    const userTarget = targetForUser(user);
    status('syncing', `Loading ${user}’s tasks from the shared GitHub repository…`);
    try {
      await connect(userTarget, savedToken(), user, version);
    } catch (failure) {
      if (version !== connectionVersion) return;
      status('error', failure.message);
      sync.connect({ target: userTarget, token: savedToken(), canWrite: Boolean(savedToken()) });
      showConnected(true);
    }
  }

  window.addEventListener('todo-application:user-changed', (event) => activateUser(event.detail?.username || currentUser()));
  activateUser(currentUser());
})(window.TodoApp);
