#!/bin/bash
# Dry run of the tester pack (run: bash test/dryrun_pack.sh after python3 make_pack.py): unzip like Finder does, then run the installer and uninstaller under a FAKE home folder and a FAKE
# `defaults` command, so nothing on the real Mac (its settings or its InDesign extensions) is touched.
ZIP="$(cd "$(dirname "$0")/.." && pwd)/dist/Muse-Boards-for-InDesign-tester-pack.zip"
ROOT="$(mktemp -d "${TMPDIR:-/tmp}/muse-dry.XXXXXX")"
PASS=0; FAIL=0
real() { for v in 9 10 11 12; do printf "%s " "$(defaults read com.adobe.CSXS.$v PlayerDebugMode 2>/dev/null || echo -)"; done; }
REAL_BEFORE="$(real)"
ok()  { PASS=$((PASS+1)); echo "  PASS  $1"; }
bad() { FAIL=$((FAIL+1)); echo "  FAIL  $1"; }
check() { if eval "$2"; then ok "$1"; else bad "$1"; fi; }

mkdir -p "$ROOT/bin" "$ROOT/unzipped"
cat > "$ROOT/bin/defaults" <<'EOF'
#!/bin/bash
DB="$FAKE_DEFAULTS_DB"; touch "$DB"; cmd="$1"; dom="$2"; key="$3"
case "$cmd" in
  read)   v=$(grep "^$dom $key " "$DB" | tail -1 | cut -d' ' -f3-); if [ -n "$v" ]; then echo "$v"; else echo "does not exist" >&2; exit 1; fi ;;
  write)  grep -v "^$dom $key " "$DB" > "$DB.tmp"; echo "$dom $key $4" >> "$DB.tmp"; mv "$DB.tmp" "$DB" ;;
  delete) grep -v "^$dom $key " "$DB" > "$DB.tmp"; mv "$DB.tmp" "$DB" ;;
esac
EOF
chmod +x "$ROOT/bin/defaults"

echo "== unzip the way Finder / Archive Utility does =="
ditto -x -k "$ZIP" "$ROOT/unzipped" || { echo "unzip failed"; exit 1; }
PK="$ROOT/unzipped/Muse Boards for InDesign"
ls -l "$PK" | sed 's/^/    /'
check "installer keeps its executable flag" '[ -x "$PK/Install Muse Boards.command" ]'
check "uninstaller keeps its executable flag" '[ -x "$PK/Uninstall Muse Boards.command" ]'
check "read-me present and mentions the build" 'grep -q "^Build: 20" "$PK/READ ME FIRST.txt"'

echo; echo "== what Windows friends get =="
check "Windows installer and uninstaller are in the pack" '[ -f "$PK/Install Muse Boards.bat" ] && [ -f "$PK/Uninstall Muse Boards.bat" ]'
check "both .bat files pass the Windows lint (ASCII, CRLF, labels, no blocks)" 'python3 "$(dirname "$0")/lint_bat.py" "$PK/Install Muse Boards.bat" "$PK/Uninstall Muse Boards.bat" >/dev/null'
check "read-me has Windows line endings and a Windows section" 'grep -q "$(printf "\r")" "$PK/READ ME FIRST.txt" && grep -q "INSTALL ON WINDOWS" "$PK/READ ME FIRST.txt"'
check "Mac scripts keep Unix line endings" '! grep -q "$(printf "\r")" "$PK/Install Muse Boards.command" && ! grep -q "$(printf "\r")" "$PK/Uninstall Muse Boards.command"'
check "credits file starts with the UTF-8 marker" '[ "$(head -c3 "$PK/Photo credits.txt" | xxd -p)" = "efbbbf" ]'

run() { # run a script the way a friend would: bash + file, with a fake home and fake defaults; $2 = what they type at the prompt
  ( cd "$PK" && HOME="$ROOT/home" PATH="$ROOT/bin:$PATH" FAKE_DEFAULTS_DB="$ROOT/db.txt" bash "$1" <<< "$2" ) > "$ROOT/out.txt" 2>&1
}
EXT="$ROOT/home/Library/Application Support/Adobe/CEP/extensions/com.muse.moodboard"
NOTE="$ROOT/home/Library/Application Support/Muse/debug-switch-set-by-muse.txt"
keys() { local n; n=$(grep -c "PlayerDebugMode" "$ROOT/db.txt" 2>/dev/null); echo "${n:-0}"; }   # grep -c prints 0 AND exits 1 when nothing matches

