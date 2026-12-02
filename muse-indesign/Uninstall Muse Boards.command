#!/bin/bash
# Removes Muse Boards for InDesign. Your documents are not changed: items Muse added stay in them like any other frame.
# Run it the same way as the installer (double-click, or  bash  + drag the file into Terminal).
[ -n "$HOME" ] || { echo "No home folder found."; exit 1; }
SUPPORT="$HOME/Library/Application Support"
DEST="$SUPPORT/Adobe/CEP/extensions/com.muse.moodboard"
NOTE="$SUPPORT/Muse/debug-switch-set-by-muse.txt"

if [ -d "$DEST" ]; then rm -rf "$DEST"; echo "Removed Muse from InDesign: $DEST"; else echo "Muse was not installed in this user account."; fi
echo

KEEP_NOTE=0
if [ -s "$NOTE" ]; then
  VERS="$(tr '\n' ' ' < "$NOTE" | sed 's/ *$//')"
  echo "The Muse installer switched on InDesign's developer setting for extensions (PlayerDebugMode, CSXS $VERS)."
  echo "It was off before. Switching it back off returns InDesign to loading only Adobe-signed extensions."
  printf "Switch it back off? Answer n if other extensions you use need it. [Y/n] "
  read -r ans
  case "$ans" in
    n|N|no|No|NO) echo "Left it on."; KEEP_NOTE=1 ;;
    *) for v in $VERS; do defaults delete com.adobe.CSXS.$v PlayerDebugMode 2>/dev/null; done; echo "Switched off." ;;
  esac
else
  echo "This Mac's InDesign developer setting (PlayerDebugMode) was not switched on by this installer, or an older version of it did it,"
  echo "so it is left alone. To switch it off yourself, run this in Terminal:"
  echo '  for v in 9 10 11 12; do defaults delete com.adobe.CSXS.$v PlayerDebugMode; done'
fi

rm -rf "$SUPPORT/Muse/tmp"   # the small preview pictures Muse made of your images while it ran
[ "$KEEP_NOTE" = 1 ] || rm -f "$NOTE"
rmdir "$SUPPORT/Muse" 2>/dev/null
echo
echo "Quit and reopen InDesign to finish. (Press Return to close this window.)"
read -r _
