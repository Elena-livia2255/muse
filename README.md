# Muse Boards

AI-assisted mood boards for creative students: suggestions that follow your **discipline** (fashion, fashion branding, textiles, interior design, communication design) and your page's **theme** (sport, 2000s, memory, rust, nature, sea, street, home); layered-collage layouts; frames and finishing touches; and an A–Z reference list. Muse only suggests: nothing goes on your page until you press Add, and it never deletes, crops or recolours your own images.

## What is in here

| Folder | What it is |
|---|---|
| `muse/` | The shared Muse code and the web prototype: `engine.js` (layouts, references, drawing), `app.js` (the panel and suggestions), `themes.js`, `topics-sport.js`, `details.js` (drawn finishing touches), `objects-drawn.js` (objects drawn per discipline), `photos.js` (the free photo library, credited in `CREDITS.md`), `index.html`, `muse.css`. Open `muse/index.html` in a browser to use the prototype. |
| `muse-indesign/` | **Muse Boards for InDesign**: a CEP panel for Adobe InDesign 2019–2025 (Mac and Windows). `src/` holds the panel and the InDesign script, `test/` a stand-in for InDesign and the test suites, plus the installers. See its `README.md`. |
| `muse-anywhere/` | **Muse Boards for Chrome and Edge**: a side panel that works next to Canva, PowerPoint for the web, Google Slides, Figma, Adobe Express or Miro; copy and paste into desktop PowerPoint, Keynote or Word. See its `README.md`. |

## Build

Python 3 only, no other tools:

```bash
python3 muse-indesign/build.py        # makes muse-indesign/Muse (the extension folder)
python3 muse-indesign/make_pack.py    # makes muse-indesign/dist/Muse-Boards-for-InDesign-tester-pack.zip
python3 muse-anywhere/build.py        # makes muse-anywhere/Muse-extension and dist/Muse-Boards-for-Chrome-and-Edge.zip
```

Built folders and zips are not kept in the repository; the build scripts recreate them from the source.

## Install

- **InDesign**: build the tester pack, unzip it, and follow its `READ ME FIRST.txt` (Mac: `Install Muse Boards.command`; Windows: `Install Muse Boards.bat`). Then in InDesign: Window > Extensions (Legacy) > Muse Boards.
- **Chrome or Edge**: build it, then `chrome://extensions` (or `edge://extensions`) > Developer mode > Load unpacked > choose `muse-anywhere/Muse-extension`.

## Tests

The panels run against stand-ins for InDesign and for Chrome in an ordinary browser: serve the repository folder (for example `python3 -m http.server 5190 --directory muse-indesign`), open `/test/index.html` (add `?win=1` for Windows-style paths) and run the suites in `muse-indesign/test/` (`flow`, `matrix`, `themes`, `topics`, `text`, `embellish`); `bash muse-indesign/test/dryrun_pack.sh` checks the installers without touching your Mac. The stand-ins prove the logic, not InDesign's or Chrome's own behaviour.

## Status

Early test versions. The InDesign panel has been installed and started in InDesign 2024 on a Mac; most features have so far been checked only against the stand-in. The Windows installers and the Chrome/Edge side panel have not yet been run on a real Windows PC or in a real Chrome.