echo; echo "== A. a fresh Mac: install =="
mkdir -p "$ROOT/home"; : > "$ROOT/db.txt"
run "Install Muse Boards.command" ""
check "extension folder copied" '[ -f "$EXT/CSXS/manifest.xml" ] && [ -f "$EXT/jsx/host.jsx" ] && [ -f "$EXT/index.html" ]'
check "copy is identical to the pack" 'diff -rq "$PK/Muse" "$EXT" >/dev/null'
check "developer switch set for CSXS 9 to 12" '[ "$(keys)" = 4 ] && grep -q "com.adobe.CSXS.11 PlayerDebugMode 1" "$ROOT/db.txt"'
check "note lists the four it changed" '[ "$(tr "\n" " " < "$NOTE" | sed "s/ *$//")" = "9 10 11 12" ]'
echo "    installer said: $(grep -c . "$ROOT/out.txt") lines; last: $(grep -v '^$' "$ROOT/out.txt" | tail -2 | head -1)"

echo; echo "== A2. install twice: nothing doubles =="
run "Install Muse Boards.command" ""
check "note not duplicated" '[ "$(wc -l < "$NOTE" | tr -d " ")" = 4 ]'
check "still four switches" '[ "$(keys)" = 4 ]'

echo; echo "== A3. uninstall, say yes to switching off =="
mkdir -p "$ROOT/home/Library/Application Support/Muse/tmp"; touch "$ROOT/home/Library/Application Support/Muse/tmp/thumb_1.jpg"
run "Uninstall Muse Boards.command" "y"
check "extension removed" '[ ! -e "$EXT" ]'
check "all four switches put back off" '[ "$(keys)" = 0 ]'
check "support folder (previews and note) gone" '[ ! -e "$ROOT/home/Library/Application Support/Muse" ]'

echo; echo "== B. a Mac that already had the developer switch on for CSXS 11 =="
: > "$ROOT/db.txt"; echo "com.adobe.CSXS.11 PlayerDebugMode 1" >> "$ROOT/db.txt"
run "Install Muse Boards.command" ""
check "note lists only 9 10 12" '[ "$(tr "\n" " " < "$NOTE" | sed "s/ *$//")" = "9 10 12" ]'
run "Uninstall Muse Boards.command" ""        # just press Return = default yes
check "CSXS 11 left on (it was theirs)" 'grep -q "com.adobe.CSXS.11 PlayerDebugMode 1" "$ROOT/db.txt" && [ "$(keys)" = 1 ]'

echo; echo "== C. say n: switch stays on, note kept for later =="
: > "$ROOT/db.txt"; run "Install Muse Boards.command" ""
run "Uninstall Muse Boards.command" "n"
check "switches still on" '[ "$(keys)" = 4 ]'
check "extension removed anyway" '[ ! -e "$EXT" ]'
check "note kept so a later uninstall can still offer" '[ -s "$NOTE" ]'

echo; echo "== D. no note (installed by an older version): switch left alone, command shown =="
rm -rf "$ROOT/home/Library/Application Support/Muse"; : > "$ROOT/db.txt"; echo "com.adobe.CSXS.11 PlayerDebugMode 1" >> "$ROOT/db.txt"
run "Uninstall Muse Boards.command" ""
check "setting untouched" '[ "$(keys)" = 1 ]'
check "tells the person how to switch it off" 'grep -q "defaults delete com.adobe.CSXS" "$ROOT/out.txt"'

echo; echo "== E. wrong place: installer without the Muse folder next to it =="
mkdir -p "$ROOT/lonely"; cp "$PK/Install Muse Boards.command" "$ROOT/lonely/"
( cd "$ROOT/lonely" && HOME="$ROOT/home" PATH="$ROOT/bin:$PATH" FAKE_DEFAULTS_DB="$ROOT/db.txt" bash "Install Muse Boards.command" <<< "" ) > "$ROOT/out.txt" 2>&1
check "clear message, nothing installed" 'grep -q "Muse folder is missing" "$ROOT/out.txt" && [ ! -e "$EXT" ]'

echo; echo "== the real Mac was not touched =="
check "this Mac's real InDesign developer settings are exactly as before the test" '[ "$(real)" = "$REAL_BEFORE" ]'

echo; rm -rf "$ROOT"
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
