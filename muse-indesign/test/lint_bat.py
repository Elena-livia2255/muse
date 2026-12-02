#!/usr/bin/env python3
"""A light check for the Windows .bat files, because they cannot be run on a Mac. It catches the mistakes that usually break them:
   non-ASCII text, bare LF line endings, a goto or call to a label that does not exist, parenthesised blocks (paths containing a ")"
   break them, so these scripts use none), unescaped < > | & in echo and rem lines, and a for-loop letter that collides with a
   variable name inside %%NAME%%.
   Run:  python3 test/lint_bat.py "Install Muse Boards.bat" "Uninstall Muse Boards.bat"      (make_pack.py runs it too)"""
import re, sys

def lint(path, data=None):
    raw = open(path, 'rb').read() if data is None else data
    problems = []
    if any(b > 127 for b in raw): problems.append('non-ASCII characters')
    if raw.replace(b'\r\n', b'').count(b'\n'): problems.append('line endings must be CRLF (found a bare LF)')
    lines = raw.decode('ascii', 'replace').replace('\r\n', '\n').split('\n')
    labels = {m.group(1).lower() for l in lines for m in [re.match(r'^:([A-Za-z0-9_]+)\s*$', l)] if m}
    for n, l in enumerate(lines, 1):
        s = l.strip()
        low = s.lower()
        for m in re.finditer(r'\b(goto|call)\s+:([A-Za-z0-9_]+)', low):
            if m.group(2) != 'eof' and m.group(2) not in labels: problems.append('line %d: %s :%s but there is no such label' % (n, m.group(1), m.group(2)))
        if s.endswith('(') or s.startswith(')'): problems.append('line %d: parenthesised block (avoid: a ")" in a folder name breaks it)' % n)
        if low.startswith('echo ') or low.startswith('rem '):
            body = re.sub(r'\^[<>|&^]', '', s[4:] if low.startswith('rem') or low.startswith('echo') else s)
            if re.search(r'[<>|&]', body) and not low.startswith('rem '): problems.append('line %d: unescaped < > | or & in echo (use ^ before it)' % n)
            if low.startswith('rem ') and re.search(r'[<>|&%^]', s[4:]): problems.append('line %d: special character in a rem comment' % n)
        m = re.search(r'\bfor\b.*%%([A-Za-z])\s+in\b', s, re.I)
        if m and re.search('%%' + m.group(1) + r'[A-Za-z_]+%%', s): problems.append('line %d: loop letter %%%%%s collides with a variable name' % (n, m.group(1)))
    if not re.search(r'^pause\s*$', '\n'.join(lines), re.M | re.I): problems.append('no pause: the window would close before anyone can read it')
    return problems

if __name__ == '__main__':
    bad = False
    for p in sys.argv[1:]:
        pr = lint(p)
        print(('OK    ' if not pr else 'FAIL  ') + p)
        for x in pr: print('        - ' + x)
        bad = bad or bool(pr)
    sys.exit(1 if bad else 0)
