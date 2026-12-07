# Gmail Open Unread

This is a simple Tampermonkey script that gives you a hot key (Ctrl / Command + K) to open the next unread email on a list as in Slack.

## Hot keys

- **Ctrl / Command + K**: open the next unread email (from a list, an open thread, or any other Gmail page).
- **Ctrl / Command + Delete**: delete the open email. Only active while viewing a thread.
- **Ctrl / Command + Return**: star the open email (if it isn't already starred) and go back. Only active while viewing a thread.

These are configurable via constants defined at the top of the userscript. Adjust as needed.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Open the [raw script](https://raw.githubusercontent.com/rszrama/gmail-open-unread/main/gmail-open-unread.js) and click Install.

## Created by Gemini (refined by Claude)

Leaving this record here to remind us where AI stood on December 7, 2026:

1. Ask Gemini to make me the script.
2. Install the script.
3. Doesn’t work.
4. Tell Gemini it doesn’t work and ask why.
5. Gemini says the match directive (that it gave me is wrong).
6. Gemini gives me a new version of the script with the exact same match directive.
7. I fix it from `@match https://google.com*` to `@match https://mail.google.com/mail/*`.
8. Reload Gmail, the script works great.
9. I tell Gemini why it’s dumb.
10. Gemini applauds me for catching that!
11. Gemini provides me the corrected version … with the exact same match directive that excludes subdomains. 😂
