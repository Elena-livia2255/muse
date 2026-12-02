# Muse Boards for Chrome and Edge

Muse as a browser side panel, so it works beside any web design tool: Canva, PowerPoint for the web, Google Slides, Figma, Adobe Express, Miro. It cannot reach into those documents, so it works the way you would by hand: **Copy** puts a suggestion on the clipboard as a picture to paste (⌘V / Ctrl+V), **Download** saves it, and a card's picture can be dragged onto the page. The same copy-and-paste takes Muse's suggestions into desktop apps (PowerPoint, Keynote, Word, the Canva app).

It is the same Muse as the web page and the InDesign panel: `build.py` copies the shared files from `../muse` (every script and stylesheet `../muse/index.html` loads) and adds `src/`.

## Install (Chrome or Edge)

1. `python3 build.py` (standard library only) makes `Muse-extension/` and `dist/Muse-Boards-for-Chrome-and-Edge.zip`.
2. `chrome://extensions` (or `edge://extensions`) → **Developer mode** on → **Load unpacked** → choose `Muse-extension`.
3. Pin it, open a design, click the Muse button: the side panel opens (`chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true})` in `sw.js`).

Testers get the zip: it holds `READ ME FIRST.txt` (from `src/readme.txt`) and the `Muse-extension` folder.

## How it works

- `src/ext-pre.js` loads first: marks the page (`html.ext`, used by `ext.css` to hide the web prototype's simulated host), sets `MUSE_PLUGIN` (no sample pictures) and shows any script error in a strip.
- `src/ext.js` loads after `app.js` and replaces a few of its functions, the way `muse-indesign/src/plugin.js` does:
  - `save()` keeps the boards in `chrome.storage.local` (`unlimitedStorage`), falling back to the panel's `localStorage`; `xLoad()` reads them back at start.
  - The board is the pictures you give Muse: drop or paste them anywhere in the panel, **＋ Add pictures**, or **Read this page**: `chrome.tabs.captureVisibleTab` of the active tab (with `activeTab`; if that is not enough, the panel asks for the optional `<all_urls>` host permission once), cropped to the middle where the design is, analysed with the shared `analyseCanvas`, and kept as one picture (the newest replaces the last). It is not listed in References.
  - `pageTexts()` returns the page's title (design tools' suffixes such as " - Canva" removed), so topic detection follows the subject of the design.
  - `addCard()` (the card's Add button, relabelled **Copy**) draws the card with the shared `elementFiles` (or the card's own preview as a fallback) and writes it to the clipboard as `image/png` (palettes also as hex text). **Download** saves the file. Each card is drawn once and kept as a data URL so it can be dragged out (`DownloadURL`, `text/uri-list`, `text/html`).
  - Everything copied is noted on the internal board, so the **Take it** tab (`exportHTML`) can save it all as a zip, plus hex codes and an `.ase` file. The Layouts tab and Shuffle are hidden: Muse cannot rearrange someone else's document.
- No network calls: the panel only uses files inside the extension. The build refuses `fetch`, `XMLHttpRequest`, `eval`, `new Function`, inline scripts and inline event attributes (Manifest V3 forbids them), and machine paths or user names in the zip.

## Tests

`test/index.html` (made by `build.py`) loads the built panel with stand-ins for the `chrome.*` APIs and the clipboard (`test/chrome_stub.js`) and a timer shim (`test/fast_timers.js`, so tests stay quick when the browser pane is hidden). Serve this folder (`.claude/launch.json` entry `muse-anywhere`, port 5192), open `/test/index.html`, then run `test/ext_test.js` in the page; `?nostorage=1` runs without `chrome.storage`.

## Limits

- Never run inside a real Chrome extension here: the stand-ins prove the panel's logic, not Chrome's own behaviour (side panel opening, the permission prompt, `captureVisibleTab`, clipboard rules, drag into other sites).
- Dropping a dragged picture into Canva or Slides depends on those sites; Copy and Paste is the dependable way.
- Muse cannot read the pictures inside a Canva or Slides document itself, only a screenshot of what is on screen, so colours from the app's own toolbars can creep in (the panel keeps the middle of the screen).
