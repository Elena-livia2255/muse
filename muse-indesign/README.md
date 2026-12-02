# Muse Boards for InDesign

Muse as a panel inside InDesign. It reads the images on the page you are working on, suggests fabrics, colours, objects, pictures, patterns and backdrops, and puts what you choose straight into your document. You stay in control: Muse only suggests until you press **Add**.

Built for InDesign 2024 (19.x). The manifest allows InDesign 2019 and newer. It is a CEP panel, the older kind of InDesign extension, because Muse's screens need a full web view that InDesign's newer UXP panels do not provide yet.

## Install (Mac)

1. **Save your work and quit InDesign.** (Muse does not touch an open document, but InDesign only looks for new extensions when it starts.)
2. Double-click **Install Muse Boards.command**. If macOS asks, allow it to run. It
   - copies the `Muse` folder to `~/Library/Application Support/Adobe/CEP/extensions/com.muse.moodboard`, and
   - switches on InDesign's developer setting `PlayerDebugMode`, which InDesign needs before it will load an extension that Adobe has not signed. This is the standard step for any extension you build yourself.
3. Open InDesign, open a document, choose **Window > Extensions (Legacy) > Muse Boards**.
4. In the panel, open the **Me** tab. **InDesign connection** is the first thing on it and checks itself: every line should have a green tick. If one has a red cross, press **Copy report** and send it to Claude. (The small dot next to your document name at the top of the panel is green when Muse is connected; click it to open the same details.)

To remove it, double-click **Uninstall Muse Boards.command**.

Prefer to do it by hand? Copy the `Muse` folder to the path above and run
`for v in 9 10 11 12; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done` in Terminal.

## Using it

