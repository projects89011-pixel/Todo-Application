(function () {
  'use strict';
  const ADMIN_PIN = '2468';
  const KEY = 'todo-application:users';
  const $ = (id) => document.getElementById(id);
  const users = () => { try { const value = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(value) ? value : []; } catch { return []; } };
  function render() { $('user-list').replaceChildren(...users().map((u) => { const li = document.createElement('li'); li.textContent = u.username; return li; })); }
  $('pin-form').addEventListener('submit', (e) => { e.preventDefault(); if ($('admin-pin').value !== ADMIN_PIN) { $('pin-error').hidden = false; return; } $('pin-panel').hidden = true; $('manage-panel').hidden = false; render(); });
  $('user-form').addEventListener('submit', (e) => {
    e.preventDefault(); const username = $('username').value.trim(); const password = $('password').value;
    if (!username || !password) return;
    const list = users(); if (list.some((u) => u.username.toLowerCase() === username.toLowerCase())) { $('result').textContent = 'That username already exists.'; return; }
    list.push({ username, password }); localStorage.setItem(KEY, JSON.stringify(list)); $('user-form').reset(); $('result').textContent = `Account created for ${username}.`; render();
  });
})();
