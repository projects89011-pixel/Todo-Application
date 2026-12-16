(function (app) {
  'use strict';

  const KEY = 'todo-application:data';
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
      const saved = JSON.parse(storage.get('localStorage', KEY) || '{}');
      return {
        tasks: app.tasks.normalize(saved.tasks),
<<<<<<< HEAD
        base: app.tasks.normalize(saved.base),   
=======
        base: app.tasks.normalize(saved.base),  
>>>>>>> e953934 (Added authentication and admin panel features)
        target: String(saved.target || '')       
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
<<<<<<< HEAD
=======

>>>>>>> e953934 (Added authentication and admin panel features)
    commit(tasks) {
      state = { ...state, tasks };
      const saved = persist();
      emit('user');
      return saved;
    },
<<<<<<< HEAD
=======

>>>>>>> e953934 (Added authentication and admin panel features)
    applySync(tasks, base, target) {
      state = { tasks, base, target };
      persist();
      emit('sync');
    },

    subscribe(listener) { listeners.add(listener); }
  };
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) {
      state = read();
      emit('tab');
    }
  });
})(window.TodoApp);
