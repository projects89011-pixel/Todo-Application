(function () {
  'use strict';
  const PORTAL_PASSWORD = 'portal@2026';
  const USERS_KEY = 'todo-application:users';
  const LOGIN_KEY = 'todo-application:logged-in-user';
  const screen = document.getElementById('auth-screen');
  const app = document.getElementById('todo-app');
  if (!screen || !app) return;
  const portalForm = document.getElementById('portal-form');
  const loginForm = document.getElementById('user-login-form');
  const intro = document.getElementById('auth-intro');
  const getUsers = () => { try { const v = JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  function showApp() { screen.hidden = true; app.hidden = false; }
  if (sessionStorage.getItem(LOGIN_KEY)) showApp();
  portalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (document.getElementById('portal-password').value !== PORTAL_PASSWORD) { intro.textContent = 'Incorrect portal password. Try again.'; return; }
    portalForm.hidden = true; loginForm.hidden = false; intro.textContent = 'Sign in with the username and password provided by your administrator.';
    document.getElementById('login-username').focus();
  });
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const user = getUsers().find((u) => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    document.getElementById('login-error').hidden = Boolean(user);
    if (!user) return;
    sessionStorage.setItem(LOGIN_KEY, user.username);
    showApp();
  });
  document.getElementById('logout-btn')?.addEventListener('click', () => { sessionStorage.removeItem(LOGIN_KEY); location.reload(); });
})();
