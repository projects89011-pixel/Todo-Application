/** Shared namespace and default GitHub location. No secrets belong here. */
window.TodoApp = window.TodoApp || {};

TodoApp.config = Object.freeze({
  owner: '',                    // detected from the *.github.io address when empty
  repo: 'todo-application',
  branch: 'main',
  path: 'data/tasks.json'
});
