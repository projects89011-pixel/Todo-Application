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
  const resetForm = document.getElementById('reset-form');
  const intro = document.getElementById('auth-intro');
  const getUsers = () => { try { const v = JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  function showApp() { screen.hidden = true; app.hidden = false; }
  if (sessionStorage.getItem(LOGIN_KEY)) showApp();
  portalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (document.getElementById('portal-password').value !== PORTAL_PASSWORD) { intro.textContent = 'Incorrect portal password. Try again.'; return; }
    portalForm.hidden = true; loginForm.hidden = false; intro.textContent = 'Sign in with your username and password.';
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
    window.dispatchEvent(new CustomEvent('todo-application:user-changed', { detail: { username: user.username } }));
    showApp();
  });
  document.getElementById('show-reset')?.addEventListener('click', () => {
    document.getElementById('reset-username').value = document.getElementById('login-username').value.trim();
    loginForm.hidden = true; resetForm.hidden = false; intro.textContent = 'Enter your username and choose a new password.';
  });
  document.getElementById('back-to-login')?.addEventListener('click', () => {
    resetForm.hidden = true; loginForm.hidden = false; intro.textContent = 'Sign in with your username and password.';
  });
  resetForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('reset-username').value.trim();
    const password = document.getElementById('reset-password').value;
    const confirm = document.getElementById('reset-confirm').value;
    const error = document.getElementById('reset-error');
    const users = getUsers();
    const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (!user) { error.textContent = 'Username not found.'; error.hidden = false; return; }
    if (password !== confirm) { error.textContent = 'Passwords do not match.'; error.hidden = false; return; }
    user.password = password;
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    resetForm.reset(); resetForm.hidden = true; loginForm.hidden = false;
    document.getElementById('login-username').value = user.username;
    document.getElementById('login-password').value = '';
    intro.textContent = 'Password reset successfully. Please log in with your new password.';
  });
  document.getElementById('logout-btn')?.addEventListener('click', () => { sessionStorage.removeItem(LOGIN_KEY); location.reload(); });
})();
