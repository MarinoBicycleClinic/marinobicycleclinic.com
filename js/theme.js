(function () {
  'use strict';

  var storageKey = 'marino-theme';
  var systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  var preference;

  try {
    preference = localStorage.getItem(storageKey);
  } catch (error) {
    // Theme toggling still works for the session if browser storage is unavailable.
  }
  if (preference !== 'light' && preference !== 'dark') preference = null;

  function applyTheme() {
    var dark = preference ? preference === 'dark' : systemTheme.matches;
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');

    var buttons = document.querySelectorAll('.theme-toggle');
    for (var i = 0; i < buttons.length; i += 1) {
      var button = buttons[i];
      button.hidden = false;
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      button.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
    }
  }

  // Apply before stylesheets render to avoid a flash of the wrong theme.
  applyTheme();
  if (typeof systemTheme.addEventListener === 'function') {
    systemTheme.addEventListener('change', applyTheme);
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme();
    var buttons = document.querySelectorAll('.theme-toggle');
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].addEventListener('click', function () {
        preference = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        try {
          localStorage.setItem(storageKey, preference);
        } catch (error) {
          // Keep the choice for this page even if storage is blocked.
        }
        applyTheme();
      });
    }
  });
}());
