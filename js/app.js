/** Connects user actions to the store and re-renders. */
(function (app) {
  'use strict';

  const { store, tasks, ui } = app;
  const { $ } = ui;
  const filters = { status: 'all', priority: 'all', query: '', sort: 'newest' };
  let editing = null;      // { id, title, priority } while a task is being edited
  let enteringId = null;   // newly added task, animated once
  let pendingDelete = null;

  const render = () => {
    ui.render(store.tasks, filters, editing, enteringId);
    enteringId = null;
  };

  function save(list, message) {
    const saved = store.commit(list);
    ui.toast(saved ? message : 'This browser is blocking storage. Changes will be lost on reload.');
  }

  function focusTask(id, action) {
    const target = $(`[data-key="${CSS.escape(`${action}:${id}`)}"]`);
    (target || $('#new-title')).focus();
  }

  /* ---------- Add ---------- */
  $('#add-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = $('#new-title');
    const task = tasks.create(input.value, form.elements.priority.value);
    $('#title-error').hidden = Boolean(task);
    input.setAttribute('aria-invalid', String(!task));
    if (!task) return input.focus();

    filters.status = filters.status === 'completed' ? 'all' : filters.status;
    enteringId = task.id;
    input.value = '';
    input.focus();
    save([task, ...store.tasks], 'Task added');
  });

  $('#new-title').addEventListener('input', (event) => {
    $('#title-error').hidden = true;
    event.target.removeAttribute('aria-invalid');
  });

  /* ---------- Edit, complete, delete ---------- */
  const list = $('#task-list');
  const idOf = (node) => node.closest('.task').dataset.id;

  function stopEditing() {
    const id = editing && editing.id;
    editing = null;
    render();
    if (id) focusTask(id, 'edit');
  }

  list.addEventListener('change', (event) => {
    if (event.target.dataset.action !== 'toggle') return;
    const { checked } = event.target;
    save(tasks.update(store.tasks, idOf(event.target), { completed: checked }),
      checked ? 'Marked completed' : 'Marked pending');
  });

  list.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action } = button.dataset;
    if (action === 'cancel') return stopEditing();

    const task = store.tasks.find((item) => item.id === idOf(button));
    if (!task) return;
    if (action === 'edit') {
      editing = { id: task.id, title: task.title, priority: task.priority };
      render();
      focusTask(task.id, 'title');
    } else if (action === 'delete') {
      pendingDelete = task.id;
      $('#delete-text').textContent = `“${task.title}” will be removed. This can’t be undone from the app.`;
      const dialog = $('#delete-dialog');
      dialog.returnValue = '';
      dialog.showModal();
    }
  });

  // Keep the draft so a background sync cannot discard what is being typed.
  list.addEventListener('input', (event) => {
    if (editing && event.target.name) editing[event.target.name] = event.target.value;
  });

  list.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && editing) stopEditing();
  });

  list.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = tasks.cleanTitle(editing.title);
    if (!title) return ui.toast('A task needs a name');
    const { id, priority } = editing;
    editing = null;
    if (store.tasks.some((task) => task.id === id)) {
      save(tasks.update(store.tasks, id, { title, priority }), 'Task updated');
    } else {
      render();
    }
    focusTask(id, 'edit');
  });

  $('#delete-dialog').addEventListener('close', (event) => {
    if (event.target.returnValue === 'confirm') {
      if (editing && editing.id === pendingDelete) editing = null;
      save(tasks.remove(store.tasks, pendingDelete), 'Task deleted');
      $('#new-title').focus();
    }
    pendingDelete = null;
  });

  /* ---------- Search, filter, sort ---------- */
  document.querySelectorAll('[data-status]').forEach((button) =>
    button.addEventListener('click', () => { filters.status = button.dataset.status; render(); }));
  $('#search').addEventListener('input', (event) => { filters.query = event.target.value; render(); });
  $('#filter-priority').addEventListener('change', (event) => { filters.priority = event.target.value; render(); });
  $('#sort').addEventListener('change', (event) => { filters.sort = event.target.value; render(); });
  $('#clear-filters').addEventListener('click', () => {
    Object.assign(filters, { status: 'all', priority: 'all', query: '' });
    $('#search').value = '';
    $('#filter-priority').value = 'all';
    render();
  });

  // Browsers may restore <select> values on reload.
  filters.sort = $('#sort').value;
  filters.priority = $('#filter-priority').value;
  filters.query = $('#search').value;

  store.subscribe(render);
  render();
})(window.TodoApp);
