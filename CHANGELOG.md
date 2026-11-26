# Changelog

## 2026-11-26

### Added
- `index.html`: page layout for the Reading Log app: yearly goal card, stats row, add/edit book form, genre breakdown, badges grid and a searchable book list. Built as a plain HTML/CSS/JS app so it runs by opening the file, with nothing to install.
- `style.css`: warm "bookish" theme with automatic dark mode and responsive layouts for tablet and phone widths. Includes the progress bar, genre bars, badge sticker styles (greyed out when locked, coloured with a pop animation when earned) and a toast popup.
- `app.js`: all app logic, with data saved in browser `localStorage` (key `readingLog.v1`).
  - Log books with title, author, pages, genre (10 fixed genres), 1–5 star rating and finish date. Books can be edited and deleted (delete asks first).
  - Stats for the selected year: books read, pages read, average length, average rating (unrated books are left out) and most-read author (most books, ties broken by pages).
  - Genre breakdown bar chart.
  - Yearly goal per year, with a progress bar and an ahead/behind-pace message for the current year.
  - 13 milestone badges (First Chapter, Bookworm, Book Dragon, Centurion, Page Turner, Page Mountain, Halfway There, Goal Crusher, Genre Explorer, Well-Read, Doorstopper, Tough Critic, Big Fan), with a "Badge unlocked!" toast when you earn one.
  - Search by title or author, filter by genre, a year picker, author autocomplete, and JSON Export/Import for backups.
  - All user text is HTML-escaped before display.
- **Second round of features** (`index.html`, `style.css`, `app.js`):
  - **Reading status:** Finished / Currently reading / Want to read, chosen in the form, plus status tabs with counts above the book list. Want-to-read books get a "Start reading" button. Only finished books count towards stats, goals and badges, so the to-read list doesn't inflate them.
  - **Page progress:** a new "Currently reading" card with a progress bar, a page box with an Update button, and a "Finished!" button. Entering the last page offers to mark the book finished. Finishing a book opens it in the form so you can add a rating.
  - **Notes and favourite quotes:** two new text boxes in the form (one quote per line). They appear in the list under a collapsible "Notes & N quotes" link.
  - **Format:** Paperback, Hardcover, Ebook or Audiobook, shown with an icon in the list. Also used as the placeholder cover.
  - **Books per month chart** for the selected year. Hover a bar to see the book and page counts.
  - **Year in review:** a popup (button in the header) with the year's books, pages, favourite book, averages, goal result, top genre and author, busiest month, formats, longest and shortest book, a random favourite quote, and badges. "Copy summary" puts a text version on the clipboard to share.
  - **Compare years:** pick any two years to see books, pages, average length, average rating, top genre, top author and goal % side by side, with the change coloured green or red.
  - **Book lookup:** searches Open Library (free, no account needed) by title or author. Picking a result fills in the title, author, page count and cover, and guesses the genre from the book's subjects.
  - **Sorting:** newest, oldest, recently added, title, author, highest rated, longest and shortest. Your choice is remembered.
  - **Light/dark mode toggle:** the header button cycles Auto → Light → Dark. It's remembered and applied before the page draws, so there's no flash of the wrong theme.
- **CSV import and export** (`index.html`, `style.css`, `app.js`):
  - The header's Export button is now a small menu: **CSV** (a spreadsheet of your books) or **JSON** (a full backup including goals). The menu closes when you pick an option or click elsewhere.
  - CSV columns are: Title, Author, Status, Pages, Current Page, Genre, Format, Rating, Date Finished, Notes, Quotes, Cover ID and Date Added. Multiple quotes share one cell, separated by line breaks. Exporting with no books gives a header-only file you can use as a template.
  - The CSV starts with a UTF-8 marker (BOM) so Excel shows accents and emoji correctly. Cells that begin with `=`, `+`, `-` or `@` get a leading `'` so spreadsheet apps don't run them as formulas, and import removes it again.
  - Import accepts `.csv` or `.json` and works out which one it is from the file name or content.
  - **CSV import adds books** to your log rather than replacing it. Books already in the log (same title, author and finish date) are skipped. You see a confirmation first that says how many books will be added, how many are duplicates, and how many rows can't be used.
  - CSV import is flexible about the file:
    - Column names can be in any order and any capitalisation.
    - It understands **Goodreads' library export** columns: My Rating, Number of Pages, Binding, Date Read, Date Added, Bookshelves, Exclusive Shelf and My Review.
    - Files that use `;` as the separator (Excel in many European locales) work too.
    - Dates can be `YYYY-MM-DD`, `YYYY/MM/DD` or `DD/MM/YYYY`. They're read month-first only when the day is unambiguous or the browser language is US English. Impossible dates such as 31/02 are rejected.
    - Status, format and genre values are matched loosely. For example "to-read" becomes Want to read, "Kindle Edition" becomes Ebook, and "sci-fi" becomes Science Fiction. Unknown genres are guessed from the genre and shelf text, falling back to Fiction.
    - Rows follow the same rules as the form: a title and an author are always needed, and finished books also need pages and a finish date.
