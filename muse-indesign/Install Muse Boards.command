#!/bin/bash
# Installs Muse Boards for InDesign for your Mac user and lets InDesign load it.
# Double-click this file. If macOS refuses (files that came from the internet are often blocked), open Terminal, type  bash  and a space,
# drag this file into the Terminal window, and press Return. Nothing outside your own user folder is changed.
[ -n "$HOME" ] || { echo "No home folder found."; exit 1; }
cd "$(dirname "$0")" || exit 1
SUPPORT="$HOME/Library/Application Support"
DEST="$SUPPORT/Adobe/CEP/extensions/com.muse.moodboard"
NOTE="$SUPPORT/Muse/debug-switch-set-by-muse.txt"

if [ "$(uname)" != "Darwin" ]; then echo "This installer is for Mac only."; exit 1; fi

if [ ! -d "Muse" ]; then
  if [ -f "build.py" ]; then
    echo "Building the extension first..."
    python3 build.py || { echo "Could not build. Is python3 installed?"; exit 1; }
  else
    echo "The Muse folder is missing. Keep this file in the same folder as the Muse folder, then try again."
    exit 1
  fi
fi

if pgrep -f "Adobe InDesign" > /dev/null; then
  echo "InDesign is open right now. Your work is not touched, but InDesign must be quit and reopened before Muse Boards appears."
  echo
fi

mkdir -p "$(dirname "$DEST")" || exit 1
rm -rf "$DEST"
cp -R "Muse" "$DEST" || { echo "Could not copy Muse."; exit 1; }
find "$DEST" -name ".DS_Store" -delete 2>/dev/null
xattr -dr com.apple.quarantine "$DEST" 2>/dev/null   # the "from the internet" flag macOS puts on downloads is not needed on the installed copy
echo "Copied Muse to: $DEST"

# InDesign only loads an extension that Adobe has not signed when this developer setting is on. The number depends on the InDesign
# version; 9 to 12 covers InDesign 2019 to 2025. Only the ones that were off get switched, and each one is noted in a small file,
# so the uninstaller can put things back exactly as they were.
mkdir -p "$SUPPORT/Muse"
touch "$NOTE"
for v in 9 10 11 12; do
  if [ "$(defaults read com.adobe.CSXS.$v PlayerDebugMode 2>/dev/null)" != "1" ]; then
    defaults write com.adobe.CSXS.$v PlayerDebugMode 1 && { grep -qx "$v" "$NOTE" || echo "$v" >> "$NOTE"; }
  fi
done
echo "Turned on the setting that lets InDesign load extensions that are not Adobe-signed (PlayerDebugMode 1)."
echo
echo "Next: quit InDesign completely, reopen it, then choose  Window > Extensions (Legacy) > Muse Boards."
echo "(Press Return to close this window.)"
read -r _