- **Put images on a spread.** Muse reads the colours and mood of the images on the active spread (not the whole document) and builds suggestions around them. Pick your discipline at the top, or leave it on Auto, and describe the vibe if you like.
- **Add** places a suggestion on the spread as a normal frame at a free spot. Fabrics, objects, patterns and pictures come in as picture frames, **Colours** become swatches named `Muse #RRGGBB` plus a strip of colour frames, **Backdrops** become a page-sized picture on its own layer behind everything.
- **Replace** swaps the picture inside a frame Muse added: select that frame in InDesign first, then press Replace on a card. **Recolour** (on a card, or the button at the top when a Muse frame is selected) changes the colours of a suggestion to suit your page.
- **Shuffle** and **Layouts** rearrange what is on the spread. They move and scale frames; the new collage layouts also set a slight tilt on cut-outs (PNGs with a transparent background, up to 7 degrees, switch it off in Layouts) and change which picture is in front of which. No frame is added, removed, replaced or cropped, and locked frames stay where they are. A caption beside a picture, a colour block behind it, a frame and any little design pinned on it travel with it. Layouts show Keep and Cancel.
- **Details** (the tab after Objects) holds finishing touches that Muse draws in the board's own colours and for the page's theme: washi, masking, clear and glitter tape, torn paper, a handwritten note, woven labels, swing tags, colour chips with the board's colours and codes, postage and ink stamps, film strips, photo corners, running stitches, pins, safety pins, paper clips, staples, ink marks, and theme pieces (stencilled numbers and chenille patches for sport and street, pressed leaves and twine for nature, rhinestones, chrome stars and butterfly clips for the 2000s). Labels, tickets, notes and stamps carry the theme's own words ("GAME DAY", "ARCHIVE No. 07"). **Add** pins one on the selected photo. **Embellish my page** (also in the top bar) frames about two photos in five (an offset colour block, a double block, a polaroid border or an offset outline, in the board's colours, softened) and pins three to seven details (tape across an edge, photo corners on two corners, labels and stamps on a corner, notes and film beside a photo), never over text or each other. It is one Undo step with **Keep** and **Cancel**; pressing it again before Keep makes another mix. The four **Frame photos** buttons frame the selected photos (or a few of the bigger ones); a frame is made on the picture's own layer, directly behind it, and **Remove Muse frames** takes them away.
- **References**: Muse cannot tell where a picture came from, so for each of your images you pick where it is from (website, Pinterest pin, photograph, book or magazine, your own work, something else) and fill in the boxes, which follow the order of the finished reference (the format is shown above them; boxes marked * are needed). Muse writes the reference in Harvard, APA 7 or MLA 9 and keeps your full list in alphabetical order (✕ takes one out of the list, the image stays; "put it back" restores it; saved in the document): **Copy list**, **Download Word (.docx)** (titles in italics, hanging indent) or **.txt**, or **Insert references into InDesign**. On a Mac, for a downloaded file Muse can offer the web address macOS saved with it (one click, never filled in by itself). Photos from Muse's own library are credited for you.
- **Me** has your preferences and a **Check connection** button.

Every change Muse makes is one step in **Edit > Undo** (it is named "Muse: ...").

## What Muse does and does not do to your document

- **It never puts anything on your text.** Layouts go around text frames; a caption right next to a picture travels with it at its own size and nothing is laid over it (it may touch another picture's corner, on top); a tilted cut-out stays straight if its corners would reach text; a picture with a caption that fits nowhere in a tidy layout stays where it is. Add, Replace, Embellish and Frames keep off text. **Insert references** puts the list in free room on the page (off text, touching a picture at a corner at most, low on the page by preference) or, when the page is full, on the pasteboard beside the spread; an existing list only has its words updated. The reference list is then text that layouts go around.

- It never deletes, replaces, crops or recolours an image you placed. To read your images it asks InDesign for a small preview JPEG of each frame (a temporary file in `~/Library/Application Support/Muse/tmp`); the frames and linked files are untouched.
- It only creates, replaces and removes things it made itself. Those carry a script label (`muse`), live on the layers **Muse** and **Muse backdrop**, and can be deleted in InDesign like anything else.
- It moves and scales your frames (and tilts cut-outs a little) only when you press Shuffle or choose a layout. Frames and little designs are new items on your picture's layer (frames) or on the Muse layer (designs); your own pictures are not touched.
- It saves your project settings (discipline, vibe, preferences) and any credit details you type for your own images inside the InDesign file, as script labels. Saving them marks the document as changed.
- Everything runs on your Mac. Nothing is sent anywhere.

## Limits you should know about

- **Not yet tried inside InDesign.** The panel and the InDesign script were built and tested against a stand-in for InDesign, which proves the logic and the messages between them but not InDesign's own behaviour. The first thing on the **Me** tab is a connection check (it also asks InDesign for a preview of one of your images, the step most likely to differ). If a step fails, the message names it.
- Reads the first 30 images on a spread (select any other to include it) and works on the active spread only.
- Only cut-outs are tilted, by a few degrees, and one you turned a lot by hand is left as you set it. Pictures are never rotated.
- Which picture is in front of which is read from InDesign's own stacking list of the spread (`allPageItems`), never from `index` (which only compares items of the same kind), and Muse never assumes which end of that list is the front: it brings one item forward and sees which way it moved. A collage layout changes the stacking (cut-outs in front); Cancel puts it back. If InDesign gives no way to tell, Cancel still restores positions, sizes and tilt but leaves the stacking as the layout set it; Edit > Undo always restores everything. A frame is checked to be behind its picture after it is made, and removed again if InDesign would not put it there.
- The "AI" is a set of rules on colour, brightness and the words in file names, plus the discipline and vibe you give it. It is not a cloud model.
- Windows: `Install Muse Boards.bat` and `Uninstall Muse Boards.bat` do what the Mac scripts do (copy to `%APPDATA%\Adobe\CEP\extensions`, set the registry value `PlayerDebugMode` = `1` under `HKCU\Software\Adobe\CSXS.9` to `CSXS.12`). The panel's path handling is tested against a Windows-style stand-in (`test/index.html?win=1`), but nothing has run on a real Windows PC yet.
- CEP is Adobe's older extension format. A UXP version is the long-term plan.

## Sharing it with testers

`python3 make_pack.py` rebuilds the `Muse` folder and writes **`dist/Muse-Boards-for-InDesign-tester-pack.zip`** (about 6 MB): `READ ME FIRST.txt` (from `src/tester-readme.txt`, Mac and Windows steps), `Install Muse Boards.command` and `Uninstall Muse Boards.command` (Mac), `Install Muse Boards.bat` and `Uninstall Muse Boards.bat` (Windows), `Photo credits.txt` and the `Muse` folder. Send that one file (AirDrop, a Drive or iCloud link, email). The `.command` files keep Unix line endings and the executable flag; the `.bat` and `.txt` files are written with Windows line endings, and the `.bat` files must pass `python3 test/lint_bat.py` (a light check for what usually breaks batch files, since they cannot be run on a Mac).

- Files that arrive from the internet are often blocked by macOS when double-clicked, so the read-me tells people to type `bash`, a space, and drag the installer into Terminal. That works whatever the flags on the file.
- The installer only switches on InDesign's developer setting for the versions where it was off, and notes which ones in `~/Library/Application Support/Muse/debug-switch-set-by-muse.txt`. The uninstaller offers to switch back off exactly those, leaves any that were already on, and removes the previews Muse made.
- `bash test/dryrun_pack.sh` unzips the pack like Finder does and runs the installer and uninstaller under a fake home folder and a fake `defaults` command (21 checks, nothing on your Mac is touched). Run it after every `make_pack.py`.
- Tested so far: one Mac, InDesign 2024 (19.2). On Windows the panel's path handling (`file:///C:/...` from CEP, backslash paths from InDesign) is covered by the stand-in's Windows mode (`test/index.html?win=1`, which fails on the old code), and the `.bat` files pass the lint, but they have never run on a real Windows PC. A Windows friend should go first.

## How layouts, topics, references and details work (0.3)

- **Layouts** (`arrange` in the shared `engine.js`): the host sends the margins, the text frames, shapes and lines (to go around) and the page text. Muse moves only images and its own items: unlocked, on the page, not tiny decoration (under 0.35% of the page), and, when two or more are selected, only those. A picture and what belongs to it (a caption right beside it, a colour block or Muse frame matched to it, a little design pinned on or beside it) form one unit that is placed and scaled together; a caption keeps its size, so its unit does not resize. The tidy layouts find the free space around the fixed things first, then search slicing floor plans. The collage layouts (`layCollage`) drop the units one at a time onto a raster of the free area, biggest first and cut-outs last, each where it covers the most bare page, overlaps a neighbour a little, lines up with an edge and hides no more than a quarter of anything; cut-outs are pinned across photo edges and corners, run at several overall sizes, best kept. Scaling uses a real `transform` and is checked against the picture's effective ppi; if this InDesign scales a frame without its picture the whole layout is refused, and a single picture that will not scale is only moved. A cut-out's tilt is set, never added, so repeated shuffles do not drift. `test/flow_test.js` and `test/embellish_test.js` check all of this against the stand-in; `test/render_page.js` draws the stand-in's spread so a result can be looked at.
- **Ten per tab, topic × discipline**: every tab shows ten cards (procedural and drawn items fill up with variations; photographs as many as suit), and Regenerate or "All" picks from further down the ranking each time. With a theme on, an item is shown only if it suits the discipline: picked for that theme in that discipline (`TOPICS[id].disc[discipline]`, best first), the discipline's own, or, for colours, backdrops, prints, details and photos, the theme's own. Ranking: theme-and-discipline picks first, then the theme's, then the discipline's own items that echo the theme. Only the page's own themes show as chips; "+ Theme" opens the rest.
- **Themes** (`themes.js`, plus Sport in `topics-sport.js`): 2000s / Y2K, Memory & nostalgia, Rust & industrial, Nature & botanical, Sea & coast, Street & city, Home & architecture and Sport. Each lists the words that give it away and the fabrics, patterns, backdrops, palettes, objects, photos and details that fit it, best first. The strongest theme (and a second only if it is nearly as strong) is switched on; suggestions then rank items that suit both the theme and the discipline first, then the theme's own, with every fourth card the discipline's.
- **Theme objects**: 35 real photographed objects (sport: helmet, American football, football, basketball, tennis racket and ball, baseball and glove, boxing glove, medal, stopwatch, skateboard, trainers; 2000s: flip phone, CD, hair clips, heart sunglasses, lip gloss, digital camera, tiara; memory: old photograph, envelope, film camera, pocket watch, postcard portrait, cassette, keys; industrial: padlock, chain, bolts, keys on a chain, paint tin; nature: leaf, feather, shell), all CC0 or public domain, cut out with Apple's Vision subject lifting. Ids `to-<theme>-<thing>`; they lead their theme's Objects tab and are credited as photographs.
- **Topics** (`topics-*.js`, `TOPICS` in `engine.js`): a pack lists words that suggest its subject; three points (a `*` word counts two) in the vibe, image names and page text switch it on, or one strong word in the vibe. Active topics lead the suggestions (every fourth card stays the discipline's own) and can be switched on or off with the chips. Sport is the first pack; its objects are illustrations stored in `photos.js` (ids `sp-*`).
- **Details and frames** (`plEmbPlan`, `plFrameFor` in `plugin.js`; `decorate`, `unframe`, `removeMany` in `host.jsx`): placement is computed in the panel (board units) and sent as one `decorate` call, so the whole thing is one Undo step. A frame is a Muse item labelled `{type:'frame', of:<picture id>}` made on the picture's layer and sent behind it with `sendBackward` (so it shows above any page background of yours); a design is a Muse object flagged `deco`, placed on the Muse layer, tilted with a real `transform`. Frames and designs avoid text, lines and other pictures. Layouts attach a Muse frame to the picture named in its label, and your own colour blocks to the picture they match best (overlap compared with size), so a pile of overlapping photos keeps each block with its own photo. Designs are not listed in References (drawn by Muse, CC0).
- **References**: `refs` in `host.jsx` reads each linked picture's own details (`linkXmp`) and, on a Mac, the web address macOS recorded (`xattr` `kMDItemWhereFroms` through AppleScript `do shell script`). `autoSource` in `engine.js` turns that into a record; what you type wins and is the only thing saved in the document.

## Troubleshooting

- **Muse is not in the Window menu.** Quit InDesign fully and reopen it after installing. Check the folder exists at the path above and re-run Install Muse Boards.command.
- **"Muse could not load its InDesign script."** Open **Me**, press **Copy report** and send it to Claude.
- **A red strip at the bottom of the panel.** Muse hit an unexpected problem and shows the exact message. Copy it (or use **Me > Copy report**) and send it to Claude. **Hide** closes the strip.
- **⌘V does not paste into a Muse text box.** Muse asks InDesign to pass ⌘C ⌘V ⌘X ⌘A ⌘Z on while the cursor is in a text box; if it still does not paste, tell Claude.
- **It says "Open an InDesign document first".** Muse needs an open document with a layout window.
- **A preview of one of my images is blank.** InDesign could not export that frame; Muse falls back to the linked file when it is a JPEG or PNG. The image is simply left out of the analysis.

## How it is built

`python3 build.py` assembles the `Muse` folder from the Muse prototype in `../muse` (shared engine, screens, photo library) plus `src/`:

- `src/host.jsx`: the InDesign half (ExtendScript). Everything goes through `Muse.call(name, json)`.
- `src/guard.js`: the first script to load. Shows any error on screen (a red strip) and keeps notes for **Copy report**.
- `src/bridge.js`: the panel's line to InDesign (CEP). Text sent to InDesign is plain ASCII (accents and symbols as \u escapes).
- `src/plugin.js`: makes the open spread the board and sends every change to InDesign.
- `src/manifest.xml`, `src/plugin.css`: the extension manifest and the panel styling.
- `test/`: the stand-in InDesign (`mock.js`) and a page that runs the real panel against it (served by `python3 -m http.server --directory .` from this folder, then open `/test/index.html`).

`build.py` also refuses to build if shared code uses browser features newer than InDesign 2024's panel engine (CEP 11, Chromium 88), and stamps the build time into **Me > InDesign connection**, so you can tell which build is installed.

Photos and objects in the library are free to use and credited in the References tab; see `../muse/CREDITS.md`.