- **Your name** (`index.html`, `style.css`, `app.js`):
  - A "✏️ Add your name" button sits next to the app title. Clicking it opens a small box with Save and Cancel; Escape also cancels. Once a name is set, the button shrinks to just ✏️.
  - The name personalises the header and the browser tab title (for example "Sam's Reading Log", or "James' Reading Log" for names ending in s). It also appears in the Year in review heading and its copied summary.
  - Extra spaces are tidied and the name is capped at 40 characters. Saving an empty box removes the name.
  - The name is stored with your books (`name` in `readingLog.v1`) and included in JSON backups. Importing an older backup that has no name keeps your current one. CSV files don't include the name, because they hold books only.
- **Phone mockup** (`mockup.html`, `mockup-preview.png`):
  - `mockup.html` shows the real app running live inside three phone frames drawn to Samsung Galaxy S25 proportions: a 6.2″ display at 1080×2340, which is a 360×780 CSS-pixel screen. Each frame has a centred punch-hole camera, an Android status bar, a gesture bar, and the volume and side keys on the right edge.
  - The three screens are: Home in light mode, Currently reading in dark mode, and Badges in light mode. Each is scrolled to its section using a link anchor, and you can scroll and tap them.
  - The frame is a simplified CSS drawing with no maker logos. On narrow screens the phones scale down so the page never scrolls sideways.
  - `mockup-preview.png` is a 755×580 capture of the mockup from the preview pane, for quick sharing.
- **Demo mode** (`app.js`): opening `index.html?demo` loads sample books for a reader called "Alex". The sample covers two years, two books in progress, two on the to-read list, and goals. It never reads or writes your saved log, theme or sort choice, and shows a "Demo mode" notice. The mockup uses it so your real data is never touched or shown.
- **Link options** (`index.html`, `app.js`, `style.css`):
  - `?theme=light|dark` forces a theme for that page.
  - `?quiet` hides the demo notice.
  - `?frame` hides the desktop scrollbar so the app looks like it does on a phone.
- `index.html`: the Badges section now has `id="badgesCard"` so it can be linked to directly.
- **Git and GitHub:** the project is now a git repository, pushed to `github.com/tanclangela-ui/readinglog20261126` on branch `main`. `.gitignore` keeps out the local `.claude/` folder (temporary test-server config). The commit author is set for this repo only, using a GitHub noreply address so no personal email is published.
- `CLAUDE.md`: a guide for future Claude Code sessions. It covers how to run and test the app, the data flow and state model in `app.js`, the CSV/JSON import rules, the theme setup and the project rules. Added so later sessions start with the context they need.

### Changed
- `app.js`: JSON import is unchanged in behaviour (it still replaces the whole log), but the confirmation now says clearly that your current books and goals will be overwritten.
- `app.js`: books saved by the first version are upgraded automatically when the app loads. They become "Finished" with format "Paperback" and empty notes and quotes. Import uses the same upgrade, so old export files still work.
- `index.html`: the book form now skips the browser's own checks and the app validates it instead. This is because the required fields change with the status (pages aren't needed for want-to-read; the date and rating only apply to finished books). Missing fields are listed in a message.
- `style.css`: on phones the header no longer sticks to the top, because it took up too much of the screen. Cards scrolled into view leave room for the sticky header on larger screens.

