/** Keeps the local list and the JSON file on GitHub in step. */
(function (app) {
  'use strict';

  const { store, tasks, github } = app;
  const MAX_ATTEMPTS = 5;

  let connection = null;   // { target, token, canWrite }
  let report = () => {};
  let running = false;
  let again = false;
  let timer;

  const keyOf = ({ owner, repo, branch, path }) => `${owner}/${repo}@${branch}:${path}`.toLowerCase();
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /** Describes the data commit, e.g. "data: add 1, update 2 task(s)". */
  function commitMessage(before, after) {
    const old = new Map(before.map((task) => [task.id, task]));
    const kept = after.filter((task) => old.has(task.id));
    const counts = {
      add: after.length - kept.length,
      update: kept.filter((task) => !tasks.equal([task], [old.get(task.id)])).length,
      delete: before.length - kept.length
    };
    const summary = Object.entries(counts).filter(([, n]) => n).map(([verb, n]) => `${verb} ${n}`);
    return `data: ${summary.join(', ')} task(s) from Todo app`;
  }

  /**
   * New base for read-only mode: take GitHub's version of every task that
   * matches, and keep the old one where a local change is still unsaved.
   */
  function partialBase(base, merged, remote) {
    const index = (list) => new Map(list.map((task) => [task.id, task]));
    const [b, m, r] = [index(base), index(merged), index(remote)];
    const ids = new Set([...b.keys(), ...m.keys(), ...r.keys()]);
    return [...ids].map((id) => {
      const mine = m.get(id);
      const theirs = r.get(id);
      const matches = (!mine && !theirs) || (mine && theirs && tasks.equal([mine], [theirs]));
      return matches ? theirs : b.get(id);
    }).filter(Boolean);
  }

  /**
   * Read, merge, write. GitHub answers 409 (or 422) when the file changed
   * after it was read; re-reading and merging again resolves the conflict.
   */
  async function exchange(current, local, base) {
    const { target, token, canWrite } = current;
    for (let attempt = 1; ; attempt += 1) {
      const remote = await github.read(target, token);
      // A missing file is never treated as "everything was deleted".
      const known = remote.sha ? base : [];
      const merged = tasks.merge(known, local, remote.tasks);
      const dirty = !tasks.equal(merged, remote.tasks);

      if (!dirty) return { merged, agreed: remote.tasks, sha: remote.sha, pending: false };
      if (!canWrite) {
        return { merged, agreed: partialBase(known, merged, remote.tasks), sha: remote.sha, pending: true };
      }

      try {
        const sha = await github.write(target, token, merged, remote.sha, commitMessage(remote.tasks, merged));
        return { merged, agreed: merged, sha, pending: false };
      } catch (error) {
        const conflict = error.status === 409 || error.status === 422;
        if (!conflict || attempt === MAX_ATTEMPTS) {
          if (conflict) error.message = 'The file kept changing on GitHub. Your changes are saved here; select Sync now to retry.';
          throw error;
        }
        await wait(300 * attempt);
      }
    }
  }

  async function run() {
    clearTimeout(timer);
    if (!connection) return;
    if (running) { again = true; return; }
    running = true;

    const current = connection;
    const key = keyOf(current.target);
    const snapshot = store.tasks;
    const base = store.target === key ? store.base : [];
    report({ state: 'syncing', message: 'Syncing with GitHub…' });

    try {
      const result = await exchange(current, snapshot, base);
      if (connection !== current) return;   // settings changed while waiting

      // Re-apply anything the user changed while the request was in flight.
      const latest = tasks.merge(snapshot, store.tasks, result.merged);
      store.applySync(latest, result.agreed, key);
      if (current.canWrite && !tasks.equal(latest, result.merged)) again = true;

      const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date());
      report({
        state: current.canWrite ? 'synced' : 'readonly',
        message: current.canWrite
          ? `Synced at ${time}.`
          : result.pending
            ? 'Read only. Your changes stay in this browser until you add a token with write access.'
            : `Read only. Loaded at ${time}.`,
        sha: result.sha
      });
    } catch (error) {
      if (connection !== current) return;
      const offline = error.status === 0 && !navigator.onLine;
      report({
        state: offline ? 'offline' : 'error',
        message: offline ? 'Offline. Changes are saved here and will sync when you reconnect.' : error.message
      });
    } finally {
      running = false;
      if (again) { again = false; schedule(); }
    }
  }

  function schedule(delay = 900) {
    if (!connection) return;
    clearTimeout(timer);
    timer = setTimeout(run, delay);
  }

  app.sync = {
    run,
    schedule,
    connect(next) { connection = next; return run(); },
    disconnect() { connection = null; again = false; clearTimeout(timer); },
    onStatus(listener) { report = listener; }
  };

  store.subscribe((origin) => { if (origin === 'user') schedule(); });
  window.addEventListener('online', () => schedule(0));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') schedule(0);
  });
})(window.TodoApp);
