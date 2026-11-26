# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A personal reading log: a single-page app in plain HTML, CSS and JavaScript (`index.html`, `style.css`, `app.js`). There is no build step, package manager, framework, linter or test suite. It's meant to run by opening `index.html` in a browser. All data lives in the browser's `localStorage`.

`mockup.html` shows the app inside three Samsung Galaxy S25-sized phone frames. It embeds `index.html` in iframes using demo mode. `mockup-preview.png` is a static capture of it.

## Running and testing

- **Use:** open `index.html` directly in Chrome or Edge.
- **Testing in the Claude browser pane:** the pane can't run the app from `file://`, because it loads only a static snapshot and `app.js` never runs. Serve the folder over HTTP instead. Neither Python nor Node is installed on this machine, so past sessions used a small PowerShell `HttpListener` script in the session scratchpad, started through a temporary `.claude/launch.json`. Delete that file when you're done.
- **Testing is manual.** Drive the app in the browser pane or run checks with `javascript_tool`. Afterwards, clear the `readingLog.*` keys from localhost `localStorage`. Use placeholder names in test data, never the user's.
- **Demo mode keeps real data safe:** `index.html?demo` loads sample data for a reader called "Alex", and `save()` does nothing.
- **Other link options:**
  - `?theme=light|dark` forces a theme.
  - `?quiet` hides the demo notice.
  - `?frame` hides scrollbars for the mockup iframes.
  - `#readingCard` / `#badgesCard` scroll to that section.

## Architecture (`app.js`)

`app.js` is a single IIFE with no modules. Its helpers are `$` (shortcut for getElementById) and `esc()`. **All user text must go through `esc()`**, because rendering builds HTML from template strings.

- **State:** one object `{ name, books, goals, earned }`, stored in localStorage under `readingLog.v1`.
  - The theme is stored under `readingLog.theme`, and the list sort under `readingLog.sort`.
  - `load()` passes every book through `normaliseBook()`, which upgrades older saved data and imports. When you add a book field, give it a default there.
- **The data flow is one-directional.** Every change mutates `state`, then calls `save()`, then `afterChange()`.
  - `afterChange()` runs `checkBadges()`, then `render(fresh)`, then shows a "Badge unlocked" toast for any new badges.
  - `render()` redraws every section from `state`. There's no partial updating.
- **What counts in stats:** only books with `status === 'finished'` and a `dateFinished` count towards stats, goals and badges. These are the `finished()` / `finishedIn(year)` helpers.
  - Books can also be `reading` or `want`.
  - `computeStats(books)` is shared by the stats row, monthly chart, Year in review and Compare years.
- **Badges:** they're defined in `BADGES` and recalculated from the current data, so deleting books can take a badge away.
  - Most badges use all-time totals. The goal badges count if any year's goal was met.
- **Book lookup:** calls the Open Library search API and loads cover images from `covers.openlibrary.org`. The genre is guessed from the book's subjects using `GENRE_HINTS`. This is the only network use.
- **Import and export:**
  - **JSON** is a full backup (including name and goals). Importing it *replaces* the whole log.
  - **CSV** holds books only. Importing it *merges* into the log, skipping duplicates by title, author and finish date.
  - `CSV_ALIASES` maps Goodreads' export columns to the app's columns.
  - The CSV parser detects whether the separator is `,` or `;`.
  - On export, cells starting with `= + - @` get a leading `'` so spreadsheets don't run them as formulas. Import removes it.
- **Theme:** colours are CSS custom properties (tokens) on `:root` in `style.css`.
  - Dark values are set twice: under `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])` and under `:root[data-theme="dark"]`.
  - An inline script in the `<head>` of `index.html` applies the saved theme before the page draws, so there's no flash of the wrong colours.

## Project rules

- The user's global instructions require a `CHANGELOG.md` entry for every session that changes files:
  - Use a dated `## YYYY-MM-DD` section, newest first. Add to today's section if it already exists.
  - Group entries under Added / Changed / Fixed / Removed.
  - Include "Not verified" and "Known issues" notes.
- The 10 genres in `GENRES` were set by the user. Don't add or rename genres without asking.
