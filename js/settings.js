/** "Connect GitHub" dialog and the sync status panel. */
(function (app) {
  'use strict';

  const { config, storage, sync, github, ui } = app;
  const { $ } = ui;
  const SETTINGS_KEY = 'todo-application:github';
  const TOKEN_KEY = 'todo-application:token';

  const dialog = $('#github-dialog');
  const form = $('#github-form');
  const error = $('#github-error');
  const field = (name) => form.elements.namedItem(name);
  let target = null;

  /** On https://<owner>.github.io/<repo>/ the location tells us both names. */
  function detect() {
    const host = location.hostname.match(/^([^.]+)\.github\.io$/i);
    return {
      owner: config.owner || (host ? host[1] : ''),
      repo: (host && location.pathname.split('/')[1]) || config.repo,
      branch: config.branch,
      path: config.path
    };
  }

  function savedTarget() {
    try {
      const saved = JSON.parse(storage.get('localStorage', SETTINGS_KEY));
      return saved && saved.owner && saved.repo && saved.branch && saved.path ? saved : null;
    } catch {
      return null;
    }
  }

  const savedToken = () => storage.get('sessionStorage', TOKEN_KEY) || storage.get('localStorage', TOKEN_KEY) || '';

  function storeToken(token, remember) {
    storage.remove('sessionStorage', TOKEN_KEY);
    storage.remove('localStorage', TOKEN_KEY);
    if (token) storage.set(remember ? 'localStorage' : 'sessionStorage', TOKEN_KEY, token);
  }

  function showConnected(connected) {
    $('#connect-btn').textContent = connected ? 'GitHub settings' : 'Connect GitHub';
    $('#sync-btn').hidden = !connected;
    $('#disconnect-btn').hidden = !connected;
    $('#save-btn').textContent = connected ? 'Save' : 'Connect';
  }

  sync.onStatus(({ state, message, sha }) => {
    const status = $('#sync-status');
    status.dataset.state = state;
    status.textContent = message;
    $('#sync-btn').disabled = state === 'syncing';
    if (sha !== undefined && target) {
      const file = $('#sync-file');
      file.hidden = false;
      file.textContent = `${target.owner}/${target.repo} · ${target.path}${sha ? ` · ${sha.slice(0, 7)}` : ''}`;
    }
  });

  async function connect(next, token) {
    const { canWrite } = await github.check(next, token);
    target = next;
    showConnected(true);
    sync.connect({ target, token, canWrite });
  }

  $('#connect-btn').addEventListener('click', () => {
    const current = target || savedTarget() || detect();
    for (const name of ['owner', 'repo', 'branch', 'path']) field(name).value = current[name];
    field('token').value = savedToken();
    field('remember').checked = Boolean(storage.get('localStorage', TOKEN_KEY));
    error.hidden = true;
    dialog.showModal();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const next = {};
    for (const name of ['owner', 'repo', 'branch', 'path']) {
      next[name] = field(name).value.trim().replace(/^\/+|\/+$/g, '');
      if (!next[name]) {
        error.textContent = 'Fill in owner, repository, branch and file path.';
        error.hidden = false;
        return field(name).focus();
      }
    }
    const token = field('token').value.trim();
    const button = $('#save-btn');
    button.disabled = true;
    error.hidden = true;
    try {
      await connect(next, token);
      storage.set('localStorage', SETTINGS_KEY, JSON.stringify(next));
      storeToken(token, field('remember').checked);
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
    storeToken('', false);
    storage.remove('localStorage', SETTINGS_KEY);
    target = null;
    showConnected(false);
    $('#sync-file').hidden = true;
    const status = $('#sync-status');
    status.dataset.state = 'local';
    status.textContent = 'Disconnected. Tasks are saved in this browser only.';
    dialog.close();
  });

  $('#sync-btn').addEventListener('click', () => (target ? sync.run() : null));

  // Reconnect on load: saved settings, or the repository that hosts this page.
  const initial = savedTarget() || detect();
  if (initial.owner) {
    target = initial;
    showConnected(true);
    connect(initial, savedToken()).catch((failure) => {
      const status = $('#sync-status');
      status.dataset.state = 'error';
      status.textContent = failure.message;
      // Stay connected so "Sync now" can retry once the cause is fixed.
      sync.connect({ target: initial, token: savedToken(), canWrite: Boolean(savedToken()) });
    });
  }
})(window.TodoApp);
