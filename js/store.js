/** Holds the task list and keeps a copy in localStorage for offline use. */
(function (app) {
  'use strict';

  const KEY = 'todo-application:data';
  const listeners = new Set();

  /** Storage can be blocked (private mode), so every access is guarded. */
  const storage = {
    get(area, key) {
      try { return window[area].getItem(key); } catch { return null; }
    },
    set(area, key, value) {
      try { window[area].setItem(key, value); return true; } catch { return false; }
    },
    remove(area, key) {
      try { window[area].removeItem(key); } catch { /* nothing to remove */ }
    }
  };

  function read() {
    try {
      const saved = JSON.parse(storage.get('localStorage', KEY) || '{}');
      return {
        tasks: app.tasks.normalize(saved.tasks),
        base: app.tasks.normalize(saved.base),   // last version agreed with GitHub
        target: String(saved.target || '')       // which file `base` belongs to
      };
    } catch {
      return { tasks: [], base: [], target: '' };
    }
  }

  let state = read();

  const persist = () => storage.set('localStorage', KEY, JSON.stringify(state));
  const emit = (origin) => listeners.forEach((listener) => listener(origin));

  app.storage = storage;
  app.store = {
    get tasks() { return state.tasks; },
    get base() { return state.base; },
    get target() { return state.target; },

    /** A change made by the user. */
    commit(tasks) {
      state = { ...state, tasks };
      const saved = persist();
      emit('user');
      return saved;
    },

    /** The result of a sync with GitHub. */
    applySync(tasks, base, target) {
      state = { tasks, base, target };
      persist();
      emit('sync');
    },

    subscribe(listener) { listeners.add(listener); }
  };

  // Keep several open tabs consistent.
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) {
      state = read();
      emit('tab');
    }
  });
})(window.TodoApp);
