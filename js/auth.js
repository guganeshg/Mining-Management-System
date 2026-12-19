
/**
 * Smart Mining Operation Management System
 * Django Session Authentication
 */
(function (window) {
  'use strict';

  const API_BASE = 'http://127.0.0.1:8000/api/auth';
  const SESSION_KEY = 'smoms_user_session_v1';

  function saveSession(user) {
    const session = {
      username: user.username,
      full_name: user.full_name || user.username,
      role: user.is_staff ? 'Administrator' : 'User',
      initials: (user.full_name || user.username)
        .split(' ')
        .map(word => word.charAt(0))
        .join('')
        .substring(0, 2)
        .toUpperCase()
    };

    window.sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify(session)
    );

    return session;
  }

  function readSession() {
    try {
      return JSON.parse(
        window.sessionStorage.getItem(SESSION_KEY)
      );
    } catch (error) {
      return null;
    }
  }

  function isAuthenticated() {
    return readSession() !== null;
  }

  function getCurrentUser() {
    return readSession();
  }

  async function getCsrfToken() {
    const response = await fetch(`${API_BASE}/csrf/`, {
      method: 'GET',
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error('Unable to connect to Django authentication.');
    }

    const data = await response.json();
    return data.csrfToken;
  }

  async function login(username, password) {
    try {
      const csrfToken = await getCsrfToken();

      const response = await fetch(`${API_BASE}/login/`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrfToken
        },
        body: JSON.stringify({
          username: String(username || '').trim(),
          password: String(password || '')
        })
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          ok: false,
          message: data.error || 'Login failed.'
        };
      }

      const session = saveSession(data.user);

      return {
        ok: true,
        user: session
      };

    } catch (error) {
      return {
        ok: false,
        message: 'Cannot connect to Django server. Please check that it is running.'
      };
    }
  }

  async function logout() {
    try {
      const csrfToken = await getCsrfToken();

      await fetch(`${API_BASE}/logout/`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-CSRFToken': csrfToken
        }
      });
    } catch (error) {
      console.error('Logout request failed:', error);
    }

    window.sessionStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
  }

  function requireAuth() {
    if (!isAuthenticated()) {
      window.location.replace('index.html');
      return false;
    }
    return true;
  }

  function redirectIfAuthenticated() {
    if (isAuthenticated()) {
      window.location.replace('dashboard.html');
      return true;
    }
    return false;
  }

  window.SMOMSAuth = Object.freeze({
    isAuthenticated,
    getCurrentUser,
    login,
    logout,
    requireAuth,
    redirectIfAuthenticated
  });

  document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('loginForm');
    if (!form) return;

    if (redirectIfAuthenticated()) return;

    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.getElementById('togglePasswordBtn');
    const toggleIcon = document.getElementById('togglePasswordIcon');
    const errorBanner = document.getElementById('loginError');

    if (!usernameInput || !passwordInput || !errorBanner) return;

    if (toggleBtn && toggleIcon) {
      toggleBtn.addEventListener('click', function () {
        const hidden = passwordInput.type === 'password';
        passwordInput.type = hidden ? 'text' : 'password';
        toggleIcon.className = hidden
          ? 'bi bi-eye-slash'
          : 'bi bi-eye';
      });
    }

    function clearField(input, feedbackId) {
      input.classList.remove('is-invalid');

      const feedback = document.getElementById(feedbackId);
      if (feedback) feedback.textContent = '';
    }

    usernameInput.addEventListener('input', function () {
      clearField(usernameInput, 'usernameFeedback');
      errorBanner.classList.add('d-none');
    });

    passwordInput.addEventListener('input', function () {
      clearField(passwordInput, 'passwordFeedback');
      errorBanner.classList.add('d-none');
    });

    form.addEventListener('submit', async function (event) {
      event.preventDefault();

      clearField(usernameInput, 'usernameFeedback');
      clearField(passwordInput, 'passwordFeedback');
      errorBanner.classList.add('d-none');

      const username = usernameInput.value.trim();
      const password = passwordInput.value;

      if (!username) {
        usernameInput.classList.add('is-invalid');
        document.getElementById('usernameFeedback').textContent =
          'Enter your username.';
        return;
      }

      if (!password) {
        passwordInput.classList.add('is-invalid');
        document.getElementById('passwordFeedback').textContent =
          'Enter your password.';
        return;
      }

      const submitButton = form.querySelector(
        'button[type="submit"], button:not([type])'
      );

      if (submitButton) submitButton.disabled = true;

      try {
        const result = await login(username, password);

        if (result.ok) {
          window.location.href = 'dashboard.html';
          return;
        }

        errorBanner.textContent = result.message;
        errorBanner.classList.remove('d-none');
        passwordInput.focus();

      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  });

})(window);
