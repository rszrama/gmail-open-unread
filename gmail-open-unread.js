// ==UserScript==
// @name         Gmail Open Unread
// @namespace    https://github.com/rszrama/gmail-open-unread
// @version      1.3
// @description  Press Cmd+K or Ctrl+K in Gmail to open the next unread message
// @match        https://mail.google.com/mail/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/rszrama/gmail-open-unread/main/gmail-open-unread.js
// @downloadURL  https://raw.githubusercontent.com/rszrama/gmail-open-unread/main/gmail-open-unread.js
// ==/UserScript==

(function () {
  'use strict';

  // ---- Configuration ----------------------------------------------------
  // Hotkeys match on KeyboardEvent.code (physical key, e.g. 'KeyK', 'Backspace',
  // 'Delete', 'KeyJ'). `cmdOrCtrl` accepts either Command or Control; `shift`
  // and `alt` must match exactly.
  const HOTKEY_OPEN_UNREAD = { codes: ['KeyK'], cmdOrCtrl: true, shift: false, alt: false };
  const HOTKEY_DELETE = { codes: ['Backspace', 'Delete'], cmdOrCtrl: true, shift: false, alt: false };
  const HOTKEY_STAR_BACK = { codes: ['Enter', 'NumpadEnter'], cmdOrCtrl: true, shift: false, alt: false };
  // ------------------------------------------------------------------------

  const WAIT_TIMEOUT_MS = 3000;
  const UNREAD_SEARCH_HASH = '#search/is%3Aunread';

  let pending = null; // Guards against overlapping waits (e.g. repeated key presses).

  function isEditable(el) {
    if (!el) return false;
    const tag = el.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      el.isContentEditable
    );
  }

  function matchesHotkey(e, hk) {
    return (
      hk.codes.includes(e.code) &&
      hk.cmdOrCtrl === (e.metaKey || e.ctrlKey) &&
      hk.shift === e.shiftKey &&
      hk.alt === e.altKey
    );
  }

  function isVisible(el) {
    return !!el && el.offsetParent !== null;
  }

  function clickElement(el) {
    if (!el) return false;
    ['mousedown', 'mouseup', 'click'].forEach((type) => {
      el.dispatchEvent(
        new MouseEvent(type, { bubbles: true, cancelable: true, view: window })
      );
    });
    return true;
  }

  // Gmail marks unread conversation rows with the (obfuscated) class "zE".
  function getVisibleUnreadRows() {
    return Array.from(document.querySelectorAll('tr.zE')).filter(isVisible);
  }

  // Any visible conversation row (read or unread) means we're on a list view.
  function isListView() {
    return Array.from(document.querySelectorAll('tr.zA')).some(isVisible);
  }

  // Thread views look like #inbox/<threadId> or #search/<query>/<threadId>.
  function getThreadHashParts() {
    const hash = location.hash.split('?')[0];
    const parts = hash.split('/');
    if (parts.length >= 2 && /^[A-Za-z0-9]{16,}$/.test(parts[parts.length - 1])) {
      return parts;
    }
    return null;
  }

  function openRow(row) {
    // Prefer the subject cell so we don't hit the checkbox/star columns.
    clickElement(row.querySelector('td.xY') || row);
  }

  function waitForUnreadRow() {
    if (pending) pending.disconnect();

    const tryOpen = () => {
      const rows = getVisibleUnreadRows();
      if (rows.length === 0) return false;
      stop();
      openRow(rows[0]);
      return true;
    };

    const observer = new MutationObserver(tryOpen);
    const timer = setTimeout(stop, WAIT_TIMEOUT_MS);

    function stop() {
      observer.disconnect();
      clearTimeout(timer);
      if (pending === handle) pending = null;
    }

    const handle = { disconnect: stop };
    pending = handle;

    observer.observe(document.body, { childList: true, subtree: true });
    tryOpen();
  }

  function openNextUnread() {
    // 1. On a list view: open the first visible unread row.
    const unreadRows = getVisibleUnreadRows();
    if (unreadRows.length > 0) {
      openRow(unreadRows[0]);
      return;
    }

    // 2. Inside a thread: go back to the list (locale-independent, via the URL hash).
    const threadParts = getThreadHashParts();
    if (threadParts) {
      location.hash = threadParts.slice(0, -1).join('/');
      waitForUnreadRow();
      return;
    }

    // 3. Not on a list or thread (Settings, etc.): jump to unread mail.
    if (!isListView()) {
      location.hash = UNREAD_SEARCH_HASH;
      waitForUnreadRow();
    }
    // Otherwise we're on a list with nothing unread; do nothing.
  }

  function deleteOpenMessage() {
    if (!getThreadHashParts()) return false;
    // Toolbar delete button: act="10" is stable across locales; aria-label is the fallback.
    const candidates = document.querySelectorAll(
      '[gh="tm"] [act="10"], [gh="tm"] div[aria-label="Delete"], div[role="button"][act="10"]'
    );
    const btn = Array.from(candidates).find(isVisible);
    return clickElement(btn);
  }

  // Stars the open thread (if not already starred), then navigates back.
  function starOpenMessageAndGoBack() {
    if (!getThreadHashParts()) return false;
    // Gmail's star icon uses the (obfuscated) class "T-KT"; "T-KT-Jp" means already starred.
    const stars = Array.from(
      document.querySelectorAll('.T-KT, [role="checkbox"][aria-label*="tar"]')
    ).filter((el) => isVisible(el) && !el.closest('tr.zA'));
    const star = stars[0];
    if (star) {
      const starred =
        star.classList.contains('T-KT-Jp') || star.getAttribute('aria-checked') === 'true';
      if (!starred) clickElement(star);
    }
    // Let Gmail register the click before leaving the thread.
    setTimeout(() => history.back(), 100);
    return true;
  }

  window.addEventListener(
    'keydown',
    function (e) {
      if (e.repeat) return;
      // Keep default behavior when typing in compose/search boxes.
      if (isEditable(document.activeElement)) return;

      if (matchesHotkey(e, HOTKEY_OPEN_UNREAD)) {
        e.preventDefault();
        e.stopPropagation();
        openNextUnread();
      } else if (matchesHotkey(e, HOTKEY_STAR_BACK)) {
        if (starOpenMessageAndGoBack()) {
          e.preventDefault();
          e.stopPropagation();
        }
      } else if (matchesHotkey(e, HOTKEY_DELETE)) {
        if (deleteOpenMessage()) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    },
    true
  );
})();
