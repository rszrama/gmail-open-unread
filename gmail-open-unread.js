// ==UserScript==
// @name         Gmail Open Unread
// @namespace    http://tampermonkey.net
// @version      1.0
// @description  Press Cmd+K or Ctrl+K in Gmail to open the next unread message
// @match        https://mail.google.com/mail/*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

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

  function clickElement(el) {
    if (!el) return false;
    ['mousedown', 'mouseup', 'click'].forEach((type) => {
      el.dispatchEvent(
        new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          view: window,
        })
      );
    });
    return true;
  }

  function getVisibleUnreadRows() {
    // Gmail marks unread conversation rows with class "zE"
    return Array.from(document.querySelectorAll('tr.zE')).filter(
      (row) => row.offsetParent !== null
    );
  }

  function openNextUnread() {
    // 1. If currently in a list view (Inbox, Label, Search), open the first visible unread row
    const unreadRows = getVisibleUnreadRows();
    if (unreadRows.length > 0) {
      return clickElement(unreadRows[0]);
    }

    // 2. If inside an open email thread, go back to the list view first, then open the next unread row
    const backBtn = document.querySelector(
      '[gh="tl"] [act="19"], div[aria-label="Back to Inbox"], div[data-tooltip^="Back to"]'
    );

    if (backBtn && backBtn.offsetParent !== null) {
      clickElement(backBtn);

      // Wait briefly for Gmail's list DOM to reappear, then open the next unread row
      let attempts = 0;
      const timer = setInterval(() => {
        attempts++;
        const rows = getVisibleUnreadRows();
        if (rows.length > 0) {
          clearInterval(timer);
          clickElement(rows[0]);
        } else if (attempts >= 15) {
          clearInterval(timer);
        }
      }, 100);
      return true;
    }

    return false;
  }

  window.addEventListener(
    'keydown',
    function (e) {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        // Keep default Cmd/Ctrl+K behavior when typing in compose/search boxes
        if (isEditable(document.activeElement)) return;

        e.preventDefault();
        e.stopPropagation();
        openNextUnread();
      }
    },
    true
  );
})();