### Fixed
- `app.js`: the lookup's "Filled in …" message and results are now cleared when the form is saved or reset.
- `style.css`: when no message was showing, the empty notification ("toast") still peeked up as a small dark blob at the bottom of the screen. It was only pushed down, not hidden. It's now fully hidden (opacity and visibility) until a message appears. Spotted while building the mockup.

### Verified
- First version: tested in the browser pane through a local server. This covered adding 5 sample books across 2 years, stats maths, goal percentage and pace, badge unlocks, editing (badge removed when the 1-star rating changed), deleting, search, and HTML escaping.
- Second round, tested the same way:
  - Old-format saved data upgrades correctly.
  - Compare-years figures and changes are correct.
  - Monthly chart counts are correct.
  - Adding a reading book with notes and quotes works, and updating its page moves the progress from 21% to 63%.
  - Want-to-read with no pages saves; reading with no pages is rejected with a message.
  - "Finished!" moves the book into the stats and opens the edit form.
  - Title and page sorting, status tabs, and "Start reading" without a page count (asks for pages) all work.
  - The theme cycles through Auto, Light and Dark.
  - Year in review content is correct.
  - A live Open Library search for "the name of the wind" filled in the title, author, 736 pages, a cover and a Fantasy genre guess.
  - At phone width (375px) there's no sideways scrolling.
- Test data was cleared afterwards.
- CSV, tested in the browser pane:
  - An exported CSV re-imported into an empty log gave back identical books. The test data deliberately included commas, double quotes, semicolons, line breaks, accents (É), two quotes in one cell, and a title starting with `=`.
  - Importing the same CSV again was detected as all duplicates.
  - A Goodreads-style file imported 3 books with the correct status, format, genre, rating, dates and review line breaks. The 4th row was skipped because it was a finished book with no page count.
  - A semicolon-separated file with `25/03/2026` dates imported correctly, and its `31/02/2026` row was rejected.
  - A file without Title/Author columns showed a clear error.
  - The Export menu opens and closes with real clicks.
- Name, tested in the browser pane with placeholder names:
  - The name saves and shows in the header, tab title and Year in review.
  - Extra spaces are trimmed, and HTML typed into the name is shown as plain text, not run.
  - "James" gets the `'` possessive.
  - Escape cancels the edit.
  - The name survives a page reload.
  - A JSON backup without a name keeps the current one, while one with a name sets it.
  - JSON export includes the name.
  - Saving an empty name removes it.
- Mockup, checked in the browser pane at 1380×1080:
  - All three screens load the demo data (14 books this year, 8 of 13 badges) in the right theme and scrolled to the right section.
  - The app inside each phone uses the full 360px width with no sideways scrolling.
  - The saved log in browser storage was unchanged by demo mode.

### Not verified
- The browser's real file picker and download prompt for Export/Import (the tests passed files to the importer directly and captured the export in code). Not yet opened in Excel or Google Sheets.
- The "Copy summary" clipboard button wasn't clicked through.
- `mockup.html` opened straight from disk (`file://`). Testing ran over `http://localhost`. The frames use plain relative links, so they should work from disk, but this wasn't checked.
- The mockup wasn't compared against a real Galaxy S25. The frame matches the screen size and layout, not exact curves, colours or button positions. Clipboard access can be blocked when the page is opened from `file://`; the app shows a message if so.
- Opening `index.html` directly via `file://` in Chrome/Edge, which is how it's meant to be used. Testing ran over `http://localhost` because the preview pane can't load the separate CSS/JS files from `file://`.

### Known issues / design notes
- Data lives only in the browser it was entered in. Clearing site data or switching browsers loses it unless you Export first.
- Badges are recalculated from current data, so deleting books can take a badge away again.
- Count, page and genre badges use all-time totals. The goal badges count if any year's goal was reached.
- Book lookup and covers need an internet connection. Everything else works offline. Open Library page counts are a median across editions, so they may differ from your copy.
- The genre guess from Open Library subjects is a best guess; check it before saving.
- When months tie, "Busiest month" shows the earliest one.
