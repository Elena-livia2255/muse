#!/usr/bin/env python3
"""Makes the zip you send to friends who want to test Muse in InDesign:  dist/Muse-Boards-for-InDesign-tester-pack.zip
   Run:  python3 make_pack.py        (rebuilds the Muse folder first, so the pack is never stale; standard library only)

   The pack holds: READ ME FIRST.txt, the Mac scripts (Install/Uninstall Muse Boards.command), the Windows scripts (Install/Uninstall
   Muse Boards.bat), Photo credits.txt and the Muse folder. The .command files are stored with the executable flag and Unix line endings,
   the .bat and .txt files with Windows line endings, no Finder junk (.DS_Store) goes in, the .bat files must pass test/lint_bat.py,
   and the script refuses to write a pack that contains this Mac's home-folder path or user name."""
import getpass, os, re, subprocess, sys, time, zipfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test'))
from lint_bat import lint as lint_bat

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
subprocess.run([sys.executable, 'build.py'], check=True, stdout=subprocess.DEVNULL)

OUT_DIR = os.path.join(HERE, 'dist')
os.makedirs(OUT_DIR, exist_ok=True)
ZIP = os.path.join(OUT_DIR, 'Muse-Boards-for-InDesign-tester-pack.zip')
TOP = 'Muse Boards for InDesign'

build = re.search(r"build:'([^']+)'", open(os.path.join('Muse', 'plugin.js'), encoding='utf-8').read()).group(1)
readme = open(os.path.join('src', 'tester-readme.txt'), encoding='utf-8').read().replace('{BUILD}', build)
credits = open(os.path.join('..', 'muse', 'CREDITS.md'), encoding='utf-8').read()

crlf = lambda b: b.replace(b'\r\n', b'\n').replace(b'\n', b'\r\n')   # Windows Notepad and cmd.exe want CRLF
files = []   # (path inside the zip, bytes, unix mode)
def add(arc, data, mode=0o644): files.append((TOP + '/' + arc, data, mode))
add('READ ME FIRST.txt', crlf(readme.encode('utf-8')))
for name in ('Install Muse Boards.command', 'Uninstall Muse Boards.command'):
    data = open(name, 'rb').read()
    assert b'\r' not in data, name + ' must keep Unix line endings (bash cannot run CRLF scripts)'
    add(name, data, 0o755)
for name in ('Install Muse Boards.bat', 'Uninstall Muse Boards.bat'):
    data = crlf(open(name, 'rb').read())
    problems = lint_bat(name, data)
    if problems: sys.exit('Refusing to pack %s:\n  - %s' % (name, '\n  - '.join(problems)))
    add(name, data)
add('Photo credits.txt', b'\xef\xbb\xbf' + crlf(credits.encode('utf-8')))   # with a UTF-8 marker, so older Windows Notepad shows the accents correctly
for root, dirs, fs in os.walk('Muse'):
    dirs.sort()
    for f in sorted(fs):
        if f == '.DS_Store': continue
        p = os.path.join(root, f)
        add(p.replace(os.sep, '/'), open(p, 'rb').read())

# nothing personal or machine-specific goes into a pack that leaves this Mac
mine = [os.path.expanduser('~').encode(), getpass.getuser().encode()]
for arc, data, _ in files:
    hit = [m for m in mine if m and m in data]
    if hit: sys.exit('Refusing to pack: %s contains this Mac\'s home folder or user name' % arc)
assert any(a.endswith('/Muse/CSXS/manifest.xml') for a, _, _ in files), 'manifest missing'
assert any(a.endswith('/Muse/jsx/host.jsx') for a, _, _ in files), 'host.jsx missing'

now = time.localtime()[:6]
with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    for arc, data, mode in files:
        zi = zipfile.ZipInfo(arc, date_time=now)
        zi.create_system = 3                      # Unix, so the modes below survive unzipping on a Mac
        zi.compress_type = zipfile.ZIP_DEFLATED
        zi.external_attr = (0o100000 | mode) << 16
        z.writestr(zi, data)

print('Pack:', ZIP, '(%.1f MB, %d files, build %s)' % (os.path.getsize(ZIP) / 1e6, len(files), build))
