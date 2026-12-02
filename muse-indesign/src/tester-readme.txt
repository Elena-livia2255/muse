MUSE BOARDS FOR INDESIGN - early test
Build: {BUILD}

Thank you for trying this out.


WHAT IT IS
Muse is a panel that sits inside InDesign. It looks at the images on the page you are working on and suggests fabrics, colours,
objects, pictures, patterns and backdrops that go with them, for your kind of design (fashion, fashion branding, textiles, interior
design or communication design). It can also frame some of your photos and pin little designs (tape, stars, thread, buttons) on them,
and rearrange the images like a layered collage. It also reads the words on your page (headings, captions) to work out its subject, for example sport,
and it writes a Harvard reference for every image on its own. Muse only suggests. Nothing goes on your page until you press Add.


PLEASE READ FIRST
- This is an early test version. So far it has only been run on one Mac, in InDesign 2024. Other versions (2022 to 2025) should work
  the same way but have not been tried.
- The Windows installer has never been run on a real Windows PC yet, so if you are on Windows you may be the first. If anything goes
  wrong, that is useful: please tell me exactly what you saw.
- Try it in a COPY of a document (File > Save As...) or in a new document, not in work you cannot afford to lose.
- Everything Muse does to your document is one step in Edit > Undo.
- Muse never deletes, replaces, crops or recolours the images you placed. It only adds, replaces and removes things it made itself.
  Layouts move and resize your images (and may tilt cut-outs a little); frames and little designs are new items that Muse makes, so
  you can delete any of them in InDesign like anything else.


WHAT THE INSTALLER CHANGES
1. It copies the Muse folder into your own user folder:
   Mac:      ~/Library/Application Support/Adobe/CEP/extensions/com.muse.moodboard
   Windows:  %APPDATA%\Adobe\CEP\extensions\com.muse.moodboard   (that is C:\Users\your name\AppData\Roaming\...)
2. It switches on InDesign's developer setting for extensions (called PlayerDebugMode; on Windows it is a value under
   HKEY_CURRENT_USER\Software\Adobe\CSXS.9 to CSXS.12). InDesign only loads add-ons that Adobe has not signed when this is on, and
   Muse is not signed. The setting stays on until you run the uninstaller, which offers to switch it back off.

Nothing is sent anywhere: Muse runs entirely on your computer and has no internet connection of its own. To look at your images,
InDesign makes small temporary preview pictures (Mac: ~/Library/Application Support/Muse/tmp, Windows: %APPDATA%\Muse\tmp). Your
images and documents are not changed by that.


INSTALL ON A MAC (about 5 minutes)
1. Save your work and quit InDesign (Cmd+Q).
2. Open Terminal (press Cmd+Space, type Terminal, press Return).
3. In Terminal type the word  bash  and a space, then drag the file "Install Muse Boards.command" from this folder into the Terminal
   window, and press Return.
   (Double-clicking the file can work too, but macOS often blocks files that came from the internet.)
4. When it says it is done, press Return.
5. Open InDesign, open a document, and choose Window > Extensions (Legacy) > Muse Boards.
6. Click the "Me" tab. At the top, "InDesign connection" should show green ticks. If any line shows a red cross, press
   "Copy report" and send it to me.


INSTALL ON WINDOWS (about 5 minutes)
1. Save your work and close InDesign (File > Exit).
2. Unzip the file: right-click the zip, choose "Extract All...", and open the folder it makes. Do not run the installer from inside
   the zip window; it needs the Muse folder next to it.
3. Double-click "Install Muse Boards.bat". If Windows says it protected your PC, or asks "Do you want to run this file?", click "More info"
   and then "Run anyway" (or "Run"). That message appears for any program that does not come from a big publisher. The file is short
   plain text: you can open it in Notepad first and read exactly what it does.
4. A black window shows what it did. Press any key when it says "Press any key to continue".
5. Open InDesign, open a document, and choose Window > Extensions (Legacy) > Muse Boards.
6. Click the "Me" tab. At the top, "InDesign connection" should show green ticks. If any line shows a red cross, press
   "Copy report" and send it to me.


TRY THIS (about 10 minutes)
1. Put 3 to 6 images on one page or spread (fabrics, shoes, rooms, posters... anything).
2. In Muse, pick your discipline at the top, or leave it on Auto. If you like, type a vibe such as "soft, 1970s, earthy".
3. Look through the tabs (Fabrics, Colours, Objects, Details, Pictures, Patterns, Backdrops): ten suggestions each, and Regenerate
   or "All" brings new ones every time. Muse reads what your page is about from its headings, captions and file names (Sport, 2000s,
   Memory, Rust, Nature, Sea, Street or Home) and shows that theme as a chip near the top; "+ Theme" lets you pick another. Every tab
   then follows BOTH the theme and your discipline: a sport page gives a fashion student jerseys, trainers and caps, and an interior
   designer balls, trophies and pennants. Try switching the discipline and watch the tabs change.
4. Press Recolour on something and change its colour to suit your page.
5. Try Replace: select a frame that Muse added, then press Replace on a different card.
6. Press Shuffle, and try a couple of Layouts. "Layered collage" and "Hero collage" overlap pictures a little and pin cut-outs (PNGs with
   a transparent background) over the edges of photos, the way a mood board is made by hand. They only move and resize your images
   (never crop or stretch them), and go around text, shapes and locked items. A caption next to a picture, or a colour block behind
   it, travels with it. Select two or more images first to rearrange just those. You can Keep or Cancel.
7. Open the Details tab and press "Embellish my page". Muse frames a few of your photos (a coloured block behind, a double block, a
   polaroid border or an offset line) and adds 3 to 7 finishing touches drawn in your page's colours and theme: tape across an edge,
   photo corners, a woven label, a stamp, a ticket, a handwritten note, stitching. Press Keep, or Cancel to take it all away, or press Embellish again for a different mix. You can also frame photos by hand:
   select some photos, then press one of the four frame styles. Press Shuffle afterwards: frames and designs move with their photos.
8. Muse should never put anything on your text: layouts, Add, Embellish and frames all go around it, and a caption next to a picture
   moves with it. If you ever see a picture, frame or little design covering text, please send a screenshot.
9. Open References. For each image, choose where it is from and fill in the boxes (the format is shown above them). Muse writes the
   Harvard reference and keeps the full list in alphabetical order: Copy list, or Download Word (.docx), and paste it into your project.
   The ✕ next to a reference takes it out of the list (the image stays on your page); "put it back" undoes that.
   "Insert references into InDesign" puts the list in free space on the page (or beside the page if it is full).


TELL ME
- Did the install work? Did the panel open?
- Were the suggestions relevant to what you do, or did they feel random?
- Did a layout ever crop, stretch or cover any of your pictures or text? (It should never.) Did the layouts look good to you?
- Did the frames and little designs make your page more interesting, or did they feel like clutter? Were they in sensible places?
- Did the topic and the references match your page?
- What was confusing, slow or broken? If something fails, open Me, press "Copy report", and paste it into your message. A
  screenshot of the panel helps a lot.
- What would you want it to do that it does not?


REMOVE IT
Close InDesign, then run the uninstaller: on a Mac "Uninstall Muse Boards.command" (the same way as the installer: bash, a space, drag the
file in, Return); on Windows double-click "Uninstall Muse Boards.bat". It removes Muse and offers to switch the developer setting back off.
Anything Muse already put in your documents stays there as ordinary frames and swatches.


The free photos in Muse's library are credited inside Muse (References tab) and in "Photo credits.txt".
