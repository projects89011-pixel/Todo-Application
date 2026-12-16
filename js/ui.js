(function (app) {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const LABELS = { high: 'High', medium: 'Medium', low: 'Low' };
  let toastTimer;

  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', `#i-${name}`);
    svg.append(use);
    return svg;
  }

  function keyed(node, key, label) {
    node.dataset.key = key;
    if (label) node.setAttribute('aria-label', label);
    return node;
  }

  function iconButton(action, label, key) {
    const button = el('button', { type: 'button', className: `icon-btn ${action}`, title: action === 'edit' ? 'Edit' : 'Delete' }, [icon(action)]);
    button.dataset.action = action;
    return keyed(button, key, label);
  }

  function viewRow(task) {
    const checkbox = el('input', { type: 'checkbox', checked: task.completed });
    checkbox.dataset.action = 'toggle';
    keyed(checkbox, `toggle:${task.id}`, `Completed: ${task.title}`);

    const time = el('time', { dateTime: task.createdAt, textContent: `Created ${dateFormat.format(new Date(task.createdAt))}` });
    const meta = el('p', { className: 'task-meta' }, [
      el('span', { className: `pill pill-${task.priority}`, textContent: `${LABELS[task.priority]} priority` }),
      time,
      ...(task.dueDate ? [el('span', { className: 'due-date', textContent: `Due ${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(`${task.dueDate}T00:00:00`))}` })] : [])
    ]);

    return [
      el('label', { className: 'task-check' }, [checkbox]),
      el('div', { className: 'task-body' }, [el('p', { className: 'task-title', textContent: task.title }), meta]),
      el('div', { className: 'task-actions' }, [
        iconButton('edit', `Edit: ${task.title}`, `edit:${task.id}`),
        iconButton('delete', `Delete: ${task.title}`, `delete:${task.id}`)
      ])
    ];
  }

  function editRow(draft) {
    const input = el('input', { type: 'text', name: 'title', value: draft.title, maxLength: 200 });
    keyed(input, `title:${draft.id}`, 'Task name');
    const select = el('select', { name: 'priority' },
      Object.entries(LABELS).map(([value, label]) => el('option', { value, textContent: `${label} priority` })));
    select.value = draft.priority;
    keyed(select, `priority:${draft.id}`, 'Priority');
    const due = el('input', { type: 'date', name: 'dueDate', value: draft.dueDate || '' });
    keyed(due, `due:${draft.id}`, 'Expected completion date');
    const cancel = el('button', { type: 'button', className: 'btn', textContent: 'Cancel' });
    cancel.dataset.action = 'cancel';

    return [el('form', { className: 'edit-form', noValidate: true }, [
      input, select, due,
      el('button', { type: 'submit', className: 'btn btn-primary', textContent: 'Save' }),
      cancel
    ])];
  }

  function renderEmpty(total, filtered) {
    const narrowed = total > 0;
    $('#empty').hidden = filtered > 0;
    $('#empty-title').textContent = narrowed ? 'No tasks match' : 'No tasks yet';
    $('#empty-text').textContent = narrowed
      ? 'Try another search, status or priority.'
      : 'Type a task above, choose a priority and select Add task.';
    $('#clear-filters').hidden = !narrowed;
  }

  function render(allTasks, filters, editing, enteringId) {
    const visible = app.tasks.view(allTasks, filters);
    const totals = app.tasks.counts(allTasks);
    const list = $('#task-list');
    const active = document.activeElement;
    const focusKey = list.contains(active) ? active.dataset.key : null;
    const selection = focusKey && active.type === 'text' ? [active.selectionStart, active.selectionEnd] : null;

    const edited = editing && allTasks.find((task) => task.id === editing.id);
    if (edited && !visible.includes(edited)) visible.unshift(edited);

    list.replaceChildren(...visible.map((task) => {
      const isEditing = editing && editing.id === task.id;
      const item = el('li', { className: `task${task.completed ? ' done' : ''}${task.id === enteringId ? ' enter' : ''}` },
        isEditing ? editRow(editing) : viewRow(task));
      item.dataset.id = task.id;
      return item;
    }));

    if (focusKey) {
      const target = list.querySelector(`[data-key="${CSS.escape(focusKey)}"]`);
      if (target) {
        target.focus({ preventScroll: true });
        if (selection) target.setSelectionRange(...selection);
      }
    }

    for (const key of ['all', 'pending', 'completed']) $(`#count-${key}`).textContent = totals[key];
    $('#progress-text').textContent = totals.all
      ? `${totals.completed} of ${totals.all} completed`
      : 'Nothing on your list';
    document.querySelectorAll('[data-status]').forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.status === filters.status)));
    renderEmpty(totals.all, visible.length);
  }

  function toast(message) {
    const node = $('#toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
  }

  app.ui = { $, render, toast };
})(window.TodoApp);
