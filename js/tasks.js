/** Pure task logic: no DOM, storage or network access. */
(function (app) {
  'use strict';

  const PRIORITY_RANK = { high: 3, medium: 2, low: 1 };
  const MAX_TITLE = 200;

  const now = () => new Date().toISOString();

  const newId = () =>
    (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

  const cleanTitle = (value) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE);

  const cleanPriority = (value) => (Object.hasOwn(PRIORITY_RANK, value) ? value : 'medium');

  const validDate = (value, fallback) => (Number.isNaN(Date.parse(value)) ? fallback : value);

  /** Turns untrusted data (JSON file, localStorage) into a safe task list. */
  function normalize(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const result = [];
    for (const item of list) {
      const title = cleanTitle(item && item.title);
      const id = String((item && item.id) || '');
      if (!title || !id || seen.has(id)) continue;
      seen.add(id);
      const createdAt = validDate(item.createdAt, new Date(0).toISOString());
      result.push({
        id,
        title,
        priority: cleanPriority(item.priority),
        completed: item.completed === true,
        createdAt,
        updatedAt: validDate(item.updatedAt, createdAt)
      });
    }
    return result;
  }

  function create(title, priority) {
    const clean = cleanTitle(title);
    if (!clean) return null;
    const stamp = now();
    return { id: newId(), title: clean, priority: cleanPriority(priority), completed: false, createdAt: stamp, updatedAt: stamp };
  }

  const update = (list, id, changes) =>
    list.map((task) => (task.id === id ? { ...task, ...changes, updatedAt: now() } : task));

  const remove = (list, id) => list.filter((task) => task.id !== id);

  function counts(list) {
    const completed = list.filter((task) => task.completed).length;
    return { all: list.length, completed, pending: list.length - completed };
  }

  const byNewest = (a, b) => b.createdAt.localeCompare(a.createdAt);

  const SORTERS = {
    newest: byNewest,
    oldest: (a, b) => -byNewest(a, b),
    'priority-desc': (a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || byNewest(a, b),
    'priority-asc': (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || byNewest(a, b),
    title: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true })
  };

  function view(list, { status, priority, query, sort }) {
    const needle = query.trim().toLocaleLowerCase();
    return list
      .filter((task) => status === 'all' || task.completed === (status === 'completed'))
      .filter((task) => priority === 'all' || task.priority === priority)
      .filter((task) => task.title.toLocaleLowerCase().includes(needle))
      .sort(SORTERS[sort] || byNewest);
  }

  const same = (a, b) =>
    a === b || Boolean(a && b &&
      a.title === b.title && a.priority === b.priority &&
      a.completed === b.completed && a.createdAt === b.createdAt);

  const equal = (a, b) => {
    if (a.length !== b.length) return false;
    const map = new Map(b.map((task) => [task.id, task]));
    return a.every((task) => same(task, map.get(task.id)));
  };

  /**
   * Three-way merge. `base` is what both sides last agreed on.
   * A side that did not change a task yields to the side that did.
   * If both changed it, an edit beats a delete and the newer edit wins.
   */
  function merge(base, local, remote) {
    const index = (list) => new Map(list.map((task) => [task.id, task]));
    const [b, l, r] = [index(base), index(local), index(remote)];
    const result = [];
    for (const id of new Set([...r.keys(), ...l.keys()])) {
      const was = b.get(id);
      const mine = l.get(id);
      const theirs = r.get(id);
      let winner;
      if (same(mine, theirs)) winner = theirs;
      else if (same(mine, was)) winner = theirs;
      else if (same(theirs, was)) winner = mine;
      else if (!mine || !theirs) winner = mine || theirs;
      else winner = mine.updatedAt >= theirs.updatedAt ? mine : theirs;
      if (winner) result.push(winner);
    }
    return result;
  }

  app.tasks = { normalize, create, update, remove, counts, view, merge, equal, cleanTitle };
})(window.TodoApp);
