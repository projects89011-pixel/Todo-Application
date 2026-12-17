(function (app) {
  'use strict';

  const DATA_PREFIX = 'todo-application:data:user:';
  const currentUser = () => (sessionStorage.getItem('todo-application:logged-in-user') || 'guest').trim().toLowerCase();
  const keyForUser = () => DATA_PREFIX + encodeURIComponent(currentUser());
  const listeners = new Set();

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
      const saved = JSON.parse(storage.get('localStorage', keyForUser()) || '{}');
      return {
        tasks: app.tasks.normalize(saved.tasks),
        base: app.tasks.normalize(saved.base),   
        target: String(saved.target || '')      
      };
    } catch {
      return { tasks: [], base: [], target: '' };
    }
  }

  let state = read();

  window.addEventListener('todo-application:user-changed', () => {
    state = read();
    emit('user-changed');
  });

  const persist = () => storage.set('localStorage', keyForUser(), JSON.stringify(state));
  const emit = (origin) => listeners.forEach((listener) => listener(origin));

  app.storage = storage;
  app.store = {
    get tasks() { return state.tasks; },
    get base() { return state.base; },
    get target() { return state.target; },

    commit(tasks) {
      state = { ...state, tasks };
      const saved = persist();
      emit('user');
      return saved;
    },

    applySync(tasks, base, target) {
      state = { tasks, base, target };
      persist();
      emit('sync');
    },

    subscribe(listener) { listeners.add(listener); }
  };

  window.addEventListener('storage', (event) => {
    if (event.key === keyForUser()) {
      state = read();
      emit('tab');
    }
  });
})(window.TodoApp);
